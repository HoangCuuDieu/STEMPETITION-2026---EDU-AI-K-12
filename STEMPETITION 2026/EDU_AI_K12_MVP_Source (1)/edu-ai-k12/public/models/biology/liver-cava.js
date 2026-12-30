// Model-space guide through the caval groove of Gan_3D.glb, in mm.
// x, superior position, posterior position, transverse & sagittal radii.
// These are visual fit parameters for this mesh, not patient measurements.
const guide=[
 [-26,-15,-41, 7.1,5.55],
 [-23,-5,-46.5, 7.6,5.9],
 [-19,5,-55, 8.1,6.3],
 [-16.5,14,-62.8, 8.2,6.7],
 [-16,24,-66.6, 8.5,7.1],
 [-15.6,33,-66, 8.8,7.45],
 [-14.2,43,-62.3, 9.1,7.75],
 [-11.5,52,-57.7, 9.4,7.65],
 [-9.4,60,-54.7, 9,7.25]
];
const clamp=x=>Math.max(0,Math.min(1,x));
function section(t){
 const k=clamp(t)*(guide.length-1),i=Math.min(Math.floor(k),guide.length-2),f=k-i;
 const a=guide[Math.max(0,i-1)],b=guide[i],c=guide[i+1],d=guide[Math.min(i+2,guide.length-1)];
 return b.map((v,j)=>v+.5*f*((c[j]-a[j])+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*(v-c[j])+d[j]-a[j]))));
}
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
// Keep the two open ends and the existing 52 rings, shading and UV data.
// Reorient each section perpendicular to the curved axis, with a thin cut rim.
function fitRings(pos){
 const stride=31,rings=52,lip=[.013,.78,.84,.95],depth=[1.2,1.12,.04,-.015];
 if(pos.count!==(rings+8)*stride)throw Error('Lưới tĩnh mạch chủ không khớp.');
 for(let row=0;row<rings+8;row++){
  const edge=Math.min(row,rings+7-row,4),t=clamp((row-4)/(rings-1));
  const center=section(t),tangent=unit(delta(section(t+.001),section(t-.001)));
  const u=unit(cross(tangent,[0,0,1])),v=cross(tangent,u);
  const inset=(depth[edge]||0)*center[4]*(row<4?1:-1);
  for(let j=0;j<stride;j++){
   const angle=2*Math.PI*j/(stride-1);
   const r=(lip[edge]??1)*(1+.022*Math.sin(3*angle+5*t)+.013*Math.cos(2*angle-9*t));
   const x=r*center[3]*Math.cos(angle),z=r*center[4]*Math.sin(angle);
   const point=u.map((a,i)=>(center[i]+inset*tangent[i]+x*a+z*v[i])*.001);
   pos.setXYZ(row*stride+j,...point);
  }
 }
}
// Only blend the mouths of the hepatic veins into the new axis. The short
// caudate vein enters lower down than the three major tributaries.
function tributary(x,y,z){
 const t=clamp((-z-36)/19),side=clamp((x+38)/16);
 const blend=t*t*(3-2*t)*side*side*(3-2*side);
 const h=clamp((y-25)/21),upper=h*h*(3-2*h);
 return [x-blend*(1-.8*upper),y,z-blend*(11.6-10.5*upper)];
}
function resample(entry,samples){
 const arc=[0];
 for(let i=1;i<samples.length;i++)arc.push(arc[i-1]+Math.hypot(...delta(samples[i],samples[i-1])));
 const length=arc.at(-1),path=entry[2];
 let j=1;
 for(let i=0;i<path.length;i++){
  const d=length*i/(path.length-1);
  while(j<arc.length-1&&arc[j]<d)j++;
  const f=(d-arc[j-1])/(arc[j]-arc[j-1]);
  path[i]=samples[j-1].map((a,k)=>a+(samples[j][k]-a)*f);
 }
 entry[1]=length;
}
export function fitCava(cava,veins,flows){
 fitRings(cava);
 for(let i=0;i<veins.count;i++){
  if(veins.getZ(i)>=-.036)continue;
  const p=tributary(veins.getX(i)*1000,veins.getY(i)*1000,veins.getZ(i)*1000);
  veins.setXYZ(i,p[0]*.001,p[1]*.001,p[2]*.001);
 }
 for(const entry of flows){
  if(entry[0]===8)resample(entry,Array.from({length:161},(_,i)=>section(i/160).slice(0,4)));
  if(entry[0]===9&&entry[2].some(p=>p[2]<-36&&p[0]>-38))
   resample(entry,entry[2].map(([x,y,z,r])=>[...tributary(x,y,z),r]));
 }
}

// A soft contact shadow helps the groove read in the camera-mounted light.
// Apply only to the posterior surface of the two adjacent lobes.
export function shadeGroove(position,color){
 const axis=Array.from({length:49},(_,i)=>section(i/48));
 for(let i=0;i<position.count;i++){
  const x=1000*position.getX(i),y=1000*position.getY(i),z=1000*position.getZ(i);
  if(z>-25||x<-48||x>14)continue;
  let nearest=Infinity;
  for(const [cx,cy,cz,rx,rz] of axis){
   const d=((x-cx)/rx)**2+((y-cy)/rx)**2+((z-cz)/rz)**2;
   nearest=Math.min(nearest,d);
  }
  if(nearest>=6.25)continue;
  const f=clamp((2.5-Math.sqrt(nearest))/1.65);
  const shade=1-.52*f*f*(3-2*f);
  color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
 }
}
