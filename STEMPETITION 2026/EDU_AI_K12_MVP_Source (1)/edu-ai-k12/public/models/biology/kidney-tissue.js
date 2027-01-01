// Colour variation stays attached to the resting mesh while the vessel pulses.
export function finishKidney(m,mode,clock,power){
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
  if(m.model===0)shadePair(m);
  if(mode>=2)shadeSection(m,mode,clock,power);
}

// Small branching lines become part of the capsule texture. They follow the
// original UVs, so there is no extra geometry floating above the surface.
function capsuleTexture(map,side){
 const size=1280,canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(map.image,0,0,size,size);
 let seed=side>0?91049:70501;
 function random(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
 ctx.scale(size/216,size/216);
 ctx.translate(107,108);ctx.scale(side,1);
 ctx.lineCap='round';
 function trace(x,y,angle,length,w,depth,ink){
  let heading=angle;
  const steps=Math.ceil(length/1.4);
  for(let i=0;i<steps;i++){
   const t=i/steps;
   heading+=.49*(random()-.5)+.07*(angle-heading);
   const u=x+1.4*Math.cos(heading),v=y+1.4*Math.sin(heading);
   const width=w*(1-.76*t);
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
   ctx.lineWidth=width*2.45;ctx.strokeStyle=ink;ctx.globalAlpha=.047*(1-.68*t);ctx.stroke();
   ctx.lineWidth=width;ctx.globalAlpha=(.2+.12*random())*(1-.76*t);ctx.stroke();
   if(depth>0&&i%9===5&&t<.83){
    const sign=random()>.5?1:-1;
    trace(u,v,heading+sign*(.44+random()*.76),length*(.23+random()*.36),width*.64,depth-1,ink);
   }
   x=u;y=v;
  }
 }
 for(let j=0;j<17;j++){
  const x=-24+random()*65,y=-84+random()*168;
  trace(x,y,(random()-.5)*4.5,23+random()*38,.37+random()*.48,2,j%4?'#4d151e':'#442135');
 }
 for(let j=0;j<8;j++)trace(-29+random()*12,(random()-.5)*51,(random()-.5)*2.9,23+random()*29,.51+random()*.37,2,'#55141d');
 const copy=map.clone();
 // Texture.clone shares its Source by default. Each side needs its own image.
 copy.source=new map.source.constructor(canvas);copy.needsUpdate=true;
 return copy;
}
function shadePair(m){
 const skin=m.k<=2,s=m.material;
 if(skin){
  s.map=capsuleTexture(s.map,m.k===1?-1:1);
  m.originalMap=s.map;
 }
 s.roughness=skin?.61:.69;
 s.customProgramCacheKey=()=>skin?'renal-capsule-v2':'renal-vessel-v2';
 const prepare=s.onBeforeCompile;
 s.onBeforeCompile=shader=>{
  prepare(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=tissueCoord;
   vec3 N=normalize(normal);
   float key=dot(N,normalize(vec3(-.77,.88,.48)));
   float fill=dot(N,normalize(vec3(.72,.22,.62)));
   float facing=clamp(dot(N,normalize(vViewPosition)),0.,1.);
   float softLight=smoothstep(-.28,.99,key);
   float bounce=max(0.,fill);
   ${skin?`
   #ifdef USE_MAP
    float lobes=tissue(p*.064)+.46*tissue(p*.156);
    float grain=tissue(p*.51)+.45*tissue(p*1.25);
    float inner=1.-smoothstep(45.,78.,abs(p.x));
    float hilum=inner*exp(-pow(abs(p.y-15.-sign(p.x)*8.)*.034,2.));
    float pores=.7*lobes+.3*grain;
    vec3 base=diffuseColor.rgb*vec3(.93,.79,.92);
    base*=1.+vec3(.46,.69,.62)*pores;
    vec3 shade=vec3(.20,.11,.17)+vec3(1.41,1.37,1.31)*softLight+vec3(.28,.25,.23)*bounce;
    vec3 flesh=base*shade;
    float clearcoat=clamp(.68+pores*.54+grain*.29,.06,1.);
    float spec=pow(max(0.,dot(N,normalize(vec3(-.36,.54,1.)))),14.);
    float rim=pow(1.-facing,2.);
    float capsule=smoothstep(.28,.98,facing);
    float shadow=(.72+.28*capsule)*(.72+.28*smoothstep(-.5,.55,N.y));
    flesh*=shadow;
    float catchlight=pow(max(0.,dot(N,normalize(vec3(-.48,.39,1.)))),58.);
    float broken=clamp(.49+grain*2.2+lobes*.65,0.,1.);
    flesh+=vec3(.126,.091,.068)*catchlight*broken;
    flesh+=vec3(1.,.77,.68)*(.22*spec*clearcoat+.095*rim*(.11+bounce+softLight));
    flesh+=vec3(.039,.006,.003)*(1.-softLight)*facing;
    outgoingLight=(mix(flesh,outgoingLight,.14)+totalEmissiveRadiance*.85)*(1.-hilum*.51-inner*.073);
   #endif
   `:`
    vec3 vesselBase=diffuseColor.rgb*(.82+.29*tissue(p*.14));
    vec3 tubular=vesselBase*(vec3(.22,.15,.21)+1.17*softLight+.32*bounce);
    float gleam=pow(max(0.,dot(N,normalize(vec3(-.41,.46,1.)))),19.);
    float depth=.63+.37*facing;
    float junction=exp(-pow(abs(p.y-18.)*.064,2.))*(1.-smoothstep(10.,21.,abs(p.x)))*(1.-smoothstep(4.,18.,p.z));
    tubular*=depth*(1.-.48*junction);
    outgoingLight=mix(outgoingLight,tubular+vec3(.09,.074,.062)*gleam+totalEmissiveRadiance,.85);
   `}
   #include <opaque_fragment>
  `);
 };
}

// FLOW fields are attached to the surface. No cell mesh is pushed through a wall.
// The smoothly fading marks convey direction without hiding a vessel behind it.
function shadeSection(m,mode,clock,power){
 const k=m.k,kind=k===22?'bowl':mode===3?(k===23?'filtrate':'blood'):
  k>=23&&k<=26?'tubule':'capillary';
 const material=m.material,prepare=material.onBeforeCompile;
 material.customProgramCacheKey=()=>'kidney-trace-'+kind;
 material.onBeforeCompile=shader=>{
  prepare(shader);
  shader.uniforms.traceTime=clock;
  shader.uniforms.tracePower=power;
  shader.vertexShader='attribute vec2 _trace; varying vec2 track;\n'+
   shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrack=_trace;');
  shader.fragmentShader=`
   uniform float traceTime,tracePower;
   varying vec2 track;
   float pulse(float t,float width){
    float a=abs(fract(t+.5)-.5);
    return 1.-smoothstep(.015,width,a);
   }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N=normalize(normal);
   float facing=max(0.,dot(N,normalize(vViewPosition)));
   float key=smoothstep(-.32,.98,dot(N,normalize(vec3(-.65,.85,.48))));
   vec3 base=diffuseColor.rgb*(.92+.17*tissue(tissueCoord*.17));
   float glow=pow(max(0.,dot(N,normalize(vec3(-.44,.48,1.)))),14.);
   outgoingLight=mix(outgoingLight,base*(vec3(.47,.35,.39)+1.06*key)*(.76+.24*facing)
       +vec3(.074,.055,.052)*glow+totalEmissiveRadiance,.67);
   float mask=tracePower*track.y*smoothstep(.67,.99,facing);
   ${kind==='blood'?`
    float q=(track.x-traceTime*32.)/57.;
    outgoingLight=mix(outgoingLight,vec3(1.,.255,.16),.89*mask*pulse(q,.115));
    outgoingLight=mix(outgoingLight,vec3(.79,.32,.94),mask*mask*pulse(q*.5+.23,.041));
   `:kind==='tubule'||kind==='filtrate'?`
    float q=(track.x-traceTime*24.)/29.;
    vec3 hue=${kind==='filtrate'?'vec3(.09,.85,1.)':'vec3(.96,.52,.025)'};
    outgoingLight=mix(outgoingLight,hue,mask*pulse(q,.135));
   `:''}
   #include <opaque_fragment>
  `);
 };
}
