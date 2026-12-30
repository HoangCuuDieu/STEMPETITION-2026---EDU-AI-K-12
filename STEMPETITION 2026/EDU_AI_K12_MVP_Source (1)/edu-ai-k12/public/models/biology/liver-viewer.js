// Adapted from the supplied EduMind Gan_3D viewer. Both models use the same camera and controls.
import * as T from './liver-assets/three-liver.js';
import {GLTFLoader,OrbitControls} from './liver-assets/three-liver.js';
import {regions as R} from './liver-regions.js';
import {loadLiver,sets,viewFor,isVisible,breathAt,flowAt} from './liver-data.js';
import {fitCava,shadeGroove} from './liver-cava.js';
import {liverLayout} from './liver-ui.js';
const on=(el,x)=>el.setAttribute('aria-pressed',String(x));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function mountLiver(container,signal){
const {$,tabs,buttons,highlight}=liverLayout(container);
const model=container.querySelector('#liver-model'),world=$('world'),stage=$('stage');
const controls=container.querySelectorAll('button,input');
controls.forEach(b=>b.disabled=true);
const btn=(id,fn)=>$(id).onclick=fn;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const {gan,lobule,flow}=await loadLiver(signal,(done,total)=>{
 if(!signal.aborted)$('loading').textContent=done===total?'Đang dựng mô hình gan…':'Đang tải dữ liệu gan · '+Math.round(100*done/total)+'%';
});
const flows=JSON.parse(new TextDecoder().decode(flow));
const loader=new GLTFLoader();
const models=await Promise.all([gan,lobule].map(async raw=>(await loader.parseAsync(raw,'')).scene.children[0]));
signal.throwIfAborted();
const scene=new T.Scene(),meshes=[],byId={}
for(let body of models){
 body.scale.setScalar(1000);scene.add(body)
 body.traverse(m=>{
  if(!m.isMesh)return
  m.k=m.userData.region;m.base=m.material.color.clone()
  m.material.forceSinglePass=true
  m.geometry.computeBoundingBox();meshes.push(m);byId[m.k]=m
 })
}
// Clone positions before fitting so the cached source remains unchanged on remount.
for(const k of [8,9]){
 const g=byId[k].geometry;
 g.setAttribute('position',g.attributes.position.clone());
 g.setAttribute('normal',g.attributes.normal.clone());
}
fitCava(byId[8].geometry.attributes.position,byId[9].geometry.attributes.position,flows);
for(const k of [8,9]){
 const g=byId[k].geometry;
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
}
for(const k of [1,4]){
 const g=byId[k].geometry;
 g.setAttribute('color',g.attributes.color.clone());
 shadeGroove(g.attributes.position,g.attributes.color);
}
const renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true,powerPreference:'high-performance'})
const cam=new T.PerspectiveCamera(32,1,.8,2500),orbit=new OrbitControls(cam,$('world'))
const ctx=renderer.getContext(),debug=ctx.getExtension('WEBGL_debug_renderer_info')
const soft=debug&&/swiftshader|llvmpipe|software/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL))
orbit.enableDamping=!soft&&!reduced;orbit.dampingFactor=.135;orbit.autoRotateSpeed=1.55;orbit.minDistance=18;orbit.maxDistance=1500;orbit.zoomSpeed=.86
scene.add(cam,new T.HemisphereLight(0xfff1ea,0xe4e6f3,1.28))
function sun(x,y,z,color,power){const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);cam.add(light)}
sun(-4,5,4,0xffe9dd,1.76);sun(4,2,1,0xf0f6ff,.85);sun(2,4,-4,0xffe7db,2.34);sun(-2,-3,3,0xffece9,.38)
let mode=0,filter=0,active=0,isolated=false,map=false,labels=true,dirty=true,playing=!reduced,clock=0,last=0,dist0=400,fade=0,pins=[],moving=false
const mobile=matchMedia('(max-width:840px)')
const title=id=>R[id][0]

