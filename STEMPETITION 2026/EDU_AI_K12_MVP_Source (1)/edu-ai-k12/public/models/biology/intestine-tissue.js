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

// The source has four coarse rings per villus and three per microvillus.
// Follow the original base, axis, height and spacing. Replace the conical
// tips with a rounded crown, preserving one independently shaded unit per root.
export function roundProjections(source,mode,micro=false,folds=null){
 const stride=micro||mode===2?6:7, rings=micro?3:4, original=source.attributes.position.count/(stride*rings);
 if(!Number.isInteger(original))throw Error('Lưới nhung mao chưa khớp.');
 const extra=folds?flankSamples(folds):[],count=original+extra.length;
 const sides=micro?7:8;
 const profile=micro?[[0,1],[.37,.94],[.70,.89],[.86,.76],[.95,.51],[.99,.23]]:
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
  if(k<original){center(start,a);center(start+(rings-1)*stride,b)}
  else{a.copy(extra[k-original][0]);b.copy(extra[k-original][1])}
  const length=b.distanceTo(a);
  d.subVectors(b,a).normalize();
  if(k<original)u.fromBufferAttribute(attr,start).sub(a);
  else u.set(1,0,0);
  const radius=k<original?u.length():.00068;
  u.addScaledVector(d,-u.dot(d)).normalize();w.crossVectors(d,u).normalize();
  const seed=Math.sin(k*63.719+2.87),phase=100*a.x+91*a.y+38*a.z+.31*seed;
  // A small local contraction, anchored at the mucosa. Microvilli move
  // only with their parent epithelial cells, never as independent cilia.
  const bend=micro?.02:mode===2?.59:.27;
  const motion=new Vector3();
  function emit(index,t,r,angle){
   const x=radius*(r*Math.cos(angle)*(1+.035*seed)+bend*seed*t*t*(1.3-.3*t));
   const z=radius*(r*Math.sin(angle)*(micro?.99:.89)+bend*Math.cos(phase)*t*t);
   const y=length*t*(micro?1:mode===2?.87+.055*seed:.958+.04*seed);
   v.copy(a).addScaledVector(d,y).addScaledVector(u,x).addScaledVector(w,z);
   v.toArray(positions,index*3);
   const shade=(mode===2&&a.x<.015?.66:1)*(.43+.5*Math.sin(t*1.43)+.035*seed);
   colors.set([shade,shade*(.76+.22*t),shade*(.84+.15*t)],index*3);
   if(!micro){
    v.copy(d).multiplyScalar(-.038*y).addScaledVector(u,.048*radius*t*t*seed);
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
  // Inset the first row behind the cut plane, covering the exposed root rims.
  if(mode===2)m.position.x-=.00115;
  mat.vertexColors=true;
  old.dispose();m.updateMorphTargets();
 }
 mat.roughness=k<=3?.68:k===14||k===15?.7:.82;
 mat.metalness=0;
 mat.forceSinglePass=true;
 // Slight diffuse mottling in object space. It stays attached as the tube contracts.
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
 };
}
