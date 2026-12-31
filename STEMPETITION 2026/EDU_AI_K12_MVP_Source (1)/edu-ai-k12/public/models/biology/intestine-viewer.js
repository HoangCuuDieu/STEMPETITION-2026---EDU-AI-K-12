// EduMind Study. Adapted from the supplied Ruot_non_3D interactive viewer.
// Shared Three.js r174 bundle, with the GLB and absorption paths loaded per view.
import * as T from './liver-assets/three-liver.js';
import {regions as R} from './intestine-regions.js';
import {intestineLayout} from './intestine-ui.js';
import {modes,loadIntestine,waveAt,viewFor,sets} from './intestine-data.js';
import {finishTissue,softenLining} from './intestine-tissue.js';
const on=(el,x)=>el.setAttribute('aria-pressed',String(x));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function mountIntestine(container,signal){
const {$,tabs,buttons,highlight}=intestineLayout(container);
const model=container.querySelector('#intestine-model'),world=$('world'),stage=$('stage');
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
 const raw=await loadIntestine(modes[i],signal,(done,total)=>{if(wanted===i)progress(done,total)});
 const body=(await loader.parseAsync(raw,'')).scene.children[0];
 if(signal.aborted){
  body.traverse(m=>{if(m.isMesh)release(m)});
  signal.throwIfAborted();
 }
 body.scale.setScalar(1000);body.visible=false;
 const folds=i===2
  ?softenLining(body.children.find(m=>m.userData.region===8).geometry)
  :body.children.find(m=>m.userData.region===9)?.geometry.attributes.position;
 body.traverse(m=>{
  if(!m.isMesh)return;
  m.model=i;m.k=m.userData.region;m.originalMap=m.material.map;
  finishTissue(m,i,folds);m.base=m.material.color.clone();
  m.geometry.computeBoundingBox();m.visible=false;meshes.push(m);
 });
 scene.add(body);models[i]=body;
}
const [,flowRaw]=await Promise.all([prepare(0),loadIntestine('flow',signal)]);
signal.throwIfAborted();
const flows=JSON.parse(new TextDecoder().decode(flowRaw));
const renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'high-performance'})
const cam=new T.PerspectiveCamera(32,1,.8,2500),orbit=new T.OrbitControls(cam,$('world'))
const ctx=renderer.getContext(),debug=ctx.getExtension('WEBGL_debug_renderer_info')
const soft=debug&&/swiftshader|llvmpipe|software/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL))
orbit.enableDamping=!soft&&!reduced;orbit.dampingFactor=.135;orbit.autoRotateSpeed=1.55;orbit.minDistance=18;orbit.maxDistance=1500;orbit.zoomSpeed=.86
scene.add(cam,new T.HemisphereLight(0xfff1ea,0xe4e6f3,1.04))
function sun(x,y,z,color,power){const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);cam.add(light)}
sun(-4,5,4,0xffeee8,1.59);sun(4,2,1,0xf0f6ff,.6);sun(2,4,-4,0xffe7db,1.88);sun(-2,-3,3,0xffece9,.24)
let mode=0,filter=0,active=0,isolated=false,map=false,labels=true,dirty=true,playing=!reduced,clock=0,last=0,dist0=400,fade=0,pins=[],moving=false
const mobile=matchMedia('(max-width:840px)')
const title=id=>R[id][0]
let closeUp=false,seekingEnd=false;
let frame=0,disposed=false,visible=true,transition=null,width=1,height=1,speed=1;
function invalidate(){
 dirty=true;
 if(!frame&&visible&&!document.hidden&&!signal.aborted&&!disposed)frame=requestAnimationFrame(tick);
}
function spin(x){orbit.autoRotate=x;on($('spin'),x);invalidate()}
const filters=[...$('filters').children];
function engage(k){return !filter||sets[filter].includes(k)}
function hasFlow(){return mode===3}
const flowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
 vertexShader:`attribute vec3 tint;varying vec3 c;attribute float diameter;void main(){c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=diameter;}`,
 fragmentShader:`varying vec3 c;void main(){float t=distance(gl_PointCoord,vec2(.5))*2.;float a=(1.-smoothstep(.25,1.,t))*.98;gl_FragColor=vec4(mix(c,vec3(1.),(1.-smoothstep(.0,.54,t))*.94),a);}`})
