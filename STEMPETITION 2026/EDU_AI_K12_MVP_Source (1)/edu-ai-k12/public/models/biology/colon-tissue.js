import {BufferAttribute} from './liver-assets/three-liver.js';

// The source rectal deformation is a linear combination of three radial
// fields. Calculate them once, so playback never rewrites the vertex buffer.
const ramp=(a,b,t)=>{
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*(3-2*u);
};
export function reflex(f){
 const pulse=(a,b,c,d)=>ramp(a,b,f)*(1-ramp(c,d,f));
 return [pulse(.03,.28,.49,.80),pulse(.28,.43,.83,.97),pulse(.46,.60,.84,.97)];
}
export function prepareContraction(g,id,mode){
 const p=g.attributes.position;
 const fields=Array.from({length:mode===4?3:2},()=>new BufferAttribute(new Float32Array(p.count*3),3));
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(mode===4){
   const h=y*1000,r=Math.max(.001,Math.hypot(x,z));
   const deltas=id===9?[6*Math.exp(-(((h-16)/37)**2)),0,7*ramp(0,-36,h)]:
     id===29?[0,4,3]:id===30?[0,0,6]:[0,2*ramp(-100,-60,h),7];
   for(let j=0;j<3;j++)fields[j].setXYZ(i,x/r*deltas[j]*.001,0,z/r*deltas[j]*.001);
  }else{
   // One common radial field across all layers, including the inner folds.
   const phase=mode===5?.09*Math.sin(Math.atan2(z,y)*3):x*40;
   const amp=mode===5?.018:.028;
   // Keep both fields continuous across the plane of the cut.
   fields[1].setXYZ(i,0,-y*amp*Math.sin(phase),-z*amp*Math.sin(phase));
   fields[0].setXYZ(i,0,-y*amp*Math.cos(phase),-z*amp*Math.cos(phase));
  }
 }
 g.morphTargetsRelative=true;
 g.morphAttributes.position=fields;
 g.computeBoundingSphere();
}
// Round the ends of the exposed muscle bundles in the longitudinal
// cut. Keep the lumen open and leave its centreline fixed.
function softenMuscle(g,id){
 const p=g.attributes.position.clone();
 const outer=id===30;
 const bottom=outer?-102:-86,top=outer?-33:-37;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)*1000,z=p.getZ(i);
  const angle=Math.atan2(z,x),r=1000*Math.hypot(x,z);
  const h=(y-bottom)/(top-bottom);
  const inner=outer?17.4:8;
  const fraction=Math.max(0,Math.min(1,(r-inner)/(outer?12+3.42*Math.sin(Math.PI*h):9)));
  const taper=1-ramp(0,.19,Math.min(h,1-h));
  const roll=Math.sin(Math.PI*fraction);
  const radius=r+(outer?.92:.50)*Math.sin(h*5.3+angle*2)*fraction
     -(outer?4.7:2.7)*taper*fraction+.28*Math.cos(angle*3+y*.10);
  const axial=y+(2*h-1)*taper*roll*(outer?4.8:2.8)+1.25*Math.sin(angle*2+h*3.8);
  p.setXYZ(i,x*radius/r,axial*.001,z*radius/r);
 }
 g.setAttribute('position',p);g.computeVertexNormals();
}
// The peeled wall has different longitudinal sampling rates on adjacent
// layers. Allow for interpolation at tight bends before computing the
// contraction fields. Keep the common cut end and the outside faces fixed.
export function fitWall(g,id){
 if(![19,20,22].includes(id))return;
 const p=g.attributes.position.clone();
 const columns=113,rows=id===19?139:61,face=columns*rows;
 if(id!==22&&p.count!==2*face+24*columns)throw Error('Lưới thành đại tràng không khớp.');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let offset=-.00023;
  if(id!==22){
   const fraction=i<face?0:i<2*face?1:Math.floor((i-2*face)/columns)%12/11;
   const fade=Math.min(1,Math.max(0,(x+.126)/.008));
   offset=(id===19?.00048:.00081)*fraction*fade;
  }
  const scale=1+offset/Math.hypot(y,z);
  p.setXYZ(i,x,y*scale,z*scale);
 }
 g.setAttribute('position',p);
}

export function finishColon(m,mode){
 const g=m.geometry,s=m.material;
 if(mode===2)fitWall(g,m.k);
 if(mode===4&&m.k>=29)softenMuscle(g,m.k);
 if(mode===4||mode===2||mode===5){
  prepareContraction(g,m.k,mode);
  m.updateMorphTargets();
 }
 s.roughness=m.k===28?.53:m.k===13?.79:mode===0?.75:.86;
 s.metalness=0;s.forceSinglePass=true;
 // Noise is sampled on the rest mesh to avoid sliding as the colon contracts.
 const muscle=m.k===29||m.k===30;
 s.customProgramCacheKey=()=>muscle?'colon-muscle':'colon-tissue';
 s.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 tissue;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n tissue=position*1000.;');
  shader.fragmentShader=`
   varying vec3 tissue;
   float speck(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float grain(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(speck(i),speck(i+vec3(1,0,0)),f.x),
     mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),f.x),f.y),
     mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),f.x),
     mix(speck(i+vec3(0,1,1)),speck(i+vec3(1)),f.x),f.y),f.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float textureTone=.55*grain(tissue*.30)+.45*grain(tissue*1.34);
   diffuseColor.rgb*=1.+vec3(.14,.31,.28)*(textureTone-.5);
  `).replace('#include <opaque_fragment>',`
   ${muscle?`
    float fibre=sin(3.9*tissue.y+.26*tissue.x+3.*textureTone+.8*sin(tissue.z));
    outgoingLight*=1.+vec3(.07,.14,.13)*fibre;`:''}
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.06,.95,.94),.13);
   #include <opaque_fragment>
  `);
 };
}
