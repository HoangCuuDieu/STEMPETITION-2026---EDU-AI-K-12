// Use the same Three.js r174 build as the other cutaway viewer.
import {BufferGeometry,BufferAttribute,Vector3} from './liver-assets/three-liver.js';

// Extend coverage down the flanks of the exposed folds. Sample directly
// on the source plica grid so each root stays embedded in the mucosa.
function flankSamples(folds){
 const samples=[];
 let offset=0;
 const point=(i)=>new Vector3().fromBufferAttribute(folds,i);
 for(let f=0;f<11;f++){
  const columns=f<=6?129:111;
  if(f>=5)for(const row of [4,6,10,12]){
   const line=offset+row*columns;
   let gap=0;
   for(let i=1;i<columns-1;i++){
    const at=line+i,here=point(at),before=point(at-1);
    gap+=here.distanceTo(before);
    if(gap<.00185)continue;
    gap=0;
    const axis=point(at+columns).sub(point(at-columns));
    const along=point(at+1).sub(before);
    const normal=axis.cross(along).normalize();
    if(normal.y*here.y+normal.z*here.z>0)normal.negate();
    // Skip flattened ends of incomplete folds.
    if(here.distanceTo(point(offset+8*columns+i))<.00152)continue;
    const tip=here.clone().addScaledVector(normal,.00195+.00027*Math.sin(i*7.5+row));
    samples.push([here.addScaledVector(normal,-.00053),tip]);
   }
  }
  offset+=columns*17;
 }
 return samples;
}

// The cross-section GLB has two cut faces and a 12 × 241 inner strip.
// Round the crests along the circumference, retaining both cut edges and
// the join to the submucosa. The source buffer stays intact for reopening.
export function softenLining(geo){
 const p=geo.attributes.position.clone(),cols=241,N=cols-1;
 if(p.count!==73*cols)throw Error('Bề mặt niêm mạc không khớp với mẫu cắt ngang.');
 const rim=72*cols;
 let radii=Array.from({length:N},(_,i)=>Math.hypot(p.getY(rim+i),p.getZ(rim+i)));
 const original=radii;
 for(let pass=0;pass<7;pass++){
  radii=radii.map((r,i)=>(2*r+radii[(i+1)%N]+radii[(i+N-1)%N])*.25);
 }
 for(let row=25;row<73;row++){
  const weight=row>=61?1:((row-25)%18)/17;
  for(let j=0;j<cols;j++){
   const i=row*cols+j,y=p.getY(i),z=p.getZ(i);
   const f=1+weight*(radii[j%N]-original[j%N])/Math.hypot(y,z);
   p.setXYZ(i,p.getX(i),y*f,z*f);
  }
 }
 geo.setAttribute('position',p);geo.computeVertexNormals();
 const n=geo.attributes.normal;
 for(let row=25;row<73;row++){
  const i=row*cols,j=i+N;
  const v=new Vector3().fromBufferAttribute(n,i).add(new Vector3().fromBufferAttribute(n,j)).normalize();
  n.setXYZ(i,v.x,v.y,v.z);n.setXYZ(j,v.x,v.y,v.z);
 }
 return p;
}

// Scatter on the actual lumen perimeter in arc length, not in angular
// rows. Keep the original height variation, with a short, flared foot
// under the mucosa. All distances here are in GLB coordinates (metres).
function liningSamples(p,source,original){
 const start=p.count-241,rim=[],arc=[0],samples=[];
 for(let i=0;i<=240;i++){
  rim.push(new Vector3().fromBufferAttribute(p,start+i));
  if(i)arc.push(arc[i-1]+rim[i].distanceTo(rim[i-1]));
 }
 let state=93;
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 const span=arc[240],depth=2*rim[0].x-.00270;
 const total=Math.round(span*depth/.00000325);
 const point=new Vector3(),d=new Vector3(),v=new Vector3(),s=new Vector3();
 function position(dist,out){
  dist=(dist+span)%span;
  let a=0,b=240;
  while(b-a>1){const mid=(a+b)>>1;if(arc[mid]>dist)b=mid;else a=mid}
  return out.lerpVectors(rim[a],rim[b],(dist-arc[a])/(arc[b]-arc[a]));
 }
 for(let i=0;i<total;i++){
  const dist=(span*(i*.61803398875%1)+.00076*(random()-.5));
  const x=depth*(i/total-.5)+.00084*(random()-.5);
  position(dist,point);point.x=x;
  position(dist+.00155,d).sub(position(dist-.00155,v)).normalize();
  const y=d.y,z=d.z;
  d.set(0,-z,y).multiplyScalar(.62);
  d.addScaledVector(s.set(0,-point.y,-point.z).normalize(),.38).normalize();
  // Adjacent projections lean together, with individual variation.
  const lean=.24*Math.sin(114*dist+122*x)+.13*Math.cos(326*dist-95*x)+.26*(random()-.5);
  d.addScaledVector(v.set(0,-d.z,d.y),lean);
  // Along the two cut edges, taper only the outward lean.
  d.x=.22*Math.sin(dist*163-126*x)+.33*(random()-.5);
  if(x*d.x>0)d.x*=Math.min(1,(.0184-Math.abs(x))/.0027);
  d.normalize();
  const j=(i%original)*24;
  const h=v.fromBufferAttribute(source,j).distanceTo(s.fromBufferAttribute(source,j+18));
  const height=.00052+.268*h+.00020*Math.sin(254*dist+217*x);
  samples.push([point.clone().addScaledVector(d,-.00049),point.clone().addScaledVector(d,height)]);
 }
 return samples;
}

