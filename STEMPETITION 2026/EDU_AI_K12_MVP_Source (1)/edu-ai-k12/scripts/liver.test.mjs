import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {regions,groups} from '../public/models/biology/liver-regions.js';
import {loadLiver,breathAt,flowAt,viewFor,isVisible,sets} from '../public/models/biology/liver-data.js';
import {fitCava,shadeGroove} from '../public/models/biology/liver-cava.js';
import {BufferAttribute} from '../public/models/biology/liver-assets/three-liver.js';
const root=new URL('../public/models/biology/liver-assets/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
const hash=bytes=>createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
const original=globalThis.fetch;
globalThis.fetch=async url=>new Response(readFileSync(url));
const {gan,lobule,flow}=await loadLiver(new AbortController().signal).finally(()=>{globalThis.fetch=original});
const paths=JSON.parse(new TextDecoder().decode(flow));
function glb(raw){
 const buf=Buffer.from(raw),end=20+buf.readUInt32LE(12);
 const model=JSON.parse(buf.toString('utf8',20,end));
 const floats=i=>{
  const a=model.accessors[i],view=model.bufferViews[a.bufferView];
  return new Float32Array(raw,end+8+(view.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
 };
 return {model,floats,ids:model.nodes.slice(1).map(m=>m.extras.region)};
}
const macro=glb(gan),micro=glb(lobule);
test('packed liver, lobule and paths match the three original files byte for byte',()=>{
 assert.equal(hash(gan),'dd914edef1975e5a7ca3ecbdf22f1906719cce9f1dc5705f00eb07da60485a57');
 assert.equal(hash(lobule),'364a4f53f45655229450dcf3556dd87113d143f4a2ab6a2fcca551c9b3a261f9');
 assert.equal(hash(flow),'a28c4c57ddb6e2a87286a9ef0df5f57a3586fbf759241e43c222a87e3ff8619b');
 for(const [key,b] of Object.entries({gan,lobule,flow})){
  assert.equal(hash(b),manifest[key].sha256);
  for(const p of manifest[key].parts)assert.equal(hash(readFileSync(new URL(p.file,root))),p.sha256);
 }
});
test('all 18 macroscopic and 8 microscopic structures are individually selectable',()=>{
 const ids=[...macro.ids,...micro.ids];
 assert.equal(macro.ids.length,18);assert.equal(micro.ids.length,8);
 assert.deepEqual(ids,Array.from({length:26},(_,i)=>i+1));
 assert.deepEqual(groups.flatMap(([,g])=>g).sort((a,b)=>a-b),ids);
 for(const id of ids){
  assert.ok(regions[id].every(Boolean));
  assert.deepEqual(ids.filter(k=>isVisible(k,viewFor(id),0,id,true)),[id]);
  assert.ok(isVisible(id,viewFor(id),0,id,false));
  for(const mode of [2,3])for(let f=1;f<=3;f++){
   const shown=isVisible(id,mode,f,0,false);
   if(shown)assert.equal(mode===3,id>=19);
   if(id>7&&id!==19)assert.equal(shown,(mode===3)===(id>=19)&&sets[f].includes(id));
  }
 }
});
test('breathing follows every original translation keyframe and loops smoothly',()=>{
 const clip=macro.model.animations.find(a=>a.name==='Respiratory_motion');
 const {input,output}=clip.samplers[0],time=macro.floats(input),motion=macro.floats(output);
 assert.equal(time.length,121);assert.equal(time.at(-1),5);
 time.forEach((t,i)=>{
  const f=breathAt(t);
  assert.ok(Math.abs(motion[3*i+1]+.007*f)<1e-7);
  assert.ok(Math.abs(motion[3*i+2]-.0015*f)<1e-7);
 });
 for(const t of [2,5])assert.ok(Math.abs(breathAt(t-.0001)-breathAt(t+.0001))<1e-7);
});
test('169 original paths animate along their centre lines; sinusoid and bile flow are opposite',()=>{
 assert.equal(paths.length,169);
 const radius=p=>Math.hypot(p[0],p[2]);
 for(const [id,len,path] of paths){
  assert.ok(regions[id]&&len>0&&path.length>=2);
  const p={id,len,path,seed:0};
  const xyz={setXYZ(i,...v){this.value=v}};
  flowAt(p,0,xyz,0);assert.deepEqual(xyz.value,path[0].slice(0,3));
  for(let i=1;i<45;i++){
   const r=flowAt(p,i*.137,xyz,0);
   assert.ok(r>0&&xyz.value.every(Number.isFinite));
  }
  if(id===23)assert.ok(radius(path[0])>radius(path.at(-1)));
  if(id===25)assert.ok(radius(path[0])<radius(path.at(-1)));
 }
});
test('switching away cancels liver loading even with a warm cache',async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(loadLiver(c.signal),{name:'AbortError'});
});


function fittedDrainage(){
 const attr=id=>new BufferAttribute(macro.floats(macro.model.meshes[id-1].primitives[0].attributes.POSITION).slice(),3);
 const cava=attr(8),veins=attr(9),flows=structuredClone(paths);
 fitCava(cava,veins,flows);
 return {cava,veins,flows};
}
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
test('the caval wall retains its rim and follows the ascending outflow path',()=>{
 const {cava,flows}=fittedDrainage();
 const [,length,path]=flows.find(([id])=>id===8);
 assert.equal(cava.count,1860);
 assert.ok(cava.array.every(Number.isFinite));
 assert.ok(path[0][1]>-25&&path[0][1]<0&&path.at(-1)[1]>53);
 for(let i=1;i<path.length;i++){
  assert.ok(path[i][1]>path[i-1][1]);
  assert.ok(Math.abs(distance(path[i],path[i-1])-length/(path.length-1))<.03);
 }
 const point=i=>Array.from(cava.array.slice(3*i,3*i+3),v=>v*1000);
 for(let i=0;i<60;i++){
  assert.ok(distance(point(i*31),point(i*31+30))<.001);
  if(i<4||i>55)continue;
  const ring=Array.from({length:30},(_,j)=>point(i*31+j));
  const center=[0,1,2].map(k=>ring.reduce((sum,p)=>sum+p[k],0)/30);
  assert.ok(Math.min(...path.map(p=>distance(center,p)))<.85);
  assert.ok(ring.every(p=>distance(center,p)>5&&distance(center,p)<10));
 }
});
test('all four hepatic inflows meet the cava, leaving distant branches and other systems unchanged',()=>{
 const {veins,flows}=fittedDrainage();
 const original=macro.floats(macro.model.meshes[8].primitives[0].attributes.POSITION);
 const path=flows.find(([id])=>id===8)[2];
 const entering=flows.filter(([k,,p])=>k===9&&p.at(-1)[2]<-50);
 assert.equal(entering.length,4);
 for(const [,,p] of entering)assert.ok(Math.min(...path.map(q=>distance(p.at(-1),q)))<4);
 for(let i=0;i<original.length;i+=3){
  if(original[i]<-.038||original[i+2]>-.036)assert.deepEqual(veins.array.subarray(i,i+3),original.subarray(i,i+3));
 }
 assert.ok(veins.array.every(Number.isFinite));
 assert.equal(flows.length,169);
 for(const [i,[k]] of paths.entries())if(k!==8&&k!==9)assert.deepEqual(flows[i],paths[i]);
 assert.equal(hash(gan),'dd914edef1975e5a7ca3ecbdf22f1906719cce9f1dc5705f00eb07da60485a57');
});
test('contact shading stays local to the posterior groove and preserves texture colours elsewhere',()=>{
 for(const id of [1,4]){
  const attrs=macro.model.meshes[id-1].primitives[0].attributes;
  const pos=new BufferAttribute(macro.floats(attrs.POSITION),3);
  const initial=macro.floats(attrs.COLOR_0);
  const color=new BufferAttribute(initial.slice(),3);
  shadeGroove(pos,color);
  let shaded=0;
  for(let i=0;i<pos.count;i++){
   const factor=color.getX(i)/initial[i*3];
   if(factor===1)continue;
   shaded++;
   assert.ok(factor>.47&&factor<1);
   assert.ok(pos.getZ(i)<-.024&&pos.getX(i)>-.048&&pos.getX(i)<.014);
  }
  assert.ok(shaded>0&&shaded<pos.count);
 }
});
