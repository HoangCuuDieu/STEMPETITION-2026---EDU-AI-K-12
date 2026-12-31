// EduMind Study. Adapted from the supplied Ruot_gia_3D interactive viewer.
// Shared Three.js r174 bundle, with the GLB and absorption paths loaded per view.
import * as T from './liver-assets/three-liver.js';
import {regions as R} from './colon-regions.js';
import {colonLayout} from './colon-ui.js';
import {modes,loadColon,waveAt,viewFor,ids,lessons,duration} from './colon-data.js';
import {finishColon,reflex} from './colon-tissue.js';
const on=(el,x)=>el.setAttribute('aria-pressed',String(x));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function mountColon(container,signal){
const {$,tabs,buttons,highlight}=colonLayout(container);
const model=container.querySelector('#colon-model'),world=$('world'),stage=$('stage');
const controls=container.querySelectorAll('button,input');
controls.forEach(b=>b.disabled=true);
const btn=(id,fn)=>$(id).onclick=fn;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new T.Scene(),models=[],meshes=[],pending=[],loader=new T.GLTFLoader();
let byId={},ticket=0,wanted=0;
function progress(done,total){
 if(!signal.aborted)$('loading').textContent=done===total?'Đang dựng mô hình…':'Đang tải mô hình · '+Math.round(100*done/total)+'%';
}
function release(m){
 for(const value of new Set(Object.values(m.material)))if(value?.isTexture){value.dispose();value.image?.close?.()}
 m.geometry.dispose();m.material.dispose();
}
async function prepare(i){
 const raw=await loadColon(modes[i],signal,(done,total)=>{if(wanted===i)progress(done,total)});
 const body=(await loader.parseAsync(raw,'')).scene.children[0];
 if(signal.aborted){
  body.traverse(m=>{if(m.isMesh)release(m)});
  signal.throwIfAborted();
 }
 body.scale.setScalar(1000);body.visible=false;
 body.traverse(m=>{
  if(!m.isMesh)return;
  m.model=i;m.k=m.userData.region;m.originalMap=m.material.map;
  finishColon(m,i);m.base=m.material.color.clone();
  m.geometry.computeBoundingBox();m.visible=false;meshes.push(m);
 });
 scene.add(body);models[i]=body;
}
const tracks=JSON.parse(new TextDecoder().decode(await loadColon('paths',signal)));
await prepare(0);
signal.throwIfAborted();
const renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'high-performance'})
const cam=new T.PerspectiveCamera(32,1,.8,2500),orbit=new T.OrbitControls(cam,$('world'))
const ctx=renderer.getContext(),debug=ctx.getExtension('WEBGL_debug_renderer_info')
const soft=debug&&/swiftshader|llvmpipe|software/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL))
orbit.enableDamping=!soft&&!reduced;orbit.dampingFactor=.135;orbit.autoRotateSpeed=1.55;orbit.minDistance=18;orbit.maxDistance=1500;orbit.zoomSpeed=.86
scene.add(cam,new T.HemisphereLight(0xfff1ea,0xe4e6f3,1.04))
function sun(x,y,z,color,power){const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);cam.add(light)}
sun(-4,5,4,0xffeee8,1.59);sun(4,2,1,0xf0f6ff,.6);sun(2,4,-4,0xffe7db,1.88);sun(-2,-3,3,0xffece9,.24)
let mode=0,step=-1,elapsed=0,loading=false,active=0,isolated=false,map=false,labels=true,dirty=true,playing=!reduced,clock=0,last=0,dist0=400,fade=0,pins=[],moving=false
const mobile=matchMedia('(max-width:840px)')
const title=id=>R[id][0]
let closeUp=false;
let frame=0,disposed=false,visible=true,transition=null,width=1,height=1,speed=1;
function invalidate(){
 dirty=true;
 if(!frame&&visible&&!document.hidden&&!signal.aborted&&!disposed)frame=requestAnimationFrame(tick);
}
function spin(x){orbit.autoRotate=x;on($('spin'),x);invalidate()}
const filters=[...$('filters').children];
const stepButtons=lessons.map((lesson,i)=>{
 const b=document.createElement('button'),num=document.createElement('b');
 num.textContent=i+1;b.append(num,document.createTextNode(lesson[1]));
 b.onclick=()=>begin(i);$('steps').append(b);return b;
});
function begin(i,play=true){return change(lessons[i][0],0,i,play)}
function hasMotion(){return !active||mode===0||mode===2||mode===4||mode===5}
const flowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,
 vertexShader:`attribute vec3 tint;varying vec3 c;attribute float diameter;void main(){c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=diameter;}`,
 fragmentShader:`varying vec3 c;void main(){float t=distance(gl_PointCoord,vec2(.5))*2.;float a=(1.-smoothstep(.25,1.,t))*.98;gl_FragColor=vec4(mix(c,vec3(1.),(1.-smoothstep(.0,.54,t))*.94),a);}`})
