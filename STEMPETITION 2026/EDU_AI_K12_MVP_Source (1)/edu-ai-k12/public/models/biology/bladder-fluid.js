import * as T from './stomach-assets/three.js';
import {ease} from './bladder-data.js';
const {sin,cos}=Math,bound=v=>Math.max(0,Math.min(1,v));
export function bladderFluid(scene,tracks){
const fluid=new T.Group();scene.add(fluid)
function film(nx,ny,alpha){
 let g=new T.BufferGeometry(),ix=[]
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const k=i*(ny+1)+j
  ix.push(k,k+ny+1,k+1,k+1,k+ny+1,k+ny+2)
 }
 g.setIndex(ix)
 for(let key of ['position','color'])g.setAttribute(key,new T.BufferAttribute(new Float32Array((nx+1)*(ny+1)*3),3).setUsage(T.DynamicDrawUsage))
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:alpha,vertexColors:true}))
 mesh.frustumCulled=false;mesh.material.forceSinglePass=true;mesh.renderOrder=3;fluid.add(mesh)
 return mesh
}
const front=film(78,51,.57),pool=film(78,20,.89)
const meniscus=film(78,1,.83)
pool.renderOrder=4;meniscus.renderOrder=5
const geom=new T.SphereGeometry(1,12,9)
const drops=new T.InstancedMesh(geom,new T.MeshStandardMaterial({roughness:.17,metalness:0,emissive:0x522500}),420)
drops.frustumCulled=false;drops.count=0;fluid.add(drops)
const pen=new T.Object3D(),colors={}
function dot(x,y,z,r,l=1,c=0xffc140,angle=0){
 if(r<.025||drops.count>=420)return
 pen.position.set(x,y,z);pen.scale.set(r,l*r,r);pen.rotation.set(0,0,angle)
 pen.updateMatrix()
 drops.setMatrixAt(drops.count,pen.matrix)
 drops.setColorAt(drops.count++,colors[c]??=new T.Color(c))
}
let F=0,A=0
function comp(va,vb,vc){return va+F*(vb-va)+A*(vc-va)}
function contour(v){
 const q=bound(v)*299.9999,i=Math.floor(q),w=q-i
 const a=tracks[0].profile,b=tracks[1].profile,c=tracks[2].profile
 return [0,1].map(k=>(1-w)*comp(a[i][k],b[i][k],c[i][k])+w*comp(a[i+1][k],b[i+1][k],c[i+1][k]))
}
function level(t){
 const h=.012+.913*Math.pow(F,.79)
 const [w,y]=contour(h)
 const ripple=(x,z)=>Math.min(1,F*25)*(.64*sin(.116*x+t*2.8+.11*z)+.43*cos(.179*x-t*2.1+.16*z)+.43*sin(.061*x+.25*z-t*3.62))
 const p=front.geometry.attributes,l=pool.geometry.attributes,r=meniscus.geometry.attributes
 for(let j=0;j<=51;j++){
  const v=j/51,[width,height]=contour(v*h)
  for(let i=0;i<=78;i++){
   const u=i/39-1,x=u*width*.991,n=i*52+j
   const yy=height+ripple(x,0)*v**6*(1-u*u)
   p.position.setXYZ(n,x,yy,-.21)
   const v1=.025*sin(.25*x-.12*yy+t*2)+.016*cos(.137*x+.29*yy+t)
   p.color.setXYZ(n,.94+v1,.361+.21*v+v1+.03*cos(4*u),.026+.025*v+v1*.53)
  }
 }
 for(let i=0;i<=78;i++){
  const u=i/39-1,x=u*w*.991
  const y0=y+ripple(x,0)*(1-u*u)
  r.position.setXYZ(i*2,x,y0-1.17,-.14);r.position.setXYZ(i*2+1,x,y0+.07,-.14)
  r.color.setXYZ(i*2,.92,.51,.08);r.color.setXYZ(i*2+1,1,.91,.54)
  for(let j=0;j<=20;j++){
   const f=j/20,z=-.23-w*Math.sqrt(1-u*u)*(.747+.058*F)*f,n=i*21+j
   const yy=y+ripple(x,z)*(1-u*u)*(1-f*.45)
   const a=.051*cos(x*.29+z*.41+t*3)+.07*sin(z*.53+t*2.32)+.04*sin(x*.068+t*2.8)
   l.position.setXYZ(n,x,yy,z)
   l.color.setXYZ(n,1,.645+a,.128+a*.69+.082*(1-f))
  }
 }
 for(let m of [front,pool,meniscus]){
  m.visible=F>.0003
  m.geometry.attributes.position.needsUpdate=m.geometry.attributes.color.needsUpdate=true
 }
 front.material.opacity=.40+.16*F
 return y
}
function draw(show,t,fill,outlet){
 fluid.visible=show;
 if(!show)return;
 F=fill;A=outlet;
 const top=level(t);drops.count=0
 const [ox,oy,oz]=[0,1,2].map(i=>comp(...tracks.map(tr=>tr.ostium[i])))
 for(const side of [-1,1]){
  const local=t+(side<0?1.76:.27)
  for(let j=0;j<51;j++){
   const f=j/50,u=(local+3.54-.58*f)%3.54
   const power=ease(1.81,2.02,u)*ease(2.99,2.52,u)*ease(22,20.4,t)
   if(power<.01)continue
   const x=side*(ox-15*f-.72*sin(f*7+t*4)*f)
   const y=oy+1.7+4.2*f-24*f*f,z=oz+3+f*24
   let size=(2.13-.66*f+.18*cos(19*f-t*22))*power*ease(1,.83,f)
   if(y<top)size*=.57
   dot(x,y,z,size,1.19,j%7===2?0xffdf72:0xffc333,side*.37)
  }
 }
 for(let j=0;j<85;j++){
  const q=j/84,f=t-q*.56
  const radius=(2.65+.14*cos(q*22-t*9))*ease(27.23,27.63,f)*ease(36.1,35.3,f)*A
  dot(.26*sin(q*22-t*11),-37-84*q,-.5,radius,1.13,(j-42*t+4200)%16<3?0xffe381:0xffb226)
 }
 drops.instanceMatrix.needsUpdate=true
 if(drops.instanceColor)drops.instanceColor.needsUpdate=true
}
return {draw,dispose(){
 scene.remove(fluid);
 for(const m of fluid.children){m.geometry.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose()}
}};
}
