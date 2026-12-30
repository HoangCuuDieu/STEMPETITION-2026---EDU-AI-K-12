// EduMind • Phoi_3D.glb. Keep the source data intact. Fit the diaphragm
// to both lung bases at load time, preserving the original Breathing keys.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const TAU=Math.PI*2;
export const LUNG_PINS=[
 {name:'Cơ hoành',mesh:2,vertex:3816,description:'Khi hít vào, cơ hoành co và hạ xuống, làm tăng thể tích lồng ngực. Khi thở ra nhẹ nhàng, cơ hoành giãn và vồng lên.'},
 {name:'Khí quản',mesh:5,vertex:3771,description:'Ống dẫn khí nối thanh quản với hai phế quản chính. Các vòng sụn hình chữ C giúp giữ đường dẫn khí mở.'},
 {name:'Phổi phải',mesh:0,vertex:6121,description:'Gồm ba thùy trên, giữa và dưới. Khi nhìn từ phía trước, phổi phải nằm bên trái màn hình.'},
 {name:'Tiểu phế quản',mesh:7,vertex:30576,description:'Các nhánh dẫn khí nhỏ trong phổi. Không khí đi qua những nhánh này để tới phế nang, nơi diễn ra trao đổi khí.'},
 {name:'Phổi trái',mesh:1,vertex:1189,description:'Gồm thùy trên và thùy dưới. Bờ trước có khuyết tim tạo khoảng trống cho tim.'},
 {name:'Phế quản',mesh:7,vertex:8717,description:'Khí quản chia thành hai phế quản chính. Mỗi phế quản đi vào một phổi rồi phân nhánh nhỏ dần.'}
];
export const MODES=['Bề mặt','Xuyên thấu','Phế quản'];
export function pinVisible(i,mode){
 const mesh=LUNG_PINS[i].mesh;
 return !(mode===2&&mesh<2||mode===0&&mesh===7);
}
// Decode delta-coded component planes once. No topology simplification.
export function unpackLungs(m,raw){
 if(raw.byteLength!==m.bytes||m.meshes.length!==8||m.textures.length!==6||m.duration!==5)throw Error('Dữ liệu phổi chưa đầy đủ.');
 const bytes=new Uint8Array(raw);
 let offset=0;
 function read(Type,n,c){
  const arr=new Type(n*c),out=new Uint8Array(arr.buffer),row=c*Type.BYTES_PER_ELEMENT;
  for(let j=0;j<row;j++)for(let i=j;i<out.length;i+=row)out[i]=bytes[offset++];
  for(let i=c;i<arr.length;i++)arr[i]+=arr[i-c];
  return arr;
 }
 const meshes=m.meshes.map(mesh=>{
  if(offset!==mesh.offset)throw Error('Dữ liệu lưới phổi không khớp.');
  const n=mesh.vertices;
  return {...mesh,pos:read(Int16Array,n,3),normal:read(Int8Array,n,3),tangent:read(Int8Array,n,4),
   uv:read(Uint16Array,n,2),color:read(Uint8Array,n,3),rise:mesh.morph?read(Int16Array,n,3):null,
   riseNormal:mesh.morph?read(Int8Array,n,3):null,index:read(Uint16Array,mesh.indices,1)};
 });
 if(offset!==m.textures[0].offset)throw Error('Lỗi vị trí dữ liệu bề mặt.');
 const images=m.textures.map(t=>new Blob([bytes.subarray(t.offset,t.offset+t.bytes)],{type:'image/webp'}));
 return {meshes,images,keys:new Float32Array(raw.slice(m.clipOffset)),duration:m.duration};
}
// The original diaphragm intersects both basal surfaces. The replacement
// positions follow the lower envelope of the two lungs and bronchial tree
// at both ends of the breath. Reuse the source triangles, UVs and colours.
function fitDiaphragm(mesh,raw){
 const n=mesh.vertices*3;
 if(mesh.name!=='Diaphragm'||mesh.vertices!==6215||raw.byteLength!==n*7)throw Error('Dữ liệu cơ hoành không khớp.');
 mesh.pos=new Int16Array(raw,0,n);
 mesh.rise=new Int16Array(raw,2*n,n);
 mesh.normal=new Int8Array(raw,4*n,n);
 const end=new Int8Array(raw,5*n,n),tangent=new Int8Array(raw,6*n,n);
 mesh.riseNormal=new Int16Array(n);
 for(let i=0;i<n;i++){
  mesh.riseNormal[i]=Math.round((end[i]-mesh.normal[i])*192/127);
  mesh.tangent[i+Math.floor(i/3)]=tangent[i];
 }
}
let cache;
export async function loadLungs(signal){
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 if(cache)return cache;
 const get=async file=>{
  const response=await fetch(new URL('./lung-assets/'+file,import.meta.url),{signal});
  if(!response.ok)throw Error('Không tải được mô hình phổi ('+response.status+').');
  return response;
 };
 const [m,fit]=await Promise.all([get('manifest.json').then(r=>r.json()),get('diaphragm.bin').then(r=>r.arrayBuffer())]);
 const parts=await Promise.all(m.parts.map(async p=>{
  const chunk=await(await get(p.file)).arrayBuffer();
  if(chunk.byteLength!==p.bytes)throw Error('Thiếu một phần mô hình phổi.');
  return chunk;
 }));
 if(!globalThis.DecompressionStream)throw Error('Hãy cập nhật trình duyệt để mở mô hình 3D.');
 const inflate=chunks=>new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const [raw,corrected]=await Promise.all([inflate(parts),inflate([fit])]);
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 const asset=unpackLungs(m,raw);
 fitDiaphragm(asset.meshes[2],corrected);
 return cache=asset;
}
// Monotone cubic interpolation preserves every original key and a zero
// velocity at end-inspiration, end-expiration and the loop seam.
export function breathAt(keys,t){
 const u=clamp(t/5,0,1)*(keys.length-1),i=Math.min(keys.length-2,Math.floor(u)),f=u-i;
 const a=keys[i],b=keys[i+1],delta=b-a;
 const slope=(x,y)=>x*y<=0?0:2*x*y/(x+y);
 const first=i===0?0:slope(a-keys[i-1],delta);
 const last=i+2===keys.length?0:slope(delta,keys[i+2]-b);
 return a+f*(first+f*(3*delta-2*first-last+f*(first+last-2*delta)));
}
export function positionAt(mesh,vertex,weight){
 return [0,1,2].map(k=>{const i=3*vertex+k;return mesh.pos[i]/10000+(mesh.rise?mesh.rise[i]*weight/65535:0);});
}
const VS=`
attribute vec3 aPos,aNormal,aColor,aRise,aRiseNormal;
attribute vec4 aTangent;
attribute vec2 aUV;
uniform float uBreath,uF,uAspect;
uniform mat3 uView;
uniform vec2 uPan;
varying vec3 vN,vT,vP,vColor;
varying vec2 vUV;
varying float vW;
void main(){
 vec3 p=aPos*.0001+aRise*(uBreath/65535.);
 vP=uView*(p-vec3(0.,.065,0.));
 vN=uView*(aNormal+aRiseNormal*(uBreath/192.));
 vT=uView*aTangent.xyz;vW=aTangent.w;vUV=aUV;vColor=aColor;
 float w=12.-vP.z;
 gl_Position=vec4(vec2(vP.x/uAspect,vP.y)*uF+uPan*w,1.01*w-.603,w);
}`;
const FS=`
precision mediump float;
varying vec3 vN,vT,vP,vColor;
varying vec2 vUV;
varying float vW;
uniform sampler2D uColor,uNormal;
uniform float uOpacity,uStrength,uHighlight,uDiaphragm;
void main(){
 vec3 n=normalize(vN),t=normalize(vT-n*dot(n,vT));
 vec3 b=cross(n,t)*sign(vW);
 vec3 map=texture2D(uNormal,vUV).xyz*2.-1.;
 n=normalize(n*map.z+uStrength*(map.x*t+map.y*b));
 if(!gl_FrontFacing)n=-n;
 vec3 eye=normalize(vec3(0.,0.,12.)-vP);
 vec3 key=normalize(vec3(-.75,1.,.88)),fill=normalize(vec3(1.,.32,.52)),rim=normalize(vec3(.4,.95,-1.));
 float edge=pow(1.-clamp(abs(dot(eye,n)),0.,1.),1.6);
 vec3 base=pow(texture2D(uColor,vUV).rgb,vec3(2.2))*vColor;
 if(uDiaphragm>.5){
  float central=1.-smoothstep(.085,.16,vUV.y);
  base=mix(base,vec3(.57,.26,.19),central*.60);
 }
 vec3 light=vec3(.49,.43,.43)+max(dot(n,key),0.)*vec3(.64,.59,.54)
  +max(dot(n,fill),0.)*vec3(.216,.23,.24)+max(dot(n,rim),0.)*vec3(.69,.61,.61);
 float spec=.074*pow(max(0.,dot(n,normalize(eye+key))),32.);
 vec3 lit=base*light+vec3(spec)+vec3(.077,.013,.006)*uHighlight;
 float alpha=uOpacity;
 if(alpha<.99){alpha+=(1.-alpha)*edge*.84;lit+=vec3(.16,.069,.057)*edge;}
 gl_FragColor=vec4(pow(clamp(lit,0.,1.),vec3(1./2.2)),alpha);
}`;
function makeRenderer(canvas,asset,images){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)throw Error('Trình duyệt chưa hỗ trợ WebGL.');
 const prog=gl.createProgram(),buffers=[],textures=[];
 const attributes=['Pos','Normal','Tangent','UV','Color','Rise','RiseNormal'];
 function dispose(){
  gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE0);
  for(let i=0;i<attributes.length;i++)gl.disableVertexAttribArray(i);
  buffers.forEach(b=>gl.deleteBuffer(b));textures.forEach(t=>gl.deleteTexture(t));
  gl.useProgram(null);gl.deleteProgram(prog);
 }
 try{
  for(const [type,source] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   const ok=gl.getShaderParameter(shader,gl.COMPILE_STATUS);
   if(ok)gl.attachShader(prog,shader);
   const log=ok?'':gl.getShaderInfoLog(shader);gl.deleteShader(shader);
   if(!ok)throw Error(log);
  }
  attributes.forEach((name,i)=>gl.bindAttribLocation(prog,i,'a'+name));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const u=Object.fromEntries('Breath F Aspect View Pan Color Normal Opacity Strength Highlight Diaphragm'.split(' ').map(k=>[k,gl.getUniformLocation(prog,'u'+k)]));
  for(let i=0;i<gl.getParameter(gl.MAX_VERTEX_ATTRIBS);i++)gl.disableVertexAttribArray(i);
  function buffer(data,target=gl.ARRAY_BUFFER){
   const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b;
  }
  const list=asset.meshes.map(m=>({
   fields:[m.pos,m.normal,m.tangent,m.uv,m.color,m.rise,m.riseNormal].map(a=>a?buffer(a):null),
   index:buffer(m.index,gl.ELEMENT_ARRAY_BUFFER),count:m.indices,mat:m.material
  }));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.activeTexture(gl.TEXTURE0);
  for(const image of images){
   const t=gl.createTexture();textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  }
  gl.uniform1i(u.Color,0);gl.uniform1i(u.Normal,1);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  const format=[[3,gl.SHORT,false],[3,gl.BYTE,true],[4,gl.BYTE,true],[2,gl.UNSIGNED_SHORT,true],[3,gl.UNSIGNED_BYTE,true],[3,gl.SHORT,false],[3,gl.BYTE,false]];
  function draw(i,opacity,focus){
   const {fields,index,count,mat}=list[i],tex=Math.min(mat,2)*2;
   for(let k=0;k<2;k++){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,textures[tex+k]);}
   gl.uniform1f(u.Diaphragm,i===2?1:0);gl.uniform1f(u.Strength,[.39,.28,.38,.32][mat]);gl.uniform1f(u.Opacity,opacity);gl.uniform1f(u.Highlight,focus===i?1:0);
   fields.forEach((b,j)=>{
    if(!b){gl.disableVertexAttribArray(j);gl.vertexAttrib3f(j,0,0,0);return;}
    gl.enableVertexAttribArray(j);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(j,...(i===2&&j===6?[3,gl.SHORT,false]:format[j]),0,0);
   });
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  }
  function render(rotation,f,aspect,pan,weight,mode,focus){
   if(gl.isContextLost())return;
   gl.useProgram(prog);gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix3fv(u.View,false,rotation);gl.uniform1f(u.Breath,weight);
   gl.uniform1f(u.F,f);gl.uniform1f(u.Aspect,aspect);gl.uniform2fv(u.Pan,pan);
   // Standalone central-tendon and crura pieces from the source protrude
   // through the muscle. Draw a continuous surface with a flush tendon
   // region instead. The two source meshes stay available in the asset.
   draw(2,1,focus);
   for(let i=5;i<8;i++)draw(i,1,focus);
   if(mode===2)return;
   gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
   if(mode===1){
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
   }
   const first=rotation[2]>0?0:1;
   for(const i of [first,1-first])draw(i,mode===0?1:focus===i?.72:focus===7?.26:.48,focus);
   gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);
  }
  return {render,dispose};
 }catch(e){dispose();throw e;}
}