const data=new T.BufferGeometry(),spots=new T.Points(data,flowMat)
spots.renderOrder=10;spots.frustumCulled=false;scene.add(spots)
const xyz=new T.BufferAttribute(new Float32Array(900),3),rgb=new T.BufferAttribute(new Float32Array(900),3),diam=new T.BufferAttribute(new Float32Array(300),1)
data.setAttribute('position',xyz);data.setAttribute('tint',rgb);data.setAttribute('diameter',diam)
const yellow=[1,.62,.1],sky=[.04,.76,1],green=[.37,1,.28]
const intake=[[115,56,14],[81,43,-18],[50,30,-34],[26,29,-46.5],[11.5,29,-45],[2.8,29,-37],[-9,29,-23],[-28,23,-12],[-43,11,-16],[-57,33,-23],[-54,64,-22],[-47,92,-21]]
const ramp=(a,b,t)=>{const f=clamp((t-a)/(b-a),0,1);return f*f*(3-2*f)}
let cycle=0;
function animateTissue(){
 const seconds=step>=0?elapsed:clock;
 cycle=seconds/(step>=0?duration:10);
 const text=seconds.toFixed(1).replace('.',',')+' / '+(step>=0?duration:10)+' s';
 if($('time').textContent!==text)$('time').textContent=text;
 $('seek').value=seconds;
 if(mode===0||mode===2||mode===4||mode===5){
  const u=2*Math.PI*cycle;
  const weights=mode===0?waveAt(cycle,step):mode===4?reflex(cycle):[Math.cos(u),Math.sin(u)];
  for(const m of models[mode].children)if(m.morphTargetInfluences)m.morphTargetInfluences=weights;
 }
 if(step===5){
  const hint=cycle<.28?'Trực tràng nhận phân và căng ra':cycle<.46?'Cơ thắt trong giãn theo phản xạ':cycle<.83?'Cơ thắt ngoài giãn · Phân đi qua ống hậu môn':cycle<1?'Cơ thắt trở về trạng thái nghỉ':'Đã hết 6 bước · Nhấn phát để xem lại';
  if($('hint').textContent!==hint)$('hint').textContent=hint;
 }
}
function drawFlow(){
 let n=0
 // Only the guided whole-organ transit is explicitly projected through tissue.
 flowMat.depthTest=mode!==0;
 function add(p,c,size=8){
  if(size<.3)return;
  xyz.setXYZ(n,...p);rgb.setXYZ(n,...c);diam.setX(n,size*renderer.getPixelRatio()*(mobile.matches?.84:1));n++
 }
 function pt(path,t,dx=0,dy=0,dz=0){
  const q=clamp(t,0,.99999)*(path.length-1),i=Math.floor(q),f=q-i
  const prev=path[Math.max(0,i-1)],next=path[i+1],end=path[Math.min(i+2,path.length-1)];
  return path[i].map((p,j)=>{
   const a=prev[j],b=next[j],c=end[j];
   return p+.5*f*(b-a+f*(2*a-5*p+4*b-c+f*(3*(p-b)+c-a)))+[dx,dy,dz][j];
  })
 }
 const f=cycle
 if(!active&&!isolated){
 if(mode===1)for(let j=0;j<28;j++){
  const t=(f*2+j/28)%1
  add(pt(intake,t,Math.sin(j*42)*3.4,Math.sin(j*7.6)*3,Math.sin(j*3)*2),yellow,8*ramp(0,.045,t)*(1-ramp(.92,1,t)))
 }
 if(mode===0&&(step===1||step===4)){
 for(let j=0;j<54;j++){
  const x=step===1?.045+f*.145+.017*Math.sin(10*Math.PI*f+j*.02):.31+f*.651
  const u=x+(j/54-.5)*.05
  add(pt(tracks.main,u,Math.sin(j*3.71)*6,Math.sin(j*1.17)*6,Math.cos(3*j)*4),yellow,11)
 }}
 if(mode===3)for(let j=0;j<42;j++){
  const x=[-69,0,69][j%3],d=j%2?1:-1
  const a=(j*.618+f*2)%1,off=4*Math.cos(j*5)
  const path=step===3?[[x+d*13,83,-2],[x+d*15,71,2],[x+d*21,55,2],[x+d*22,47,2]]:[[x,81,0],[x,51,1],[x+d*6,24,1],[x+d*18,8+off*5,5.6],[x+d*31,8+off*5,5.6],[x+d*34,-49,5.6],[x+d*34,-88,5.6]]
  add(pt(path,a,off*.58,off,0),step===3?green:sky,7*ramp(0,.06,a)*(1-ramp(.91,1,a)))
 }
 if(mode===4&&f<.84)for(let j=0;j<63;j++){
  const a=2.4*j,r=Math.sqrt(j/63)
  const y=82-66*ramp(0,.32,f)-133*ramp(.5,.81,f)+Math.sin(j*1.61)*16
  add([Math.sin(a)*r*(5+19*ramp(-34,7,y)),y,Math.cos(a)*r*8],yellow,8*ramp(0,.035,f)*(1-ramp(.75,.83,f)))
 }
 }
 data.setDrawRange(0,n);xyz.needsUpdate=rgb.needsUpdate=diam.needsUpdate=true
}
function updateMaterials(){
 byId={}
 models.forEach((body,i)=>body.visible=i===mode)
 for(const m of meshes){
  const k=m.k,s=m.material
  m.visible=m.model===mode&&(!isolated||active===k)
  if(m.model===mode)byId[k]=m
  if(!m.visible)continue
  const previousMap=s.map,transparent=s.transparent;
  s.map=map?null:m.originalMap;s.color.copy(m.base);s.emissive.set(0)
  if(map)s.color.set('#'+R[k][4])
  let opacity=1
  if(k===28&&!active)opacity=.65;
  if(step===1||step===4)opacity=k===13?.35:.84;
  if(!isolated&&active&&k!==active)opacity=mode===0?.36:.15
  if(k===active){s.emissive.set('#542013');s.color.multiplyScalar(1.15)}
  if(!isolated&&!active&&step<0)opacity*=1-fade*.93
  s.opacity=opacity;s.transparent=opacity<.998;s.depthWrite=!s.transparent
  if(previousMap!==s.map||transparent!==s.transparent)s.needsUpdate=true
 }
 invalidate()
}

