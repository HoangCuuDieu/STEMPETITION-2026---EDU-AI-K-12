// Adapted from the supplied Da_day_3D viewer. Bounds and mesh coordinates
// share the same scale. The food and the cavity use the same travelling wave.
import * as T from './stomach-assets/three.js';
export function gastricContents(scene,tracks){
const TAU=Math.PI*2,cos=Math.cos,sin=Math.sin,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const ramp=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t,gauss=(t,w)=>Math.exp(-(t*t)/(w*w))
let seed=271828
function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const meal=new T.Group();scene.add(meal)
const pointer=new T.Object3D()
function batch(g,capacity,opts={},parent=meal){
 const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.58,metalness:0,...opts}),capacity)
 m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(m);return m
}
const sphere=new T.SphereGeometry(1,10,7)
const wet=batch(sphere,250,{roughness:.34,transparent:true,opacity:.82,depthWrite:false})
wet.renderOrder=4
const crumbs=[]
const swatches=[0xffdda1,0xf98233,0x809434,0xffedc9,0xb7613b]
for(let i=0;i<5;i++){
 const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position
 for(let j=0;j<p.count;j++){
  let x=p.getX(j),y=p.getY(j),z=p.getZ(j),w=1+.101*sin(4*x+6*y)*cos(3*z-1.6*x)+.05*cos(8*y+4*z)
  if(i===1)w*=Math.pow(x**6+y**6+z**6,-1/6)
  p.setXYZ(j,x*w,y*w,z*w)
 }
 g.computeVertexNormals()
 const ob=batch(g,140,{roughness:.73,flatShading:false})
 crumbs.push(ob)
}
function instance(m,x,y,z,sx,sy,sz,a,b,c,colour){
 if(sx<.02||m.count>=m.instanceMatrix.count)return
 pointer.position.set(x,y,z);pointer.scale.set(sx,sy,sz);pointer.rotation.set(a,b,c);pointer.updateMatrix()
 m.setMatrixAt(m.count,pointer.matrix);m.setColorAt(m.count++,colour)
}
const colors=swatches.map(x=>new T.Color(x)),gold=new T.Color(0xf4ac41),white=new T.Color(0xfff1cd),aqua=new T.Color(0x7edef6),ice=new T.Color(0xf8ffff)
const pieces=Array.from({length:226},(_,i)=>({i,k:i%5,delay:(i%4)*1.42+rand()*.87,phase:TAU*rand(),x:rand(),y:rand(),d:rand(),r:(i<94?2.65:1.2)*(1+rand()*.8),tone:rand()}))
function edge(x,c){
 const v=clamp((x+74)/.75,0,tracks.cross.length-1.001),i=Math.floor(v)
 return mix(tracks.cross[i][c],tracks.cross[i+1][c],v-i)
}
function deep(x,y){
 const i=clamp((x+76)/2,0,97.99),j=clamp((y+92)/2,0,106.99),a=Math.floor(i),b=Math.floor(j)
 return mix(mix(tracks.depth[b][a],tracks.depth[b][a+1],i-a),mix(tracks.depth[b+1][a],tracks.depth[b+1][a+1],i-a),j-b)
}
let ph=0,am=1,gate=0
function wave(x,y){
 const q=ramp(25,-19,y)*ramp(93,25,x)*ramp(-83,-62,x)
 const theta=(.7-x*.009)*TAU-ph
 const center=-50+18*gauss(x+74,39)-.035*x
 return y+(center-y)*(.12+.31*ramp(28,-61,x))*q*am*(.49*cos(theta)+.145*cos(2*theta))+Math.tanh((y+30)/4)*4.15*gauss(x+79,6)*gate*ramp(0,-10,y)
}
function sheet(nx,ny,mat){
 const g=new T.BufferGeometry(),count=(nx+1)*(ny+1),index=[]
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const q=i*(ny+1)+j;index.push(q,q+ny+1,q+1,q+1,q+ny+1,q+ny+2)
 }
 g.setIndex(index)
 for(const key of ['position','color'])g.setAttribute(key,new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage))
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,...mat}))
 mesh.material.forceSinglePass=true;mesh.frustumCulled=false;mesh.renderOrder=2;meal.add(mesh);return mesh
}
const face=sheet(129,26,{opacity:.51}),surface=sheet(129,15,{opacity:.86})
const froth=batch(sphere,170,{roughness:.42,transparent:true,opacity:.71,depthWrite:false});froth.renderOrder=5
const stream=batch(sphere,100,{roughness:.35})
const glandBubbles=batch(sphere,104,{emissive:0x231606,roughness:.28},scene)
const purple=new T.Color(0xd3b3ff),tint=new T.Color()
function feed(t){
 const fill=ramp(.9,8.2,t),secrete=ramp(4.7,13,t),knead=ramp(11,20,t),mash=ramp(15,34,t),empty=ramp(32.4,42,t)
 const height=-83+60*fill+21*secrete-37*empty
 const level=x=>height+13*gauss(t-38.8,1.15)*gauss(x+60,36)+(.7+1.3*knead)*sin(x*.104+t*2.3)+.95*sin(x*.18-t*1.7)+(.61+1.1*knead)*cos(.054*x-2.64*t)+1.23*sin(x*.032+t*2)
 const roof=x=>Math.min(edge(x,2)-1.1,level(x))
 for(const m of [...crumbs,wet,froth,stream])m.count=0
 face.material.opacity=.46+.21*mash
 for(let i=0;i<=129;i++){
  const x=-73.6+189*i/129,low=edge(x,1)+.86,top=Math.max(low,roof(x))
  const z0=deep(x,top),amount=ramp(0,5,top-low)
  const bottomW=wave(x,low),topW=wave(x,top)
  const visible=top-low>.05
  for(let j=0;j<=26;j++){
   const h=j/26,v=i*27+j
   const y=mix(bottomW,topW,h)
   const turb=.058*sin(x*.27+3*t+7*h)*sin(y*.31+x*.055-t*2)+.063*sin(.13*x+.19*y+t)+.022*cos(.8*x-1.52*y)
   const value=.76+h*.18+turb+.06*mash
   face.geometry.attributes.position.setXYZ(v,x,y,-.55-.14*sin(h*7+x*.08+t))
   face.geometry.attributes.color.setXYZ(v,value,(.293+.18*h+.108*mash+turb)*value,(.025+.064*h+.029*mash)*value)
  }
  for(let j=0;j<=15;j++){
   const h=j/15,v=i*16+j
   const z=-.44-.955*z0*h*amount
   const y=topW+amount*(.85*sin(3*h+x*.32+1.4*t)*sin(8*h)+.56*cos(21*h+x*.12-2.7*t))
   const sh=.8+.085*sin(x*.24+2*t+11*h)+.075*cos(h*15-x*.27+t)+.09*sin(h*29-t*1.65)*cos(.47*x+2*t)
   surface.geometry.attributes.position.setXYZ(v,x,y,z)
   surface.geometry.attributes.color.setXYZ(v,sh+.11,sh*(.54+.1*mash),.09+.08*sh)
  }
  if(visible&&i%2===0&&level(x)<edge(x,2)-.6){
   const size=(1.3+.69*sin(i*419+1.37*t))*amount
   instance(froth,x,topW+.13,-2-amount*z0*(.24+.22*sin(i*41+t)),size*1.43,size*.84,size,0,0,0,white)
   instance(froth,x,topW+.32,-.3,size*.77,size*.6,size*.6,0,0,0,white)
  }
 }
 for(let m of [surface,face]){m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.color.needsUpdate=true}
 for(const p of pieces){
  const age=t-p.delay
  if(age<0)continue
  const q=clamp(age/1.85),r=p.r*(1-.75*mash)*(.96+.07*sin(p.phase+3*t))
  const t0=t*.51+p.phase,eddy=1.5*t+p.phase
  const spread=ramp(1.03,2.54,age)
  // Food descends in moist clusters, then recirculates in the antrum.
  const xmean=-22+104*p.x
  const xroll=14+66*cos(eddy*.53)*(.54+.44*p.x)+10*sin(eddy*.8)
  const oscillate=sin(t0*1.2)*12
  let x=mix(xmean+oscillate,xroll,.74*knead)+5*cos(eddy)
  if(p.i%4===0)x=mix(x,-4+63*cos(eddy*.77),knead)
  x=clamp(x,10-71*fill+19*empty,42+43*fill-15*empty)
  const dropX=-19+13*ramp(.11,.34,q)+37*ramp(.28,.64,q)+5*cos(p.phase*q*4)
  x=mix(dropX,x,spread)
  const bottom=edge(x,1),top=Math.min(edge(x,2),Math.max(bottom+9,level(x)+6*(1-mash)))
  const frac=clamp(.46+.8*(p.y-.47)*(.95-knead*.58)+.34*knead*sin(eddy*.77)+.075*cos(t0),.11,.96)
  let y=mix(bottom+r+1,top-r*.44,frac)
  const fall=127-201*ramp(.02,1,q)+5*sin(p.phase*5)
  y=mix(fall,y,ramp(.61,.99,q))
  if(q>.6)y=clamp(y,bottom+r+1,edge(x,2)-r-.5)
  if(y>123)continue
  const depth=deep(x,y)
  const z=-Math.min(Math.max(r*.3,depth*.66),.55+depth*(.06+.41*p.d)) + (.65+1.1*knead)*sin(eddy)
  const dim=Math.min(.45*depth,(p.i%4===0?1.14:.95)*r*clamp(age*6)*clamp((123-y)/6)*clamp((depth-1)/6,0,1))
  const col=tint.copy(colors[p.k]).lerp(gold,mash*.73).multiplyScalar(.79+.32*p.tone)
  instance(crumbs[p.k],x,wave(x,y),clamp(z,-depth+dim*1.35,-dim*.46),dim*(p.k===3?1.66:1.12),dim*(p.k===3?.49:.91),dim*.77,eddy,p.phase+sin(eddy),t0*1.46,col)
 }
 // Several sources on the gastric lining emit small, distinct, cool-toned drops.
 for(let j=0;j<12;j++){
  const x0=[29,53,75,93,45,104,63,17,84,36,69,99][j], y0=[56,82,68,43,39,22,51,28,17,65,32,59][j]
  for(let k=0;k<6;k++){
   const a=(t*.49+k/6+j*.76)%1
   const x=x0-8*a+1.46*sin(6*a+3*j+t)
   const y=mix(y0,level(x)-6,a*a*.67+.33*a)
   const z=mix(-deep(x0,y0)+1,-6,ramp(0,.75,a))
   const radius=clamp((deep(x,y)-1)/4)*(1.14+.55*cos(j*8))*ramp(.9,6,t)*(1-ramp(23,31,t))*(.65+.48*gauss(t-10,4))*ramp(0,.08,a)*ramp(1,.81,a)
   instance(wet,x,wave(x,y),Math.max(-deep(x,y)+1,z),radius,radius*(1.11+.84*a),radius,0,0,-.12,k%3?aqua:ice)
  }
 }
 // Pylorus opens briefly. A narrow stream of chyme enters the duodenal bulb.
 for(let j=0;j<86;j++){
  const start=32.25+Math.floor(j/43)*5.48+(j%43)*.032
  const age=t-start
  if(age<0||age>2.9)continue
  const q=age/2.9
  const path=[[-50,-37],[-66,-30],[-78,-30],[-92,-29],[-103,-34],[-111,-47],[-114,-62],[-110,-77],[-102,-99]]
  const i=Math.min(7,Math.floor(q*8)),f=q*8-i
  // Interpolate the original control points without corners at the outlet.
  const smooth=axis=>{
   const a=path[Math.max(0,i-1)][axis],b=path[i][axis],c=path[i+1][axis],d=path[Math.min(i+2,8)][axis]
   return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
  }
  const x=smooth(0)+sin(j*3.75)*1.08
  const y=smooth(1)+cos(j*2.94)*1.4
  const r=(1.58+1.05*(.5+.5*sin(j)))*ramp(0,.08,q)*ramp(1,.92,q)
  instance(stream,x,wave(x,y),-2.3+1.3*sin(j),r*1.4,r,r,0,0,0,j%3?gold:white)
 }
 for(const m of [...crumbs,wet,froth,stream]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
}
function secrete(t){
 glandBubbles.count=0
 for(let j=0;j<64;j++){
  const sign=j%2?1:-1,h=(t*.22+j*.618)%1,x=sign*(32-31*ramp(.24,.75,h))+5*sin(j*.6+5*h)
  const y=mix(j%4<2?-63:-22,95,h),r=1.61*ramp(0,.1,h)*ramp(1,.9,h)
  instance(glandBubbles,x,y,-2,r,1.2*r,r,0,0,0,j%4<2?purple:gold)
 }
 glandBubbles.instanceMatrix.needsUpdate=true;glandBubbles.instanceColor.needsUpdate=true
}

function draw(isMeal,isGland,t,phase,strength,opening){
 ph=phase;am=strength;gate=opening;
 meal.visible=isMeal;glandBubbles.visible=isGland;
 if(isMeal)feed(t);
 if(isGland)secrete(t);
}
return {draw,dispose(){
 const shapes=new Set();
 for(const m of [...meal.children,glandBubbles]){
  m.dispose?.();m.material.dispose();shapes.add(m.geometry);
 }
 for(const g of shapes)g.dispose();
 scene.remove(meal,glandBubbles);
}};
}
