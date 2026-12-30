import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadPayload,bestSlice,linked,viewFor,isShown,N,offset,period,travel,splitAt} from '../public/models/biology/brain-data.js';
import {regions,groups} from '../public/models/biology/brain-regions.js';

const root=new URL('../public/models/biology/brain-assets/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
const hash=b=>createHash('sha256').update(b).digest('hex');
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>new Response(readFileSync(url));
const signal=new AbortController().signal;
const [raw,scan]=await Promise.all(['brain','mri'].map(key=>loadPayload(key,signal)))
 .finally(()=>{globalThis.fetch=originalFetch;});
const glb=Buffer.from(raw),end=20+glb.readUInt32LE(12);
const model=JSON.parse(glb.toString('utf8',20,end));
const surfaces=model.nodes.filter(n=>n.mesh!==undefined).map(n=>n.extras);

test('GLB and MRI exactly reproduce both original assets after unpacking',()=>{
 assert.equal(hash(glb),'a6c26aed8156b62db604e9de4ddc857cf5e86edf45d4934aae317325468199f2');
 assert.equal(hash(scan),'d47c38563d3d91036af96b41d90be87bcde845a1dc363aa7f84f1c5f06c567ae');
 for(const [key,data] of [['brain',glb],['mri',scan]]){
  assert.equal(hash(data),manifest[key].sha256);
  for(const p of manifest[key].parts)assert.equal(hash(readFileSync(new URL(p.file,root))),p.sha256);
 }
});
test('all 24 structures can be shown, isolated and matched to an MRI slice',()=>{
 assert.equal(surfaces.length,40);
 assert.equal(groups.length,6);
 const ids=groups.flatMap(([,ids])=>ids);
 assert.deepEqual(ids,Array.from({length:24},(_,i)=>i+1));
 assert.equal(offset,N*161);
 for(const k of ids){
  assert.ok(regions[k].every(Boolean));
  const visible=solo=>surfaces.filter(m=>isShown(m.region,m.hemisphere,viewFor(k),k,solo));
  assert.ok(visible(false).some(m=>m.region===k));
  assert.ok(visible(true).some(m=>m.region===k));
  assert.ok(visible(true).every(m=>linked(k,m.region)));
  const x=bestSlice(scan,k);
  assert.ok(x>=-76&&x<=76);
  const start=offset+(80+x)*N;
  assert.ok(scan.subarray(start,start+N).includes(k));
 }
});
test('smooth separation matches the left and right GLB tracks at every keyframe',()=>{
 const clip=model.animations.find(a=>a.name==='Separate_hemispheres');
 function floats(i){
  const a=model.accessors[i],view=model.bufferViews[a.bufferView];
  return new Float32Array(raw,end+8+(view.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
 }
 assert.equal(clip.channels.length,2);
 for(const {target,sampler} of clip.channels){
  const s=clip.samplers[sampler],time=floats(s.input),translation=floats(s.output);
  assert.equal(time.length,85);assert.equal(time.at(-1),period);
  time.forEach((t,i)=>{
   const x=(target.node===1?-1:1)*travel*splitAt(t*Math.PI*2/period);
   assert.ok(Math.abs(x-translation[i*3])<1e-6);
   assert.ok(!translation[i*3+1]&&!translation[i*3+2]);
  });
 }
});
test('aborted navigation never reuses a cached brain',async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(loadPayload('brain',c.signal),{name:'AbortError'});
});