const details=[
 ['Nhu động ruột già','Theo dõi sóng co trên khung đại tràng. Chọn Quá trình để xem sáu bước từ tiếp nhận dịch ruột đến đại tiện.'],
 ['Manh tràng và ruột thừa','Hạt vàng đi từ hồi tràng qua van vào manh tràng. Lỗ ruột thừa nằm riêng, thấp hơn van hồi–manh tràng.'],
 ['Thành đại tràng','Quan sát các lớp từ thanh mạc đến niêm mạc. Chọn Cắt ngang để tìm ba vị trí lớp cơ dọc dày lên.'],
 ['Niêm mạc đại tràng','Các hốc tuyến lõm vào niêm mạc. Hạt xanh lam minh họa sự hấp thu nước và điện giải. Chọn từng tế bào để tìm hiểu chức năng.'],
 ['Trực tràng và ống hậu môn','Quan sát bóng trực tràng căng lên, sau đó hai cơ thắt lần lượt giãn. Hạt vàng biểu thị hướng di chuyển của chất chứa.'],
 ['Lát cắt ngang đại tràng','Ba dải cơ dọc phân bố quanh thành ruột. Nếp bán nguyệt nhô vào một phần lòng ruột.']
];
function paint(){
 updateMaterials();highlight(active);
 $('list').classList.toggle('colored',map);
 $('solo').textContent=isolated?'Xem tổng thể':'Xem riêng';
 on($('solo'),isolated);on($('labels'),labels);on($('map'),map);
 $('detail').hidden=mode===0||isolated||step>=0;
 on($('detail'),closeUp);$('detail').textContent=closeUp?'Toàn cảnh':'Cận cảnh';
 const link=({1:1,2:1,11:1,9:4,10:4,12:2,21:3})[active];
 $('micro').hidden=link===undefined;
 $('micro').textContent=link===mode?'Về toàn bộ':['','Mở manh tràng','Xem thành ruột','Xem niêm mạc','Xem cơ thắt'][link];
 $('micro').onclick=()=>change(link===mode?0:link);
 $('filters').hidden=(mode!==2&&mode!==5)||isolated;
 filters.forEach((b,i)=>on(b,mode===(i?5:2)));
 $('steps').hidden=step<0;
 stepButtons.forEach((b,i)=>on(b,step===i));
 $('cycle').hidden=!hasMotion();$('seek').max=step>=0?duration:10;
 $('phase').textContent=step>=0?'Bước '+(step+1)+'/6':'Chu kỳ';
 $('opacity').hidden=step>=0||isolated||!!active;
 $('play').hidden=$('tempo').hidden=!hasMotion();
 $('gap').value=Math.round(100*fade);$('pct').textContent=$('gap').value+'%';
 $('title').textContent=step>=0?lessons[step][1]:details[mode][0];
 $('explain').textContent=step>=0?lessons[step][2]:details[mode][1];
 $('hint').textContent=step>=0?lessons[step][3]:active?active+'. '+title(active)+' · '+R[active][1]:'Kéo để xoay 360° · Cuộn hoặc chụm để zoom';
 tabs.forEach((b,i)=>on(b,i===(step>=0?5:mode===5?2:mode)));
 makePins();
}
function named(){return width>=890&&height>=390}
function dist(){
 const aspect=cam.aspect;
 if(isolated&&active){
  const size=byId[active].geometry.boundingBox.getSize(new T.Vector3()).length()*1000;
  return Math.max(45,size*1.97/Math.min(aspect,1));
 }
 if(closeUp)return [0,229,147,234,211,153][mode]/Math.min(1,aspect);
 const span=[290,254,285,243,147,129][mode];
 return Math.max([638,480,416,423,436,264][mode],span*1.9/(aspect*(labels&&named()?.70:.94)));
}
function limits(){orbit.minDistance=dist0/2.25;orbit.maxDistance=dist0/.65}
function reset(immediate=false){
 spin(false);
 const damping=orbit.enableDamping;
 orbit.enableDamping=false;orbit.update(0);orbit.enableDamping=damping;
 const to=new T.Vector3(mode===1?9:mode===2?8:0,mode===0?-19:0,mode===3?-7:0);
 let eye=[[.03,.04,1],[-.08,.10,1],[.83,.33,1],[.06,.3,1],[.14,.07,1],[1,.07,.13]][mode];
 if(isolated&&active)byId[active].geometry.boundingBox.getCenter(to).multiplyScalar(1000);
 if(closeUp){
  to.set(...[null,[-14,7,-18],[71,0,-25],[0,9,2],[0,-55,0],[2,0,-19]][mode]);
  eye=[null,[.12,.05,1],[.48,.18,1],[.04,.14,1],[.05,.04,1],[1,.04,.08]][mode];
 }
 const from=cam.position.clone().sub(orbit.target);
 const startDistance=from.length(),dir=new T.Vector3(...eye).normalize();
 dist0=dist();orbit.minDistance=1;orbit.maxDistance=2600;
 const rotation=new T.Quaternion().setFromUnitVectors(from.normalize(),dir);
 transition={time:0,from,start:orbit.target.clone(),startDistance,to,rotation};
 if(immediate||reduced)stepCamera(1);
 invalidate();
}
function stepCamera(dt){
 const a=transition;
 a.time+=dt;
 const u=clamp(a.time/.54,0,1),t=u*u*(3-2*u);
 orbit.target.lerpVectors(a.start,a.to,t);
 cam.position.copy(a.from).applyQuaternion(new T.Quaternion().slerp(a.rotation,t))
  .multiplyScalar(a.startDistance+(dist0-a.startDistance)*t).add(orbit.target);
 cam.lookAt(orbit.target);
 if(u===1){transition=null;limits();orbit.update(0)}
 cameraDirty=true;dirty=true;
}
function resize(){
 const zoom=dist0/cam.position.distanceTo(orbit.target);
 width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
 cam.aspect=width/height;cam.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,soft?1:1.75,Math.sqrt(2100000/(width*height))));
 renderer.setSize(width,height,false);
 dist0=dist();
 if(!transition){
  limits();cam.position.sub(orbit.target).setLength(dist0/clamp(zoom,.65,2.25)).add(orbit.target);orbit.update(0);
 }
 cameraDirty=true;invalidate();
}

