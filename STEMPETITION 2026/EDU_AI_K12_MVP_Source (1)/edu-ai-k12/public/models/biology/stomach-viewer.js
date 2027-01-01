// EduMind Study. Adapted from the supplied Da_day_3D interactive viewer.
// Shared Three.js r174 bundle, with the GLB and lumen boundaries loaded per view.
import * as T from './stomach-assets/three.js';
import {regions as R} from './stomach-regions.js';
import {stomachLayout} from './stomach-ui.js';
import {modes,loadStomach,waveAt,viewFor,ids,lessons,duration,lessonAt} from './stomach-data.js';
import {finishStomach} from './stomach-tissue.js';
import {gastricContents} from './stomach-meal.js';
const on=(el,x)=>el.setAttribute('aria-pressed',String(x));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function mountStomach(container,signal){
const {$,tabs,buttons,highlight}=stomachLayout(container);
const model=container.querySelector('#stomach-model'),world=$('world'),stage=$('stage');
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
 const raw=await loadStomach(modes[i],signal,(done,total)=>{if(wanted===i)progress(done,total)});
 const body=(await loader.parseAsync(raw,'')).scene.children[0];
 if(signal.aborted){
  body.traverse(m=>{if(m.isMesh)release(m)});
  signal.throwIfAborted();
 }
 body.scale.setScalar(1000);body.visible=false;
 body.traverse(m=>{
  if(!m.isMesh)return;
  m.model=i;m.k=m.userData.region;m.originalMap=m.material.map;
  finishStomach(m,i);m.base=m.material.color.clone();
  m.geometry.computeBoundingBox();m.visible=false;meshes.push(m);
 });
 scene.add(body);models[i]=body;
}
const tracks=JSON.parse(new TextDecoder().decode(await loadStomach('bounds',signal)));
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
const stepButtons=lessons.map(([time,label],i)=>{
 const b=document.createElement('button'),num=document.createElement('b');
 num.textContent=i+1;b.append(num,document.createTextNode(label));
 b.onclick=()=>{cancelRequest();elapsed=time;syncLesson();setPlay(true)};
 $('steps').append(b);return b;
});
function syncLesson(){
 const target=lessonAt(elapsed);
 if(step!==target){
  step=target;lessonText();
 }
}
function lessonText(){
 stepButtons.forEach((b,i)=>on(b,step===i));
 $('phase').textContent='Bước '+(step+1)+'/5';
 $('title').textContent=lessons[step][1];$('explain').textContent=lessons[step][2];
}
function hasMotion(){return mode<2||(mode===3&&!active)}
let contents=null;
function animateTissue(){
 const feeding=step>=0,t=feeding?elapsed:clock;
 if(feeding)syncLesson();
 const seconds=feeding?t:!playing&&t===6?6:t%6;
 const text=seconds.toFixed(1).replace('.',',')+' / '+(feeding?duration:6)+' s';
 if($('time').textContent!==text)$('time').textContent=text;
 if(!$('cycle').hidden)$('seek').value=seconds;
 const x=clamp((t-9)/7,0,1),r=clamp((t-31.8)/1.1,0,1);
 const strength=feeding?.23+.75*x*x*(3-2*x):.68;
 const phase=feeding?2*Math.PI*(t-28.8)/5.48:t*Math.PI/3;
 const weights=waveAt(phase,strength,feeding?r*r*(3-2*r):.37);
 if(mode<2){
  for(const m of models[mode].children)if(m.morphTargetInfluences)m.morphTargetInfluences=weights;
 }
 const secreting=mode===3&&!active;
 if((feeding||secreting)&&!contents)contents=gastricContents(scene,tracks);
 contents?.draw(feeding,secreting,t,phase,strength,weights[4]);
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
  if(!isolated&&active&&k!==active)opacity=mode===0?.36:.15
  if(k===active){s.emissive.set('#542013');s.color.multiplyScalar(1.15)}
  if(!isolated&&!active&&step<0)opacity*=1-fade*.93
  s.opacity=opacity;s.transparent=opacity<.998;s.depthWrite=!s.transparent
  if(previousMap!==s.map||transparent!==s.transparent)s.needsUpdate=true
 }
 invalidate()
}

