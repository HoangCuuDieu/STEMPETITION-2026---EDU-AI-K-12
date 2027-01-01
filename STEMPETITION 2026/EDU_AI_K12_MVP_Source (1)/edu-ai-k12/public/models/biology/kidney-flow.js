// Adapted from the supplied viewer's flow paths and filtration sequence.
import * as T from './stomach-assets/three.js';
import {pairPoint} from './kidney-pair.js';
function fittedTracks(group){
 return group.map(([id,,path])=>{
  const points=path.map(([x,y,z,r])=>[...pairPoint(id,x,y,z),id===3||id===4?r*.87:r]);
  const arc=[0];
  let length=0;
  for(let i=1;i<points.length;i++){
   const [x,y,z]=points[i],a=points[i-1];
   length+=Math.hypot(x-a[0],y-a[1],z-a[2]);arc.push(length);
  }
  // Keep neighbouring samples equally spaced after shortening each branch.
  let j=1;
  const samples=points.map((_,i)=>{
   const distance=length*i/(points.length-1);
   while(j<points.length-1&&arc[j]<distance)j++;
   const f=(distance-arc[j-1])/(arc[j]-arc[j-1]||1);
   return points[j-1].map((v,c)=>v+(points[j][c]-v)*f);
  });
  return [id,length,samples];
 });
}
export function kidneyFlow(scene,tracks){
tracks=[fittedTracks(tracks[0]),...tracks.slice(1)];
const spheres=new T.InstancedMesh(new T.SphereGeometry(1,11,8),new T.MeshBasicMaterial(),950)
// A shallow biconcave profile makes the passing erythrocytes readable up close.
const disc=new T.SphereGeometry(1,18,14)
const pos=disc.attributes.position
for(let i=0;i<pos.count;i++){
 const z=pos.getZ(i)
 pos.setZ(i,z*(1.45-1.09*z*z))
}
disc.computeVertexNormals()
const redCells=new T.InstancedMesh(disc,new T.MeshStandardMaterial({roughness:.72,metalness:0}),200)
const pen=new T.Object3D()
for(let m of [spheres,redCells]){scene.add(m);m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
spheres.count=redCells.count=0
const paintColors={}
const sample=[0,0,0,0]
function pointAt(path,n,t){
 const a=path[Math.max(0,n-1)],b=path[n],c=path[n+1],d=path[Math.min(path.length-1,n+2)]
 for(let i=0;i<4;i++){
   const m0=.5*(c[i]-a[i]),m1=.5*(d[i]-b[i]),delta=c[i]-b[i]
   sample[i]=b[i]+t*(m0+t*(3*delta-2*m0-m1+t*(m0+m1-2*delta)))
 }
 return sample
}
function dot(x,y,z,r,c,k=1,spin=0,cell=false){
 const m=cell?redCells:spheres
 if(r<.035||m.count>=m.instanceMatrix.count)return
 pen.position.set(x,y,z);pen.scale.set(r*k,r,cell?.49*r:r)
 pen.rotation.set(cell?.48*Math.sin(spin):0,cell?.45:0,spin)
 pen.updateMatrix();m.setMatrixAt(m.count,pen.matrix)
 m.setColorAt(m.count++,paintColors[c]??=new T.Color(c))
}
const blood=0xff8874,vein=0x9ee1ff,urine=0xffc237,filtered=0x50edff,absorb=0x52f7d5,secret=0xd7a0ff
const lerp=(a,b,q)=>a*(1-q)+b*q
const smooth=x=>{x=Math.min(1,Math.max(x,0));return x*x*(3-2*x)}
function draw(mode,step,t,weights,active,fade){
 spheres.count=redCells.count=0
 if(!active&&fade<.7){
  let seed=0
  for(const [id,len,path] of tracks[mode]){
   seed+=.38197
   const ven=[4,6,17,27].includes(id),fluid=[7,8,14,15,23,24,25,26].includes(id)
   if(step===0&&(ven||fluid)||step===4&&!fluid||mode===1&&[16,17].includes(id)&&len<24)continue
   const glom=mode===3&&id!==23
   const rate=mode===0?(fluid?24:49):mode===1?(fluid?26:43):glom?51:mode===2?37:41
   const count=Math.max(1,Math.round(len/(glom?32:mode===2?18:fluid?16:25)))
   // An integral number of tracer spacings per cycle prevents a jump on replay.
   const speed=mode<2&&step<0?Math.max(1,Math.round(6*rate*count/len))*len/(6*count):rate
   for(let j=0;j<count;j++){
    const q=(t*speed/len+j/count+seed)%1,f=q*(path.length-1),n=Math.floor(f)
    let [x,y,z,r]=pointAt(path,n,f-n)
    // The GLB displacements are expressed in millimetres in this coordinate frame.
    // Apply the same travelling wave to each moving tracer, including on seek.
    if(id===7){
      const angle=-(y+60)*.058;
      const shift=weights[0]*Math.cos(angle)+weights[1]*Math.sin(angle)
          +.28*(weights[2]*Math.cos(2*angle)+weights[3]*Math.sin(2*angle));
      x+=Math.sign(x)*.98*shift;z+=.43*shift;
    }
    if(id===5){y+=.49*weights[4];z+=.24*weights[4]}
    if(id===3){
      const [cx,,cz]=pairPoint(3,12,y,-8);
      x+=(x-cx)*.035*weights[4];z+=(z-cz)*.035*weights[4];
    }
    let size=Math.min(r*.55,(mode===0?1.49:mode===1?1.74:1.91))*smooth(Math.min(q,1-q)*17)
    if(glom){
      dot(x,y,z+r*.94,size*1.57,0xff9480,1.34,3*q+seed,true)
      if(j%3===0)dot(x+1.4,y+3.1,z+r*1.17+.35,size*.91,0xf2abff)
      continue
    }
    const col=fluid?(mode===3?filtered:urine):ven?vein:blood
    if(fluid&&mode!==3)dot(x,y,z+r*.96,size*1.34,0xb4631d)
    dot(x,y,z+r*1.05+.46,size,col)
    if(fluid||mode===3)dot(x-.4,y+.44,z+r*1.12+size+.3,size*.35,0xfffae8)
   }
  }
  if(mode===3){
    for(let i=0;i<33;i++){
     const q=(t*.32+i*.618034)%1,angle=-2.3+(i%11)*.46
     const a=angle*(1-smooth((q-.41)/.59))
     const r=lerp(43,71,smooth(q/.48))+12*smooth((q-.87)/.13)
     const x=r*Math.cos(a),y=.947*r*Math.sin(a),z=lerp(21,-6,smooth(q/.47))+22*smooth((q-.82)/.18)
     const size=(2.19+.56*Math.sin(i*2))*smooth(q*10)*smooth((1-q)*20)
     dot(x,y,z,size,filtered)
     dot(x-.34,y+.46,z+size*.94,size*.36,0xffffff)
    }
  }
  if(mode===2){
   const transfers=[
    [-30,71,9,-38,76,-4],[-15,54,5,-30,40,-4],[4,50,10,18,43,1],
    [-16,-13,7,-28,-14,3],[-16,-40,7,-26,-41,2],[-16,-68,6,-25,-69,2],
    [7,-52,6,17,-54,2],[7,-24,7,17,-24,2],[50,61,11,39,60,-2],[69,46,8,77,42,-1],
    [86,-12,9,51,-18,1],[86,-60,9,52,-64,1]]
   const inward=[[-38,62,-3,-29,58,10],[-10,97,1,-15,86,8],[5,62,1,12,64,10],[39,71,-1,49,71,9],[77,56,-1,67,56,7],[52,-38,3,86,-33,10]]
   for(let [list,c] of [[transfers,absorb],[inward,secret]]){
    if(step===2&&c===secret||step===3&&c===absorb)continue
    for(let i=0;i<list.length;i++){
     let [x,y,z,X,Y,Z]=list[i]
     for(let j=0;j<3;j++){
      const u=(t*.60+i*.61+j*.16)%1,f=.55*u+.45*smooth(u)
      const r=(1.08+j*.42)*smooth(f*9)*smooth((1-f)*8)
      dot(lerp(x,X,f),lerp(y,Y,f)+Math.sin(f*Math.PI)*1.5,lerp(z,Z,f)+4*Math.sin(f*Math.PI),r,c)
     }
    }
   }
  }
 }
 for(let m of [spheres,redCells]){
  m.visible=m.count>0;m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
 }
}

return {draw,dispose(){
 for(const m of [spheres,redCells]){
  scene.remove(m);m.dispose();m.geometry.dispose();m.material.dispose();
 }
}};
}
