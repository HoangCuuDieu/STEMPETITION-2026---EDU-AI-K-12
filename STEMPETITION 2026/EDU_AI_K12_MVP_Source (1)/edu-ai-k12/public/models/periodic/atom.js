// Real 3D coordinates projected onto Canvas 2D; no external CDN or WebGL dependency.
// A schematic shell model, not a quantum-mechanical trajectory or scale model.
const TAU=Math.PI*2;
const ORBIT_ANGLE=-Math.PI/8, ORBIT_TILT=Math.PI*.28;
const ringCountFor=count=>Math.min(count,count>18?4:count>8?3:2);
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
// Neutral ground-state electron configurations use noble-gas shorthand.
// Expand the core, validate every subshell and derive principal-shell populations.
const SUP='⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUBSHELLS='spdf';
const CORE_CONFIG=Object.freeze({
 He:'1s²',Ne:'[He] 2s² 2p⁶',Ar:'[Ne] 3s² 3p⁶',
 Kr:'[Ar] 3d¹⁰ 4s² 4p⁶',Xe:'[Kr] 4d¹⁰ 5s² 5p⁶',
 Rn:'[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶'
});
export const SUBSHELL_COLORS=Object.freeze({s:'#e7bf43',p:'#52b79b',d:'#578ce4',f:'#a785db'});
export const ORBIT_STYLE=Object.freeze({color:'#6f8896',width:1.1});
export function expandConfiguration(config){
 let rest=String(config).replace(/\s*\([^)]*\)\s*$/u,'').trim();
 let subs=[];
 const core=rest.match(/^\[([A-Z][a-z]?)\]/);
 if(core){
  if(!Object.hasOwn(CORE_CONFIG,core[1]))throw new Error('Unknown noble-gas core: '+core[1]);
  subs=expandConfiguration(CORE_CONFIG[core[1]]);
  rest=rest.slice(core[0].length).trim();
 }
 while(rest){
  const token=rest.match(/^([1-7])([spdf])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)(?=\s|[1-7][spdf]|$)/u);
  if(!token)throw new Error('Invalid configuration: '+config);
  const n=Number(token[1]),type=token[2],l=SUBSHELLS.indexOf(type),count=Number(token[3].replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/gu,x=>String(SUP.indexOf(x))));
  if(n<=l||count<1||count>2*(2*l+1)||subs.some(x=>x.n===n&&x.type===type))throw new Error('Invalid subshell: '+token[0]);
  subs.push({n,type,count});rest=rest.slice(token[0].length).trim();
 }
 return subs.sort((a,b)=>a.n-b.n||SUBSHELLS.indexOf(a.type)-SUBSHELLS.indexOf(b.type));
}
export function electronStructure(element){
 const subshells=expandConfiguration(element.configuration);
 const shells=Array.from({length:Math.max(...subshells.map(x=>x.n))},(_,i)=>subshells.filter(x=>x.n===i+1).reduce((a,x)=>a+x.count,0));
 if(shells.reduce((a,b)=>a+b,0)!==element.z||shells.length!==element.shells.length||shells.some((n,i)=>n!==element.shells[i]||n>2*(i+1)**2))throw new Error('Configuration/shell mismatch: '+element.symbol);
 return {subshells,shells};
}
// Preserve the original number of wires. Each occupied subshell gets a track;
// the two existing wires for an s²-only shell each carry one s electron.
function trackDistribution(subshells,count){
 const tracks=subshells.map(x=>({...x}));
 while(tracks.length<count){
  const largest=tracks.reduce((best,x,i)=>x.count>tracks[best].count?i:best,0),part=tracks[largest];
  if(part.count<2)throw new Error('Cannot distribute occupied subshells');
  const amount=Math.floor(part.count/2);
  tracks.splice(largest,1,{...part,count:amount},{...part,count:part.count-amount});
 }
 if(tracks.length!==count)throw new Error('Insufficient tracks for subshells');
 return tracks;
}
export function buildAtom(element){
 const {z,A}=element;
 const {subshells,shells}=electronStructure(element);
 if(!Number.isInteger(z)||z<1||z>118||!Number.isInteger(A)||A<z||
    shells.reduce((a,b)=>a+b,0)!==z)throw new Error('Invalid atom data: '+element.symbol);
 const core=[];
 if(A===1)core.push({x:0,y:0,z:0,type:'p'});
 else if(A===4&&z===2)core.push(
   {x:.25,y:.3,z:.31,type:'p'},{x:-.25,y:-.3,z:.31,type:'n'},
   {x:-.25,y:.3,z:-.31,type:'n'},{x:.25,y:-.3,z:-.31,type:'p'});
 else{
   // Close-packed illustrative nucleus. Distribute proton and neutron types evenly.
   const points=[];
   for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++)for(let k=-6;k<=6;k++){
     if((x+y+k)%2===0)points.push({x,y,z:k,r:x*x+y*y+k*k});
   }
   points.sort((a,b)=>a.r-b.r||a.z-b.z||a.y-b.y||a.x-b.x);
   const p=points.slice(0,A), center=p.reduce((a,b)=>[a[0]+b.x,a[1]+b.y,a[2]+b.z],[0,0,0]).map(v=>v/A);
   const extent=Math.max(1,...p.map(v=>Math.hypot(v.x-center[0],v.y-center[1],v.z-center[2])));
   const coreR=.54+.52*Math.cbrt(A/294);
   p.forEach((v,i)=>core.push({x:(v.x-center[0])*coreR/extent,y:(v.y-center[1])*coreR/extent,z:(v.z-center[2])*coreR/extent,type:Math.floor((i+1)*z/A)>Math.floor(i*z/A)?'p':'n'}));
 }
 // Rotate the packed nucleus away from the lattice axes for a rounder default view.
 if(A>4){
   const cy=Math.cos(.49),sy=Math.sin(.49),cx=Math.cos(.36),sx=Math.sin(.36),cz=Math.cos(.29),sz=Math.sin(.29);
   for(const v of core){
     const x=v.x*cy+v.z*sy,z=-v.x*sy+v.z*cy,y=v.y*cx-z*sx;
     v.z=v.y*sx+z*cx;v.x=x*cz-y*sz;v.y=x*sz+y*cz;
   }
 }
 const particleRadius=A<=4?.34:(.54+.52*Math.cbrt(A/294))*.84/Math.cbrt(A);
 const rings=[], electrons=[], paperRings=[], paperElectrons=[];
 const last=shells.length;
 // All original wires remain. Arrange them as nested, near face-on orbital bands
 // with a wider physical gap between shells than between wires of a shell.
 // A common 3D plane means the rings cannot cross each other when the atom is rotated.
 const occupied=shells.filter(Boolean).length;
 const totalTracks=shells.reduce((sum,count)=>sum+ringCountFor(count),0);
 const groupGap=2.6;
 const slots=Math.max(1,totalTracks-occupied+(occupied-1)*groupGap);
 const firstRadius=last===1?2.4:1.72;
 const finalRadius=last===1?(totalTracks===1?2.4:3.25):5.0;
 let slot=0;
 shells.forEach((count,idx)=>{
   if(!count)return;
   const paperRadius=last===1?.78:.31+idx*.69/(last-1);
   paperRings.push({shell:idx,radius:paperRadius,count});
   for(let k=0;k<count;k++)paperElectrons.push({shell:idx,radius:paperRadius,initial:k*TAU/count-Math.PI/2,direction:1});
   const ringCount=ringCountFor(count),distribution=trackDistribution(subshells.filter(x=>x.n===idx+1),ringCount);
   for(let j=0;j<ringCount;j++){
     const radius=firstRadius+(finalRadius-firstRadius)*slot/slots;
     const {type,count:assigned}=distribution[j];
     const plane={shell:idx,radius,angle:ORBIT_ANGLE,tilt:ORBIT_TILT,track:j,trackCount:ringCount,subshell:type,electronCount:assigned};
     rings.push(plane);
     for(let k=0;k<assigned;k++)electrons.push({plane,shell:idx,subshell:type,initial:k*TAU/assigned+idx*.4+j*TAU/(assigned*ringCount),direction:1});
     slot+=j===ringCount-1?groupGap:1;
   }
 });
 if(core.length!==A||electrons.length!==z||core.filter(p=>p.type==='p').length!==z)throw new Error('Particle count mismatch');
 return {core,particleRadius,rings,electrons,paperRings,paperElectrons,subshells,maxRadius:Math.max(...rings.map(p=>p.radius))};
}
function orbit(plane,theta){
 const a=Math.cos(theta)*plane.radius,b=Math.sin(theta)*plane.radius;
 const c=Math.cos(plane.angle),s=Math.sin(plane.angle),ct=Math.cos(plane.tilt),st=Math.sin(plane.tilt);
 return{x:c*a-s*ct*b,y:s*a+c*ct*b,z:st*b};
}
function sprite(color){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d'),r=45,x=48,y=48;
 const grad=ctx.createRadialGradient(31,27,1,52,53,49);
 grad.addColorStop(0,'#fff');grad.addColorStop(.38,color);grad.addColorStop(.76,color);grad.addColorStop(1,'#142236');
 ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 const shine=ctx.createRadialGradient(32,28,0,32,28,15);shine.addColorStop(0,'#ffffffdd');shine.addColorStop(1,'#ffffff00');ctx.fillStyle=shine;ctx.fillRect(15,11,35,35);
 return canvas;
}
export function mountAtom(canvas,element,controls,initialMode='3d'){
 const ctx=canvas.getContext('2d'),model=buildAtom(element);
 if(!ctx){canvas.replaceWith(document.createTextNode('Trình duyệt không hỗ trợ Canvas 2D.'));return()=>{};}
 const sprites={p:sprite('#e42f4b'),n:sprite('#2fafd0'),e:sprite('#e7bf43')};
 for(const [type,color] of Object.entries(SUBSHELL_COLORS))sprites['e'+type]=sprite(color);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let yaw=.05,pitch=-.04,phase=0,zoom=1,speed=1,playing=!reduced.matches,visible=true,disposed=false,w=0,h=0,raf=0,last=null,dirty=true,cache=null;
 let selectedShell=-1,colorSubshells=false,mode=initialMode==='2d'?'2d':'3d';
 const cleanup=[],pointers=new Map();
 const on=(target,event,fn,opts)=>{target.addEventListener(event,fn,opts);cleanup.push(()=>target.removeEventListener(event,fn,opts));};
 function project(){
   const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
   const scale=Math.min(w,h)*.425/model.maxRadius*zoom;
   return {scale,point(v){const x=v.x*cy+v.z*sy,z1=-v.x*sy+v.z*cy,y=v.y*cx-z1*sx,z=v.y*sx+z1*cx,p=26/(26-z);return{x:w/2+x*scale*p,y:h/2-y*scale*p,z,p};}};
 }
 function rebuild(){
   const camera=project(),tracks=[];
   for(const ring of model.rings){
     const rear=new Path2D(),front=new Path2D();
     let a=camera.point(orbit(ring,0)),previousPath=null;
     for(let i=1;i<=100;i++){const b=camera.point(orbit(ring,TAU*i/100)),path=a.z+b.z>=0?front:rear;if(path!==previousPath)path.moveTo(a.x,a.y);path.lineTo(b.x,b.y);previousPath=path;a=b;}
     tracks.push({ring,rear,front});
   }
   const core=model.core.map(n=>{const p=camera.point(n);return {...p,type:n.type,r:Math.max(1.3,camera.scale*model.particleRadius*p.p)};}).sort((a,b)=>a.z-b.z);
   cache={camera,tracks,core};dirty=false;
 }
 function ball(v){const r=v.r*96/90;ctx.drawImage(sprites[v.type],v.x-r,v.y-r,2*r,2*r);}
 // The flat rendering uses a circle for each occupied principal electron shell.
 // It shares the animation clock and selection with the 3D renderer.
 function renderPaper(){
   const cx=w/2,cy=h/2,scale=Math.min(w,h)*.385*zoom;
   const coreR=scale*(model.paperRings.length===1?.27:.225);
   function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,TAU);}
   ctx.clearRect(0,0,w,h);
   for(const ring of model.paperRings){
     const active=selectedShell===-1||selectedShell===ring.shell;
     circle(cx,cy,ring.radius*scale);ctx.strokeStyle=active?'#7c8888':'#b8c3c3';ctx.lineWidth=active?1.4:1.05;ctx.stroke();
   }
   circle(cx,cy,coreR);ctx.fillStyle='#ffc9ce';ctx.fill();ctx.strokeStyle='#58484b';ctx.lineWidth=1.6;ctx.stroke();
   ctx.font=`700 ${Math.max(13,Math.min(42,coreR*.82))}px Georgia, serif`;
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#302a2b';ctx.fillText(element.symbol,cx,cy);
   for(const electron of model.paperElectrons){
     const ring=model.paperRings[electron.shell],r=electron.radius*scale;
     const theta=electron.initial+phase*electron.direction/(1+electron.shell*.24);
     const active=selectedShell===-1||selectedShell===electron.shell;
     const size=Math.max(1.2,Math.min(6,scale*.045,r*Math.sin(Math.PI/Math.max(2,ring.count))*.67));
     circle(cx+Math.cos(theta)*r,cy+Math.sin(theta)*r,size);
     ctx.fillStyle=active?'#768584':'#b1bdbd';ctx.fill();
   }
 }
 function render(){
   if(disposed||!w||!h)return;
   if(mode==='2d'){renderPaper();return;}
   if(dirty||!cache)rebuild();
   const {camera,tracks,core}=cache;
   const dotScale=Math.max(.066,.132-element.z*.00055);
   const e=model.electrons.map(v=>{const p=camera.point(orbit(v.plane,v.initial+phase*v.direction/(1+v.shell*.24)));return{...p,type:colorSubshells?'e'+v.subshell:'e',dim:selectedShell!==-1&&v.shell!==selectedShell,r:Math.max(1.7,Math.min(6.3,camera.scale*dotScale*p.p))};}).sort((a,b)=>a.z-b.z);
   ctx.clearRect(0,0,w,h);
   const drawTracks=side=>{
     // Identical stroke and opacity on every wire, including the rear half.
     // Keeping depth-specific drawing order preserves nucleus occlusion.
     ctx.globalAlpha=1;ctx.strokeStyle=ORBIT_STYLE.color;ctx.lineWidth=ORBIT_STYLE.width;
     ctx.lineCap='round';ctx.lineJoin='round';
     for(const {rear,front} of tracks)ctx.stroke(side==='rear'?rear:front);
   };
   const drawElectron=v=>{ctx.globalAlpha=v.dim?.38:1;ball(v);ctx.globalAlpha=1;};
   drawTracks('rear');
   for(const v of e)if(v.z<0)drawElectron(v);
   for(const v of core)ball(v);
   drawTracks('front');
   for(const v of e)if(v.z>=0)drawElectron(v);
 }
 const active=()=>playing&&visible&&!document.hidden&&!disposed;
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;}
 function tick(t){raf=0;if(!active()){last=null;return;}if(last!==null)phase=(phase+Math.min(.045,(t-last)/1000)*speed*.99)% (TAU*1000);last=t;render();raf=requestAnimationFrame(tick);}
 function schedule(){if(!raf&&active()){last=null;raf=requestAnimationFrame(tick);}}
 function change(){dirty=true;render();schedule();}
 function setMode(next){
   mode=next==='2d'?'2d':'3d';
   controls.stage.dataset.mode=mode;
   controls.mode3d.setAttribute('aria-pressed',String(mode==='3d'));
   controls.mode2d.setAttribute('aria-pressed',String(mode==='2d'));
   controls.rotate.hidden=mode==='2d';
   controls.tip.textContent=mode==='3d'?'Kéo để xoay · Cuộn hoặc chụm để thu phóng':'Electron chuyển động trên mặt giấy · Cuộn hoặc chụm để thu phóng';
   controls.legend.dataset.mode=mode;
   if(controls.colorLabel)controls.colorLabel.hidden=mode==='2d';
   if(controls.subshellLegend)controls.subshellLegend.hidden=mode==='2d'||!colorSubshells;
   const description=element.name+': '+element.z+' proton, '+(element.A-element.z)+' neutron, '+element.z+' electron.';
   canvas.setAttribute('aria-label',description+(mode==='3d'?' Mô hình 3D, dùng phím mũi tên để xoay.':' Sơ đồ 2D, '+model.paperRings.length+' lớp electron.'));
   controls.onModeChange?.(mode);change();
 }
 function setZoom(v){zoom=clamp(v,.55,1.75);controls.zoom.value=String(Math.round(zoom*100));controls.zoomOut.textContent=Math.round(zoom*100)+'%';change();}
 function setSpeed(v){speed=clamp(v,.25,2.5);controls.speed.value=String(speed);controls.speedOut.textContent=speed+'×';}
 function setPlaying(v){playing=v;controls.play.textContent=v?'❚❚ Tạm dừng':'▶ Phát';controls.play.setAttribute('aria-pressed',String(v));v?schedule():stop();render();}
 function resize(){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;w=rect.width;h=rect.height;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);change();}
 on(controls.play,'click',()=>setPlaying(!playing));
 on(controls.rotate,'click',()=>{if(mode==='3d'){yaw+=Math.PI/6;pitch-=.12;change();}});
 on(controls.mode3d,'click',()=>setMode('3d'));
 on(controls.mode2d,'click',()=>setMode('2d'));
 on(controls.reset,'click',()=>{yaw=.05;pitch=-.04;phase=0;selectedShell=-1;controls.shell.value='-1';controls.onShellChange?.(-1);setSpeed(1);setZoom(1);});
 on(controls.shell,'change',()=>{selectedShell=Number(controls.shell.value);controls.onShellChange?.(selectedShell);change();});
 if(controls.colorToggle)on(controls.colorToggle,'change',()=>{colorSubshells=controls.colorToggle.checked;controls.legend.dataset.subshellColors=String(colorSubshells);if(controls.subshellLegend)controls.subshellLegend.hidden=mode==='2d'||!colorSubshells;render();});
 on(controls.zoom,'input',()=>setZoom(Number(controls.zoom.value)/100));
 on(controls.speed,'input',()=>setSpeed(Number(controls.speed.value)));
 on(canvas,'pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');});
 on(canvas,'pointermove',e=>{const old=pointers.get(e.pointerId);if(!old)return;const next={x:e.clientX,y:e.clientY};if(pointers.size===2){const other=[...pointers].find(([id])=>id!==e.pointerId)[1];const before=Math.hypot(old.x-other.x,old.y-other.y);if(before>4)setZoom(zoom*Math.hypot(next.x-other.x,next.y-other.y)/before);}else if(pointers.size===1&&mode==='3d'){yaw+=(next.x-old.x)*.012;pitch+=(next.y-old.y)*.012;change();}pointers.set(e.pointerId,next);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(canvas,event,e=>{pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('dragging');});
 on(canvas,'wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0015));},{passive:false});
 on(canvas,'keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();if(e.key==='+')setZoom(zoom+.1);else if(e.key==='-')setZoom(zoom-.1);else if(mode==='3d'){yaw+=e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0;pitch+=e.key==='ArrowDown'?.15:e.key==='ArrowUp'?-.15:0;change();}}});
 const ro=new ResizeObserver(resize);ro.observe(canvas);
 const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible){render();schedule();}else stop();},{threshold:.01});io.observe(canvas);
 on(document,'visibilitychange',()=>{if(document.hidden)stop();else schedule();});
 on(reduced,'change',e=>{if(e.matches)setPlaying(false);});
 setMode(mode);setPlaying(playing);resize();
 return()=>{disposed=true;stop();ro.disconnect();io.disconnect();cleanup.forEach(fn=>fn());};
}
