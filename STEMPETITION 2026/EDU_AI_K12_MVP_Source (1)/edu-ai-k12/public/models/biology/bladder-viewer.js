// EduMind Study. Adapted from the supplied Bang_quang_3D interactive viewer.
// Shared Three.js r174 bundle, with the GLB and lumen boundaries loaded per view.
import * as T from './stomach-assets/three.js';
import {regions as R} from './bladder-regions.js';
import {bladderLayout} from './bladder-ui.js';
import {modes,loadBladder,weightsAt,viewFor,ease,outerNotes,lessons,duration,lessonAt} from './bladder-data.js';
import {finishBladder} from './bladder-tissue.js';
import {bladderFluid} from './bladder-fluid.js';
const on=(el,x)=>el.setAttribute('aria-pressed',String(x));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function mountBladder(container,signal){
const {$,tabs,buttons,highlight}=bladderLayout(container);
const model=container.querySelector('#bladder-model'),world=$('world'),stage=$('stage');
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
const signals={stretch:{value:0},phase:{value:0}};
async function prepare(i){
 const raw=await loadBladder(modes[i],signal,(done,total)=>{if(wanted===i)progress(done,total)});
 const body=(await loader.parseAsync(raw,'')).scene.children[0];
 if(signal.aborted){
  body.traverse(m=>{if(m.isMesh)release(m)});
  signal.throwIfAborted();
 }
 body.scale.setScalar(1000);body.visible=false;
 body.traverse(m=>{
  if(!m.isMesh)return;
  m.model=i;m.k=m.userData.region;m.originalMap=m.material.map;
  finishBladder(m,signals);m.base=m.material.color.clone();
  m.geometry.computeBoundingBox();m.visible=false;meshes.push(m);
 });
 scene.add(body);models[i]=body;
}
const tracks=JSON.parse(new TextDecoder().decode(await loadBladder('profiles',signal)));
await prepare(0);
signal.throwIfAborted();
const renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'high-performance'})
const cam=new T.PerspectiveCamera(32,1,.8,2500),orbit=new T.OrbitControls(cam,$('world'))
const ctx=renderer.getContext(),debug=ctx.getExtension('WEBGL_debug_renderer_info')
const soft=debug&&/swiftshader|llvmpipe|software/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL))
orbit.enableDamping=!soft&&!reduced;orbit.dampingFactor=.135;orbit.autoRotateSpeed=1.55;orbit.minDistance=18;orbit.maxDistance=1500;orbit.zoomSpeed=.86
scene.add(cam,new T.HemisphereLight(0xfff1ea,0xe4e6f3,1.24))
function sun(x,y,z,color,power){const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);cam.add(light,light.target)}
sun(-4,5,4,0xfff2e9,2.33);sun(4,1,2,0xf0f6ff,.71);sun(2,4,-4,0xffe7db,1.65);sun(-2,-3,3,0xffece9,.56)
let mode=0,step=-1,elapsed=0,loading=false,active=0,isolated=false,map=false,labels=true,dirty=true,playing=!reduced,clock=11.8,last=0,dist0=400,fade=0,pins=[],moving=false

const title=id=>R[id][0]
let closeUp=false,back=false;
let frame=0,disposed=false,visible=true,transition=null,width=1,height=1,speed=1;
function invalidate(){
 dirty=true;
 if(!frame&&visible&&!document.hidden&&!signal.aborted&&!disposed)frame=requestAnimationFrame(tick);
}
function spin(x){orbit.autoRotate=x;on($('spin'),x);invalidate()}

