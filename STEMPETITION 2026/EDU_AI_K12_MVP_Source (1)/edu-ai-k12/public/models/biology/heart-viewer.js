// Human_heart_3d_model by marxtrax, CC BY 4.0. Original animated mesh and textures
// are packed locally; see heart-assets/LICENSE.txt. No external runtime or CDN.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const HEART_CREDIT={title:'Human_heart_3d_model',url:'https://sketchfab.com/3d-models/human-heart-3d-model-5e442ad98b574fdf844432b246fcf323',author:'marxtrax',authorUrl:'https://sketchfab.com/marxtrax',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'};
export const HEART_PINS=[
 {name:'Tĩnh mạch chủ trên',vertex:10748,group:'vessels',blood:'low',description:'Đưa máu ít oxy từ đầu, cổ, chi trên và phần trên cơ thể về tâm nhĩ phải.'},
 {name:'Tĩnh mạch chủ dưới',vertex:13348,group:'vessels',blood:'low',description:'Đưa máu ít oxy từ phần dưới cơ thể về tâm nhĩ phải.'},
 {name:'Động mạch chủ',vertex:3530,group:'vessels',blood:'high',description:'Nhận máu giàu oxy từ tâm thất trái qua van động mạch chủ, phân phối máu đến các mô.'},
 {name:'Thân động mạch phổi',vertex:16571,group:'vessels',blood:'low',description:'Nhận máu ít oxy từ tâm thất phải qua van động mạch phổi, chia thành hai động mạch đưa máu tới phổi.'},
 {name:'Tĩnh mạch phổi',vertex:16084,group:'vessels',blood:'high',description:'Đưa máu giàu oxy từ hai phổi về tâm nhĩ trái. Động mạch và tĩnh mạch được phân biệt theo hướng dòng máu so với tim, không phải theo lượng oxy.'},
 {name:'Tâm nhĩ phải',vertex:8753,group:'chambers',blood:'low',description:'Nhận máu ít oxy từ tĩnh mạch chủ và xoang vành, đưa máu qua van ba lá xuống tâm thất phải.'},
 {name:'Tâm nhĩ trái',vertex:15691,group:'chambers',blood:'high',description:'Nhận máu giàu oxy từ tĩnh mạch phổi, đưa máu qua van hai lá xuống tâm thất trái.'},
 {name:'Tâm thất phải',vertex:7379,group:'chambers',blood:'low',description:'Co bóp để đẩy máu vào thân động mạch phổi, khởi đầu vòng tuần hoàn nhỏ.'},
 {name:'Tâm thất trái',vertex:17450,group:'chambers',blood:'high',description:'Thành cơ dày hơn tâm thất phải; tạo áp lực bơm máu qua động mạch chủ đến cơ thể.'},
 {name:'Van ba lá',vertex:6975,group:'valves',blood:'low',description:'Nằm giữa tâm nhĩ phải và tâm thất phải. Mở cho máu xuống thất, đóng khi thất co để ngăn dòng chảy ngược.'},
 {name:'Van hai lá (mitral)',vertex:6057,group:'valves',blood:'high',description:'Nằm giữa tâm nhĩ trái và tâm thất trái. Có hai lá van, giúp máu đi một chiều từ nhĩ tới thất.'},
 {name:'Van động mạch phổi',vertex:20023,group:'valves',blood:'low',description:'Van bán nguyệt giữa tâm thất phải và thân động mạch phổi; đóng khi thất giãn để ngăn máu chảy ngược.'},
 {name:'Van động mạch chủ',vertex:19689,group:'valves',blood:'high',description:'Van bán nguyệt giữa tâm thất trái và động mạch chủ, giúp máu đi một chiều ra động mạch chủ.'},
 {name:'Vách liên thất',vertex:2292,group:'tissue',blood:'neutral',description:'Vách cơ ngăn cách hai tâm thất, giúp phân tách dòng máu của hai vòng tuần hoàn.'},
 {name:'Cơ tim',vertex:18162,group:'tissue',blood:'neutral',description:'Mô cơ tim co bóp tự động theo nhịp điều khiển điện học. Thành thất trái dày để tạo áp lực tuần hoàn hệ thống.'},
 {name:'Dây chằng van (chordae)',vertex:6290,group:'tissue',blood:'neutral',description:'Các dây gân nối lá van nhĩ–thất với cơ nhú; hỗ trợ giữ van không lật ngược khi tâm thất co.'}
];
export const HEART_GROUPS=[['all','Tổng quan'],['chambers','Buồng tim'],['valves','Van tim'],['vessels','Mạch máu'],['tissue','Mô tim']];
export const HEART_CIRCUITS=[
 {name:'Tuần hoàn nhỏ · Tim → Phổi → Tim',blood:'low',route:[['Tâm thất phải',7],['Van ĐM phổi',11],['Động mạch phổi',3],['Phổi',null],['Tĩnh mạch phổi',4],['Tâm nhĩ trái',6]]},
 {name:'Tuần hoàn lớn · Tim → Cơ thể → Tim',blood:'high',route:[['Tâm thất trái',8],['Van ĐM chủ',12],['Động mạch chủ',2],['Cơ thể',null],['Tĩnh mạch chủ',0],['Tâm nhĩ phải',5]]}
];
let assetCache=null;
export async function loadHeartAsset(signal){
 if(assetCache)return assetCache;
 const base=new URL('./heart-assets/',import.meta.url);
 const get=async f=>{const r=await fetch(new URL(f,base),{signal});if(!r.ok)throw Error('Không tải được dữ liệu tim ('+r.status+')');return r;};
 const m=await (await get('manifest.json')).json();
 if(m.vertices!==20139||m.joints!==22||m.frames!==61||m.parts.length>30)throw Error('Dữ liệu tim không hợp lệ.');
 const chunks=await Promise.all(m.parts.map(async p=>{const b=await(await get(p.file)).arrayBuffer();if(b.byteLength!==p.bytes)throw Error('Thiếu một phần mô hình tim.');return new Uint8Array(b);}));
 const packed=new Uint8Array(chunks.reduce((n,b)=>n+b.length,0));let off=0;for(const b of chunks){packed.set(b,off);off+=b.length;}
 if(typeof DecompressionStream==='undefined')throw Error('Trình duyệt chưa hỗ trợ giải nén dữ liệu mô hình. Hãy cập nhật trình duyệt.');
 const raw=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(raw.byteLength!==m.uncompressedBytes)throw Error('Mô hình chưa được tải đủ.');
 const view=(name,Type)=>new Type(raw,m.arrays[name].offset,m.arrays[name].length);
 const a={m,positions:view('positions',Int16Array),normals:view('normals',Int8Array),tangents:view('tangents',Int8Array),uv:view('uv',Uint16Array),indices:view('indices',Uint16Array),joint:view('joint',Uint8Array),weights:view('weights',Uint8Array),poses:view('poses',Float32Array),images:{}};
 for(const [name,t] of Object.entries(m.textures))a.images[name]=new Blob([raw.slice(t.offset,t.offset+t.bytes)],{type:'image/webp'});
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 assetCache=a;return a;
}
export function sampleHeartPose(asset,t,out=new Float32Array(asset.m.joints*16)){
 const frame=clamp(t/asset.m.duration,0,1)*(asset.m.frames-1),lo=Math.floor(frame),hi=Math.min(asset.m.frames-1,lo+1),f=frame-lo,n=out.length;
 for(let i=0;i<n;i++)out[i]=asset.poses[lo*n+i]+(asset.poses[hi*n+i]-asset.poses[lo*n+i])*f;
 return out;
}
export function skinHeartVertex(asset,mats,vertex){
 const p=Array.from(asset.positions.subarray(vertex*3,vertex*3+3),x=>x/1024),q=[0,0,0];let weight=0;
 for(let i=0;i<4;i++){const j=asset.joint[vertex*4+i]*16,w=asset.weights[vertex*4+i];if(!w)continue;weight+=w;
  for(let k=0;k<3;k++)q[k]+=w*(mats[j+k]*p[0]+mats[j+4+k]*p[1]+mats[j+8+k]*p[2]+mats[j+12+k]);
 }
 return q.map(x=>x/(weight||1));
}
const VS=`
attribute vec3 aPos,aNormal;
attribute vec4 aTangent,aJoint,aWeight;
attribute vec2 aUV;
uniform mat4 uJoint[22];
uniform vec3 uCenter;
uniform vec2 uAngles;
uniform float uFit,uRatio,uZoom;
varying vec3 vNormal,vTangent,vPos;
varying float vHand;
varying vec2 vUV;
vec3 rotate(vec3 p){float c=cos(uAngles.x),s=sin(uAngles.x),d=cos(uAngles.y),e=sin(uAngles.y);vec3 q=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);return vec3(q.x,d*q.y-e*q.z,e*q.y+d*q.z);}
void main(){
 vec4 w=aWeight/max(dot(aWeight,vec4(1.)),.0001);
 mat4 skin=w.x*uJoint[int(aJoint.x)]+w.y*uJoint[int(aJoint.y)]+w.z*uJoint[int(aJoint.z)]+w.w*uJoint[int(aJoint.w)];
 vec3 p=(skin*vec4(aPos/1024.,1.)).xyz;
 vec3 q=rotate((p-uCenter)*uFit);vPos=q;
 vNormal=rotate(mat3(skin)*aNormal);vTangent=rotate(mat3(skin)*aTangent.xyz);vHand=aTangent.w;
 vUV=aUV;
 float wv=6.2-q.z,f=2.77*uZoom;
 gl_Position=vec4(q.x*f/uRatio,q.y*f,1.025316*wv-.506329,wv);
}`;
const FS=`
precision mediump float;
uniform sampler2D uDiffuse,uNormal,uEmission,uSurface;
varying vec3 vNormal,vTangent,vPos;
varying float vHand;
varying vec2 vUV;
void main(){
 vec3 n=normalize(vNormal);
 vec3 t=normalize(vTangent-n*dot(n,vTangent));vec3 b=cross(n,t)*sign(vHand);
 vec3 normalMap=texture2D(uNormal,vUV).xyz*2.-1.;
 n=normalize(t*normalMap.x*.65+b*normalMap.y*.65+n*normalMap.z);
 if(!gl_FrontFacing)n=-n;
 vec3 base=pow(texture2D(uDiffuse,vUV).rgb,vec3(2.2));
 vec3 emission=pow(texture2D(uEmission,vUV).rgb,vec3(2.2));
 vec3 surf=texture2D(uSurface,vUV).rgb;
 vec3 key=normalize(vec3(-.55,.7,1.0)),fill=normalize(vec3(.8,.15,.55)),rim=normalize(vec3(.05,.72,-.7));
 vec3 eye=normalize(vec3(0.,0.,6.2)-vPos);
 float ao=mix(.64,1.,surf.r);
 float light=(.54+.60*max(dot(n,key),0.)+.22*max(dot(n,fill),0.)+.13*max(dot(n,rim),0.))*ao;
 float shininess=mix(16.,75.,surf.b);
 float shine=pow(max(dot(n,normalize(eye+key)),0.),shininess)*(.025+surf.g*.26);
 vec3 lit=base*light+emission*.19+vec3(shine);
 gl_FragColor=vec4(pow(clamp(lit,0.,1.),vec3(1./2.2)),1.);
}`;
export {VS as HEART_VERTEX_SHADER,FS as HEART_FRAGMENT_SHADER};
function shader(gl,type,text){const s=gl.createShader(type);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
function decode(blob){return createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});}
export async function mountHeartViewer(canvas,markerLayer,asset,callbacks={},signal){
 // Decode textures before touching the shared canvas. This avoids interference
 // when the user changes to a different organ during initial loading.
 const decoded=await Promise.all(Object.entries(asset.images).map(async([name,blob])=>[name,await decode(blob)]));
 if(signal?.aborted){decoded.forEach(([,im])=>im.close());throw new DOMException('Aborted','AbortError');}
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false});
 if(!gl){decoded.forEach(([,im])=>im.close());throw Error('Trình duyệt chưa hỗ trợ WebGL.');}
 const vert=shader(gl,gl.VERTEX_SHADER,VS),frag=shader(gl,gl.FRAGMENT_SHADER,FS),prog=gl.createProgram();gl.attachShader(prog,vert);gl.attachShader(prog,frag);gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.deleteShader(vert);gl.deleteShader(frag);gl.useProgram(prog);
 const buffers=[],textures=[],attribs=[],clean=[];
 for(let i=0;i<gl.getParameter(gl.MAX_VERTEX_ATTRIBS);i++)gl.disableVertexAttribArray(i);
 function attr(name,values,n,type,normalized=false){const b=gl.createBuffer(),i=gl.getAttribLocation(prog,name);buffers.push(b);attribs.push({b,i,n,type,normalized});gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);}
 attr('aPos',asset.positions,3,gl.SHORT);attr('aNormal',asset.normals,3,gl.BYTE,true);attr('aTangent',asset.tangents,4,gl.BYTE,true);attr('aUV',asset.uv,2,gl.UNSIGNED_SHORT,true);attr('aJoint',asset.joint,4,gl.UNSIGNED_BYTE);attr('aWeight',asset.weights,4,gl.UNSIGNED_BYTE,true);
 const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,asset.indices,gl.STATIC_DRAW);
 const un=name=>gl.getUniformLocation(prog,name);
 const U={joint:un('uJoint[0]'),center:un('uCenter'),fit:un('uFit'),angles:un('uAngles'),ratio:un('uRatio'),zoom:un('uZoom')};
 for(const [i,name] of ['diffuse','normal','emissive','surface'].entries()){
  const im=decoded.find(x=>x[0]===name)[1],tex=gl.createTexture();textures.push(tex);gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);im.close();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(un({diffuse:'uDiffuse',normal:'uNormal',emissive:'uEmission',surface:'uSurface'}[name]),i);
 }
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fit=3.65/asset.m.size,center=asset.m.center,pose=new Float32Array(asset.m.joints*16);
 gl.uniform3fv(U.center,center);gl.uniform1f(U.fit,fit);
 let yaw=.035,pitch=.015,zoom=1,speed=1,t=0,playing=!reduced.matches,spin=false,labels=true,filter='all',selected=5,raf=0,last=0,disposed=false,visible=true,cssW=1,cssH=1;
 const pointers=new Map(),on=(el,k,f,opts)=>{el.addEventListener(k,f,opts);clean.push(()=>el.removeEventListener(k,f,opts));};
 const buttons=HEART_PINS.map((pin,i)=>{const b=document.createElement('button');b.type='button';b.className='model-pin heart-pin';b.dataset.blood=pin.blood;b.textContent=i+1;b.title=pin.name;b.setAttribute('aria-label',pin.name);on(b,'click',()=>callbacks.onSelect?.(i));markerLayer.append(b);return b;});
 function project(point){const p=point.map((v,j)=>(v-center[j])*fit),c=Math.cos(yaw),s=Math.sin(yaw),d=Math.cos(pitch),e=Math.sin(pitch),x=c*p[0]+s*p[2],z=-s*p[0]+c*p[2],y=d*p[1]-e*z,zz=e*p[1]+d*z,w=6.2-zz,f=2.77*zoom;return[(x*f/(cssW/cssH)/w*.5+.5)*cssW,(.5-y*f/w*.5)*cssH];}
 function render(){
  if(disposed||!visible||gl.isContextLost())return;
  sampleHeartPose(asset,t,pose);gl.useProgram(prog);
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(U.angles,yaw,pitch);gl.uniform1f(U.ratio,cssW/cssH);gl.uniform1f(U.zoom,zoom);gl.uniformMatrix4fv(U.joint,false,pose);
  for(const a of attribs){gl.bindBuffer(gl.ARRAY_BUFFER,a.b);gl.enableVertexAttribArray(a.i);gl.vertexAttribPointer(a.i,a.n,a.type,a.normalized,0,0);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.drawElements(gl.TRIANGLES,asset.indices.length,gl.UNSIGNED_SHORT,0);
  const front=Math.cos(yaw)*Math.cos(pitch)>.10;
  const main=new Set([0,2,3,4,5,6,7,8]);
  buttons.forEach((b,i)=>{const pin=HEART_PINS[i],pos=project(skinHeartVertex(asset,pose,pin.vertex)),[x,y]=pos;const category=filter==='all'?(main.has(i)||i===selected):filter===pin.group||i===selected;const show=labels&&category&&front&&x>14&&x<cssW-14&&y>14&&y<cssH-14;b.hidden=!show;b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('active',selected===i);b.setAttribute('aria-pressed',String(selected===i));});
  callbacks.onTime?.(t);
 }
 function resize(){const r=canvas.getBoundingClientRect();cssW=Math.max(1,r.width);cssH=Math.max(1,r.height);const d=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(cssW*d);canvas.height=Math.round(cssH*d);render();}
 function schedule(){if(!raf&&!disposed&&visible&&(playing||spin)&&!document.hidden)raf=requestAnimationFrame(tick);}
 function tick(now){raf=0;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(playing)t=(t+dt*speed)%asset.m.duration;if(spin)yaw=(yaw+dt*.42)%TAU;render();schedule();}
 function state(){callbacks.onState?.({playing,spin,speed,zoom,labels});}
 function zoomBy(f){zoom=clamp(zoom*f,.65,1.75);render();state();}
 on(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.classList.add('dragging');});
 on(canvas,'pointermove',e=>{const old=pointers.get(e.pointerId);if(!old)return;const next=[e.clientX,e.clientY];if(pointers.size===1){yaw=(yaw+(next[0]-old[0])*.012)%TAU;pitch=clamp(pitch+(next[1]-old[1])*.012,-Math.PI,Math.PI);}else if(pointers.size===2){const other=[...pointers].find(([id])=>id!==e.pointerId)[1],from=Math.hypot(old[0]-other[0],old[1]-other[1]),to=Math.hypot(next[0]-other[0],next[1]-other[1]);if(from>3)zoomBy(to/from);}pointers.set(e.pointerId,next);render();});
 for(const k of ['pointerup','pointercancel','lostpointercapture'])on(canvas,k,e=>{pointers.delete(e.pointerId);if(!pointers.size)canvas.classList.remove('dragging');});
 on(canvas,'wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0012));},{passive:false});
 on(canvas,'keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();if(e.key==='+')zoomBy(1.1);else if(e.key==='-')zoomBy(.9);else{yaw+=e.key==='ArrowLeft'?-.19:e.key==='ArrowRight'?.19:0;pitch+=e.key==='ArrowUp'?-.19:e.key==='ArrowDown'?.19:0;render();}}});
 on(document,'visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else schedule();});
 on(canvas,'webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;callbacks.onError?.('WebGL bị gián đoạn. Vui lòng chọn lại Tim.');});
 const ro=new ResizeObserver(resize);ro.observe(canvas);
 const io=new IntersectionObserver(es=>{visible=es.some(x=>x.isIntersecting);if(!visible){cancelAnimationFrame(raf);raf=0;last=0;}else{render();schedule();}},{threshold:.01});io.observe(canvas);
 resize();state();schedule();
 return{select(i){selected=i;render();},setFilter(v){filter=v;render();},seek(v){playing=false;t=clamp(Number(v),0,1);last=0;render();state();},
 play(){playing=!playing;last=0;state();schedule();render();},rotate(){spin=!spin;last=0;state();schedule();},reset(){yaw=.035;pitch=.015;zoom=1;t=0;spin=false;last=0;render();state();schedule();},setSpeed(v){speed=clamp(Number(v),.25,2);state();},setZoom(v){zoom=clamp(Number(v),.65,1.75);render();state();},toggleLabels(){labels=!labels;render();state();},
 dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();clean.forEach(f=>f());buttons.forEach(b=>b.remove());attribs.forEach(a=>gl.disableVertexAttribArray(a.i));buffers.forEach(b=>gl.deleteBuffer(b));textures.forEach(x=>gl.deleteTexture(x));gl.deleteProgram(prog);for(let i=0;i<4;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null);}gl.activeTexture(gl.TEXTURE0);canvas.classList.remove('dragging');}
 };
}
