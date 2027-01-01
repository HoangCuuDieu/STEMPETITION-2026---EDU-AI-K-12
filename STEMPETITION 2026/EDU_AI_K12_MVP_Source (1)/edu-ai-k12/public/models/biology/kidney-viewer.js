// EduMind Study. Adapted from the supplied Than_3D interactive viewer.
// Shared Three.js r174 bundle, with the GLB and tracer paths loaded per view.
import * as T from './stomach-assets/three.js';
import {regions as R} from './kidney-regions.js';
import {kidneyLayout} from './kidney-ui.js';
import {modes,loadKidney,waveAt,viewFor,lessons,duration,lessonAt} from './kidney-data.js';
import {fitPair,pairPoint} from './kidney-pair.js';
import {finishKidney} from './kidney-tissue.js';
import {kidneyFlow} from './kidney-flow.js';
const on=(el,x)=>el.setAttribute('aria-pressed',String(x));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function mountKidney(container,signal){
const {$,tabs,buttons,highlight}=kidneyLayout(container);
const model=container.querySelector('#kidney-model'),world=$('world'),stage=$('stage');
const controls=container.querySelectorAll('button,input');
controls.forEach(b=>b.disabled=true);
const btn=(id,fn)=>$(id).onclick=fn;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const traceTime={value:0},tracePower={value:0};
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
 const raw=await loadKidney(modes[i],signal,(done,total)=>{if(wanted===i)progress(done,total)});
 const body=(await loader.parseAsync(raw,'')).scene.children[0];
 if(signal.aborted){
  body.traverse(m=>{if(m.isMesh)release(m)});
  signal.throwIfAborted();
 }
 body.scale.setScalar(1000);body.visible=false;
 const replaced=new Set();
 body.traverse(m=>{
  if(!m.isMesh)return;
  m.model=i;m.k=m.userData.region;m.originalMap=m.material.map;
  if(i===0)fitPair(m);
  const original=m.originalMap;
  finishKidney(m,i,traceTime,tracePower);m.base=m.material.color.clone();
  if(original&&original!==m.originalMap)replaced.add(original);
  m.geometry.computeBoundingBox();m.visible=false;meshes.push(m);
 });
 // Both capsules share the GLB bitmap. Release it only after both copies are drawn.
 for(const source of replaced){source.dispose();source.image?.close?.()}
 scene.add(body);models[i]=body;
}
const tracks=JSON.parse(new TextDecoder().decode(await loadKidney('paths',signal)));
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