const data=new T.BufferGeometry(),spots=new T.Points(data,flowMat)
spots.renderOrder=10;spots.frustumCulled=false;scene.add(spots)
// Diagrammatic paths through the epithelium and into the vessels.
const points=[]
for(const [id,path] of [
 [14,[[64,22,3],[52,22,4],[41,22,5],[34,22,6],[28,22,7],[20,22,7]]],
 [14,[[69,-46,3],[56,-46,4],[47,-46,5],[39,-46,6],[32,-45,7],[24,-43,7]]],
 [15,[[-68,30,4],[-54,30,4],[-44,30,5],[-34,29,7],[-23,29,13],[-10,28,12],[0,25,8]]],
 [15,[[-66,-29,3],[-55,-29,4],[-44,-29,5],[-34,-29,7],[-23,-29,13],[-10,-30,12],[-1,-32,8]]]
]){
 for(let j=0;j<3;j++)points.push({id,path:path.map(a=>[...a,4.6]),len:id===14?45:67,seed:j/3+points.length*.29,entry:true})
}
for(let [id,len,path] of flows){
 let n=Math.max(1,Math.round(len/(36)))
 for(let j=0;j<n;j++)points.push({id,len,path,seed:j/n+id*.155})
}
const xyz=new T.BufferAttribute(new Float32Array(3*points.length),3),rgb=new T.BufferAttribute(new Float32Array(3*points.length),3),diam=new T.BufferAttribute(new Float32Array(points.length),1)
data.setAttribute('position',xyz);data.setAttribute('tint',rgb);data.setAttribute('diameter',diam)
function drawFlow(){
 let n=0
 if(hasFlow())for(const {id,len,path,seed,entry} of points){
 if(entry&&(isolated||active))continue
 if(!byId[id].visible||!engage(id)||active&&active!==id)continue
 const v=entry?18:id===15?24:36,u=((seed+clock*v/len)%1)*(path.length-1),i=Math.floor(u),f=u-i
 const a=path[i],b=path[i+1]
 xyz.setXYZ(n,a[0]*(1-f)+b[0]*f,a[1]*(1-f)+b[1]*f,a[2]*(1-f)+b[2]*f)
 const col=id===15?[.48,1,.10]:[1,.63,.12]
 rgb.setXYZ(n,...col)
 diam.setX(n,renderer.getPixelRatio()*(4+Math.min(5,a[3]*.92))*(mobile.matches?.77:1));n++
 }
 spots.position.copy(models[mode].position);spots.scale.copy(models[mode].scale).multiplyScalar(.001)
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
  if(mode===3&&filter&&!engage(k))opacity=.17
  if(!isolated&&active&&k!==active)opacity=mode===0?.36:.15
  if(k===active){s.emissive.set('#542013');s.color.multiplyScalar(1.15)}
  if(!isolated&&!active&&!filter&&mode<3)opacity=1-fade*.93
  s.opacity=opacity;s.transparent=opacity<.998;s.depthWrite=!s.transparent
  if(previousMap!==s.map||transparent!==s.transparent)s.needsUpdate=true
 }
 invalidate()
}