function cancelRequest(){
 ticket++;wanted=mode;loading=false;
 stage.setAttribute('aria-busy','false');$('loading').hidden=true;
}
async function change(v,k=0,lesson=-1,play=playing){
 const current=++ticket;wanted=v;
 if(!models[v]){
  loading=true;stage.setAttribute('aria-busy','true');
  $('loading').textContent='Đang tải '+details[v][0].toLowerCase()+'…';$('loading').hidden=false;
  try{
   pending[v]??=prepare(v).finally(()=>{pending[v]=null});
   await pending[v];
  }catch(e){
   if(!signal.aborted&&current===ticket){
    loading=false;setPlay(false);stage.setAttribute('aria-busy','false');
    $('loading').textContent='Chưa tải được mô hình. Chọn lại chế độ để thử lại.';
   }
   return;
  }
 }
 if(current!==ticket||disposed||signal.aborted)return;
 const switched=mode!==v;
 cancelRequest();closeUp=false;mode=wanted=v;active=k;isolated=false;fade=0;
 step=lesson;elapsed=0;last=0;
 paint();reset(switched);setPlay(play);
 if(switched&&!reduced&&world.animate)world.animate([{opacity:.35},{opacity:1}],{duration:270,easing:'ease-out'});
}
function choose(k){
 if(active===k){clear();return}
 const v=viewFor(k,mode);
 if(v!==mode||step>=0||isolated){change(v,k);return}
 cancelRequest();active=k;spin(false);paint();
}
function clear(){cancelRequest();active=0;isolated=false;closeUp=false;paint();reset()}
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
btn('clear',clear);
btn('match',()=>change(mode,active));
btn('detail',()=>{cancelRequest();closeUp=!closeUp;active=0;fade=0;paint();reset()});
btn('solo',()=>{cancelRequest();closeUp=false;isolated=!isolated;paint();reset()});
tabs.forEach((b,i)=>b.onclick=()=>i===5?begin(0):change(i));
filters.forEach((b,i)=>b.onclick=()=>change(i?5:2,active===14?0:active));
btn('map',()=>{map=!map;paint()});
btn('labels',()=>{labels=!labels;on($('labels'),labels);resize()});
btn('spin',()=>spin(!orbit.autoRotate));
btn('reset',()=>{clock=0;change(mode,0,step)});
btn('full',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await model.requestFullscreen()}
 catch{$('full').title='Trình duyệt không cho phép toàn màn hình'}
});
if(!document.fullscreenEnabled)$('full').hidden=true;
function setPlay(p){
 playing=p;on($('play'),p);$('play').textContent=p?'Ⅱ Tạm dừng':'▶ Phát';invalidate();
}
function togglePlay(){
 if(loading){cancelRequest();setPlay(false);return}
 if(!playing&&step===5&&elapsed>=duration){begin(0);return}
 setPlay(!playing);
}
btn('play',togglePlay);
$('seek').oninput=()=>{
 cancelRequest();setPlay(false);
 if(step>=0)elapsed=Number($('seek').value);else clock=Number($('seek').value);
};
$('gap').oninput=()=>{
 fade=Number($('gap').value)/100;$('pct').textContent=$('gap').value+'%';
 updateMaterials();cameraDirty=true;
};
$('speed').oninput=()=>{speed=Number($('speed').value);$('rate').textContent=speed+'×'};
function zoomTo(z){
 transition=null;limits();spin(false);
 cam.position.sub(orbit.target).setLength(dist0/clamp(z,.65,2.25)).add(orbit.target);orbit.update(0);invalidate();
}
$('zoom').oninput=()=>zoomTo(Number($('zoom').value));
const ray=new T.Raycaster(),screen=new T.Vector2(),projected=new T.Vector3()
const coords=[null,[-111,-85,29],[-76,-124,10],[-124,7,13],[-100,93,14],[-28,74,56],[92,120,-2],[119,9,10],[47,-89,44],[-10,-134,5],[0,-163,-1],[-49,-56,32],[-109,-30,25],[4,47,58],[-60,35,37],[-9,36,-18],[-12,-28,-23],[-99,-16,55],[-30,15,51],[-7,34,38],[21,11,40],[50,7,34],[75,-2,-31],[-70,-48,-11],[-23,-15,3],[22,-2,3],[34,-43,3],[47,78,0],[0,54,1],[12,-55,1],[-24,-80,4]]
const anchors=new Map();
const lines=$('lines'),ns='http://www.w3.org/2000/svg'
let cameraDirty=true
function makePins(){
 cameraDirty=true
 $('pins').querySelectorAll('button').forEach(b=>b.remove());lines.replaceChildren();pins=[]
 const group=ids[mode];
 const shown=isolated?[]:active?[active]:step>=0?lessons[step][4]:group;
 for(const k of shown){
  const m=byId[k];if(!m?.visible)continue
  let p=new T.Vector3(),q=new T.Vector3(),best=Infinity,index=0,attr=m.geometry.attributes.position
  let anchor=coords[k]
  if(mode===1)anchor=({1:[-86,-12,9],2:[45,-89,15],11:[75,50,-10]}[k]||anchor)
  if(mode===4)anchor=({9:[-43,29,6],10:[4,-95,2]}[k]||anchor)
  if(mode===5)anchor=({17:[6.22,36.86,34.02],18:[6.22,14.54,44.60],19:[6.22,-26.62,42.59],20:[6.22,23.26,-32.36],21:[6.22,-15,-33],22:[6.22,31.39,-5.61]}[k]||anchor)
  const key=mode*100+k;
  if(anchors.has(key)){
   index=anchors.get(key);p.fromBufferAttribute(attr,index);
  }else{
  let ref=new T.Vector3(...anchor)
  for(let i=0;i<attr.count;i++){
   q.fromBufferAttribute(attr,i).multiplyScalar(1000)
   const d=q.distanceToSquared(ref);if(d<best){best=d;p.copy(q);index=i}
  }
  p.multiplyScalar(.001);anchors.set(key,index);
  }
  const b=document.createElement('button'),line=document.createElementNS(ns,'path'),dot=document.createElementNS(ns,'circle')
  b.className='model-pin'+(active?' active':'');b.title=title(k);b.setAttribute('aria-label',title(k));b.onclick=()=>choose(k)
  dot.setAttribute('r',3.4);line.setAttribute('fill','none')
  lines.append(line,dot);$('pins').append(b)
  pins.push({p,m,k,b,line,dot,index})
 }
}
function drawLabels(inertia){
 const w=width,h=height,mini=!named()
 $('pins').classList.toggle('named',!mini);
 $('pins').hidden=!labels||closeUp||orbit.autoRotate||moving||isolated||!!transition||inertia
 if($('pins').hidden)return
 const sides=[[],[]],occupied=[]
 for(const pin of pins){
  const {p,k,m,b,line,dot}=pin
  if(m.morphTargetInfluences)m.getVertexPosition(pin.index,p);
  projected.copy(p).applyMatrix4(m.matrixWorld).project(cam)
  let x=(projected.x+1)*w/2,y=(1-projected.y)*h/2
  let hide=(m.material.opacity<.018)||x<12||x>w-12||y<14||y>h-14||projected.z>1||mini&&occupied.some(([a,c])=>Math.hypot(a-x,c-y)<30)
  if(cameraDirty&&!active&&step<0&&fade<.4){
    ray.setFromCamera(screen.set(projected.x,projected.y),cam)
    const first=ray.intersectObjects(meshes.filter(o=>o.visible&&o.material.opacity>.55),false)[0]
    const depth=cam.position.distanceTo(p.clone().applyMatrix4(m.matrixWorld))
    pin.occluded=first&&first.object!==m&&first.distance<depth-3
  }
  if(!active&&step<0&&fade<.4&&pin.occluded)hide=true
  b.hidden=hide;line.style.display=dot.style.display=hide||mini?'none':''
  if(hide)continue
  occupied.push([x,y])
  let text=mini?String(k):title(k);if(b.textContent!==text){b.textContent=text;if(!mini)pin.width=b.offsetWidth}
  if(mini){b.style.left=x+'px';b.style.top=y+'px';b.style.transform='translate(-50%,-50%)';continue}
  b.style.transform='translateY(-50%)';pin.x=x;pin.y=y
  sides[x<w*.5?0:1].push(pin)
 }
 cameraDirty=false
 sides.forEach((side,i)=>{
  side.sort((a,b)=>a.y-b.y)
  const interval=Math.min(47,(h-54)/Math.max(1,side.length-1))
  let prev=16-interval
  for(let j=0;j<side.length;j++){
   const {x,y,b,line,dot}=side[j]
   const yy=Math.min(h-18-(side.length-1-j)*interval,Math.max(prev+interval, .55*y+.45*(j+1)*h/(side.length+1)))
   prev=yy
   const width=side[j].width||b.offsetWidth,xx=i?w-18-width:18,edge=i?xx:xx+width
   b.style.top=yy+'px';b.style.left=xx+'px'
   line.setAttribute('d','M'+edge+' '+yy+' L'+(edge+(i?-11:11))+' '+yy+' L'+x+' '+y)
   dot.setAttribute('cx',x);dot.setAttribute('cy',y)
  }
 })
}

