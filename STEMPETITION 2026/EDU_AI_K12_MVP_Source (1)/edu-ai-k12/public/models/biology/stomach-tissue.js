// Vary colour on the rest surface to keep the pattern attached during movement.
export function finishStomach(m,mode){
 const s=m.material;
 s.roughness=mode<2?(m.k===11?.74:.79):.84;
 s.metalness=0;s.forceSinglePass=true;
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
   diffuseColor.rgb*=1.+vec3(.17,.34,.32)*(textureTone-.5);
  `).replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.06,.97,.95),.16);
   #include <opaque_fragment>
  `);
 };
}
