import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BufferAttribute,BufferGeometry} from '../public/models/biology/liver-assets/three-liver.js';
import {regions,groups} from '../public/models/biology/colon-regions.js';
import {prepareContraction,reflex,fitWall} from '../public/models/biology/colon-tissue.js';
import {loadColon,modes,waveAt,viewFor,ids,lessons} from '../public/models/biology/colon-data.js';

const root=new URL('../public/models/biology/colon-assets/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
const hash=data=>createHash('sha256').update(new Uint8Array(data)).digest('hex');
const original=globalThis.fetch;
const signal=new AbortController().signal;
globalThis.fetch=async url=>new Response(readFileSync(url));
const raw=await Promise.all([...modes,'paths'].map(key=>loadColon(key,signal))).finally(()=>{globalThis.fetch=original});
const source=[
 "1bb05fd048c1ef30a6ef1ea4495566f65925259e5a324c1ee10cee5ed3f000c8",
 "0a63798497524dbeffd6774478f5bfb94fb5d450384659b2e8a525c601005d08",
 "e2c41372bcd7123e97b2a9205ac6ea5861061cd1c952940b967ea4e7792b9334",
 "3f6fc3974d37d1f38c048f408f033dde94de231b856301aaf23c801a6c022956",
 "5109e3f5f09c78d780a85c01e8b3049043740011edac20da31f9a4af96777e7f",
 "254321c33aa12aba4c2f63f76e2b632a7d00dfeefec084c5bfbde3ff21d99d31",
 "a8409e677033d74197cc933c965c710dd90eb76092accb2ee1cd16640a296060"
];
const models=raw.slice(0,6).map(data=>{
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
test('six deployed GLBs and the transit path round-trip without data loss',()=>{
 [...modes,'paths'].forEach((key,i)=>{
  assert.equal(hash(raw[i]),source[i]);
  for(const p of manifest[key].parts)assert.equal(hash(readFileSync(new URL(p.file,root))),p.sha256);
 });
});

test('all 30 selectable structures and all six lessons map to valid meshes',()=>{
 assert.deepEqual(groups.flatMap(([,group])=>group),Array.from({length:30},(_,i)=>i+1));
 assert.deepEqual(models.map(model=>model.ids),ids);
 for(let id=1;id<=30;id++){
  assert.equal(regions[id].length,5);
  assert.ok(regions[id].every(Boolean));
  for(let i=0;i<6;i++)assert.ok(models[viewFor(id,i)].ids.includes(id));
 }
 assert.equal(viewFor(14,0),2);
 assert.equal(viewFor(14,5),2);
 assert.deepEqual(lessons.map(l=>l[0]),[1,0,3,3,0,4]);
 for(const [mode,,,,pins] of lessons)assert.ok(pins.every(k=>ids[mode].includes(k)));
});
test('the whole-colon wave preserves all 201 samples of the supplied ten-second loop',()=>{
 const {g,floats}=models[0],clip=g.animations[0];
 assert.equal(clip.name,'Peristalsis');
 assert.ok(clip.channels.length>=8);
 for(const ch of clip.channels){
  const {input,output}=clip.samplers[ch.sampler],times=floats(input),weights=floats(output);
  assert.equal(times.length,201);assert.equal(times.at(-1),10);
  assert.equal(g.meshes[g.nodes[ch.target.node].mesh].primitives[0].targets.length,4);
  times.forEach((t,i)=>waveAt(t/10).forEach((v,j)=>assert.ok(Math.abs(weights[4*i+j]-v)<1e-6)));
 }
});
test('flow follows the colon from cecum to rectum',()=>{
 const {main}=JSON.parse(new TextDecoder().decode(raw[6]));
 assert.ok(main.every(p=>p.length===3&&p.every(Number.isFinite)));
 assert.ok(main[0][0]<-70 && main[0][1]<0);
 assert.ok(main.some(([x,y])=>x>70&&y>0));
 assert.ok(main.at(-1)[1]<-100 && Math.abs(main.at(-1)[0])<30);
});
test('rectal filling precedes internal and then external sphincter relaxation',()=>{
 assert.deepEqual(reflex(0),[0,0,0]);assert.deepEqual(reflex(1),[0,0,0]);
 assert.deepEqual(reflex(.28),[1,0,0]);
 assert.deepEqual(reflex(.45),[1,1,0]);
 assert.deepEqual(reflex(.82),[0,1,1]);
});
for(const mode of [2,4,5])test(modes[mode]+' contractions preserve the axis, source geometry and finite bounds',()=>{
 const {ids,pos}=models[mode];
 for(const id of ids){
  const g=new BufferGeometry().setAttribute('position',pos(id));
  if(mode===2)fitWall(g,id);
  prepareContraction(g,id,mode);
  assert.ok(g.morphTargetsRelative);
  assert.ok(g.boundingSphere.radius>0 && Number.isFinite(g.boundingSphere.radius));
  const axis=mode===4?1:0,fields=g.morphAttributes.position;
  assert.equal(fields.length,mode===4?3:2);
  for(const field of fields){
   assert.equal(field.count,g.attributes.position.count);
   assert.ok(field.array.every((v,i)=>Number.isFinite(v)&&(i%3!==axis||v===0)));
  }
  g.dispose();
 }
 assert.equal(hash(raw[mode]),source[mode]);
});
test('an aborted navigation cannot re-open the cached model',async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(loadColon('whole',c.signal),{name:'AbortError'});
});

test('ileum and appendix start at the two exact cecal rims without stray edges',()=>{
 const {pos}=models[1],pouch=pos(1);
 const point=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)];
 const surface=new Set(Array.from({length:pouch.count},(_,i)=>point(pouch,i).join(',')));
 for(const [branch,opening] of [[11,15],[2,16]]){
  const tube=pos(branch),rim=pos(opening);
  for(let j=0;j<80;j++){
   assert.deepEqual(point(tube,j),point(rim,j));
   assert.ok(surface.has(point(tube,j).join(',')));
  }
  for(let j=0;j<tube.count;j+=81){
   const a=point(tube,j),b=point(tube,j+80);
   assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-7));
  }
 }
});
test('exposed longitudinal strips stay within the peeled window throughout contraction',()=>{
 const {pos}=models[2];
 const bounds=id=>{
  const p=pos(id);
  let lo=Infinity,hi=-Infinity;
  for(let j=0;j<p.count;j++){lo=Math.min(lo,p.getX(j));hi=Math.max(hi,p.getX(j))}
  return [lo,hi];
 };
 const [start,end]=bounds(18);
 assert.ok(start>bounds(14)[1] && start-bounds(14)[1]<.0001);
 assert.ok(start>bounds(17)[1] && end<bounds(19)[1]);
 // The contraction test above also verifies zero motion along the longitudinal axis.
});
test('capillary loops remain in front of the cut stroma and beneath the crypt mouths',()=>{
 const {pos}=models[3],v=pos(26),bed=pos(23);
 for(let j=0;j<v.count;j++){
  assert.ok(v.getZ(j)>-.00155);
  assert.ok(v.getY(j)<.0395);
 }
 const occupied=new Set();
 for(let j=0;j<bed.count;j++){
  if(bed.getZ(j)<-.020)occupied.add([Math.floor(bed.getX(j)*100),Math.floor(bed.getY(j)*100)].join(','));
 }
 for(let x=-10;x<10;x++)for(let y=-9;y<4;y++)assert.ok(occupied.has([x,y].join(',')));
});
