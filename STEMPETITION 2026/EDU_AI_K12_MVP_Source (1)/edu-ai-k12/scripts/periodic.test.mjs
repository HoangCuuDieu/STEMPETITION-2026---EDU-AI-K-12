import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAtom} from '../public/models/periodic/atom.js';
const base=new URL('../public/models/periodic/',import.meta.url);
const read=path=>JSON.parse(readFileSync(new URL(path,base),'utf8'));
const elements=read('periodicElements.json'),colors=read('elementColors.json'),imageIndex=read('elementImageIndex.json');
test('all 118 unique atomic numbers, valid table positions and fields',()=>{
 assert.equal(elements.length,118);
 const positions=new Set();
 for(const [i,e] of elements.entries()){
  assert.equal(e.z,i+1);assert.equal(e.id,'element-'+String(i+1).padStart(3,'0'));
  assert.ok(e.row>=1&&e.row<=9&&e.col>=1&&e.col<=18);
  const key=e.row+','+e.col;assert.ok(!positions.has(key));positions.add(key);
  assert.ok(colors[e.category]);
  for(const k of ['name','symbol','atomicWeight','discovery','configuration','state','nature','properties','uses','isotopes'])assert.ok(e[k],e.symbol+': '+k);
 }
});
test('each atom has exact actual atom-specific counts; shell configurations sum to Z',()=>{
 for(const e of elements){
  const atom=buildAtom(e);
  assert.equal(atom.core.filter(n=>n.type==='p').length,e.z,e.symbol);
  assert.equal(atom.core.filter(n=>n.type==='n').length,e.A-e.z,e.symbol);
  assert.equal(atom.electrons.length,e.z,e.symbol);
  for(const [i,n] of e.shells.entries())assert.equal(atom.electrons.filter(e=>e.shell===i).length,n);
 }
 assert.deepEqual(elements[1].shells,[2]);assert.equal(elements[1].A,4);
 assert.deepEqual(elements[25].shells,[2,8,14,2]);
 assert.deepEqual(elements[45].shells,[2,8,18,18]);
 assert.deepEqual(elements[117].shells,[2,8,18,32,32,18,8]);
});
test('every handbook image reference resolves to a non-empty embedded WebP',()=>{
 const files=new Map();
 for(const e of elements)for(const p of e.photos)if(p.key){
  const file=imageIndex[p.key];assert.ok(file);
  if(!files.has(file))files.set(file,read('elementImages/'+file));
  const data=files.get(file)[p.key];assert.ok(data.startsWith('data:image/webp;base64,'));
  const image=Buffer.from(data.split(',')[1],'base64');
  assert.equal(image.subarray(0,4).toString(),'RIFF');assert.equal(image.subarray(8,12).toString(),'WEBP');
  assert.ok(p.caption);
 }
});