// The source has four coarse rings per villus and three per microvillus.
// Keep the original anchors in the wall and microscopic views. In the
// cross-section, sample the lining instead of repeating the seven axial rows.
export function roundProjections(source,mode,micro=false,folds=null){
 const stride=micro||mode===2?6:7, rings=micro?3:4, original=source.attributes.position.count/(stride*rings);
 if(!Number.isInteger(original))throw Error('Lưới nhung mao chưa khớp.');
 const cut=mode===2;
 const extra=cut?liningSamples(folds,source.attributes.position,original):folds?flankSamples(folds):[];
 const count=cut?extra.length:original+extra.length;
 const sides=cut?6:micro?7:8;
 const profile=cut?[[0,1.46],[.24,1.24],[.50,.93],[.73,.84],[.85,.80],[.932,.696],[.982,.408]]:micro?[[0,1],[.37,.94],[.70,.89],[.86,.76],[.95,.51],[.99,.23]]:
  [[0,1],[.22,1.01],[.47,.97],[.67,.95],[.80,.94],[.90,.86],[.964,.61],[.992,.29]];
 const size=profile.length*sides+1, n=size*count;
 const positions=new Float32Array(n*3),colors=new Float32Array(n*3);
 const offsets=micro?[]:[new Float32Array(n*3),new Float32Array(n*3)];
 const indices=new (n>65535?Uint32Array:Uint16Array)(count*(profile.length*2-1)*sides*3);
 const attr=source.attributes.position;
 const v=new Vector3(),a=new Vector3(),b=new Vector3(),u=new Vector3(),w=new Vector3(),d=new Vector3();
 let cursor=0;
 function center(i,out){
  out.set(0,0,0);
  for(let j=0;j<stride-1;j++)out.add(v.fromBufferAttribute(attr,i+j));
  return out.multiplyScalar(1/(stride-1));
 }
 for(let k=0;k<count;k++){
  const start=k*stride*rings,base=k*size;
  if(cut){a.copy(extra[k][0]);b.copy(extra[k][1])}
  else if(k<original){center(start,a);center(start+(rings-1)*stride,b)}
  else{a.copy(extra[k-original][0]);b.copy(extra[k-original][1])}
  const length=b.distanceTo(a);
  d.subVectors(b,a).normalize();
  if(!cut&&k<original)u.fromBufferAttribute(attr,start).sub(a);
  else u.set(1,0,0);
  const radius=cut?.00062*(1+.14*Math.sin(k*38.58)):k<original?u.length():.00068;
  u.addScaledVector(d,-u.dot(d)).normalize();w.crossVectors(d,u).normalize();
  const seed=Math.sin(k*63.719+2.87);
  const phase=100*a.x+91*a.y+38*a.z+(cut?.13:.31)*seed;
  // A small local contraction, anchored at the mucosa. Microvilli move
  // only with their parent epithelial cells, never as independent cilia.
  const bend=micro?.02:.27;
  let arc=cut?Math.sin(208*a.y+192*a.x-105*a.z)+.57*seed:0;
  if(arc*a.x>0)arc*=Math.min(1,(.0184-Math.abs(a.x))/.0027);
  const tilt=cut?Math.cos(139*a.y-226*a.x+148*a.z)+.65*Math.sin(k*34.67):0;
  const motion=new Vector3();
  function emit(index,t,r,angle){
   const x=cut?radius*(.85*r*Math.cos(angle)+arc*t*(1.8*t-.65)):radius*(r*Math.cos(angle)*(1+.035*seed)+bend*seed*t*t*(1.3-.3*t));
   const z=cut?radius*(r*Math.sin(angle)+tilt*t*(1.65*t-.5)):radius*(r*Math.sin(angle)*(micro?.99:.89)+bend*Math.cos(phase)*t*t);
   const y=length*t*(micro||cut?1:.958+.04*seed);
   v.copy(a).addScaledVector(d,y).addScaledVector(u,x).addScaledVector(w,z);
   v.toArray(positions,index*3);
   const shade=cut?(.32+.67*Math.exp((a.x-.017)*64))*(.30+.70*Math.sin(t*1.48)+.056*seed):
    .43+.5*Math.sin(t*1.43)+.035*seed;
   colors.set([shade,shade*(cut?.64+.51*t:.76+.22*t),shade*(cut?.77+.34*t:.84+.15*t)],index*3);
   if(!micro){
    v.copy(d).multiplyScalar(-.038*y).addScaledVector(u,.048*radius*t*t*seed);
    if(cut)v.addScaledVector(w,radius*.14*t*t*Math.cos(phase*.63));
    motion.copy(v).multiplyScalar(Math.cos(phase)).toArray(offsets[0],index*3);
    v.multiplyScalar(Math.sin(phase)).toArray(offsets[1],index*3);
   }
  }
  for(let i=0;i<profile.length;i++){
   const [t,r]=profile[i];
   for(let j=0;j<sides;j++){
    const h=base+i*sides+j,next=base+i*sides+(j+1)%sides;
    emit(h,t,r,2*Math.PI*j/sides);
    indices[cursor++]=h;indices[cursor++]=next;
    if(i===profile.length-1)indices[cursor++]=base+size-1;
    else{
     indices[cursor++]=h+sides;indices[cursor++]=next;
     indices[cursor++]=next+sides;indices[cursor++]=h+sides;
    }
   }
  }
  emit(base+size-1,1,0,0);
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new BufferAttribute(positions,3));
 geo.setAttribute('color',new BufferAttribute(colors,3));
 geo.setIndex(new BufferAttribute(indices,1));
 geo.computeVertexNormals();
 geo.morphTargetsRelative=true;
 if(!micro)geo.morphAttributes.position=offsets.map(data=>new BufferAttribute(data,3));
 geo.userData={original,count,size};
 return geo;
}

