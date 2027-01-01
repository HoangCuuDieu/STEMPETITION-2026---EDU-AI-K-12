import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Scene} from '../public/models/biology/stomach-assets/three.js';
import {pairPoint} from '../public/models/biology/kidney-pair.js';
import {kidneyFlow} from '../public/models/biology/kidney-flow.js';
import {regions,groups} from '../public/models/biology/kidney-regions.js';
import {loadKidney,modes,waveAt,viewFor,ids,lessons,duration,lessonAt} from '../public/models/biology/kidney-data.js';

const root=new URL('../public/models/biology/kidney-assets/',import.meta.url);
const manifest={...JSON.parse(readFileSync(new URL('manifest.json',root))),...JSON.parse(readFileSync(new URL('micro.json',root)))};
const hash=data=>createHash('sha256').update(new Uint8Array(data)).digest('hex');
const original=globalThis.fetch;
const signal=new AbortController().signal;
globalThis.fetch=async url=>new Response(readFileSync(url));
const files=[...modes,'paths','nephron','glomerulus'];
const raw=await Promise.all(files.map(key=>loadKidney(key,signal))).finally(()=>{globalThis.fetch=original});
const source=[
 'b21faad9bacf021f13cb9e4ec3835f7f68f82fabd69250eb8da6071363275f81',
 '29fa8fe3d4ce2b90edeb378215584a35a18a436ff9c11554fd37738b2775632f',
 'bca83b53f492f9799b15b179b04082a7dc5a90161bd1fc1d9d793c44454b6bfd',
 'fe5897813abeff66a4a6b8998f8352ddf502940fdcf0f64459605d2fc58ea29e',
 'bfd60adb80a9766d9fd17a8462d5479571040d3a3e5f657e5536e258e27fb6aa',
 '296011b89c156a8c233ffd44ace12b8906259b6667b3c56a294bccbb2beef2e2',
 '2b3ec893e2497d1e763a8dc6ea5363eca336ea7b66264ddf03fb5661bb760ee1'
];
const models=raw.slice(0,4).map(data=>{
 const buf=Buffer.from(data),end=20+buf.readUInt32LE(12);
 const g=JSON.parse(buf.toString('utf8',20,end));
 const ids=g.nodes.slice(1).map(n=>n.extras.region);
 function floats(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView];
  return new Float32Array(data,end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count);
 }
 return {g,ids,floats};
});
const tracks=JSON.parse(new TextDecoder().decode(raw[4]));
test('original data is preserved and both revised sections load intact',()=>{
 files.forEach((key,i)=>{
  assert.equal(hash(raw[i]),source[i]);
  for(const p of manifest[key].parts)assert.equal(hash(readFileSync(new URL(p.file,root))),p.sha256);
 });
});
test('all 27 structures can be reached from each scene',()=>{
 assert.deepEqual(groups.flatMap(([,group])=>group),Array.from({length:27},(_,i)=>i+1));
 assert.deepEqual(models.map(model=>model.ids),ids);
 for(let id=1;id<=27;id++){
  assert.ok(regions[id].every(Boolean));
  for(let i=0;i<4;i++)assert.ok(models[viewFor(id,i)].ids.includes(id));
 }
});
for(const mode of [0,1])test(modes[mode]+' agrees with the five source morph weights at 145 keyframes',()=>{
 const {g,floats}=models[mode],clip=g.animations[0];
 assert.equal(clip.channels.length,mode===0?3:2);
 for(const ch of clip.channels){
  const {input,output}=clip.samplers[ch.sampler],times=floats(input),weights=floats(output);
  assert.equal(times.length,145);assert.equal(times.at(-1),6);
  assert.equal(g.meshes[g.nodes[ch.target.node].mesh].primitives[0].targets.length,5);
  times.forEach((t,i)=>waveAt(t).forEach((v,j)=>assert.ok(Math.abs(weights[5*i+j]-v)<2e-6)));
 }
});
test('timeline opens the correct model at each boundary, including after reverse seeking',()=>{
 assert.deepEqual(lessons.map(l=>[l[0],l[2]]),[[0,1],[7,3],[18,2],[29,2],[38,1]]);
 assert.equal(duration,48);assert.equal(lessonAt(duration),4);
 for(let i=4;i>=0;i--){
  const t=lessons[i][0];assert.equal(lessonAt(t),i);
  if(i)assert.equal(lessonAt(t-.001),i-1);
 }
});
test('100 original reference paths map to real vessels and tubules, with correct inflow and outflow',()=>{
 assert.deepEqual(tracks.map(l=>l.length),[12,65,16,7]);
 tracks.forEach((group,i)=>group.forEach(([id,len,p])=>{
  assert.ok(ids[i].includes(id)&&len>0&&p.length>=2);
  assert.ok(p.every(q=>q.length===4&&q.every(Number.isFinite)&&q[3]>0));
  if([3,7,26].includes(id))assert.ok(p[0][1]>p.at(-1)[1]);
  if(id===4)assert.ok(p[0][1]<p.at(-1)[1]);
  if(id===19)assert.ok(p[0][0]<p.at(-1)[0]);
  if(id===21)assert.ok(p[0][0]>p.at(-1)[0]);
 }));
});
test('flow is finite and deterministic through all scenes and seeking, with no stale instances',()=>{
 const scene=new Scene(),flow=kidneyFlow(scene,tracks);
 function sample(mode,step,t){
  flow.draw(mode,step,t,waveAt(t),0,0);
  assert.ok(scene.children[0].count>0);
  if(mode>=2){
   assert.equal(scene.children.length,1);
   const count=scene.children[0].count;
   assert.ok(count<=(mode===3?6:step===2?7:step===3?4:11));
  }
  return scene.children.map(m=>{
   assert.ok(m.count<m.instanceMatrix.count);
   const a=m.instanceMatrix.array.subarray(0,m.count*16);
   assert.ok(a.every(Number.isFinite));return hash(new Uint8Array(a.buffer,0,a.byteLength));
  });
 }
 for(let i=0;i<4;i++)sample(i,-1,1.61);
 const replay=sample(3,1,13);
 for(let i=0;i<=48*12;i++){
  const t=i/12,step=lessonAt(t);
  sample(lessons[step][2],step,t);
 }
 assert.deepEqual(sample(3,1,13),replay);
 flow.draw(3,-1,1,waveAt(1),20,0);
 assert.ok(scene.children.every(m=>!m.visible&&m.count===0));
 flow.dispose();assert.equal(scene.children.length,0);
});
test('cancellation takes priority over cached model data',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(loadKidney('pair',controller.signal),{name:'AbortError'});
});