export async function mountLungs(canvas,layer,callbacks,signal){
 const asset=await loadLungs(signal);
 const decoded=await Promise.allSettled(asset.images.map(blob=>createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'})));
 let gpu;
 try{
  if(signal.aborted)throw new DOMException('Aborted','AbortError');
  if(decoded.some(r=>r.status==='rejected'))throw Error('Không đọc được bề mặt mô hình phổi.');
  gpu=makeRenderer(canvas,asset,decoded.map(r=>r.value));
 }finally{decoded.forEach(r=>r.value?.close());}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let yaw=0,pitch=0,zoom=1,time=.5,speed=1,mode=1,selected=0,labels=true,spin=false,playing=!reduced;
 let width=1,height=1,visible=true,disposed=false,raf=0,last=0,dirty=true;
 let goalYaw=0,goalPitch=0,goalZoom=1;
 const pan=[0,0],rotation=new Float32Array(9),pointers=new Map(),clean=[];
 const listen=(el,event,fn,opts)=>{el.addEventListener(event,fn,opts);clean.push(()=>el.removeEventListener(event,fn,opts));};
 const pins=LUNG_PINS.map((pin,i)=>{
  const b=document.createElement('button');b.type='button';b.className='model-pin lung-pin';
  b.textContent=i+1;b.title=pin.name;b.setAttribute('aria-label',pin.name);
  listen(b,'click',()=>callbacks.onSelect(i));layer.append(b);return b;
 });
 function state(){
  callbacks.onState({playing,spin,labels,speed,zoom:goalZoom,mode});
 }
 function render(){
  const a=breathAt(asset.keys,time),aspect=width/height;
  const f=24*zoom/Math.max(6.13,4.45/aspect);
  const c=Math.cos(yaw),s=Math.sin(yaw),d=Math.cos(pitch),e=Math.sin(pitch);
  rotation.set([c,e*s,-d*s,0,d,e,s,-e*c,d*c]);
  gpu.render(rotation,f,aspect,pan,a,mode,LUNG_PINS[selected]?.mesh);
  const used=[];
  // Show the active label first. Suppress overlaps in a side-on view.
  for(let j=-1;j<pins.length;j++){
   const i=j<0?selected:j;if(i<0||j===selected)continue;
   const b=pins[i],pin=LUNG_PINS[i];
   if(!labels||!pinVisible(i,mode)||(pitch< -1.03&&i!==0)){b.hidden=true;continue;}
   let [x,y,z]=positionAt(asset.meshes[pin.mesh],pin.vertex,a);y-=.065;
   const vx=c*x+s*z,vz=-s*x+c*z,vy=d*y-e*vz,depth=12-(e*y+d*vz);
   const sx=(1+pan[0]+vx*f/aspect/depth)*width*.5,sy=(1-pan[1]-vy*f/depth)*height*.5;
   b.hidden=sx<14||sy<14||sx>width-14||sy>height-14||used.some(([px,py])=>(px-sx)**2+(py-sy)**2<29**2);
   if(!b.hidden){used.push([sx,sy]);b.style.transform='translate3d('+sx+'px,'+sy+'px,0) translate(-50%,-50%)';}
  }
  callbacks.onTime(time,a);dirty=false;
 }
 function schedule(){
  if(!disposed&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame);
 }
 function invalidate(){dirty=true;schedule();}
 function frame(now){
  raf=0;if(disposed||!visible||document.hidden)return;
  const dt=last?Math.min(.12,(now-last)/1000):0;last=now;
  if(playing)time=(time+dt*speed)%asset.duration;
  if(spin){goalYaw+=dt*.30;if(goalYaw>TAU){goalYaw-=TAU;yaw-=TAU;}}
  const mix=reduced?1:1-Math.exp(-dt*(pointers.size?36:17));
  const approach=(from,to)=>Math.abs(to-from)<.00015?to:from+(to-from)*mix;
  yaw=approach(yaw,goalYaw);pitch=approach(pitch,goalPitch);zoom=approach(zoom,goalZoom);
  if(dirty||playing||spin||mix>0)render();
  if(playing||spin||yaw!==goalYaw||pitch!==goalPitch||zoom!==goalZoom)schedule();else last=0;
 }
 function resize(){
  const r=canvas.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
  const scale=Math.min(devicePixelRatio||1,1.8,Math.sqrt(2300000/(width*height)));
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);invalidate();
 }
 const setZoom=v=>{goalZoom=clamp(Number(v),.65,1.75);state();invalidate();};
 function move(dx,dy){pan[0]=clamp(pan[0]+2*dx/width,-1.25,1.25);pan[1]=clamp(pan[1]-2*dy/height,-1.25,1.25);}
 function play(){playing=!playing;last=0;state();invalidate();}
 function reset(){goalYaw=yaw=goalPitch=pitch=0;goalZoom=zoom=1;pan.fill(0);time=0;spin=false;last=0;state();invalidate();}
 listen(canvas,'contextmenu',e=>e.preventDefault());
 listen(canvas,'pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');
  pointers.set(e.pointerId,[e.clientX,e.clientY]);spin=false;state();
 });
 listen(canvas,'pointermove',e=>{
  const old=pointers.get(e.pointerId);if(!old)return;
  const dx=e.clientX-old[0],dy=e.clientY-old[1];
  if(pointers.size===2){
   const other=[...pointers].find(([id])=>id!==e.pointerId)[1];
   const from=Math.hypot(old[0]-other[0],old[1]-other[1]),to=Math.hypot(e.clientX-other[0],e.clientY-other[1]);
   if(from>4)setZoom(goalZoom*to/from);
   move(dx*.5,dy*.5);
  }else if(e.buttons===2||e.shiftKey)move(dx,dy);
  else{goalYaw+=dx*.011;goalPitch=clamp(goalPitch+dy*.011,-Math.PI/2,Math.PI/2);}
  pointers.set(e.pointerId,[e.clientX,e.clientY]);invalidate();
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,k,e=>{pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('dragging');});
 listen(canvas,'wheel',e=>{e.preventDefault();setZoom(goalZoom*Math.exp(-e.deltaY*.00135));},{passive:false});
 listen(canvas,'keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-',' ','0'].includes(e.key))return;
  e.preventDefault();
  if(e.key===' ')play();else if(e.key==='0')reset();
  else if(['+','=','-'].includes(e.key))setZoom(goalZoom*(e.key==='-'?.91:1.1));
  else {spin=false;goalYaw+=e.key==='ArrowLeft'?-.20:e.key==='ArrowRight'?.20:0;goalPitch=clamp(goalPitch+(e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0),-Math.PI/2,Math.PI/2);state();invalidate();}
 });
 function visibility(){cancelAnimationFrame(raf);last=raf=0;invalidate();}
 listen(document,'visibilitychange',visibility);
 listen(canvas,'webglcontextlost',e=>{e.preventDefault();visible=false;cancelAnimationFrame(raf);callbacks.onError('WebGL bị gián đoạn. Hãy chọn lại Phổi.');});
 const ro=new ResizeObserver(resize);ro.observe(canvas);
 const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);visibility();});io.observe(canvas);
 function select(i){
  selected=i;
  if(i>=0&&!pinVisible(i,mode))mode=1;
  pins.forEach((b,k)=>{b.classList.toggle('active',k===selected);b.setAttribute('aria-pressed',String(k===selected));});
  state();invalidate();
 }
 resize();select(0);render();
 return {select,play,setZoom,reset,
  setMode(m){mode=m;if(!pinVisible(selected,m))callbacks.onSelect(0);state();invalidate();},
  setSpeed(v){speed=clamp(Number(v),.25,2);state();},
  rotate(){spin=!spin;state();invalidate();},
  toggleLabels(){labels=!labels;state();invalidate();},
  seek(t){playing=false;time=clamp(Number(t),0,5);last=0;state();invalidate();},
  dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();clean.forEach(f=>f());pins.forEach(b=>b.remove());canvas.classList.remove('dragging');gpu.dispose();}
 };
}
