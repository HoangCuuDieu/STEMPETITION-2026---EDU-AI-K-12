// Presentation geometry for the paired anterior view only. The section, nephron
// and glomerulus use different scales and keep their own source coordinates.
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const sq=x=>x*x;
const bend=y=>1.48*Math.sin(y*.028-.35)+.85*Math.cos(y*.014);
export function pairPoint(id,x,y,z){
 const side=Math.sign(x),a=Math.abs(x);
 if(id<=2){
  const h=y-15-8*side, u=a-106;
  // Keep the medial edge clear of the great vessels and the ureter.
  const low=1-smooth((h+32)/39);
  const hilum=Math.exp(-sq((h-5)/31));
  const inset=(14+6*low)*(1-hilum)*Math.exp(-sq((a-44)/47))
      +13*smooth((a-65)/72)+3.6*smooth((a-56)/32)*Math.sin(h*.027)**2;
  const taper=1.24*Math.sin(.054*h+side*.83+.014*z)+.51*Math.sin(.126*h-.021*u);
  const roll=Math.sin(.121*h+u*.046+side)*.016+Math.cos(.061*h-.09*u)*.018;
  return [side*(a-31.5+inset+taper*(.52+.48*smooth((a-50)/60))),
   y+1.4*Math.sin(.058*u+.014*z+side)+.018*h*side,
   z*(1.075+roll+.019*Math.sin(.18*h+.06*u))+.044*u-1.3*Math.cos(h*.07+side)];
 }
 if(id===3||id===4)return [x*.83+bend(y),y,z*.92];
 if(id===5||id===6){
  // Shorten the branches along their length without squeezing the roots.
  const t=smooth((a-12)/72);
  const dx=side*(a*.83-18.7*t);
  const arc=Math.sin(Math.PI*Math.min(a/76,1));
  return [dx+(1-t)*bend(y), y+arc*(id===5?2.6:-1.65), z+(id===5?-1.9:1.7)*arc];
 }
 // The funnel and upper ureter share the same displacement at the junction.
 const drop=smooth((-y+15+side*8)/57);
 const curve=3.9*smooth((-y-60)/71);
 return [x-side*(29.4-7.8*drop-curve),y,z+.75*drop*Math.sin(.046*y)];
}
export function fitPair(mesh){
 const g=mesh.geometry,p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const [x,y,z]=pairPoint(mesh.k,p.getX(i)*1000,p.getY(i)*1000,p.getZ(i)*1000);
  p.setXYZ(i,x*.001,y*.001,z*.001);
 }
 p.needsUpdate=true;
 g.computeVertexNormals();
 // Join the duplicate meridian of each textured capsule.
 if(mesh.k<=2&&p.count===113*221){
  const n=g.attributes.normal;
  for(let i=0;i<p.count;i+=221){
   const j=i+220,x=n.getX(i)+n.getX(j),y=n.getY(i)+n.getY(j),z=n.getZ(i)+n.getZ(j);
   const d=Math.hypot(x,y,z)||1;
   n.setXYZ(i,x/d,y/d,z/d);n.setXYZ(j,x/d,y/d,z/d);
  }
 }
 if(mesh.k===3){
  const pulse=g.morphAttributes.position[4];
  for(let i=0;i<pulse.count;i++)pulse.setXYZ(i,pulse.getX(i)*.83,pulse.getY(i),pulse.getZ(i)*.92);
 }
 g.computeBoundingBox();g.computeBoundingSphere();
}
