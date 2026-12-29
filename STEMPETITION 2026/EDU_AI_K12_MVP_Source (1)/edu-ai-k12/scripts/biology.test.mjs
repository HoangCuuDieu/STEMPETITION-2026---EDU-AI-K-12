import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAnatomy,modelIds,simulations,samplePath} from '../public/models/biology/anatomy.js';
const {organs,sources}=JSON.parse(readFileSync(new URL('../public/models/biology/organs.json',import.meta.url)));
test('all 15 organs with seven complete report sections and mapped references',()=>{
 assert.equal(organs.length,15);assert.equal(Object.keys(sources).length,33);
 assert.deepEqual(organs.map(o=>o.id),modelIds);
 for(const o of organs){assert.equal(o.sections.length,7);assert.ok(o.sections.every(s=>s.title&&s.text.length>70));assert.ok(o.sources.length&&o.sources.every(i=>sources[i]?.url.startsWith('https://')));assert.ok(simulations[o.id]?.[1]);}
});
test('each organ has a distinct complete finite 3D mesh and anatomical landmarks',()=>{
 const signatures=new Set();
 for(const id of modelIds){
  const m=createAnatomy(id);assert.ok(m.meshes.length>=8);assert.ok(m.pins.length>=5);assert.ok(m.flows.length);
  const sig=m.meshes.map(x=>[x.geo.p.length,x.geo.idx.length,x.color]).join(';');assert.ok(!signatures.has(sig));signatures.add(sig);
  for(const p of m.pins){assert.ok(p.name&&p.description);assert.equal(p.xyz.length,3);assert.ok(p.xyz.every(Number.isFinite));}
  for(const x of m.meshes){const {p,n,idx}=x.geo;assert.equal(p.length,n.length);assert.ok(p.every(Number.isFinite)&&n.every(Number.isFinite));assert.ok(idx.every(i=>i<p.length/3));assert.equal(idx.length%3,0);}
  for(const f of m.flows){assert.ok(f.points.length>=2);for(let j=0;j<=20;j++)assert.ok(samplePath(f.points,j/20).every(Number.isFinite));}
 }
 assert.equal(signatures.size,15);
});
