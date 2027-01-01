import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BufferAttribute,Scene} from '../public/models/biology/stomach-assets/three.js';
import {gastricContents} from '../public/models/biology/stomach-meal.js';
import {regions,groups} from '../public/models/biology/stomach-regions.js';
import {loadStomach,modes,waveAt,viewFor,ids,lessons,duration,lessonAt} from '../public/models/biology/stomach-data.js';

const root=new URL('../public/models/biology/stomach-assets/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
const hash=data=>createHash('sha256').update(new Uint8Array(data)).digest('hex');
const original=globalThis.fetch;
const signal=new AbortController().signal;
globalThis.fetch=async url=>new Response(readFileSync(url));
const raw=await Promise.all([...modes,'bounds'].map(key=>loadStomach(key,signal))).finally(()=>{globalThis.fetch=original});
const source=[
 "c432cc42b9621bd13e56b86d5ecb03dcdf887e1a5830c0a24e283df30689403c",
 "b836fe8bd5aa86ced9ee17036569c8ce46f456c8baaa3d3978f199b771857ee8",
 "afb97eee29f699d754f4cdfa5664b0c73d8e391148c7e95cb92f89bebaae2ed8",
 "106e408c10c258da9229e34d3d42e14c5c700cca0010695cab5ef1d6b89a9583",
 "ea41446428027d2a9d3e73017583a3960300c1de057f27e32cf7f00a4fcf740b"
];
const models=raw.slice(0,4).map(data=>{
 const buf=Buffer.from(data),end=20+buf.readUInt32LE(12);
 const g=JSON.parse(buf.toString('utf8',20,end));
 const ids=g.nodes.slice(1).map(n=>n.extras.region);
 function floats(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView];
  return new Float32Array(data,end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
 }
 const pos=id=>new BufferAttribute(floats(g.meshes[ids.indexOf(id)].primitives[0].attributes.POSITION),3);
 return {g,ids,floats,pos};
});
test('four supplied stomach GLBs and the lumen bounds round-trip without data loss',()=>{
 [...modes,'bounds'].forEach((key,i)=>{
  assert.equal(hash(raw[i]),source[i]);
  for(const p of manifest[key].parts)assert.equal(hash(readFileSync(new URL(p.file,root))),p.sha256);
 });
});


test('23 stomach labels resolve to a real part from each view',()=>{
 assert.deepEqual(groups.flatMap(([,group])=>group),Array.from({length:23},(_,i)=>i+1));
 assert.deepEqual(models.map(model=>model.ids),ids);
 for(let id=1;id<=23;id++){
  assert.ok(regions[id].every(Boolean));
  for(let i=0;i<4;i++)assert.ok(models[viewFor(id,i)].ids.includes(id));
 }
});
for(const mode of [0,1])test(modes[mode]+' peristalsis agrees with the five source weights at all 145 keyframes',()=>{
 const {g,floats}=models[mode],clip=g.animations[0];
 assert.equal(clip.name,'Peristalsis');
 assert.equal(clip.channels.length,mode===0?9:16);
 for(const ch of clip.channels){
  const {input,output}=clip.samplers[ch.sampler],times=floats(input),weights=floats(output);
  assert.equal(times.length,145);assert.equal(times.at(-1),6);
  assert.equal(g.meshes[g.nodes[ch.target.node].mesh].primitives[0].targets.length,5);
  times.forEach((t,i)=>waveAt(t*Math.PI/3).forEach((v,j)=>assert.ok(Math.abs(weights[5*i+j]-v)<1e-6)));
 }
});
test('meal chapters start at the intended times and seeking respects both endpoints',()=>{
 assert.deepEqual(lessons.map(l=>l[0]),[0,6.8,13.5,24,32]);
 assert.equal(duration,42);
 for(let i=0;i<5;i++){
  const t=lessons[i][0];assert.equal(lessonAt(t),i);
  if(i)assert.equal(lessonAt(t-.001),i-1);
 }
 assert.equal(lessonAt(duration),4);
});
test('the meal, secretions and chyme remain finite and replay deterministically',()=>{
 const scene=new Scene(),tracks=JSON.parse(new TextDecoder().decode(raw[4]));
 const contents=gastricContents(scene,tracks);
 const [meal,bubbles]=scene.children;
 function sample(t){
  const phase=2*Math.PI*(t-28.8)/5.48;
  contents.draw(true,false,t,phase,.9,t<32?0:waveAt(phase)[4]);
  assert.ok(meal.visible && !bubbles.visible);
  const counts=[];
  for(const m of meal.children){
   if(m.isInstancedMesh){
    assert.ok(m.count<=m.instanceMatrix.count);
    assert.ok(m.instanceMatrix.array.subarray(0,16*m.count).every(Number.isFinite));
    counts.push(m.count);
   }else assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  }
  return counts;
 }
 const original=sample(18);
 for(let i=0;i<=84;i++)sample(i*.5);
 assert.deepEqual(sample(18),original);
 assert.ok(sample(10)[0]>0);assert.equal(sample(26).at(-1),0);
 for(const t of [33.8,39.5])assert.ok(sample(t).at(-1)>0);
 contents.draw(false,true,1,0,0,0);
 assert.ok(bubbles.visible && bubbles.count>0 && !meal.visible);
 contents.dispose();assert.equal(scene.children.length,0);
});
test('leaving the stomach prevents stale assets from reopening the viewer',async()=>{
 const controller=new AbortController(); controller.abort();
 await assert.rejects(loadStomach('open',controller.signal),{name:'AbortError'});
});