let down;
world.onpointerdown=e=>{down=e.isPrimary?[e.clientX,e.clientY]:null};
world.onpointercancel=()=>{down=null};
world.onpointerup=e=>{
 const start=down;down=null;
 if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5||e.button!==0)return;
 const r=world.getBoundingClientRect();
 ray.setFromCamera(screen.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
 const hits=ray.intersectObjects(meshes.filter(m=>m.visible),false);
 const hit=hits.find(h=>h.object.material.opacity>.5)||hits[0];
 if(hit)choose(hit.object.k);
};
orbit.addEventListener('start',()=>{transition=null;limits();spin(false);moving=true;invalidate()});
orbit.addEventListener('end',()=>{moving=false;invalidate()});
orbit.addEventListener('change',()=>{cameraDirty=true;invalidate()});
world.onkeydown=e=>{
 if(![' ','Escape','0','+','=','-','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 if(e.key===' '&&hasMotion())togglePlay();
 else if(e.key==='Escape')clear();
 else if(e.key==='0')change(mode);
 else if(['+','=','-'].includes(e.key))zoomTo(Number($('zoom').value)*(e.key==='-'?.92:1.09));
 else{
  transition=null;limits();spin(false);
  const s=new T.Spherical().setFromVector3(cam.position.clone().sub(orbit.target));
  s.theta+=e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0;
  s.phi+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0;
  cam.position.setFromSpherical(s.makeSafe()).add(orbit.target);orbit.update(0);invalidate();
 }
};

function tick(t){
 frame=0;if(!visible||disposed||signal.aborted||document.hidden)return;
 const dt=last?clamp((t-last)/1000,0,.25):0;last=t;
 const animate=playing&&hasMotion()&&!loading;
 if(animate){
  if(step<0)clock=(clock+dt*speed)%10;
  else{
   elapsed=Math.min(duration,elapsed+dt*speed);
   if(elapsed>=duration){
    if(step===5)setPlay(false);
    else begin(step+1);
   }
  }
 }
 let inertia=false;
 if(transition)stepCamera(dt);else inertia=orbit.update(dt*speed);
 if(dirty||animate||inertia){
  animateTissue();
  drawFlow();renderer.render(scene,cam);
  drawLabels(inertia);
  const zoom=clamp(dist0/cam.position.distanceTo(orbit.target),.65,2.25);
  const percent=Math.round(100*zoom)+'%';
  if($('zoomval').textContent!==percent){$('zoom').value=zoom;$('zoomval').textContent=percent}
  dirty=inertia;
 }
 if(animate||transition||inertia||orbit.autoRotate){
  if(!frame)frame=requestAnimationFrame(tick);
 }else last=0;
}
function visibility(){last=0;cancelAnimationFrame(frame);frame=0;invalidate()}
const ro=new ResizeObserver(resize);ro.observe(stage);
const io=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;visibility()});io.observe(stage);
document.addEventListener('visibilitychange',visibility,{signal});
world.addEventListener('webglcontextlost',()=>{$('loading').hidden=false;$('loading').textContent='WebGL bị gián đoạn. Hãy chọn lại Ruột già.'},{signal});
controls.forEach(b=>b.disabled=false);
cam.position.set(0,0,400);resize();paint();reset(true);setPlay(playing);
$('loading').hidden=true;
return {dispose(){
 disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();orbit.dispose();

  meshes.forEach(release);
 data.dispose();flowMat.dispose();renderer.dispose();container.replaceChildren();
}};
}