function hasMotion(){return !isolated||mode===0||active===10||active===14||active===15}
function paint(){
 updateMaterials();highlight(active);
 $('list').classList.toggle('colored',map);
 $('solo').textContent=isolated?'Xem tổng thể':'Xem riêng';
 on($('solo'),isolated);on($('labels'),labels);on($('map'),map);
 $('detail').hidden=mode===0||isolated;
 on($('detail'),closeUp);
 $('detail').textContent=closeUp?'Toàn cảnh':'Cận cảnh';
 $('micro').hidden=active<8||active>10;
 $('filters').hidden=mode!==3||isolated||!!active;
 $('cycle').hidden=mode!==0;
 $('opacity').hidden=mode===3||isolated||!!active;
 $('play').hidden=!hasMotion();
 $('legend').hidden=mode!==3||!!active&&![14,15].includes(active);
 [...$('legend').children].forEach((b,i)=>b.hidden=!!(filter||active)&&((filter?filter+13:active)!==14+i));
 $('gap').value=Math.round(100*fade);$('pct').textContent=$('gap').value+'%';
 $('title').textContent=['Nhu động ruột non','Các lớp của thành hỗng tràng','Nhung mao hướng vào lòng ruột','Hấp thu qua nhung mao'][mode];
 $('explain').textContent=[
  'Sóng co lan từ tá tràng qua hỗng tràng đến hồi tràng, giúp đẩy dịch trong lòng ruột. Bật Phân màu để phân biệt ba đoạn.',
  'Mẫu được bóc từng lớp từ thanh mạc đến niêm mạc. Chọn nếp gấp vòng hoặc nhung mao để quan sát bề mặt hấp thu.',
  'Các nếp gấp và nhung mao làm tăng diện tích tiếp xúc với dịch tiêu hóa. Chọn Nhung mao để xem mạng mạch bên trong một nhung mao.',
  ['Chấm vàng minh họa glucose và axit amin đi vào mao mạch máu. Chấm xanh minh họa chylomicron đi vào mạch bạch huyết.',
   'Glucose và axit amin đi qua biểu mô, vào mao mạch rồi theo hệ tĩnh mạch cửa về gan.',
   'Tế bào hấp thu đóng gói phần lớn sản phẩm tiêu hóa lipid chuỗi dài thành chylomicron. Các hạt này đi vào bạch huyết trước khi vào máu.'][filter|| (active===14?1:active===15?2:0)]
 ][mode];
 $('hint').textContent=active?active+'. '+title(active)+' · '+R[active][1]:'Kéo để xoay 360° · Cuộn hoặc chụm để zoom';
 tabs.forEach((b,i)=>on(b,i===mode));filters.forEach((b,i)=>on(b,filter===i));
 makePins();
}
function named(){return width>=890&&height>=390}
function dist(){
 const aspect=cam.aspect;
 if(isolated&&active){
  const size=byId[active].geometry.boundingBox.getSize(new T.Vector3()).length()*1000;
  return Math.max(45,size*1.97/Math.min(aspect,1));
 }
 if(closeUp)return [0,139,95,151][mode]/Math.min(1,aspect);
 const span=[218,275,129,127][mode];
 return Math.max([473,350,267,450][mode],span*1.91/(aspect*(labels&&named()?.72:.94)));
}
function limits(){orbit.minDistance=dist0/2.25;orbit.maxDistance=dist0/.65}
function reset(immediate=false){
 spin(false);
 const damping=orbit.enableDamping;
 orbit.enableDamping=false;orbit.update(0);orbit.enableDamping=damping;
 const to=new T.Vector3(0,mode===0?5:0,0);
 let eye=[[.035,.05,1],[.62,.32,1],[1,.04,.075],[.03,.03,1]][mode];
 if(isolated&&active)byId[active].geometry.boundingBox.getCenter(to).add(byId[active].position).multiplyScalar(1000);
 if(closeUp){
  const centers=[null,[83,0,-20],[16,1,-19],[0,80,0]];
  to.set(...centers[mode]);eye=[null,[.38,.15,1],[1,.04,.075],[.05,.15,1]][mode];
 }
 if(isolated&&active===10&&mode===1)eye=[.42,.35,1];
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
 ticket++;wanted=mode;
 stage.setAttribute('aria-busy','false');$('loading').hidden=true;
}
async function change(v,k=0,f=0){
 const current=++ticket;wanted=v;
 if(!models[v]){
  stage.setAttribute('aria-busy','true');$('loading').textContent='Đang tải '+tabs[v].textContent.toLowerCase()+'…';
  $('loading').hidden=false;
  try{
   pending[v]??=prepare(v).finally(()=>{pending[v]=null});
   await pending[v];
  }catch(e){
   if(!signal.aborted&&current===ticket){
    stage.setAttribute('aria-busy','false');
    $('loading').textContent='Chưa tải được mô hình. Chọn lại chế độ để thử lại.';
   }
   return;
  }
 }
 if(current!==ticket||disposed||signal.aborted)return;
 const switched=mode!==v;
 cancelRequest();closeUp=false;mode=wanted=v;filter=f;active=k;isolated=false;fade=0;
 paint();reset(switched);
}
function choose(k){
 if(active===k){clear();return}
 change(viewFor(k,mode),k);
}
function clear(){cancelRequest();active=0;isolated=false;paint();reset()}
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
btn('clear',clear);
btn('match',()=>change(viewFor(active,mode),active));
btn('micro',()=>change(3));
btn('detail',()=>{cancelRequest();closeUp=!closeUp;active=0;fade=0;paint();reset()});
btn('solo',()=>{cancelRequest();closeUp=false;isolated=!isolated;paint();reset()});
tabs.forEach((b,i)=>b.onclick=()=>change(i));
filters.forEach((b,i)=>b.onclick=()=>{cancelRequest();active=0;filter=i;paint()});
btn('map',()=>{map=!map;paint()});
btn('labels',()=>{labels=!labels;on($('labels'),labels);resize()});
btn('spin',()=>spin(!orbit.autoRotate));
btn('reset',()=>change(mode));
btn('full',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await model.requestFullscreen()}
 catch{$('full').title='Trình duyệt không cho phép toàn màn hình'}
});
if(!document.fullscreenEnabled)$('full').hidden=true;
function setPlay(p){
 if(p)seekingEnd=false;
 playing=p;on($('play'),p);$('play').textContent=p?'Ⅱ Tạm dừng':'▶︎ Phát';invalidate();
}
btn('play',()=>setPlay(!playing));
$('seek').oninput=()=>{
 setPlay(false);clock=Number($('seek').value);seekingEnd=clock===6;
};

