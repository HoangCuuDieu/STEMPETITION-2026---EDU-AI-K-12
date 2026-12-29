import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAtom, electronStructure, expandConfiguration, ORBIT_STYLE} from '../public/models/periodic/atom.js';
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
    assert.equal(atom.electrons.filter(e=>e.plane===ring).length,ring.electronCount);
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
 let arcs=[],strokes=[],styles=[],texts=[],draws=0,queued=new Map(),id=0;
 const ctx={createRadialGradient(){return{addColorStop(){}}},beginPath(){},arc(x,y,r){arcs.push({x,y,r});},fill(){},stroke(path){strokes.push(path?.segments??1);styles.push([this.strokeStyle,this.lineWidth,this.globalAlpha]);},fillRect(){},clearRect(){arcs=[];strokes=[];styles=[];texts=[];draws=0;},drawImage(){draws++;},fillText(text){texts.push(text);},setTransform(){}};
 const canvas=new Target();canvas.getContext=()=>ctx;
 const doc=new Target();doc.createElement=()=>({getContext:()=>ctx});doc.hidden=false;
 const reduced=new Target();reduced.matches=true;
 const controls={};
 for(const key of ['play','rotate','reset','shell','speed','speedOut','zoom','zoomOut','mode3d','mode2d','stage','tip','legend','colorLabel','colorToggle','subshellLegend'])controls[key]=new Target();
 const observer=class{observe(){}disconnect(){}};
 const e=elements[29],model=buildAtom(e);
 try{
  define('document',doc);define('matchMedia',()=>reduced);define('ResizeObserver',observer);define('IntersectionObserver',observer);define('Path2D',Path);define('devicePixelRatio',1);
  define('requestAnimationFrame',fn=>{queued.set(++id,fn);return id;});define('cancelAnimationFrame',id=>queued.delete(id));
  const dispose=mountAtom(canvas,e,controls);
  assert.equal(controls.stage.dataset.mode,'3d');
  assert.equal(strokes.reduce((a,b)=>a+b,0),model.rings.length*100);
  assert.equal(draws, e.A+e.z);
  const uniform=()=>{assert.equal(styles.length,model.rings.length*2);assert.ok(styles.every(s=>s[0]===ORBIT_STYLE.color&&s[1]===ORBIT_STYLE.width&&s[2]===1));};
  uniform();
  controls.shell.value='2';controls.shell.dispatchEvent(new Event('change'));uniform();
  controls.colorToggle.checked=true;controls.colorToggle.dispatchEvent(new Event('change'));uniform();
  assert.equal(controls.subshellLegend.hidden,false);
  controls.rotate.dispatchEvent(new Event('click'));uniform();
  controls.mode2d.dispatchEvent(new Event('click'));
  assert.equal(controls.stage.dataset.mode,'2d');assert.equal(controls.rotate.hidden,true);assert.equal(controls.colorLabel.hidden,true);assert.equal(controls.subshellLegend.hidden,true);
  assert.equal(strokes.length,e.shells.length+1);assert.equal(arcs.length,e.shells.length+1+e.z);assert.deepEqual(texts,['Zn']);
  controls.shell.value='2';controls.shell.dispatchEvent(new Event('change'));
  assert.equal(strokes.length,e.shells.length+1);assert.equal(arcs.length,e.shells.length+1+e.z);
  controls.play.dispatchEvent(new Event('click'));
  assert.equal(queued.size,1);
  const frame=stamp=>{const [key,fn]=queued.entries().next().value;queued.delete(key);fn(stamp);};
  const before=arcs.at(-1);frame(100);frame(130);assert.notDeepEqual(arcs.at(-1),before);
  controls.mode3d.dispatchEvent(new Event('click'));
  assert.equal(strokes.reduce((a,b)=>a+b,0),model.rings.length*100);
  assert.equal(draws,e.A+e.z);uniform();assert.equal(controls.colorLabel.hidden,false);
  controls.reset.dispatchEvent(new Event('click'));assert.equal(controls.shell.value,'-1');
  dispose();assert.equal(queued.size,0);
 }finally{for(const [key,descriptor] of original)descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key];}
});