test('the frontal pair has a narrower hilum gap, without flattening either kidney',()=>{
 const {g}=models[0],buf=Buffer.from(raw[0]),offset=28+buf.readUInt32LE(12);
 const centers=[];
 for(const side of [-1,1]){
  const k=side===-1?1:2;
  const a=g.accessors[g.meshes[k-1].primitives[0].attributes.POSITION];
  const data=new Float32Array(raw[0],offset+g.bufferViews[a.bufferView].byteOffset,a.count*3);
  let inner=Infinity,outer=0,oldGap=Infinity,newGap=Infinity,sum=0;
  for(let i=0;i<data.length;i+=3){
   const x=data[i]*1000,y=data[i+1]*1000,z=data[i+2]*1000;
   const [u,v,w]=pairPoint(k,x,y,z);
   assert.ok(side*u>27&&Number.isFinite(v+w));
   sum+=v;
   inner=Math.min(inner,side*u);outer=Math.max(outer,side*u);
   if(Math.abs(y-15-8*side)<3&&Math.abs(z)<8){
    oldGap=Math.min(oldGap,x*side);newGap=Math.min(newGap,u*side);
   }
  }
  assert.ok(outer-inner>111&&outer-inner<130);
  assert.ok(newGap>40&&newGap<.65*oldGap);
  centers.push(sum/a.count);
 }
 assert.ok(centers[0]<centers[1]);
});
test('vessel roots remain attached and ureters clear the central trunks during the entire wave',()=>{
 for(const [id,,path] of tracks[0]){
  if(id===5||id===6){
   const [x,y,z]=id===5?path[0]:path.at(-1);
   if(Math.abs(x)>16)continue;
   const [u]=pairPoint(id,x,y,z),[v]=pairPoint(id-2,x,y,z);
   assert.ok(Math.abs(u-v)<.1);
  }
  if(id===7)for(const [x,y,z,r] of path){
   const [u]=pairPoint(7,x,y,z);
   const [axis]=pairPoint(x<0?4:3,x<0?-13:12,y,0);
   // Allow for the full travelling wave plus the radius of the central vessel.
   assert.ok(Math.abs(u-axis)>r+1.26+11);
  }
 }
});

for(const i of [2,3])test(modes[i]+' has welded edges and a valid flow field on each region',()=>{
 const {g}=models[i],buffer=raw[i],start=28+Buffer.from(buffer).readUInt32LE(12);
 const verts=new Map(),edges=new Map();
 function read(id,size,Type=Float32Array){
  const a=g.accessors[id];
  return new Type(buffer,start+g.bufferViews[a.bufferView].byteOffset,a.count*size);
 }
 for(const mesh of g.meshes){
  const p=mesh.primitives[0],a=p.attributes,xyz=read(a.POSITION,3),traces=read(a._TRACE,2);
  const idx=read(p.indices,1,Uint16Array);
  assert.equal(traces.length*3,xyz.length*2);
  const ids=[];
  for(let j=0;j<xyz.length/3;j++){
   const key=xyz.subarray(j*3,j*3+3).join(',');
   if(!verts.has(key))verts.set(key,verts.size);
   ids.push(verts.get(key));
   assert.ok(Number.isFinite(traces[2*j])&&traces[2*j+1]>=0&&traces[2*j+1]<=1);
  }
  for(let j=0;j<idx.length;j+=3){
   for(let c=0;c<3;c++){
    const u=ids[idx[j+c]],v=ids[idx[j+(c+1)%3]];
    assert.notEqual(u,v);
    const k=Math.min(u,v)*100000+Math.max(u,v);
    const dir=u<v?1:2;
    assert.ok(!((edges.get(k)||0)&dir));
    edges.set(k,(edges.get(k)||0)|dir);
   }
  }
 }
 for(const pair of edges.values())assert.equal(pair,3);
});
