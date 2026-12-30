// Viewer adapted from the supplied EduMind brain project. The atlas, GLB
// and all region labels are kept together with their original attribution.
import * as T from './brain-assets/three-brain.js';
import {OrbitControls,GLTFLoader} from './brain-assets/three-brain.js';
import {regions as R} from './brain-regions.js';
import {brainLayout} from './brain-ui.js';
import {W,H,N,offset,loadPayload,isShown,viewFor,linked,bestSlice,period,splitAt,travel} from './brain-data.js';
const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v));
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const smooth=t=>t*t*(3-2*t);
const coords={1:[-43,38,26],2:[-47,-52,48],3:[-60,-20,-15],4:[-38,-90,11],5:[4,7,36],7:[-45,-10,50],8:[-45,-30,50],9:[0,19,20],10:[3,-19,8],11:[-4,-5,-10],12:[-29,-28,-13],13:[-24,-6,-20],14:[-14,15,10],15:[-28,3,1],16:[-21,-5,-4],17:[-9,11,-9],18:[-7,-25,-14],19:[-8,-21,-35],20:[-7,-39,-57],21:[-38,-67,-38],22:[-17,-45,21],23:[0,-14,2],24:[0,-44,-43]}

export async function mountBrain(container,signal){
 const {$,buttons,highlight,tabs}=brainLayout(container);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const controls=[...container.querySelectorAll('button,input')];
 controls.forEach(b=>b.disabled=true);
 const raw=await loadPayload('brain',signal);
 const gltf=await new GLTFLoader().parseAsync(raw,'');
 signal.throwIfAborted();
const body=gltf.scene.children[0],meshes=[]
body.scale.setScalar(1000)
body.traverse(m=>{if(m.isMesh){
 m.k=m.userData.region;m.h=m.userData.hemisphere
 m.material=m.material.clone();m.base=m.material.color.clone();m.material.side=T.DoubleSide
 m.material.roughness=.49
 m.material.onBeforeCompile=shader=>{
  shader.vertexShader="varying vec3 anatomical;\n"+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n anatomical=position*1000.;')
  shader.fragmentShader=`
   varying vec3 anatomical;
   float randCell(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float grain(vec3 p){
    vec3 f=fract(p),i=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(mix(randCell(i),randCell(i+vec3(1,0,0)),f.x),mix(randCell(i+vec3(0,1,0)),randCell(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(randCell(i+vec3(0,0,1)),randCell(i+vec3(1,0,1)),f.x),mix(randCell(i+vec3(0,1,1)),randCell(i+vec3(1)),f.x),f.y),f.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float tissue=grain(anatomical*.54)*.4+grain(anatomical*1.35)*.29+grain(anatomical*.21)*.31;
   diffuseColor.rgb*=1.+vec3(.21,.37,.34)*(tissue-.5);
  `)
 }
 meshes.push(m)
}})
const left=body.children[0],right=body.children[1]
const renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'low-power'})
const cam=new T.PerspectiveCamera(33,1,1,2500),scene=new T.Scene()
scene.add(body)
const orbit=new OrbitControls(cam,$('world'))
orbit.autoRotateSpeed=1.38;orbit.minDistance=10;orbit.maxDistance=1400
orbit.enableDamping=!reduced;orbit.dampingFactor=.16;orbit.zoomSpeed=.88
const light=new T.HemisphereLight(0xfffaf7,0xffebdf,1.14);scene.add(light)
scene.add(cam)
function sun(x,y,z,color,power){let l=new T.DirectionalLight(color,power);l.position.set(x,y,z);cam.add(l)}
sun(-3,6,4,0xfff9f0,1.24);sun(4,0,3,0xe9f2ff,.52);sun(2,4,-4,0xffe6dd,1.32)
const stage=$('stage'),world=$('world'),model=container.querySelector('#brain-model');
const btn=(id,fn)=>$(id).onclick=fn;
let mode=1,active=0,isolated=false,colors=false,labels=true,auto=false,fraction=0,phase=0,speed=1;
let dirty=true,raf=0,last=0,visible=true,disposed=false,width=1,height=1,baseDist=400;
let transition=null,anchors=[],scan,scanRequest,requestId=0,previous=null,drag;
const ray=new T.Raycaster(),mouse=new T.Vector2(),screen=new T.Vector3(),v=new T.Vector3();
const interactive=()=>!disposed&&!signal.aborted;
function invalidate(){
 dirty=true;
 if(interactive()&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(tick);
}
let navigating=false;
function markDirty(){dirty=true;}
orbit.addEventListener('change',markDirty);
orbit.addEventListener('start',()=>{navigating=true;transition=null;limits();spin(false);invalidate();});
orbit.addEventListener('end',()=>{navigating=false;invalidate();});
world.addEventListener('wheel',invalidate,{passive:true,signal});
world.addEventListener('pointermove',e=>{if(e.buttons)invalidate();},{signal});
function spin(value){
 orbit.autoRotate=value;
 pressed($('spin'),value);
 invalidate();
}
function info(){
 const mri=mode===3;
 $('world').hidden=$('pins').hidden=$('controls').hidden=mri;
 $('mri').hidden=$('slices').hidden=!mri;
 $('loading').hidden=!mri||!!scan;
 $('best').disabled=!active;
 $('solo').hidden=mri;
 $('solo').textContent=isolated?'Xem cùng não':'Xem riêng';
 $('match').textContent=mri?'Trở về 3D':'Xem MRI';
 pressed($('solo'),isolated);pressed($('labels'),labels);pressed($('colors'),colors);
 pressed($('play'),auto);pressed($('spin'),orbit.autoRotate);
 $('play').textContent=auto?'Ⅱ Tạm dừng':fraction>.0001?'Tiếp tục':'Tách bán cầu';
 tabs.forEach((b,i)=>pressed(b,i===mode));
 $('list').classList.toggle('colored',colors);
 highlight(active);
 $('title').textContent=isolated?R[active][0]:mri?'MRI T1 · Mẫu MNI152':auto||fraction?'Tách hai bán cầu':mode===1?'Mặt trong bán cầu phải':mode===2?'Cấu trúc vùng sâu':'Hai bán cầu đại não';
 $('explain').textContent=isolated?R[active][2]:mri?'Duyệt 153 lát cắt dọc, cách nhau 1 mm. Tọa độ âm ở bên trái cơ thể, dương ở bên phải. Chọn một vùng trên ảnh để xem chú thích.':auto||fraction?'Chuyển động tách lớp giúp quan sát các cấu trúc ở giữa. Hai bán cầu không tự tách ra trong hoạt động sinh lý.':mode===1?'Đã ẩn lớp ngoài của bán cầu trái và một số cấu trúc để thấy thể chai, đồi thị, thân não và tiểu não.':mode===2?'Đã ẩn lớp vỏ đại não. Chọn một vùng để làm nổi bật hoặc xem riêng cấu trúc bên trong.':'Bật Phân màu để phân biệt các thùy và vùng chức năng. Màu sắc được quy ước cho việc học.';
 $('hint').textContent=mri?'Lát cắt dọc · Phía trước ở bên trái ảnh':active?R[active][0]+' · '+R[active][1]:'Kéo để xoay 360° · Cuộn hoặc chụm để zoom';
}
function appearance(){
 for(const m of meshes){
  const {k,h,material:mat}=m;
  m.visible=isShown(k,h,mode,active,isolated);
  const focus=!!active&&linked(active,k);
  const ghost=!!active&&!focus&&!isolated&&(mode===2||[6,11,18].includes(active));
  if(mat.transparent!==ghost){mat.transparent=ghost;mat.needsUpdate=true;}
  mat.depthWrite=!ghost;mat.opacity=ghost?(mode===2?.14:.30):1;
  mat.color.copy(m.base);mat.emissive.set(0);
  if(colors)mat.color.set('#'+R[k][4]);
  if(focus){mat.color.set('#00aca3');mat.emissive.set('#00352f');}
  else if(active)mat.color.lerp(new T.Color(0xf5ddcc),.34);
 }
 body.updateMatrixWorld(true);setPins();info();invalidate();
}
function setSpace(value){
 fraction=clamp(value,0,1);
 left.position.x=-fraction*travel;right.position.x=fraction*travel;
 $('gap').value=fraction*100;
 const val=Math.round(fraction*100)+'%';
 if($('percent').textContent!==val)$('percent').textContent=val;
 dirty=true;
}
function bounds(){
 const box=new T.Box3();
 for(const mesh of meshes)if(mesh.visible)box.expandByObject(mesh);
 return box;
}
function cameraGoal(){
 const center=new T.Vector3(mode===1?12:0,5,19),dir=new T.Vector3(-1,.088,-.14);
 let distance=Math.max(325,397/cam.aspect);
 if(mode===0)dir.set(-1,.19,-.23);
 if(mode===0&&(auto||fraction)){
  dir.set(-.21,.61,-1);distance=Math.max(400,550/cam.aspect);
 }else if(mode===2){
  center.set(0,-21,32);dir.set(-1,.36,-.49);distance=Math.max(281,320/cam.aspect);
 }
 if(active===6)dir.set(-1,.03,0);
 if(active===4)dir.set(-.75,.12,1);
 if(active===1)dir.set(-1,.16,-.49);
 if(active===2)dir.set(-1,.54,.44);
 if(isolated){
  const box=bounds(),size=box.getSize(new T.Vector3());
  box.getCenter(center);
  distance=Math.max(35,size.length()*1.91*Math.max(1,1/cam.aspect));
  if([9,23,24].includes(active))dir.set(-1,.08,-.12);
 }
 return {center,dir:dir.normalize(),distance};
}
function syncZoom(){
 const z=clamp(baseDist/cam.position.distanceTo(orbit.target),.65,2.25);
 $('zoom').value=z;$('zoomval').textContent=Math.round(z*100)+'%';
}
function limits(){
 orbit.minDistance=baseDist/2.25;orbit.maxDistance=baseDist/.65;
}
function aim(immediate=false,initial=false){
 if(mode===3)return;
 // Flush drag inertia before interpolating a new view on the unit sphere.
 const d=orbit.enableDamping;orbit.enableDamping=false;orbit.update(0);orbit.enableDamping=d;
 const dest=cameraGoal();baseDist=dest.distance;
 if(initial){
  orbit.target.copy(dest.center);
  cam.position.copy(dest.dir).applyAxisAngle(new T.Vector3(0,1,0),-.27).multiplyScalar(baseDist*1.08).add(dest.center);
 }
 const from=cam.position.clone().sub(orbit.target),startDistance=from.length();
 const quat=new T.Quaternion().setFromUnitVectors(from.normalize(),dest.dir);
 transition={time:0,duration:initial?1.15:.56,start:orbit.target.clone(),from,startDistance,quat,dest};
 orbit.minDistance=1;orbit.maxDistance=2600;
 if(immediate||reduced)stepCamera(10);
 invalidate();
}
function stepCamera(dt){
 const a=transition;if(!a)return;
 a.time+=dt;
 const t=smooth(clamp(a.time/a.duration,0,1));
 orbit.target.lerpVectors(a.start,a.dest.center,t);
 cam.position.copy(a.from).applyQuaternion(new T.Quaternion().slerp(a.quat,t))
  .multiplyScalar(a.startDistance+(a.dest.distance-a.startDistance)*t).add(orbit.target);
 cam.lookAt(orbit.target);
 if(t===1){transition=null;limits();orbit.update(0);}
 dirty=true;
}
function resize(){
 width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);
 const z=baseDist/cam.position.distanceTo(orbit.target);
 cam.aspect=width/height;cam.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7,Math.sqrt(2100000/(width*height))));
 renderer.setSize(width,height,false);
 if(mode!==3&&!transition){
  baseDist=cameraGoal().distance;limits();
  cam.position.sub(orbit.target).setLength(baseDist/clamp(z,.65,2.25)).add(orbit.target);orbit.update(0);
 }else if(transition){transition.dest=cameraGoal();baseDist=transition.dest.distance;}
 const scale=Math.min(width/W,height/H);$('scan').style.width=(W*scale)+'px';$('scan').style.height=(H*scale)+'px';
 invalidate();
}
function setPins(){
 $('pins').replaceChildren();anchors=[];
 if(isolated||mode===3)return;
 const ids=active?[active]:mode===1?[9,10,11,19,20,21,5]:mode===0?[1,2,3,4,21,20]:[9,12,13,15,21,20,22];
 for(const k of ids){
  const m=meshes.find(m=>m.visible&&m.k===k);if(!m)continue;
  const pos=m.geometry.attributes.position,[x,y,z]=coords[k]||[-35,0,0];
  let best=Infinity;const p=new T.Vector3();
  for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i);
   const dist=(1000*v.x-x)**2+(1000*v.y-z)**2+(1000*v.z+y)**2;
   if(dist<best){best=dist;p.copy(v);}
  }
  const b=document.createElement('button');b.type='button';b.textContent=k;b.className='model-pin';b.title=R[k][0];b.setAttribute('aria-label',R[k][0]);b.classList.toggle('active',!!active);
  b.onclick=()=>choose(k);$('pins').append(b);anchors.push({b,m,p});
 }
}
function hits(x,y){
 ray.setFromCamera(mouse.set(x,y),cam);
 return ray.intersectObjects(meshes.filter(m=>m.visible),false);
}
function updatePins(moving){
 const occupied=[];
 for(const {b,m,p} of anchors){
  if(!labels||(!active&&(moving||navigating||auto||orbit.autoRotate||transition))){b.hidden=true;continue;}
  screen.copy(p).applyMatrix4(m.matrixWorld).project(cam);
  const x=(screen.x+1)*width/2,y=(1-screen.y)*height/2;
  let hide=x<14||x>width-14||y<14||y>height-14||screen.z>1||occupied.some(([a,b])=>Math.hypot(a-x,b-y)<30);
  if(!hide&&!active){const first=hits(screen.x,screen.y)[0];if(first&&first.object.k!==m.k)hide=true;}
  b.hidden=hide;if(!hide){occupied.push([x,y]);b.style.left=x+'px';b.style.top=y+'px';}
 }
}
function change(next,k=0,solo=false){
 requestId++;mode=next;active=k;isolated=solo;auto=false;phase=0;transition=null;
 spin(false);setSpace(0);appearance();aim();
}
function choose(k,keep=false){
 if(mode===3){
  active=k;info();
  if(scan){if(!keep)$('slice').value=bestSlice(scan,k);drawMRI();}
  return;
 }
 if(k===active&&!keep){change(mode);return;}
 if(!k){change(mode);return;}
 const target=viewFor(k);
 const reframe=target!==mode||isolated||auto||fraction||k<=8||active<=8&&active>0;
 if(reframe)change(target,k);
 else{active=k;spin(false);appearance();}
}
function play(){
 if(mode===3)return;
 if(auto){auto=false;info();invalidate();return;}
 const opening=mode!==0||active||isolated||fraction===0;
 active=0;mode=0;isolated=false;auto=true;spin(false);
 if(opening){phase=0;setSpace(0);}
 appearance();
 if(opening)aim();
}
function dragGap(){
 const value=Number($('gap').value)/100;
 const move=mode!==0||!!active||isolated||(!fraction&&!auto)||value===0;
 active=0;mode=0;isolated=false;auto=false;spin(false);
 setSpace(value);phase=Math.acos(1-2*value);
 if(move){appearance();aim();}else{info();invalidate();}
}
function drawMRI(){
 if(mode!==3||!scan)return;
 const x=Number($('slice').value),base=(80+x)*N;
 $('mm').textContent=(x>0?'+':'')+x+' mm';
 const ctx=$('scan').getContext('2d'),img=ctx.createImageData(W,H);
 let hit=false;
 for(let i=0;i<N;i++){
  const c=scan[base+i],yes=active&&linked(active,scan[offset+base+i]);
  if(yes)hit=true;
  img.data[4*i]=yes?c*.24:12+c*.94;
  img.data[4*i+1]=yes?119+c*.52:23+c*.91;
  img.data[4*i+2]=yes?126+c*.39:32+c*.87;
  img.data[4*i+3]=255;
 }
 ctx.putImageData(img,0,0);
 $('hint').textContent=(active?(hit?R[active][0]:'Vùng đã chọn nằm ngoài lát cắt này'):'Mẫu MNI152')+' · Phía trước ở bên trái ảnh';
}
async function openMRI(){
 if(mode!==3)previous={mode,active,isolated};
 change(3,active);const ticket=requestId;
 $('loading').textContent='Đang tải các lát cắt MRI…';
 $('slice').disabled=$('mid').disabled=true;
 try{
  scanRequest??=loadPayload('mri',signal);
  const data=await scanRequest;
  if(!interactive()||ticket!==requestId||mode!==3)return;
  scan=data;$('loading').hidden=true;
  $('slice').disabled=$('mid').disabled=false;
  $('slice').value=bestSlice(scan,active);drawMRI();
 }catch(e){
  scanRequest=null;
  if(interactive()&&ticket===requestId)$('loading').textContent='Chưa tải được MRI. Nhấn Lát cắt MRI để thử lại.';
 }
}
function back(){
 if(mode!==3)return;
 if(previous?.active===active)change(previous.mode,active,previous.isolated);
 else change(active?viewFor(active):1,active);
}
function clear(){
 if(mode===3){active=0;info();drawMRI();}
 else change(mode);
}
function zoomTo(z){
 transition=null;limits();spin(false);
 cam.position.sub(orbit.target).setLength(baseDist/z).add(orbit.target);orbit.update(0);invalidate();
}
function tick(now){
 raf=0;if(!interactive()||!visible||document.hidden||mode===3)return;
 const dt=last?Math.min(.10,(now-last)/1000):0;last=now;
 if(auto){
  phase=(phase+dt*speed*2*Math.PI/period)%(Math.PI*2);
  setSpace(splitAt(phase));
 }
 let inertia=false;
 if(transition)stepCamera(dt);
 else inertia=orbit.update(dt*speed);
 if(dirty){
  renderer.render(scene,cam);updatePins(inertia);syncZoom();dirty=inertia;
 }
 if(auto||transition||inertia||orbit.autoRotate){if(!raf)raf=requestAnimationFrame(tick);}else last=0;
}
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
tabs.forEach((b,i)=>b.onclick=()=>i===3?openMRI():change(i));
btn('clear',clear);
btn('match',()=>mode===3?back():openMRI());btn('back',back);
btn('mid',()=>{$('slice').value=0;drawMRI();});
btn('best',()=>{if(scan){$('slice').value=bestSlice(scan,active);drawMRI();}});
$('slice').oninput=drawMRI;
$('scan').onclick=e=>{
 if(!scan)return;
 const rect=$('scan').getBoundingClientRect();
 const x=clamp(Math.floor((e.clientX-rect.left)/rect.width*W),0,W-1);
 const y=clamp(Math.floor((e.clientY-rect.top)/rect.height*H),0,H-1);
 const id=scan[offset+(80+Number($('slice').value))*N+y*W+x];
 if(id)choose(id,true);
};
$('scan').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();$('slice').value=Number($('slice').value)+(e.key==='ArrowLeft'?-1:1);drawMRI();
 }
};
btn('solo',()=>{if(active)change(viewFor(active),active,!isolated);});
btn('play',play);btn('reset',()=>change(mode));
btn('spin',()=>spin(!orbit.autoRotate));
btn('colors',()=>{colors=!colors;appearance();});
btn('labels',()=>{labels=!labels;pressed($('labels'),labels);invalidate();});
$('gap').oninput=dragGap;
$('speed').oninput=()=>{speed=Number($('speed').value);$('rate').textContent=speed+'×';};
$('zoom').oninput=()=>zoomTo(Number($('zoom').value));
btn('full',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await model.requestFullscreen();}
 catch{$('full').title='Trình duyệt không cho phép toàn màn hình';}
});
world.onpointerdown=e=>{drag=e.isPrimary?[e.clientX,e.clientY]:null;};
world.onpointercancel=()=>{drag=null;};
world.onpointerup=e=>{
 const start=drag;drag=null;
 if(!start||e.button!==0||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
 const r=world.getBoundingClientRect();
 const results=hits((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
 const hit=results.find(h=>!h.object.material.transparent)||results[0];
 if(hit)choose(hit.object.k);
};
world.onkeydown=e=>{
 if(![' ','0','Escape','+','=','-','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();
 if(e.key===' ')play();
 else if(e.key==='Escape')clear();
 else if(e.key==='0')change(mode);
 else if(['+','=','-'].includes(e.key))zoomTo(clamp(Number($('zoom').value)*(e.key==='-'?.92:1.09),.65,2.25));
 else{
  transition=null;limits();spin(false);
  const spherical=new T.Spherical().setFromVector3(v.copy(cam.position).sub(orbit.target));
  spherical.theta+=e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0;
  spherical.phi+=e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0;
  cam.position.setFromSpherical(spherical.makeSafe()).add(orbit.target);orbit.update(0);invalidate();
 }
};
function visibility(){last=0;cancelAnimationFrame(raf);raf=0;invalidate();}
const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);
const intersection=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);visibility();});intersection.observe(stage);
document.addEventListener('visibilitychange',visibility,{signal});
world.addEventListener('webglcontextlost',()=>{$('loading').hidden=false;$('loading').textContent='WebGL bị gián đoạn. Hãy chọn lại Não.';},{signal});
controls.forEach(b=>b.disabled=false);
cam.position.set(-360,33,-34);orbit.target.set(12,5,19);
orbit.update(0);resize();appearance();aim(false,true);
return {dispose(){
 disposed=true;cancelAnimationFrame(raf);resizeObserver.disconnect();intersection.disconnect();orbit.dispose();
 meshes.forEach(m=>{m.geometry.dispose();m.material.dispose();});
 renderer.dispose();container.replaceChildren();
}};
}