export function finishTissue(m,mode,folds){
 const mat=m.material,k=m.k;
 if(k===10||k===13){
  const old=m.geometry;
  m.geometry=roundProjections(old,mode,k===13,k===10?folds:null);
  if(mode===2)mat.color.setRGB(.81,.277,.216);
  mat.vertexColors=true;
  old.dispose();m.updateMorphTargets();
 }
 mat.roughness=mode===2?.96:k<=3?.68:k===14||k===15?.7:.82;
 mat.metalness=0;
 mat.forceSinglePass=true;
 // Slight diffuse mottling in object space. It stays attached as the tube contracts.
 mat.customProgramCacheKey=()=>mode===2?'cut-'+k:'tissue';
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localTissue;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n localTissue=position*1000.;');
  shader.fragmentShader=`
   varying vec3 localTissue;
   float hashCell(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float tissueNoise(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(hashCell(i),hashCell(i+vec3(1,0,0)),f.x),
     mix(hashCell(i+vec3(0,1,0)),hashCell(i+vec3(1,1,0)),f.x),f.y),
     mix(mix(hashCell(i+vec3(0,0,1)),hashCell(i+vec3(1,0,1)),f.x),
     mix(hashCell(i+vec3(0,1,1)),hashCell(i+vec3(1)),f.x),f.y),f.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float grain=.56*tissueNoise(localTissue*.31)+.44*tissueNoise(localTissue*1.38);
   diffuseColor.rgb*=1.+vec3(.16,.28,.26)*(grain-.5);
  `);
  if(mode===2){
   // Warm, diffuse light at the tips and a subtle fibrous texture in the cut tissue.
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',k===10?`
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.13,1.,.96),.45);
    #include <opaque_fragment>
   `:`
    float strand=tissueNoise(localTissue*vec3(.8,1.7,1.7)+grain*1.5);
    ${k===8?'outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.18,1.,1.),.47);':''}
    outgoingLight*=1.+vec3(.097,.20,.19)*(grain-.5)+vec3(.09,.19,.17)*(strand-.5);
    #include <opaque_fragment>
   `);
  }
 };
}
