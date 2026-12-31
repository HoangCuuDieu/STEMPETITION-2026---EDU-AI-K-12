import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry,Vector3} from '../public/models/biology/liver-assets/three-liver.js';
import {regions,groups} from '../public/models/biology/intestine-regions.js';
import {roundProjections,softenLining} from '../public/models/biology/intestine-tissue.js';
import {loadIntestine,modes,waveAt,viewFor} from '../public/models/biology/intestine-data.js';

const root=new URL('../public/models/biology/intestine-assets/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
const hash=data=>createHash('sha256').update(new Uint8Array(data)).digest('hex');
const original=globalThis.fetch;
const signal=new AbortController().signal;
globalThis.fetch=async url=>new Response(readFileSync(url));
const raw=await Promise.all([...modes,'flow'].map(key=>loadIntestine(key,signal))).finally(()=>{globalThis.fetch=original});
const source=[
 '647c43d77fabad935b7c91f0decd2a80ec939a263d8e1461a8406e6a22be97a2',
 '09b9d81de0d147b227b0b9d36641af966b0c19d4fbf2eecabe1bab211d52e8b3',
 'e989da1397967109ff50bde1795e49f5afb15fa1a5fbdddbe9f428bf0104875f',
 '46626f8bbb0a4bf67e1d03bc5692e0992df1d56288bb085e1e72187ebc7a9f4b',
 '4730f6929f22ca628435958067d48ce50fdf0d8de60366c3f4590a7e9984341e'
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
test('four original GLBs and the absorption paths round-trip without data loss',()=>{
 [...modes,'flow'].forEach((key,i)=>{
  assert.equal(hash(raw[i]),source[i]);
  for(const p of manifest[key].parts)assert.equal(hash(readFileSync(new URL(p.file,root))),p.sha256);
 });
});
test('each of the 17 labels switches to a view that contains the selected surface',()=>{
 const ids=groups.flatMap(([,g])=>g);
 assert.deepEqual(ids,Array.from({length:17},(_,i)=>i+1));
 for(const id of ids){
  assert.ok(regions[id].every(Boolean));
  for(let i=0;i<4;i++)assert.ok(models[viewFor(id,i)].ids.includes(id));
 }
 assert.equal(viewFor(9,2),1);assert.equal(viewFor(10,2),2);
});
test('the continuous peristaltic wave matches all 145 clip samples on each segment',()=>{
 const {g,floats}=models[0],clip=g.animations[0];
 assert.equal(clip.name,'Peristalsis');assert.equal(clip.channels.length,3);
 for(const ch of clip.channels){
  const {input,output}=clip.samplers[ch.sampler],times=floats(input),weights=floats(output);
  assert.equal(times.length,145);assert.equal(times.at(-1),6);
  assert.equal(g.meshes[g.nodes[ch.target.node].mesh].primitives[0].targets.length,4);
  times.forEach((t,i)=>waveAt(t).forEach((v,j)=>assert.ok(Math.abs(weights[4*i+j]-v)<1e-6)));
 }
});
for(const [mode,id,originalCount] of [[1,10,308],[2,10,1715],[3,13,1248]]){
 test(modes[mode]+' projections have smooth closed crowns and stable roots',()=>{
  const {pos}=models[mode],input=pos(id);
  const inner=mode===2?softenLining(new BufferGeometry().setAttribute('position',pos(8))):null;
  const geo=roundProjections({attributes:{position:input}},mode,id===13,inner|| (mode===1?pos(9):null));
  const {count,size,original}=geo.userData;
  assert.equal(original,originalCount);
  if(mode===2){
   assert.ok(count>original && count<original*3);
   assert.ok(inner.array.every(Number.isFinite));
   for(let row=0;row<73;row++){
    const first=row*241;
    assert.ok(Math.abs(inner.getY(first)-inner.getY(first+240))<1e-7);
    assert.ok(Math.abs(inner.getZ(first)-inner.getZ(first+240))<1e-7);
   }
  }else assert.ok(mode===1?count>original:count===original);
  const {position,normal}=geo.attributes;
  assert.equal(position.count,count*size);
  assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
  assert.ok(geo.index.array.every(i=>i<position.count));
  const sides=mode===2?6:mode===3?7:8;
  assert.equal(geo.morphAttributes.position?.length??0,mode===3?0:2);
  const stride=mode===1?7:6;
  const depths=new Set();
  // Compare the new roots to the actual piecewise-linear lumen rim.
  const rim=inner&&Array.from({length:241},(_,i)=>new Vector3().fromBufferAttribute(inner,inner.count-241+i));
  const root=new Vector3(),tmp=new Vector3();
  for(let k=0;k<count;k++){
   const start=k*size;
   if(mode!==2&&k<originalCount)for(let c=0;c<3;c++){
    let a=0,b=0;
    for(let j=0;j<sides;j++)a+=position.array[(start+j)*3+c]/sides;
    for(let j=0;j<stride-1;j++)b+=input.array[(k*stride*(mode===3?3:4)+j)*3+c]/(stride-1);
    assert.ok(Math.abs(a-b)<1e-7);
   }
   for(const off of geo.morphAttributes.position||[]){
    assert.ok(off.array.subarray(3*start,3*(start+sides)).every(x=>x===0));
    assert.ok(off.array.subarray(3*(start+size-1),3*(start+size)).some(x=>x!==0));
   }
   if(mode===2){
    root.set(0,0,0);
    for(let j=0;j<sides;j++)root.add(tmp.fromBufferAttribute(position,start+j));
    root.divideScalar(sides);
    depths.add(Math.round(root.x*10000));
    const angle=(Math.atan2(root.z,root.y)+Math.PI*2)%(Math.PI*2);
    const i=Math.floor(angle*240/(Math.PI*2));
    const a=rim[i],b=rim[i+1],dy=b.y-a.y,dz=b.z-a.z;
    const f=(a.y*root.z-a.z*root.y)/(dz*root.y-dy*root.z);
    const penetration=Math.hypot(root.y,root.z)-Math.hypot(a.y+dy*f,a.z+dz*f);
    assert.ok(penetration>0 && penetration<.0019,'root must sit in mucosa '+penetration);
    const [cos,sin]=geo.morphAttributes.position;
    for(let j=start;j<start+size;j++){
     const travel=Math.hypot(cos.getX(j),sin.getX(j));
     assert.ok(Math.abs(position.getX(j))+travel<.019,'stays behind cut edge throughout contraction');
    }
   }
   const tip=(start+size-1)*3;
   assert.ok(Math.hypot(...normal.array.subarray(tip,tip+3))>.98);
  }
  if(mode===2)assert.ok(depths.size>300);
  assert.equal(hash(raw[mode]),source[mode]);geo.dispose();
 });
}
test('blood paths join at the tip, lymph drains from the blind end toward the base',()=>{
 const [a,b,c]=JSON.parse(new TextDecoder().decode(raw[4]));
 assert.deepEqual([a[0],b[0],c[0]],[14,14,15]);
 assert.deepEqual(a[2].at(-1),b[2][0]);
 assert.ok(a[2][0][1]<a[2].at(-1)[1]&&b[2][0][1]>b[2].at(-1)[1]);
 assert.ok(c[2][0][1]>c[2].at(-1)[1]);
});
test('an aborted navigation cannot re-open the cached model',async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(loadIntestine('whole',c.signal),{name:'AbortError'});
});