const details=[
 ['Nhu động dạ dày','Theo dõi sóng co đi từ thân vị đến hang vị. Chọn Bữa ăn để xem thức ăn được trộn với dịch vị và đi qua môn vị.'],
 ['Khoang dạ dày','Thành trước được mở để lộ các nếp gấp niêm mạc. Tìm tâm vị ở đầu thực quản và môn vị ở cửa ra tá tràng.'],
 ['Lát ngang qua thân vị','Từ thanh mạc vào trong là ba lớp cơ dọc, vòng, chéo, rồi đến lớp dưới niêm mạc và niêm mạc. Độ dày được phóng đại để dễ phân biệt.'],
 ['Tuyến vùng thân và đáy vị','Tế bào viền tiết axit, tế bào chính tiết pepsinogen. Lớp nhầy và bicarbonat giúp bảo vệ biểu mô bề mặt.']
];
function paint(){
 updateMaterials();highlight(active);
 $('list').classList.toggle('colored',map);
 $('solo').textContent=isolated?'Xem tổng thể':'Xem riêng';
 on($('solo'),isolated);on($('labels'),labels);on($('map'),map);
 $('detail').hidden=isolated||step>=0;
 on($('detail'),closeUp);$('detail').textContent=closeUp?'Toàn cảnh':'Cận cảnh';
 const link=active<11?(mode===1?0:1):active===11?3:active<=17?(mode===2?1:2):1;
 $('micro').hidden=!active;
 $('micro').textContent=['Hình ngoài','Xem khoang','Lát ngang','Tuyến vị'][link];
 $('micro').onclick=()=>change(link);
 $('filters').hidden=mode===0||step>=0;
 filters.forEach((b,i)=>on(b,mode===i+1));
 $('steps').hidden=step<0;
 $('cycle').hidden=mode>=2;
 $('seek').max=step>=0?duration:6;
 $('opacity').hidden=step>=0||isolated||!!active;
 $('play').hidden=$('tempo').hidden=!hasMotion();
 $('gap').value=Math.round(100*fade);$('pct').textContent=$('gap').value+'%';
 if(step>=0)lessonText();
 else {
  $('phase').textContent='Chu kỳ';
  $('title').textContent=details[mode][0];$('explain').textContent=details[mode][1];
 }
 const legend=step>=0?[['Thức ăn và vị trấp','#e69b29'],['Dịch vị','#4ab9de']]:
   mode===3&&!active?[['Axit','#eda920'],['Pepsinogen','#b685ec']]:null;
 $('key').hidden=!legend;$('hint').hidden=!!legend;
 if(legend)legend.forEach(([text,color],i)=>{
  const b=$('key').children[i];b.textContent=text;b.style.setProperty('--ink',color);
 });
 $('hint').textContent=active?active+'. '+title(active)+' · '+R[active][1]:'Kéo để xoay 360° · Cuộn hoặc chụm để zoom';
 tabs.forEach((b,i)=>on(b,i===(step>=0?2:mode===0?0:1)));
 makePins();
}
function named(){return width>=890&&height>=390}
function dist(){
 const aspect=cam.aspect;
 if(isolated&&active){
  const size=byId[active].geometry.boundingBox.getSize(new T.Vector3()).length()*1000;
  return Math.max(45,size*1.97/Math.min(aspect,1));
 }
 if(closeUp)return [275,248,200,224][mode]/Math.min(1,aspect);
 const span=[275,275,255,214][mode];
 return Math.max([488,488,385,448][mode],span*1.90/(aspect*(labels&&named()?.69:.94)));
}
function limits(){orbit.minDistance=dist0/2.25;orbit.maxDistance=dist0/.65}
function reset(immediate=false){
 spin(false);
 const damping=orbit.enableDamping;
 orbit.enableDamping=false;orbit.update(0);orbit.enableDamping=damping;
 const to=new T.Vector3(-3,mode<2?8:mode===3?-4:0,mode===1?-10:0);
 let eye=[[.06,.135,1],[.01,.093,1],[.19,.155,1],[.028,.08,1]][mode];
 if(isolated&&active)byId[active].geometry.boundingBox.getCenter(to).multiplyScalar(1000);
 if(closeUp){
  to.set(...[[29,2,9],[24,-11,-16],[66,0,8],[0,2,1]][mode]);
  eye=[[-.1,.08,1],[.005,.08,1],[.15,.09,1],[.04,.06,1]][mode];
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
tabs.forEach((b,i)=>b.onclick=()=>i===2?change(1,0,0,true):change(i));
filters.forEach((b,i)=>b.onclick=()=>change(i+1));
btn('map',()=>{map=!map;paint()});
btn('labels',()=>{labels=!labels;on($('labels'),labels);resize()});
btn('spin',()=>spin(!orbit.autoRotate));
btn('reset',()=>{if(step>=0)reset();else{clock=0;change(mode)}});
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
 if(!playing&&step>=0&&elapsed>=duration){elapsed=0;syncLesson()}
 setPlay(!playing);
}
btn('play',togglePlay);
$('seek').oninput=()=>{
 cancelRequest();setPlay(false);
 if(step>=0){elapsed=Number($('seek').value);syncLesson()}else clock=Number($('seek').value);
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
const coords=[null,[-21,100,18],[5,65,18],[79,82,40],[75,21,62],[-35,-51,38],[-61,-31,26],[-79,-29,24],[-117,-63,16],[-6,17,6],[89,-62,6],[46,10,-27],[81,46,10],[-76,46,10],[-92,-3,10],[84,-18,10],[-60,-37,10],[32,-46,10],[0,37,-14],[-51,71,6],[-54,-28,6],[43,-61,8],[80,80,1],[69,-46,2]]
const anchors=new Map();
const lines=$('lines'),ns='http://www.w3.org/2000/svg'
let cameraDirty=true
function makePins(){
 cameraDirty=true
 $('pins').querySelectorAll('button').forEach(b=>b.remove());lines.replaceChildren();pins=[]
 const group=mode===1?[1,11,17,7,8]:ids[mode];
 const shown=isolated?[]:active?[active]:step>=0?[1,7,8]:group;
 for(const k of shown){
  const m=byId[mode===1&&k===7&&!active?14:k];if(!m?.visible)continue
  let p=new T.Vector3(),q=new T.Vector3(),best=Infinity,index=0,attr=m.geometry.attributes.position
  let anchor=coords[k]
  if(mode===1)anchor=({1:[-32,103,0],7:[-79,-35,1],8:[-126,-72,-2],17:[107,56,0]}[k]||anchor)
  const key=mode*10000+k*100+m.k;
  if(anchors.has(key)){
   index=anchors.get(key);p.fromBufferAttribute(attr,index);
  }else{
  let ref=new T.Vector3(...anchor)
  for(let i=0;i<attr.count;i++){
   q.fromBufferAttribute(attr,i).multiplyScalar(1000)
   const d=q.distanceToSquared(ref);if(d<best){best=d;p.copy(q);index=i}
  }
  if(mode===2){
   const angle=[.65,2.41,3.19,5.98,3.88,5.14][k-12];
   index=21*281+Math.round(angle/(2*Math.PI)*280);
   p.fromBufferAttribute(attr,index).multiplyScalar(1000);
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
  // Put the pyloric sphincter label above the narrow canal, even during contraction.
  const leader=mini&&mode===0&&k===7&&!active;
  if(leader){
    line.setAttribute('d','M'+x+' '+y+' l-13 -34');
    dot.setAttribute('cx',x);dot.setAttribute('cy',y);
    x-=13;y-=34;
  }
  let hide=(m.material.opacity<.018)||x<12||x>w-12||y<14||y>h-14||projected.z>1||mini&&occupied.some(([a,c])=>Math.hypot(a-x,c-y)<30)
  if(cameraDirty&&!active&&step<0&&fade<.4){
    ray.setFromCamera(screen.set(projected.x,projected.y),cam)
    const first=ray.intersectObjects(meshes.filter(o=>o.visible&&o.material.opacity>.55),false)[0]
    const depth=cam.position.distanceTo(p.clone().applyMatrix4(m.matrixWorld))
    pin.occluded=first&&first.object!==m&&first.distance<depth-3
  }
  if(!active&&step<0&&fade<.4&&pin.occluded)hide=true
  b.hidden=hide;line.style.display=dot.style.display=hide||(mini&&!leader)?'none':''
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
  if(step<0)clock+=dt*speed;
  else{
   elapsed=Math.min(duration,elapsed+dt*speed);
   if(elapsed>=duration)setPlay(false);
  }
 }
 let inertia=false;
 if(transition)stepCamera(dt);else inertia=orbit.update(dt*speed);
 if(dirty||animate||inertia){
  animateTissue();
  renderer.render(scene,cam);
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
world.addEventListener('webglcontextlost',()=>{$('loading').hidden=false;$('loading').textContent='WebGL bị gián đoạn. Hãy chọn lại Dạ dày.'},{signal});
controls.forEach(b=>b.disabled=false);
cam.position.set(0,0,400);resize();paint();reset(true);setPlay(playing);
$('loading').hidden=true;
return {dispose(){
 disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();orbit.dispose();

  meshes.forEach(release);
 contents?.dispose();renderer.dispose();container.replaceChildren();
}};
}