const title=id=>R[id][0]
let closeUp=false,stream=true;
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
  const next=lessons[target][2],changed=mode!==next;
  step=target;mode=next;paint();
  if(changed){const spinning=orbit.autoRotate;reset(true);if(spinning)spin(true);fadeIn()}
 }
}
function lessonText(){
 stepButtons.forEach((b,i)=>on(b,step===i));
 $('phase').textContent='Bước '+(step+1)+'/5';
 $('title').textContent=lessons[step][1];$('explain').textContent=lessons[step][3];
}
function hasMotion(){return mode>=2?step>=0||(!active&&stream&&!map):!active||[3,5,7].includes(active)}
const flow=kidneyFlow(scene,tracks);
function animateTissue(){
 const lesson=step>=0,t=lesson?elapsed:clock;
 if(lesson)syncLesson();
 const seconds=lesson?t:!playing&&t===6?6:t%6;
 const text=seconds.toFixed(1).replace('.',',')+' / '+(lesson?duration:6)+' s';
 if($('time').textContent!==text)$('time').textContent=text;
 if(!$('cycle').hidden)$('seek').value=seconds;
 const weights=waveAt(t);
 if(mode<2){
  for(const m of models[mode].children)if(m.morphTargetInfluences)m.morphTargetInfluences=weights;
 }
 traceTime.value=t;
 tracePower.value=mode>=2&&!active&&stream&&!map?Math.max(0,1-fade*1.6):0;
 flow.draw(mode,step,t,weights,active||mode>=2&&(map||!stream),fade);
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
 ['Hai thận nhìn từ phía trước','Thận phải nằm bên trái màn hình và thấp hơn thận trái. Xoay mô hình để theo dõi động mạch, tĩnh mạch và hai niệu quản.'],
 ['Mặt cắt thận trái','Từ ngoài vào trong, tìm bao xơ, vỏ thận và các tháp ở tủy thận. Nước tiểu qua nhú thận, vào đài nhỏ, đài lớn rồi tới bể thận.'],
 ['Nephron và ống góp','Theo dõi dịch lọc từ bao Bowman qua ống lượn gần, quai Henle và ống lượn xa đến ống góp. Hạt xanh ngọc đi về phía máu, hạt tím đi vào lòng ống.'],
 ['Cầu thận trong bao Bowman','Vệt đỏ và tím biểu diễn hồng cầu và protein lớn trong mạch. Nước và chất tan nhỏ đi qua hàng rào lọc vào khoang Bowman rồi đến ống lượn gần.']
];
const blood=['Động mạch','#e65348'],vein=['Tĩnh mạch','#52b7e0'],urine=['Nước tiểu','#ffc237'];
const fluid=['Dịch ống','#ffc237'],reabsorb=['Tái hấp thu','#34d4b8'],secrete=['Bài tiết thêm','#bf8beb'];
const keys=[[blood,vein,urine],[blood,vein,urine],[fluid,reabsorb,secrete],[['Hồng cầu','#ed7463'],['Protein lớn','#f2abff'],['Dịch lọc','#50ddf0']]];
const stepKeys=[[['Máu đến vỏ thận','#e65348']],keys[3],[fluid,reabsorb],[fluid,secrete],[urine]];
function paint(){

 updateMaterials();highlight(active);
 $('list').classList.toggle('colored',map);
 $('solo').textContent=isolated?'Xem tổng thể':'Xem riêng';
 on($('solo'),isolated);on($('labels'),labels);on($('map'),map);
 $('detail').hidden=isolated||step>=0;
 on($('detail'),closeUp);$('detail').textContent=closeUp?'Toàn cảnh':'Cận cảnh';
 const link=mode===0?1:mode===1?(active>=9?2:0):mode===2?3:2;
 $('micro').hidden=!active;
 $('micro').textContent=['Hai thận','Mặt cắt','Nephron','Cầu thận'][link];
 $('micro').onclick=()=>change(link);
 $('filters').hidden=mode===0||step>=0;
 filters.forEach((b,i)=>on(b,mode===i+1));
 $('steps').hidden=step<0;
 $('cycle').hidden=step<0&&(mode>=2||!hasMotion());
 $('seek').max=step>=0?duration:6;
 $('opacity').hidden=step>=0||isolated||!!active;
 $('play').hidden=$('tempo').hidden=!hasMotion();
 $('gap').value=Math.round(100*fade);$('pct').textContent=$('gap').value+'%';
 if(step>=0)lessonText();
 else {
  $('phase').textContent='Chu kỳ';
  $('title').textContent=details[mode][0];$('explain').textContent=details[mode][1];
 }
 const legend=step>=0?stepKeys[step]:keys[mode];
 $('stream').hidden=mode<2||!!active;
 on($('stream'),stream&&!map);
 const anatomyOnly=mode>=2&&!active&&(map||!stream);
 $('key').hidden=!!active||anatomyOnly;$('hint').hidden=!active&&!anatomyOnly;
 [...$('key').children].forEach((b,i)=>{
  b.hidden=!legend[i];
  if(legend[i]){b.textContent=legend[i][0];b.style.setProperty('--ink',legend[i][1])}
 });
 $('hint').textContent=active?active+'. '+title(active)+' · '+R[active][1]:'Bật Dòng chảy để theo dõi chuyển động.';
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
 if(closeUp)return [322,240,245,218][mode]/Math.min(1,aspect);
 const span=[280,172,225,294][mode];
 return Math.max([566,454,442,360][mode],span*1.89/(aspect*(labels&&named()?.69:.94)));
}
function limits(){orbit.minDistance=dist0/2.25;orbit.maxDistance=dist0/.65}
function reset(immediate=false){
 spin(false);
 const damping=orbit.enableDamping;
 orbit.enableDamping=false;orbit.update(0);orbit.enableDamping=damping;
 const to=new T.Vector3([0,-13,0,-4][mode],[0,-5,-4,0][mode],0)
 let eye=[[.025,.09,1],[.04,.088,1],[.02,.035,1],[.06,.10,1]][mode]
 if(isolated&&active)byId[active].geometry.boundingBox.getCenter(to).multiplyScalar(1000);
 if(closeUp){
  to.set(...[[6,17,0],[4,5,2],[-35,45,2],[0,0,10]][mode]);
  eye=[.03,.04,1];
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
 // Load all three lesson scenes before enabling scrubbing across scene boundaries.
 const needed=(lesson>=0?[1,2,3]:[v]).filter(i=>!models[i]);
 if(needed.length){
  loading=true;stage.setAttribute('aria-busy','true');
  $('loading').textContent='Đang tải '+details[v][0].toLowerCase()+'…';$('loading').hidden=false;
  try{
   if(lesson>=0){wanted=-1;$('loading').textContent='Đang tải 3 mô hình lọc máu…'}
   await Promise.all(needed.map(i=>pending[i]??=prepare(i).finally(()=>{pending[i]=null})));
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
 step=lesson;
 if(lesson>=0){map=false;stream=true}
 elapsed=0;last=0;if(switched)clock=0;
 paint();reset(switched);setPlay(play);
 if(switched)fadeIn();
}
function fadeIn(){
 if(!reduced&&world.animate&&playing)world.animate([{opacity:.35},{opacity:1}],{duration:270,easing:'ease-out'});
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
btn('stream',()=>{stream=map||!stream;map=false;paint()});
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
const coords=[null,[-134,34,39],[132,42,39],[12,109,4],[-13,-68,20],[48,41,-3],[48,23,20],[-50,-97,3],[-66,0,-6],[48,41,1],[34,63,2],[27,32,4],[23,-21,3],[9,-16,5],[-7,34,1],[-20,-30,5],[-2,66,4],[22,-47,5],[-9,-21,1],[-105,31,19],[32,22,30],[-106,-24,18],[-29,-74,4],[109,-4,15],[-15,-67,6],[66,57,7],[86,-62,7],[23,-44,3]]
const anchors=new Map();
const lines=$('lines'),ns='http://www.w3.org/2000/svg'
let cameraDirty=true
function makePins(){
 cameraDirty=true
 $('pins').querySelectorAll('button').forEach(b=>b.remove());lines.replaceChildren();pins=[]
 const groups=[[1,2,3,4,5,6,7,8],[5,6,7,8,9,10,11,13,14,16],[20,22,23,24,25,26,27],[19,20,21,22,23]][mode]
 const quiz=[[5,10,16],[19,20,21,22,23],[23,24,26,27],[23,25,26,27],[14,15,8,7]]
 const shown=isolated?[]:active?[active]:step>=0?quiz[step]:groups
 for(const k of shown){
  const m=byId[k];if(!m?.visible)continue
  let p=new T.Vector3(),q=new T.Vector3(),best=Infinity,index=0,attr=m.geometry.attributes.position
  let anchor=mode===0?pairPoint(k,...coords[k]):coords[k]
  // Visible lip below the renal vein after fitting the two kidneys.
  if(mode===0&&k===8)anchor=[-33.5,-5,-6.8];
  if(mode===1)anchor=({5:[-71,15,20],6:[-69,5,24],7:[-64,-85,7],8:[-42,-8,9],14:[-19,48,4],16:[13,47,5]}[k]||anchor)
  if(mode===2)anchor=({19:[-93,64,6],20:[-66,58,11],21:[-91,50,6],22:[-70,35,2],23:[-10,80,8],24:[-17,-66,5],25:[72,58,7],26:[91,-60,8],27:[21,-42,-2]}[k]||anchor)
  if(mode===3&&k===20)anchor=[10,13,38]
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
  b.hidden=true;line.style.display=dot.style.display='none';
  b.className='model-pin'+(active?' active':'');b.title=title(k);b.setAttribute('aria-label',title(k));b.onclick=()=>choose(k)
  dot.setAttribute('r',3.4);line.setAttribute('fill','none')
  lines.append(line,dot);$('pins').append(b)
  pins.push({p,m,k,b,line,dot,index})
 }
}
const offsets=[{5:[10,-33],6:[17,32],8:[-23,27]}, {},
   {20:[-24,-34],22:[-31,17],23:[-5,-32],24:[-31,-11],25:[24,-30],26:[30,8],27:[30,0]},
   {19:[-4,-32],20:[28,-33],21:[-4,33],22:[-28,24],23:[9,-32]}];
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
  const px=x,py=y;
  const fits=(a,c)=>a>=15&&a<=w-15&&c>=15&&c<=h-15&&occupied.every(([u,v])=>Math.hypot(u-a,v-c)>=30);
  let leader=false;
  // Move a colliding label into the nearest free space and retain its exact tissue anchor.
  const lift=!active?offsets[mode][k]:null;
  if(mini&&px>=8&&px<=w-8&&py>=8&&py<=h-8&&(lift||!fits(px,py))){
    for(const [dx,dy] of [lift||[-24,28],[-24,28],[22,28],[0,-35],[35,0],[-35,0],[0,36],[-28,-28],[28,-28]]){
      if(!fits(px+dx,py+dy))continue;
      x=px+dx;y=py+dy;leader=true;break;
    }
    if(leader){
      line.setAttribute('d','M'+px+' '+py+' L'+x+' '+y);
      dot.setAttribute('cx',px);dot.setAttribute('cy',py);
    }
  }
  let hide=(m.material.opacity<.018)||x<12||x>w-12||y<14||y>h-14||projected.z>1||mini&&occupied.some(([a,c])=>Math.hypot(a-x,c-y)<30)
  if(cameraDirty&&!active&&fade<.4){
    ray.setFromCamera(screen.set(projected.x,projected.y),cam)
    const first=ray.intersectObjects(meshes.filter(o=>o.visible&&o.material.opacity>.55),false)[0]
    const depth=cam.position.distanceTo(p.clone().applyMatrix4(m.matrixWorld))
    pin.occluded=first&&(first.object!==m||mode>=2)&&first.distance<depth-3
  }
  if(!active&&fade<.4&&pin.occluded)hide=true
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
  if(step<0)clock=mode<2?(clock+dt*speed)%6:clock+dt*speed;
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
world.addEventListener('webglcontextlost',()=>{$('loading').hidden=false;$('loading').textContent='WebGL bị gián đoạn. Hãy chọn lại Thận.'},{signal});
controls.forEach(b=>b.disabled=false);
cam.position.set(0,0,400);resize();paint();reset(true);setPlay(playing);
$('loading').hidden=true;
return {dispose(){
 disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();orbit.dispose();

  meshes.forEach(release);
 flow.dispose();renderer.dispose();container.replaceChildren();
}};
}
