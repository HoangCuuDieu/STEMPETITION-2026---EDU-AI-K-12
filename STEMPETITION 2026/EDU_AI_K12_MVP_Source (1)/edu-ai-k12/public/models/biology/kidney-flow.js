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
const pen=new T.Object3D();
scene.add(spheres);spheres.frustumCulled=false;
spheres.instanceMatrix.setUsage(T.DynamicDrawUsage);spheres.count=0;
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
function dot(x,y,z,r,c){
 const m=spheres
 if(r<.035||m.count>=m.instanceMatrix.count)return
 pen.position.set(x,y,z);pen.scale.setScalar(r)

 pen.updateMatrix();m.setMatrixAt(m.count,pen.matrix)
 m.setColorAt(m.count++,paintColors[c]??=new T.Color(c))
}
const blood=0xff8874,vein=0x9ee1ff,urine=0xffc237,filtered=0x50edff,absorb=0x52f7d5,secret=0xd7a0ff
const lerp=(a,b,q)=>a*(1-q)+b*q
const smooth=x=>{x=Math.min(1,Math.max(x,0));return x*x*(3-2*x)}
function draw(mode,step,t,weights,active,fade){
 spheres.count=0
 if(!active&&fade<.7){
  if(mode>=2)exchange(mode,step,t);
  else drawOrgan(mode,step,t,weights);
 }
 spheres.visible=spheres.count>0;
 spheres.instanceMatrix.needsUpdate=true;
 if(spheres.instanceColor)spheres.instanceColor.needsUpdate=true;
}
function drawOrgan(mode,step,t,weights){
  let seed=0
  for(const [id,len,path] of tracks[mode]){
   seed+=.38197
   const ven=[4,6,17].includes(id),fluid=[7,8,14,15].includes(id)
   if(step===0&&(ven||fluid)||step===4&&!fluid||mode===1&&[16,17].includes(id)&&len<24)continue
   const rate=mode===0?(fluid?24:49):(fluid?26:43)
   const count=Math.max(1,Math.round(len/(fluid?16:25)))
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
    let size=Math.min(r*.55,(mode===0?1.49:1.74))*smooth(Math.min(q,1-q)*17)
    const col=fluid?urine:ven?vein:blood
    if(fluid)dot(x,y,z+r*.96,size*1.34,0xb4631d)
    dot(x,y,z+r*1.05+.46,size,col)
    if(fluid)dot(x-.4,y+.44,z+r*1.12+size+.3,size*.35,0xfffae8)
   }
  }
}

// Endpoints are on opposite sides of a short interstitial space. The particle
// tapers to zero before entering either wall. The other meshes occlude it.
const filtration=[
 [[-27,53,4],[-32,67,5]],[[17,58,2],[22,70,4]],
 [[48,30,1],[62,39,3]],[[55,-4,1],[73,-5,3]],
 [[34,-40,7],[46,-55,8]],[[-6,-57,0],[-8,-70,1]]
];
const uptake=[
 [[-30,70,4],[-43,69,-11]],[[0,48,2],[1,62,-11]],
 [[-17,-20,1],[-30,-25,-5]],[[-18,-54,-1],[-30,-54,-5]],
 [[9,-44,3],[21,-40,-4]],[[52,65,4],[41,67,-12]],
 [[91,-60,1],[57,-60,-5]]
];
const secretion=[
 [[-14,101,-10],[-21,91,5]],[[16,48,-12],[12,59,5]],
 [[81,54,-11],[70,58,2]],[[58,-28,-6],[91,-28,1]]
];
function exchange(mode,step,t){
 const groups=mode===3?[filtration]:step===2?[uptake]:step===3?[secretion]:[uptake,secretion];
 for(const group of groups){
  const col=group===filtration?filtered:group===uptake?absorb:secret;
  for(let i=0;i<group.length;i++){
   const [a,b]=group[i],u=(t*.49+i*.381966+(group===secretion?.39:0))%1;
   // Start outside the tube, accounting for the lumen radius.
   const d=Math.hypot(...b.map((v,j)=>v-a[j]));
   const start=(group===filtration?5.9:group===uptake?i===6?6.4:i>=2&&i<=4?3.9:5.6:2.35)/d;
   const end=group===filtration?.97:1-(group===uptake?2.4:i===3?6.65:i===1?7.2:5.85)/d;
   const q=lerp(start,end,u),r=Math.min(mode===3?1.95:1.36,d*(end-start)*.21)*smooth(u*4)*smooth((1-u)*4);
   dot(lerp(a[0],b[0],q),lerp(a[1],b[1],q),lerp(a[2],b[2],q),r,col);
  }
 }
}
return {draw,dispose(){
 scene.remove(spheres);spheres.dispose();spheres.material.dispose();spheres.geometry.dispose();
}};
}
