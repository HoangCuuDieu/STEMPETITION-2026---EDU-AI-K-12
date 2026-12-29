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
test('all 118 atoms preserve original 3D wires in ordered, non-intersecting shell bands',()=>{
 for(const element of elements){
  const atom=buildAtom(element);
  let previousRadius=0,previousPaperRadius=0,spacing=null;
  assert.equal(atom.paperRings.length,element.shells.filter(Boolean).length);
  assert.equal(atom.paperElectrons.length,element.z);
  for(const [i,count] of element.shells.entries()){
   if(!count)continue;
   const rings=atom.rings.filter(r=>r.shell===i);
   const expected=Math.min(count,count>18?4:count>8?3:2);
   assert.equal(rings.length,expected,element.symbol+' shell '+i);
   const shellGap=rings[0].radius-previousRadius;
   assert.ok(shellGap>0,element.symbol+' shell '+i);
   if(previousRadius&&spacing)assert.ok(shellGap>2*spacing,'shell gap must be wider than wire spacing');
   for(const [j,ring] of rings.entries()){
    assert.ok(ring.radius>previousRadius,'rings are physically nested, never superimposed');
    assert.equal(ring.angle,atom.rings[0].angle,'common plane prevents intersections');
    assert.equal(ring.tilt,atom.rings[0].tilt);
    assert.equal(ring.track,j);
    assert.equal(ring.trackCount,expected);
    if(j){
     const delta=ring.radius-previousRadius;
     if(spacing!==null)assert.ok(Math.abs(delta-spacing)<1e-10);
     else spacing=delta;
    }
    previousRadius=ring.radius;
    assert.equal(atom.electrons.filter(e=>e.plane===ring).length,Math.floor((count+j)/expected));
   }
   const flat=atom.paperRings.find(r=>r.shell===i);
   assert.ok(flat.radius>previousPaperRadius);
   assert.equal(flat.count,count);
   previousPaperRadius=flat.radius;
   const electrons=atom.paperElectrons.filter(p=>p.shell===i);
   assert.equal(electrons.length,count);
   for(const [k,p] of electrons.entries()){
    assert.equal(p.radius,flat.radius);
    if(k)assert.ok(Math.abs(p.initial-electrons[k-1].initial-2*Math.PI/count)<1e-10);
   }
  }
 }
 assert.deepEqual(buildAtom(elements[29]).paperRings.map(r=>r.count),[2,8,18,2]);
});
test('viewer switches representations, retains every ring during focus and cleans up animation',async()=>{
 const {mountAtom}=await import('../public/models/periodic/atom.js');
 const original=new Map();
 const define=(key,value)=>{original.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});};
 class Target extends EventTarget{
  constructor(){super();this.dataset={};this.attrs={};this.value='-1';this.classList={add(){},remove(){}};}
  setAttribute(k,v){this.attrs[k]=v;}
  getBoundingClientRect(){return{width:400,height:400};}
 }
 class Path{segments=0;moveTo(){}lineTo(){this.segments++;}}
 let arcs=[],strokes=[],texts=[],draws=0,queued=new Map(),id=0;
 const ctx={createRadialGradient(){return{addColorStop(){}}},beginPath(){},arc(x,y,r){arcs.push({x,y,r});},fill(){},stroke(path){strokes.push(path?.segments??1);},fillRect(){},clearRect(){arcs=[];strokes=[];texts=[];draws=0;},drawImage(){draws++;},fillText(text){texts.push(text);},setTransform(){}};
 const canvas=new Target();canvas.getContext=()=>ctx;
 const doc=new Target();doc.createElement=()=>({getContext:()=>ctx});doc.hidden=false;
 const reduced=new Target();reduced.matches=true;
 const controls={};
 for(const key of ['play','rotate','reset','shell','speed','speedOut','zoom','zoomOut','mode3d','mode2d','stage','tip','legend'])controls[key]=new Target();
 const observer=class{observe(){}disconnect(){}};
 const e=elements[29],model=buildAtom(e);
 try{
  define('document',doc);define('matchMedia',()=>reduced);define('ResizeObserver',observer);define('IntersectionObserver',observer);define('Path2D',Path);define('devicePixelRatio',1);
  define('requestAnimationFrame',fn=>{queued.set(++id,fn);return id;});define('cancelAnimationFrame',id=>queued.delete(id));
  const dispose=mountAtom(canvas,e,controls);
  assert.equal(controls.stage.dataset.mode,'3d');
  assert.equal(strokes.reduce((a,b)=>a+b,0),model.rings.length*100);
  assert.equal(draws, e.A+e.z);
  controls.mode2d.dispatchEvent(new Event('click'));
  assert.equal(controls.stage.dataset.mode,'2d');assert.equal(controls.rotate.hidden,true);
  assert.equal(strokes.length,e.shells.length+1);assert.equal(arcs.length,e.shells.length+1+e.z);assert.deepEqual(texts,['Zn']);
  controls.shell.value='2';controls.shell.dispatchEvent(new Event('change'));
  assert.equal(strokes.length,e.shells.length+1);assert.equal(arcs.length,e.shells.length+1+e.z);
  controls.play.dispatchEvent(new Event('click'));
  assert.equal(queued.size,1);
  const frame=stamp=>{const [key,fn]=queued.entries().next().value;queued.delete(key);fn(stamp);};
  const before=arcs.at(-1);frame(100);frame(130);assert.notDeepEqual(arcs.at(-1),before);
  controls.mode3d.dispatchEvent(new Event('click'));
  assert.equal(strokes.reduce((a,b)=>a+b,0),model.rings.length*100);
  assert.equal(draws,e.A+e.z);
  controls.reset.dispatchEvent(new Event('click'));assert.equal(controls.shell.value,'-1');
  dispose();assert.equal(queued.size,0);
 }finally{for(const [key,descriptor] of original)descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key];}
});
