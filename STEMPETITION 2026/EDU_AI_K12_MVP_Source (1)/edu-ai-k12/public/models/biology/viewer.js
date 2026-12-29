import {samplePath,sphereGeometry} from './anatomy.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const color=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const TAU=Math.PI*2;
const VS=`
attribute vec3 aPos,aNormal;
uniform vec3 uScale,uOffset,uCentre;uniform vec2 uAngles;uniform float uRatio,uZoom,uTime,uWave;
varying vec3 vNormal,vPos;
vec3 rotate(vec3 p){float c=cos(uAngles.x),s=sin(uAngles.x),d=cos(uAngles.y),e=sin(uAngles.y);vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);return vec3(q.x,d*q.y-e*q.z,e*q.y+d*q.z);}
void main(){
 vec3 p=aPos;
 p.xz*=1.0+uWave*sin(p.y*7.0+uTime*3.2);
 p=(p-uCentre)*uScale+uCentre+uOffset;
 vec3 q=rotate(p);vPos=q;vNormal=rotate(aNormal/uScale);
 float w=6.2-q.z;float f=2.77*uZoom;
 gl_Position=vec4(q.x*f/uRatio,q.y*f,1.025316*w-.506329,w);
}`;
const FS=`
precision mediump float;
uniform vec3 uColor; uniform float uGlow;
varying vec3 vNormal,vPos;
void main(){
 vec3 n=normalize(vNormal);if(n.z<0.0)n=-n;
 vec3 key=normalize(vec3(-.4,.7,1.0));vec3 fill=normalize(vec3(.7,.12,.4));
 float diff=max(0.0,dot(n,key));float diffuse=.54+.33*diff+.13*max(0.0,dot(n,fill));
 float spec=pow(max(0.0,dot(n,normalize(key+vec3(0.,0.,1.)))),27.)*.14;
 float rim=pow(1.0-max(0.0,n.z),2.0)*.07;
 vec3 base=uColor*diffuse+vec3(spec+rim);
 gl_FragColor=vec4(mix(base,uColor,uGlow),1.);
}`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const err=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(err);}return s;}
function location(gl,p,n){return gl.getUniformLocation(p,n);}
export function mountViewer(canvas,markerLayer,model,callbacks={}){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('Trình duyệt chưa hỗ trợ WebGL.');
 const vert=shader(gl,gl.VERTEX_SHADER,VS),frag=shader(gl,gl.FRAGMENT_SHADER,FS),prog=gl.createProgram();gl.attachShader(prog,vert);gl.attachShader(prog,frag);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 gl.deleteShader(vert);gl.deleteShader(frag);
 const attrs={p:gl.getAttribLocation(prog,'aPos'),n:gl.getAttribLocation(prog,'aNormal')};
 const u=Object.fromEntries(['Scale','Offset','Centre','Angles','Ratio','Zoom','Time','Wave','Color','Glow'].map(k=>[k,location(gl,prog,'u'+k)]));
 const buffers=[];
 function upload(geo){
  const p=gl.createBuffer(),n=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.bufferData(gl.ARRAY_BUFFER,geo.p,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,geo.n,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,geo.idx,gl.STATIC_DRAW);buffers.push(p,n,i);return{p,n,i,count:geo.idx.length};
 }
 const meshes=model.meshes.map(m=>({...m,b:upload(m.geo),rgb:color(m.color)})),ball=upload(sphereGeometry),flows=model.flows.map(f=>({...f,rgb:color(f.color)}));
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.enableVertexAttribArray(attrs.p);gl.enableVertexAttribArray(attrs.n);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let yaw=-.15,pitch=.06,zoom=1,phase=0,playing=!reduced.matches,spin=false,speed=1,labels=true,disposed=false,raf=0,last=0,visible=true,cssW=1,cssH=1,selected=0;
 const pointers=new Map(),clean=[];
 const on=(el,k,fn,opts)=>{el.addEventListener(k,fn,opts);clean.push(()=>el.removeEventListener(k,fn,opts));};
 const buttons=model.pins.map((pin,i)=>{const b=document.createElement('button');b.type='button';b.className='model-pin';b.textContent=i+1;b.title=pin.name;b.setAttribute('aria-label',pin.name);b.addEventListener('click',()=>callbacks.onSelect?.(i));markerLayer.append(b);return b;});
 function motion(group){
  const m=model.motionGroups[group];if(!m)return{scale:[1,1,1],centre:[0,0,0],wave:0};
  const a=m.amount;let scale=[1,1,1],wave=0;
  if(m.type==='beat'){const f=1-a*Math.pow(Math.max(0,Math.sin(phase*TAU)),2);scale=[f,1-(1-f)*.65,f];}
  else if(m.type==='breath'){const f=1+a*(1-Math.cos(phase*TAU/4))/2;scale=[f,1+(f-1)*.8,f];}
  else if(m.type==='churn'){const f=1+a*Math.sin(phase*2);scale=[f,1+(1-f)*.5,f];}
  else if(m.type==='peristalsis')wave=a;
  return{scale,centre:m.center,wave};
 }
 function draw(b,rgb,scale=[1,1,1],offset=[0,0,0],centre=[0,0,0],wave=0,glow=0){
  gl.bindBuffer(gl.ARRAY_BUFFER,b.p);gl.vertexAttribPointer(attrs.p,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,b.n);gl.vertexAttribPointer(attrs.n,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
  gl.uniform3fv(u.Scale,scale);gl.uniform3fv(u.Offset,offset);gl.uniform3fv(u.Centre,centre);gl.uniform1f(u.Wave,wave);gl.uniform3fv(u.Color,rgb);gl.uniform1f(u.Glow,glow);gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_SHORT,0);
 }
 function project(p){const c=Math.cos(yaw),s=Math.sin(yaw),d=Math.cos(pitch),e=Math.sin(pitch),x=c*p[0]+s*p[2],z=-s*p[0]+c*p[2],y=d*p[1]-e*z,zz=e*p[1]+d*z,w=6.2-zz,f=2.77*zoom;return[(x*f/(cssW/cssH)/w*.5+.5)*cssW,(.5-y*f/w*.5)*cssH];}
 function render(){
  if(disposed||!visible)return;
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(u.Angles,yaw,pitch);gl.uniform1f(u.Ratio,cssW/cssH);gl.uniform1f(u.Zoom,zoom);gl.uniform1f(u.Time,phase);
  for(const m of meshes){const tr=motion(m.group);draw(m.b,m.rgb,tr.scale,[0,0,0],tr.centre,tr.wave);}
  for(const f of flows){for(let i=0;i<f.count;i++){let p=samplePath(f.points,(i/f.count+phase*f.speed*.36)%1),tr=motion(f.group);p=p.map((v,j)=>(v-tr.centre[j])*tr.scale[j]+tr.centre[j]);draw(ball,f.rgb,[f.r,f.r,f.r],p,[0,0,0],0,.35);}}
  buttons.forEach((b,i)=>{const [x,y]=project(model.pins[i].xyz);const show=labels&&x>10&&x<cssW-10&&y>10&&y<cssH-10;b.hidden=!show;b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('active',i===selected);b.setAttribute('aria-pressed',String(i===selected));});
 }
 function updateSize(){const r=canvas.getBoundingClientRect();cssW=Math.max(1,r.width);cssH=Math.max(1,r.height);const d=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(cssW*d);canvas.height=Math.round(cssH*d);render();}
 function request(){if(!raf&&!disposed&&visible&&(playing||spin)&&!document.hidden)raf=requestAnimationFrame(tick);}
 function tick(t){raf=0;const dt=last?Math.min(.05,(t-last)/1000):0;last=t;if(playing)phase+=dt*speed;if(spin)yaw+=dt*.32;render();request();}
 function state(){callbacks.onState?.({playing,spin,speed,zoom,labels});}
 function zoomBy(f){zoom=clamp(zoom*f,.65,1.75);render();state();}
 on(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.classList.add('dragging');});
 on(canvas,'pointermove',e=>{const old=pointers.get(e.pointerId);if(!old)return;const next=[e.clientX,e.clientY];if(pointers.size===1){yaw+=(next[0]-old[0])*.012;pitch=clamp(pitch+(next[1]-old[1])*.012,-Math.PI,Math.PI);}else if(pointers.size===2){const other=[...pointers].find(([id])=>id!==e.pointerId)[1],from=Math.hypot(old[0]-other[0],old[1]-other[1]),to=Math.hypot(next[0]-other[0],next[1]-other[1]);if(from>3)zoomBy(to/from);}pointers.set(e.pointerId,next);render();});
 for(const k of ['pointerup','pointercancel','lostpointercapture'])on(canvas,k,e=>{pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('dragging');});
 on(canvas,'wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0012));},{passive:false});
 on(canvas,'keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();if(e.key==='+')zoomBy(1.1);else if(e.key==='-')zoomBy(.9);else{yaw+=e.key==='ArrowLeft'?-.19:e.key==='ArrowRight'?.19:0;pitch+=e.key==='ArrowUp'?-.19:e.key==='ArrowDown'?.19:0;render();}}});
 on(document,'visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else request();});
 on(canvas,'webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;callbacks.onError?.('WebGL bị gián đoạn. Hãy chọn lại cơ quan hoặc tải lại trang.');});
 const ro=new ResizeObserver(updateSize);ro.observe(canvas);
 const io=new IntersectionObserver(entries=>{visible=entries.some(x=>x.isIntersecting);if(!visible){cancelAnimationFrame(raf);raf=0;last=0;}else{render();request();}},{threshold:.01});io.observe(canvas);
 updateSize();state();request();
 return{
  select(i){selected=i;render();},play(){playing=!playing;last=0;state();request();render();},rotate(){spin=!spin;last=0;state();request();},reset(){yaw=-.15;pitch=.06;zoom=1;phase=0;spin=false;last=0;render();state();request();},
  setSpeed(x){speed=clamp(Number(x),.25,2);state();},setZoom(x){zoom=clamp(Number(x),.65,1.75);render();state();},toggleLabels(){labels=!labels;render();state();},
  dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();clean.forEach(f=>f());buttons.forEach(b=>b.remove());buffers.forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(prog);}
 };
}
