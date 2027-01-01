// Colour variation stays attached to the resting mesh while the vessel pulses.
export function finishKidney(m){
  m.material.roughness=m.k<=2?.78:m.k===22?.72:.74;
  m.material.metalness=0;
  m.material.forceSinglePass=true;
  m.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 tissueCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntissueCoord=position*1000.;')
   shader.fragmentShader=`varying vec3 tissueCoord;
    float fibre(vec3 v){
      vec3 p=fract(v*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
    }
    float tissue(vec3 x){
     vec3 a=floor(x),f=fract(x); f=f*f*(3.-2.*f);
     vec3 d=vec3(1.,0.,0.);
     return mix(mix(mix(fibre(a),fibre(a+d),f.x),mix(fibre(a+d.yxz),fibre(a+d+d.yxz),f.x),f.y),
      mix(mix(fibre(a+d.zyx),fibre(a+d+d.zyx),f.x),mix(fibre(a+d.zyx+d.yxz),fibre(a+1.),f.x),f.y),f.z)-.5;
    }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float texel=tissue(tissueCoord*.55)*.18+tissue(tissueCoord*2.3)*.19+tissue(tissueCoord*.16)*.13;
     diffuseColor.rgb*=1.+texel*vec3(.78,1.,1.11);`)
  };
}