const stepButtons=lessons.map(([time,label],i)=>{
 const b=document.createElement('button'),num=document.createElement('b');
 num.textContent=i+1;b.append(num,document.createTextNode(label));
 b.onclick=()=>{cancelRequest();elapsed=time;syncLesson();setPlay(true)};
 $('steps').append(b);return b;
});
function syncLesson(){
 const target=lessonAt(elapsed);
 if(step!==target){
  step=target;lessonText();makePins();
 }
}
function lessonText(){
 stepButtons.forEach((b,i)=>on(b,step===i));
 $('phase').textContent='Bước '+(step+1)+'/5';
 $('title').textContent=lessons[step][1];$('explain').textContent=mode?lessons[step][2]:outerNotes[step];
}
let contents=null;
function animateTissue(){
 const cycle=step>=0,t=cycle?elapsed:clock;
 if(cycle)syncLesson();
 const text=t.toFixed(1).replace('.',',')+' / 38 s';
 if($('time').textContent!==text)$('time').textContent=text;
 $('seek').value=t;
 const weights=weightsAt(t),[fill,outlet]=weights;
 for(const m of models[mode].children)if(m.morphTargetInfluences)m.morphTargetInfluences=weights;
 signals.stretch.value=cycle?ease(19.5,21.5,t)*(1-ease(26,27.5,t)):0;
 signals.phase.value=cycle?t:38;
 if(cycle&&mode&&!contents)contents=bladderFluid(scene,tracks);
 contents?.draw(cycle&&mode===1&&!active,t,fill,outlet);
 $('volume').style.width=(fill*100)+'%';
 const state=fill>.96?'Căng đầy':fill<.035?'Gần rỗng':t<26?'Đang chứa':'Đang vơi';
 const lock='Đường ra '+(outlet>.94?'mở':outlet<.04?'khép':t<36?'đang mở':'đang khép');
 if($('fill').textContent!==state)$('fill').textContent=state;
 if($('lock').textContent!==lock)$('lock').textContent=lock;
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
 ['Hình ngoài','Quan sát vòm nâng lên khi tích trữ rồi hạ xuống khi đi tiểu. Chọn Mặt sau để xem nơi hai niệu quản đi vào thành bàng quang.'],
 ['Mặt cắt','Hai lỗ niệu quản cùng lỗ niệu đạo trong tạo nên ba đỉnh của tam giác bàng quang. Quan sát nếp niêm mạc trải dần khi thành căng.']
];
function paint(){
 updateMaterials();highlight(active);
 $('list').classList.toggle('colored',map);
 $('solo').textContent=isolated?'Xem tổng thể':'Xem riêng';
 on($('solo'),isolated);on($('labels'),labels);on($('map'),map);
 $('detail').hidden=isolated||step>=0;
 on($('detail'),closeUp);$('detail').textContent=closeUp?'Toàn cảnh':'Cận cảnh';
 $('micro').hidden=!active;
 $('micro').textContent=mode?'Hình ngoài':'Mặt cắt';
 $('micro').onclick=()=>change(1-mode);
 $('filters').hidden=$('steps').hidden=step<0;
 $('switch').textContent=mode?'Xem ngoài':'Mặt cắt';
 $('back').hidden=!!mode||isolated;
 $('back').textContent=back?'Mặt trước':'Mặt sau';
 $('opacity').hidden=step>=0||isolated||!!active;

 $('gap').value=Math.round(100*fade);$('pct').textContent=$('gap').value+'%';
 if(step>=0)lessonText();
 else {
  $('phase').textContent='Chu kỳ';
  $('title').textContent=details[mode][0];$('explain').textContent=details[mode][1];
 }
 $('hint').textContent=active?active+'. '+title(active)+' · '+R[active][1]:step>=0?'Màu vàng minh họa dòng nước tiểu · Mức chứa tương đối':'Kéo để xoay 360° · Cuộn hoặc chụm để zoom';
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
 if(closeUp)return 338/Math.min(1,aspect);
 return Math.max(541,250*1.91/(aspect*(labels&&named()?.67:.94)));
}
function limits(){orbit.minDistance=dist0/2.25;orbit.maxDistance=dist0/.65}
function reset(immediate=false){
 spin(false);
 const damping=orbit.enableDamping;
 orbit.enableDamping=false;orbit.update(0);orbit.enableDamping=damping;
 const to=new T.Vector3(0,10,-10);
 const eye=back?[.025,.015,-1]:mode?[.012,.09,1]:[.12,.103,1];
 if(isolated&&active)byId[active].geometry.boundingBox.getCenter(to).multiplyScalar(1000);
 if(closeUp)to.set(0,back?0:14,back?-36:-12);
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
async function change(v,k=0,lesson=-1,play=playing,keep=false){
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
 back=k===4;
 if(!keep){
  if(step>=0)clock=elapsed;
  step=lesson;elapsed=0;
 }
 last=0;
 paint();reset(switched);setPlay(play);
 if(switched&&!reduced&&world.animate)world.animate([{opacity:.35},{opacity:1}],{duration:270,easing:'ease-out'});
}
function choose(k){
 if(active===k){clear();return}
 const v=viewFor(k,mode);
 if(v!==mode||step>=0||isolated){change(v,k);return}
 cancelRequest();active=k;spin(false);paint();
 if(k===4||back){back=k===4;reset()}
}
function clear(){back=false;cancelRequest();active=0;isolated=false;closeUp=false;paint();reset()}
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
btn('clear',clear);
btn('match',()=>change(mode,active));
btn('detail',()=>{cancelRequest();closeUp=!closeUp;active=0;fade=0;paint();reset()});
btn('solo',()=>{cancelRequest();closeUp=false;isolated=!isolated;paint();reset()});
tabs.forEach((b,i)=>b.onclick=()=>i===2?change(1,0,0,true):change(i));
btn('switch',()=>change(1-mode,0,step,playing,true));
btn('hold',()=>{cancelRequest();elapsed=23;syncLesson();setPlay(false)});
btn('void',()=>{cancelRequest();elapsed=26;syncLesson();setPlay(true)});
btn('back',()=>{cancelRequest();back=!back;active=0;paint();reset()});
btn('map',()=>{map=!map;paint()});
btn('labels',()=>{labels=!labels;on($('labels'),labels);resize()});
btn('spin',()=>spin(!orbit.autoRotate));
btn('reset',()=>{back=false;closeUp=false;if(step>=0){paint();reset()}else{clock=11.8;change(mode)}});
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
const coords=[null,[-115,95,-31],[-28,61,19],[45,14,58],[-24,-8,-54],[-9,-36,18],[5,-112,7],[23,-67,16],[-13,-94,4],[-81,14,0],[35,33,-43],[0,-26,-23],[31,-16,-40],[1,-38,-2],[12,-45,1],[78,21,0]]
const anchors=new Map();
const lines=$('lines'),ns='http://www.w3.org/2000/svg'
let cameraDirty=true
function makePins(){
 cameraDirty=true
 $('pins').querySelectorAll('button').forEach(b=>b.remove());lines.replaceChildren();pins=[]
 const groups=mode?[1,9,10,11,12,14,6,7,8]:[1,2,3,4,5,7,8,6]
 const tour=[[1,12],[9,8,10],[9,14],[9,6,8],[1,6]]
 const ids=isolated?[]:active?[active]:step>=0?(mode?tour[step]:[1,2,3,6]):groups
 for(const k of ids){
  const m=byId[k];if(!m||!m.visible)continue
  let p=new T.Vector3(),q=new T.Vector3(),best=Infinity,index=0,attr=m.geometry.attributes.position
  let anchor=coords[k]
  if(mode===1)anchor=({7:[25,-68,0],8:[-14,-94,0]}[k]||anchor)
  const key=mode*10000+k*100+m.k;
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
  
  let hide=(m.material.opacity<.018)||x<12||x>w-12||y<14||y>h-14||projected.z>1||mini&&occupied.some(([a,c])=>Math.hypot(a-x,c-y)<38)
  if(cameraDirty&&!active&&fade<.4){
    ray.setFromCamera(screen.set(projected.x,projected.y),cam)
    const first=ray.intersectObjects(meshes.filter(o=>o.visible&&o.material.opacity>.55),false)[0]
    const depth=cam.position.distanceTo(p.clone().applyMatrix4(m.matrixWorld))
    pin.occluded=first&&first.distance<depth-4
  }
  if(!active&&fade<.4&&pin.occluded)hide=true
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
 if(e.key===' ')togglePlay();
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
 const animate=playing&&!loading;
 if(animate){
  if(step<0)clock=(clock+dt*speed)%duration;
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
world.addEventListener('webglcontextlost',()=>{$('loading').hidden=false;$('loading').textContent='WebGL bị gián đoạn. Hãy chọn lại Bàng quang.'},{signal});
controls.forEach(b=>b.disabled=false);
cam.position.set(0,0,400);resize();paint();reset(true);setPlay(playing);
$('loading').hidden=true;
return {dispose(){
 disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();orbit.dispose();

  meshes.forEach(release);
 contents?.dispose();renderer.dispose();container.replaceChildren();
}};
}