let seekingEnd=false;
let frame=0,disposed=false,visible=true,transition=null,width=1,height=1,speed=1;
function invalidate(){
 dirty=true;
 if(!frame&&visible&&!document.hidden&&!signal.aborted&&!disposed)frame=requestAnimationFrame(tick);
}
function spin(x){orbit.autoRotate=x;on($('spin'),x);invalidate()}
const filters=[...$('filters').children];
function engage(k){return !filter||sets[filter].includes(k)}
function hasFlow(){return mode>=2||fade>.18||isolated}
const flowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
 vertexShader:`attribute vec3 tint;varying vec3 c;attribute float diameter;void main(){c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=diameter;}`,
 fragmentShader:`varying vec3 c;void main(){float t=distance(gl_PointCoord,vec2(.5))*2.;float a=(1.-smoothstep(.25,1.,t))*.98;gl_FragColor=vec4(mix(c,vec3(1.),(1.-smoothstep(.0,.54,t))*.94),a);}`})
const data=new T.BufferGeometry(),spots=new T.Points(data,flowMat)
spots.renderOrder=10;spots.frustumCulled=false;scene.add(spots)
const points=[]
for(let [id,len,path] of flows){
 let n=Math.max(1,Math.round(len/(id>=19?55:43)))
 for(let j=0;j<n;j++)points.push({id,len,path,seed:j/n+points.length*.618033})
}
const xyz=new T.BufferAttribute(new Float32Array(3*points.length),3),rgb=new T.BufferAttribute(new Float32Array(3*points.length),3),diam=new T.BufferAttribute(new Float32Array(points.length),1)
data.setAttribute('position',xyz);data.setAttribute('tint',rgb);data.setAttribute('diameter',diam)
function drawFlow(){
 let n=0
 if(hasFlow())for(const point of points){
 const {id}=point;
 if(!byId[id].visible||!engage(id)||active&&active!==id)continue

 const radius=flowAt(point,clock,xyz,n);
 const col=sets[3].includes(id)?[.91,1,.21]:[8,9,24].includes(id)?[.24,.82,1]:[10,20].includes(id)?[.84,.64,1]:[1,.55,.35]
 rgb.setXYZ(n,...col)
 diam.setX(n,renderer.getPixelRatio()*(4+Math.min(5,radius*.92))*(mobile.matches?.77:1));n++
 }
 spots.position.copy(models[mode===3?1:0].position)
 data.setDrawRange(0,n);xyz.needsUpdate=rgb.needsUpdate=diam.needsUpdate=true
}
function updateMaterials(){
 const micro=mode===3
 models[0].visible=!micro;models[1].visible=micro
 for(const m of meshes){
 const k=m.k,s=m.material,skin=k<=7,oldMap=s.map,oldSide=s.side,oldTransparent=s.transparent

 m.visible=isVisible(k,mode,filter,active,isolated)
 if(!m.visible)continue
 s.color.copy(m.base);s.emissive.set(0)
 if(k<=4){s.side=isolated?T.DoubleSide:T.FrontSide;s.cachedMap??=s.map;s.map=s.cachedMap
 if(map){s.map=null;s.color.set('#'+R[k][4]).multiplyScalar(1.04)}
 }
 if(map&&k>4)s.color.set('#'+R[k][4])
 let opacity=skin&&!isolated?1-fade:1
 if(micro&&filter&&k===19)opacity=.17
 if(active&&!isolated){
  if(k===active){opacity=skin?1-fade:1;s.emissive.set(k<=4?'#661f0e':'#3f3009');s.color.multiplyScalar(1.26)}
  else if(active>7&&active!==12&&mode!==1)opacity=Math.min(opacity,skin?.072:.18)
  else if(active>=5&&skin)opacity=Math.min(opacity,.49)
  else s.color.multiplyScalar(.71)
 }
 if(opacity<.015)m.visible=false
 s.opacity=opacity;s.transparent=opacity<.998;s.depthWrite=!s.transparent
 m.renderOrder=skin?3:0;
 if(oldMap!==s.map||oldSide!==s.side||oldTransparent!==s.transparent)s.needsUpdate=true
 }

 invalidate();
}
function paint(){
 updateMaterials();
 highlight(active);
 $('list').classList.toggle('colored',map);
 $('solo').textContent=isolated?(mode===3?'Xem cùng tiểu thùy':'Xem cùng gan'):'Xem riêng';
 on($('solo'),isolated);on($('labels'),labels);on($('map'),map);
 $('filters').hidden=mode<2||isolated;
 $('resp').hidden=$('opacity').hidden=mode===3||isolated;
 $('legend').hidden=!hasFlow()||isolated;
 $('gap').value=Math.round(100*fade);$('pct').textContent=$('gap').value+'%';
 $('title').textContent=[
  'Gan và nhịp thở','Mặt tạng của gan','Mạch máu và đường mật','Tiểu thùy gan cổ điển'
 ][mode];
 $('explain').textContent=[
  'Khi hít vào, cơ hoành hạ xuống và gan di chuyển nhẹ theo. Ở góc nhìn chính diện, thùy phải nằm bên trái màn hình. Tăng độ trong để thấy các nhánh mạch bên trong.',
  'Quan sát từ dưới và sau. Tìm thùy vuông cạnh túi mật và thùy đuôi sát tĩnh mạch chủ dưới. Chọn từng cấu trúc để xem vị trí và chức năng.',
  ['Các chấm sáng biểu thị hướng dòng chảy. Chọn Máu vào, Máu ra hoặc Đường mật để theo dõi từng hệ thống.',
   'Tĩnh mạch cửa đưa máu giàu chất dinh dưỡng từ hệ tiêu hóa đến gan. Động mạch gan cung cấp máu giàu oxy. Hai nguồn máu hòa trộn trong xoang gan.',
   'Máu từ các tĩnh mạch trung tâm đi qua các nhánh thu thập, về tĩnh mạch gan, rồi đổ vào tĩnh mạch chủ dưới.',
   'Gan tạo mật, túi mật dự trữ và cô đặc mật. Các chấm sáng minh họa lúc túi mật co, đưa mật qua ống túi mật vào ống mật chủ. Khi dự trữ, dòng qua ống túi mật có thể đảo chiều.'][filter],
  ['Máu chảy từ ngoại vi về tĩnh mạch trung tâm. Mật đi theo chiều ngược lại, từ tế bào gan về các ống mật ở khoảng cửa.',
   'Tại khoảng cửa, các nhánh nhỏ của tĩnh mạch cửa và động mạch gan đưa máu vào mạng xoang giữa các bè tế bào gan.',
   'Tĩnh mạch trung tâm thu máu từ các xoang gan. Máu tiếp tục đi vào hệ tĩnh mạch gan.',
   'Tế bào gan tiết mật vào vi quản mật. Mật chảy về phía ngoại vi và được thu vào các ống mật nhỏ ở khoảng cửa.'][filter]
 ][mode];
 $('hint').textContent=active?active+'. '+title(active)+' · '+R[active][1]:mode<2?'Kéo để xoay 360° · Cuộn hoặc chụm để zoom':'Chấm sáng chỉ hướng dòng chảy · Kéo để xoay 360°';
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
 const span=mode===3?222:264;
 return Math.max(mode===0?345:mode===3?407:425,span*1.87/(aspect*(labels&&named()?.72:.94)));
}
function limits(){orbit.minDistance=dist0/2.25;orbit.maxDistance=dist0/.65}
function reset(immediate=false){
 spin(false);
 const damping=orbit.enableDamping;
 orbit.enableDamping=false;orbit.update(0);orbit.enableDamping=damping;
 const to=new T.Vector3(0,-3,0);
 let eye=[[-.08,-.09,1],[.12,-1,-.55],[.19,-.28,1],[.34,1,.51]][mode];
 if(isolated&&active)byId[active].geometry.boundingBox.getCenter(to).multiplyScalar(1000);
 if(isolated&&[3,4,6,7,12,18].includes(active))eye=[.27,-.78,-1];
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
function change(v,k=0,f=0){
 const switched=(mode===3)!==(v===3);
 mode=v;filter=f;active=k;isolated=false;fade=mode===2?.91:0;
 paint();reset(switched);
}
function choose(k){
 if(active===k){clear();return}
 const v=viewFor(k);
 if(mode!==v||isolated||filter)change(v,k);
 else{active=k;if(k<=7&&fade>.7)fade=0;paint();reset()}
}
function clear(){active=0;isolated=false;paint();reset()}
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
btn('clear',clear);
btn('match',()=>change(viewFor(active),active));
btn('solo',()=>{isolated=!isolated;paint();reset()});
tabs.forEach((b,i)=>b.onclick=()=>change(i));
filters.forEach((b,i)=>b.onclick=()=>{active=0;filter=i;paint()});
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
 setPlay(false);clock=Number($('seek').value);seekingEnd=clock===5;
};
function showBreath(){
 const t=seekingEnd?5:clock%5;
 const phase=t<2?'Hít vào':'Thở ra';
 const text=t.toFixed(1).replace('.',',')+' / 5 s';
 if($('phase').textContent!==phase)$('phase').textContent=phase;
 if($('time').textContent!==text)$('time').textContent=text;
 $('seek').value=t;
}
$('gap').oninput=()=>{
 fade=Number($('gap').value)/100;$('pct').textContent=$('gap').value+'%';
 if(active&&active<=7&&fade>.98){active=0;paint();return}
 $('legend').hidden=!hasFlow();updateMaterials();makePins();
};
$('speed').oninput=()=>{speed=Number($('speed').value);$('rate').textContent=speed+'×'};
function zoomTo(z){
 transition=null;limits();spin(false);
 cam.position.sub(orbit.target).setLength(dist0/clamp(z,.65,2.25)).add(orbit.target);orbit.update(0);invalidate();
}
$('zoom').oninput=()=>zoomTo(Number($('zoom').value));
const ray=new T.Raycaster(),screen=new T.Vector2(),projected=new T.Vector3()
const coords=[null,[-70,11,58],[62,25,47],[-8,-22,31],[-2,-4,-32],[20,30,52],[17,-17,32],[10,2,-33],[-17,10,-69],[-53,30,-23],[7,-64,-15],[22,-53,-4],[-42,-43,58],[-42,7,2],[37,15,10],[-6,-9,6],[-17,-17,10],[-8,-49,-2],[-38,-21,28],[-58,16,21],[97,20,-6],[43.5,21,87],[-89,19,-2],[-22,13,-42],[0,22,0],[26,16,-37],[41,17,0]]
const anchors=new Map();
const lines=$('lines'),ns='http://www.w3.org/2000/svg'
let cameraDirty=true
function makePins(){
 cameraDirty=true
 $('pins').querySelectorAll('button').forEach(b=>b.remove());lines.replaceChildren();pins=[]
 const groups=mode===0?[1,2,5,12,10,11]:mode===1?[1,2,3,4,8,12,17,6]:mode===2?[8,9,10,11,12,13,14,17]:[19,20,21,22,23,24,25,26]
 const ids=isolated?[]:active?[active]:filter?sets[filter]:groups
 for(const k of ids){
  const m=byId[k];if(!m.visible)continue
  let p=new T.Vector3(),q=new T.Vector3(),best=Infinity,attr=m.geometry.attributes.position
  let anchor=coords[k]
  if(mode===1)anchor=({1:[-87,-17,-32],2:[68,12,-5],3:[-6,-22,30],4:[-6,-6,-19],6:[17,-13,43],12:[-44,-43,45],8:[-20,3,-60],17:[-8,-55,-4]}[k]||anchor)
  if(mode===2)anchor=({8:[-23,-8,-42],10:[-2,-36,-10],11:[18,-50,-3],12:[-40,-40,56],13:[-62,12,22]}[k]||anchor)
  const key=mode*100+k;
  if(anchors.has(key))p=anchors.get(key);
  else{
  let ref=new T.Vector3(...anchor)
  for(let i=0;i<attr.count;i++){
   q.fromBufferAttribute(attr,i).multiplyScalar(1000)
   const d=q.distanceToSquared(ref);if(d<best){best=d;p.copy(q)}
  }
  p.multiplyScalar(.001);anchors.set(key,p);
  }
  const b=document.createElement('button'),line=document.createElementNS(ns,'path'),dot=document.createElementNS(ns,'circle')
  b.className='model-pin'+(active?' active':'');b.title=title(k);b.setAttribute('aria-label',title(k));b.onclick=()=>choose(k)
  dot.setAttribute('r',3.4);line.setAttribute('fill','none')
  lines.append(line,dot);$('pins').append(b)
  pins.push({p,m,k,b,line,dot})
 }
}
function drawLabels(inertia){
 const w=width,h=height,mini=!named()
 $('pins').classList.toggle('named',!mini);
 $('pins').hidden=!labels||orbit.autoRotate||moving||isolated||!!transition||inertia
 if($('pins').hidden)return
 const sides=[[],[]],occupied=[]
 for(const pin of pins){
  const {p,k,m,b,line,dot}=pin
  projected.copy(p).applyMatrix4(m.matrixWorld).project(cam)
  let x=(projected.x+1)*w/2,y=(1-projected.y)*h/2
  let hide=(m.material.opacity<.018)||x<12||x>w-12||y<14||y>h-14||projected.z>1||mini&&occupied.some(([a,c])=>Math.hypot(a-x,c-y)<30)
  if(cameraDirty&&!active&&mode<=1&&fade<.4){
    ray.setFromCamera(screen.set(projected.x,projected.y),cam)
    const first=ray.intersectObjects(meshes.filter(o=>o.k<19&&o.visible&&o.material.opacity>.55),false)[0]
    const depth=cam.position.distanceTo(p.clone().applyMatrix4(m.matrixWorld))
    pin.occluded=first&&first.object!==m&&first.distance<depth-3
  }
  if(!active&&mode<=1&&fade<.4&&pin.occluded)hide=true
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
 if(e.key===' ')setPlay(!playing);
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
 const animate=playing&&((!isolated&&mode!==3)||!active||points.some(p=>p.id===active));
 if(animate)clock+=dt*speed;
 let inertia=false;
 if(transition)stepCamera(dt);else inertia=orbit.update(dt*speed);
 if(dirty||animate||inertia){
  if(!isolated&&mode!==3)showBreath();
  const f=isolated?0:breathAt(clock);
  models[0].position.set(0,-7*f,1.5*f);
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
world.addEventListener('webglcontextlost',()=>{$('loading').hidden=false;$('loading').textContent='WebGL bị gián đoạn. Hãy chọn lại Gan.'},{signal});
controls.forEach(b=>b.disabled=false);
cam.position.set(0,0,400);resize();paint();reset(true);setPlay(playing);
$('loading').hidden=true;
return {dispose(){
 disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();orbit.dispose();
 const textures=new Set();
 for(const m of meshes){
  for(const value of Object.values(m.material))if(value?.isTexture)textures.add(value);
  m.geometry.dispose();m.material.dispose();
 }
 for(const texture of textures){texture.dispose();texture.image?.close?.()}
 data.dispose();flowMat.dispose();renderer.dispose();container.replaceChildren();
}};
}
