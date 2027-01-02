// Vary colour on the rest surface to keep the pattern attached during movement.
export function finishBladder(m,signals){
 const s=m.material;
 s.roughness=[10,11,12].includes(m.k)?.53:.67;
 // Smooth the regular grid of baked shading while retaining the supplied vessel texture.
 if(m.originalMap){
  const colors=m.geometry.attributes.color;
  for(let i=0;i<colors.count;i++){
   const tone=.92+(colors.getX(i)-.91)*.56;
   colors.setXYZ(i,tone,tone,tone);
  }
  m.originalMap.anisotropy=4;
 }
 s.metalness=0;s.forceSinglePass=true;
 s.onBeforeCompile=shader=>{
  shader.uniforms.stretch=[2,3,4,9,10,15].includes(m.k)?signals.stretch:{value:0};
  shader.uniforms.phase=signals.phase;
  shader.uniforms.duct={value:m.k===1?1:0};
  shader.vertexShader='varying vec3 tissue;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n tissue=position*1000.;');
  shader.fragmentShader=`
   uniform float phase,stretch,duct;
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
   #ifdef USE_MAP
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.469,.094,.079),.22);
   #endif
   float textureTone=.55*grain(tissue*.30)+.45*grain(tissue*1.34);
   float fibre=grain(vec3(tissue.x*.7,tissue.y*.109,tissue.z*.56)+grain(tissue*.082)*3.);
   diffuseColor.rgb*=1.+vec3(.18,.31,.29)*(textureTone-.5)+vec3(.135,.19,.18)*(fibre-.5);
   float tint=grain(tissue*.047+fibre*.38)-.5;
   diffuseColor.rgb*=1.+vec3(.14,.235,.28)*tint;
   diffuseColor.rgb+=vec3(.17,.062,.018)*stretch*pow(.5+.5*cos(tissue.y*.097-phase*3.2),5.);
   float pulse=mod(phase+((tissue.x<0.)?1.76:.27),3.54);
   float along=clamp((143.-tissue.y)/146.,0.,1.);
   float flow=exp(-pow(abs(pulse-.16-1.67*along)*5.,2.));
   diffuseColor.rgb+=duct*vec3(.21,.079,.001)*flow*(1.-smoothstep(19.,21.,phase));
  `).replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.05,.96,.94),.135);
   #include <opaque_fragment>
  `);
 };
}