// Independently checked reference: NIST SP 966 (2024), with the PubChem/LANL
// alternative predicted configurations preserved for Ds and Rg.
// https://www.nist.gov/system/files/documents/2024/06/25/NIST_periodictable_June24_iupac.pdf
// https://pubchem.ncbi.nlm.nih.gov/element/110
// https://pubchem.ncbi.nlm.nih.gov/element/111
const referenceConfigurations=["1s¹","1s²","[He]2s¹","[He]2s²","[He]2s²2p¹","[He]2s²2p²","[He]2s²2p³","[He]2s²2p⁴","[He]2s²2p⁵","[He]2s²2p⁶","[Ne]3s¹","[Ne]3s²","[Ne]3s²3p¹","[Ne]3s²3p²","[Ne]3s²3p³","[Ne]3s²3p⁴","[Ne]3s²3p⁵","[Ne]3s²3p⁶","[Ar]4s¹","[Ar]4s²","[Ar]3d¹4s²","[Ar]3d²4s²","[Ar]3d³4s²","[Ar]3d⁵4s¹","[Ar]3d⁵4s²","[Ar]3d⁶4s²","[Ar]3d⁷4s²","[Ar]3d⁸4s²","[Ar]3d¹⁰4s¹","[Ar]3d¹⁰4s²","[Ar]3d¹⁰4s²4p¹","[Ar]3d¹⁰4s²4p²","[Ar]3d¹⁰4s²4p³","[Ar]3d¹⁰4s²4p⁴","[Ar]3d¹⁰4s²4p⁵","[Ar]3d¹⁰4s²4p⁶","[Kr]5s¹","[Kr]5s²","[Kr]4d¹5s²","[Kr]4d²5s²","[Kr]4d⁴5s¹","[Kr]4d⁵5s¹","[Kr]4d⁵5s²","[Kr]4d⁷5s¹","[Kr]4d⁸5s¹","[Kr]4d¹⁰","[Kr]4d¹⁰5s¹","[Kr]4d¹⁰5s²","[Kr]4d¹⁰5s²5p¹","[Kr]4d¹⁰5s²5p²","[Kr]4d¹⁰5s²5p³","[Kr]4d¹⁰5s²5p⁴","[Kr]4d¹⁰5s²5p⁵","[Kr]4d¹⁰5s²5p⁶","[Xe]6s¹","[Xe]6s²","[Xe]5d¹6s²","[Xe]4f¹5d¹6s²","[Xe]4f³6s²","[Xe]4f⁴6s²","[Xe]4f⁵6s²","[Xe]4f⁶6s²","[Xe]4f⁷6s²","[Xe]4f⁷5d¹6s²","[Xe]4f⁹6s²","[Xe]4f¹⁰6s²","[Xe]4f¹¹6s²","[Xe]4f¹²6s²","[Xe]4f¹³6s²","[Xe]4f¹⁴6s²","[Xe]4f¹⁴5d¹6s²","[Xe]4f¹⁴5d²6s²","[Xe]4f¹⁴5d³6s²","[Xe]4f¹⁴5d⁴6s²","[Xe]4f¹⁴5d⁵6s²","[Xe]4f¹⁴5d⁶6s²","[Xe]4f¹⁴5d⁷6s²","[Xe]4f¹⁴5d⁹6s¹","[Xe]4f¹⁴5d¹⁰6s¹","[Xe]4f¹⁴5d¹⁰6s²","[Xe]4f¹⁴5d¹⁰6s²6p¹","[Xe]4f¹⁴5d¹⁰6s²6p²","[Xe]4f¹⁴5d¹⁰6s²6p³","[Xe]4f¹⁴5d¹⁰6s²6p⁴","[Xe]4f¹⁴5d¹⁰6s²6p⁵","[Xe]4f¹⁴5d¹⁰6s²6p⁶","[Rn]7s¹","[Rn]7s²","[Rn]6d¹7s²","[Rn]6d²7s²","[Rn]5f²6d¹7s²","[Rn]5f³6d¹7s²","[Rn]5f⁴6d¹7s²","[Rn]5f⁶7s²","[Rn]5f⁷7s²","[Rn]5f⁷6d¹7s²","[Rn]5f⁹7s²","[Rn]5f¹⁰7s²","[Rn]5f¹¹7s²","[Rn]5f¹²7s²","[Rn]5f¹³7s²","[Rn]5f¹⁴7s²","[Rn]5f¹⁴7s²7p¹","[Rn]5f¹⁴6d²7s²","[Rn]5f¹⁴6d³7s²","[Rn]5f¹⁴6d⁴7s²","[Rn]5f¹⁴6d⁵7s²","[Rn]5f¹⁴6d⁶7s²","[Rn]5f¹⁴6d⁷7s²","[Rn]7s² 5f¹⁴ 6d⁸ (dự đoán)","[Rn]7s² 5f¹⁴ 6d⁹ (dự đoán)","[Rn]5f¹⁴6d¹⁰7s²","[Rn]5f¹⁴6d¹⁰7s²7p¹","[Rn]5f¹⁴6d¹⁰7s²7p²","[Rn]5f¹⁴6d¹⁰7s²7p³","[Rn]5f¹⁴6d¹⁰7s²7p⁴","[Rn]5f¹⁴6d¹⁰7s²7p⁵","[Rn]5f¹⁴6d¹⁰7s²7p⁶"];
const representativeMasses=[1,4,7,9,11,12,14,16,19,20,23,24,27,28,31,32,35,40,39,40,45,48,51,52,55,56,59,58,63,64,69,74,75,80,79,84,85,88,89,90,93,98,98,102,103,106,107,114,115,120,121,130,127,132,133,138,139,140,141,142,145,152,153,158,159,164,165,166,169,174,175,180,181,184,187,192,193,195,197,202,205,208,209,209,210,222,223,226,227,232,231,238,237,244,243,247,247,251,252,257,258,259,266,267,268,269,270,269,278,281,282,285,286,289,290,293,294,294];
test('all 118 ground-state configurations match checked reference and chosen isotope mass',()=>{
 assert.equal(referenceConfigurations.length,118);
 for(const [i,e] of elements.entries()){
  assert.deepEqual(expandConfiguration(e.configuration),expandConfiguration(referenceConfigurations[i]),e.symbol);
  assert.equal(e.A,representativeMasses[i],e.symbol);
  const structure=electronStructure(e),atom=buildAtom(e);
  assert.deepEqual(structure.shells,e.shells,e.symbol);
  for(const sub of structure.subshells){
   const wires=atom.rings.filter(r=>r.shell===sub.n-1&&r.subshell===sub.type);
   assert.equal(wires.reduce((sum,r)=>sum+r.electronCount,0),sub.count,e.symbol+' '+sub.n+sub.type);
   assert.equal(atom.electrons.filter(p=>p.shell===sub.n-1&&p.subshell===sub.type).length,sub.count,e.symbol);
  }
 }
 assert.deepEqual(electronStructure(elements[64]).shells,[2,8,18,27,8,2]);
 assert.throws(()=>expandConfiguration('1s³'));
 assert.throws(()=>expandConfiguration('2p⁷'));
 assert.throws(()=>expandConfiguration('[He] 1s¹'));
 assert.throws(()=>electronStructure({...elements[29],shells:[2,8,17,3]}));
});
