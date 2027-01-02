import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Scene} from '../public/models/biology/stomach-assets/three.js';
import {bladderFluid} from '../public/models/biology/bladder-fluid.js';
import {regions,groups} from '../public/models/biology/bladder-regions.js';
import {loadBladder,modes,viewFor,weightsAt,lessons,lessonAt,duration} from '../public/models/biology/bladder-data.js';

const root=new URL('../public/models/biology/bladder-assets/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
const hash=data=>createHash('sha256').update(new Uint8Array(data)).digest('hex');
const original=globalThis.fetch;
const signal=new AbortController().signal;
globalThis.fetch=async url=>new Response(readFileSync(url));
const files=[...modes,'profiles'];
const raw=await Promise.all(files.map(key=>loadBladder(key,signal))).finally(()=>{globalThis.fetch=original});
const models=raw.slice(0,2).map(data=>{
 const buf=Buffer.from(data),end=20+buf.readUInt32LE(12);
 const g=JSON.parse(buf.toString('utf8',20,end));
 function floats(i){
  const a=g.accessors[i],v=g.bufferViews[a.bufferView];
  assert.equal(a.componentType,5126);
  return new Float32Array(data,end+8+(v.byteOffset||0)+(a.byteOffset||0),3*a.count);
 }
 const meshes=new Map(g.nodes.slice(1).map(n=>[n.extras.region,g.meshes[n.mesh].primitives[0]]));
 return {meshes,g,floats};
});
test('bladder payloads load and match their manifest',()=>{
 files.forEach((key,i)=>{
  assert.equal(hash(raw[i]),manifest[key].sha256);
  for(const p of manifest[key].parts)assert.equal(hash(readFileSync(new URL(p.file,root))),p.sha256);
 });
});
test('15 structures are reachable from both views',()=>{
 assert.deepEqual(groups.flatMap(([,group])=>group),Array.from({length:15},(_,i)=>i+1));
 for(let k=1;k<=15;k++){
  assert.ok(regions[k].every(Boolean));
  for(let v=0;v<2;v++)assert.ok(models[viewFor(k,v)].meshes.has(k));
 }
});
test('both distal ureters share wall vertices and normals in every morph basis',()=>{
 for(const {meshes,floats} of models){
  const keys=k=>{
   const m=meshes.get(k);
   const attrs=[m.attributes,...m.targets].flatMap(a=>[floats(a.POSITION),floats(a.NORMAL)]);
   const keys=new Set();
   for(let j=0;j<attrs[0].length;j+=3)keys.add(attrs.map(a=>[a[j],a[j+1],a[j+2]].join(',')).join('/'));
   return keys;
  };
  const wall=keys(4);
  const seam=[...keys(1)].filter(p=>wall.has(p));
  for(const sign of [-1,1])assert.equal(seam.filter(p=>sign*Number(p.split(',')[0])>0).length,36);
 }
});
test('neck uses the same texture and tint as the rest of the bladder',()=>{
 for(const {meshes,g} of models){
  const skin=k=>g.materials[meshes.get(k).material].pbrMetallicRoughness;
  for(const i of [2,3,4]){
   assert.deepEqual(skin(i).baseColorFactor,skin(5).baseColorFactor);
   assert.deepEqual(skin(i).baseColorTexture,skin(5).baseColorTexture);
  }
 }
});
test('timing, smooth storage and outlet relaxation',()=>{
 assert.deepEqual(lessons.map(s=>s[0]),[0,7,20,26,36]);
 assert.deepEqual(weightsAt(0),weightsAt(duration));
 assert.deepEqual(weightsAt(23),[1,0]);
 assert.deepEqual(weightsAt(27.5),[1,1]);
 for(let n=0;n<duration*60;n++){
  const t=n/60,[f,a]=weightsAt(t),[next]=weightsAt(t+1/60);
  assert.ok(f>=0&&f<=1&&a>=0&&a<=1&&Math.abs(f-next)<.004);
  assert.ok(t<27.5?next>=f:next<=f);
  if(next<f)assert.equal(a,1);
  if(t<26)assert.equal(a,0);
  assert.ok(lessonAt(t)>=0&&lessonAt(t)<=4);
 }
});
test('cutaway stream and fluid stay finite, hide outside cycle and dispose',()=>{
 const scene=new Scene(),flow=bladderFluid(scene,JSON.parse(new TextDecoder().decode(raw[2])));
 const [group]=scene.children;
 for(const t of [0,2.5,6,10,18,23,27,31,33,35,36,38]){
  flow.draw(true,t,...weightsAt(t));
  for(const obj of group.children){
   assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite));
   if(obj.isInstancedMesh)assert.ok(obj.instanceMatrix.array.every(Number.isFinite));
  }
 }
 flow.draw(false,0,0,0);assert.equal(group.visible,false);
 flow.dispose();assert.equal(scene.children.length,0);
});