function showWave(){
 const t=seekingEnd?6:clock%6;
 const text=t.toFixed(1).replace('.',',')+' / 6 s';
 if($('time').textContent!==text)$('time').textContent=text;
 $('seek').value=t;
}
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
const coords=[null,[-41,88,-8],[55,22,61],[-55,-27,49],[-84,18,58],[-32,38,39],[-4,15,51],[24,6,45],[54,5,37],[83,-6,-23],[98,-14,-18],[-48,3,3],[46,39,5],[-25,104,3],[-22,-44,5],[1,20,8],[13,-76,1],[35,-29.8,4]]
const anchors=new Map();
const lines=$('lines'),ns='http://www.w3.org/2000/svg'
let cameraDirty=true
function makePins(){
 cameraDirty=true
 $('pins').querySelectorAll('button').forEach(b=>b.remove());lines.replaceChildren();pins=[]
 const groups=[[1,2,3],[4,5,6,7,8,9,10],[4,5,6,7,8,10],[11,12,13,14,15,16,17]][mode]
 const ids=isolated?[]:active?[active]:filter?sets[filter]:groups
 for(const k of ids){
  const m=byId[k];if(!m.visible)continue
  let p=new T.Vector3(),q=new T.Vector3(),best=Infinity,index=0,attr=m.geometry.attributes.position
  let anchor=coords[k]
  if(mode===2)anchor=({4:[19,37,47],5:[19,-8,54],6:[19,-39,31],7:[19,26,-32],8:[19,-19,-27],10:[19,0,-18]}[k]||anchor)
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
  if(cameraDirty&&!active&&!filter&&fade<.4){
    ray.setFromCamera(screen.set(projected.x,projected.y),cam)
    const first=ray.intersectObjects(meshes.filter(o=>o.visible&&o.material.opacity>.55),false)[0]
    const depth=cam.position.distanceTo(p.clone().applyMatrix4(m.matrixWorld))
    pin.occluded=first&&first.object!==m&&first.distance<depth-3
  }
  if(!active&&!filter&&fade<.4&&pin.occluded)hide=true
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
 if(e.key===' '&&hasMotion())setPlay(!playing);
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

function animateTissue(){
 const body=models[mode];
 if(mode===0){
  const weights=waveAt(clock);
  body.children.forEach(m=>{m.morphTargetInfluences=weights});
  showWave();
 }else if(mode===3){
  // Keep all layers and particle paths together above a fixed basal plane.
  const f=isolated?0:.012*(1-Math.cos(clock*Math.PI/2));
  body.scale.set(1000*(1+f*.3),1000*(1-f),1000*(1+f*.3));
  body.position.y=-94*f;
 }else{
  const phase=clock*Math.PI*(mode===2?.39:.5);
  byId[10].morphTargetInfluences[0]=Math.cos(phase);
  byId[10].morphTargetInfluences[1]=Math.sin(phase);
 }
}
function tick(t){
 frame=0;if(!visible||disposed||signal.aborted||document.hidden)return;
 const dt=last?clamp((t-last)/1000,0,.25):0;last=t;
 const animate=playing&&hasMotion();
 if(animate)clock+=dt*speed;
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
world.addEventListener('webglcontextlost',()=>{$('loading').hidden=false;$('loading').textContent='WebGL bị gián đoạn. Hãy chọn lại Ruột non.'},{signal});
controls.forEach(b=>b.disabled=false);
cam.position.set(0,0,400);resize();paint();reset(true);setPlay(playing);
$('loading').hidden=true;
return {dispose(){
 disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();orbit.dispose();

  meshes.forEach(release);
 data.dispose();flowMat.dispose();renderer.dispose();container.replaceChildren();
}};
}
