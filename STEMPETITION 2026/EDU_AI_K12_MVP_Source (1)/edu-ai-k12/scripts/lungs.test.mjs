import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadLungs,breathAt,positionAt,pinVisible,LUNG_PINS,MODES} from '../public/models/biology/lung-viewer.js';
const root=new URL('../public/models/biology/lung-assets/',import.meta.url);
const m=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
const previousFetch=globalThis.fetch;
globalThis.fetch=async url=>new Response(readFileSync(url));
const asset=await loadLungs(new AbortController().signal).finally(()=>{globalThis.fetch=previousFetch;});
test('original respiratory mesh, textures, animation and packed files',async()=>{
 assert.equal(m.sourceSHA256,'3795eb58124b69262a5bafdfa955d83f83caa3126a838d904cdc121ef5893ca4');
 for(const p of m.parts){
  const b=readFileSync(new URL(p.file,root));assert.equal(b.length,p.bytes);
  assert.equal(createHash('sha256').update(b).digest('hex'),p.sha256);
 }
 assert.equal(asset.meshes.reduce((s,a)=>s+a.vertices,0),71191);
 assert.equal(asset.meshes.reduce((s,a)=>s+a.index.length/3,0),115252);
 assert.equal(asset.meshes.filter(x=>x.morph).length,6);
 for(const mesh of asset.meshes){
  assert.equal(mesh.pos.length,mesh.vertices*3);
  assert.ok(mesh.index.every(i=>i<mesh.vertices));
  assert.equal(mesh.uv.length,mesh.vertices*2);
  if(mesh.morph)assert.equal(mesh.rise.length,mesh.pos.length);
 }
 for(const image of asset.images)assert.equal(await image.slice(8,12).text(),'WEBP');
 const ac=new AbortController();ac.abort();await assert.rejects(loadLungs(ac.signal),{name:'AbortError'});
});
test('5 second breathing loop, smooth turns at 0, 2 and 5 seconds',()=>{
 const {keys}=asset;assert.equal(keys.length,121);
 for(let i=0;i<=120;i++)assert.ok(Math.abs(breathAt(keys,i/24)-keys[i])<1e-6);
 assert.equal(breathAt(keys,0),0);assert.equal(breathAt(keys,2),1);assert.equal(breathAt(keys,5),0);
 let last=0;
 for(let i=0;i<=5000;i++){
  const x=breathAt(keys,i/1000);
  assert.ok(x>=0&&x<=1);assert.ok(i<=2000?x>=last:x<=last);last=x;
 }
 for(const t of [0,2,5])for(const h of [-.0001,.0001])assert.ok(Math.abs(breathAt(keys,t+h)-breathAt(keys,t))<1e-7);
});
test('six anatomical markers follow morph targets in the three original modes',()=>{
 assert.deepEqual(MODES,['Bề mặt','Xuyên thấu','Phế quản']);
 assert.equal(LUNG_PINS.length,6);
 const points=LUNG_PINS.map(p=>[0,1].map(w=>positionAt(asset.meshes[p.mesh],p.vertex,w)));
 for(const pair of points)assert.ok(pair.flat().every(Number.isFinite));
 assert.ok(points[0][1][1]<points[0][0][1]-.3);
 assert.deepEqual(points[1][0],points[1][1]);
 assert.ok(points[2][1][0]<points[2][0][0]&&points[4][1][0]>points[4][0][0]);
 assert.deepEqual(MODES.map((_,i)=>LUNG_PINS.filter((_,j)=>pinVisible(j,i)).length),[4,6,4]);
});
