// Original EduMind Gan_3D.glb, Tieu_thuy_gan.glb and viewer/flow.json, losslessly packed.
const cache={};
export async function loadLiver(signal,progress=()=>{}){
 signal.throwIfAborted();
 const get=async name=>{
  const r=await fetch(new URL('./liver-assets/'+name,import.meta.url),{signal});
  if(!r.ok)throw Error('Không tải được '+name);
  return r;
 };
 const manifest=cache.manifest??=await (await get('manifest.json')).json();
 const total=Object.values(manifest).reduce((n,a)=>n+a.parts.length,0);
 let done=0;
 async function read(key){
  const {bytes,parts}=manifest[key];
  if(cache[key]){progress(done+=parts.length,total);return cache[key];}
  const data=await Promise.all(parts.map(async p=>{
   const b=await (await get(p.file)).arrayBuffer();
   if(b.byteLength!==p.bytes)throw Error('Thiếu dữ liệu '+p.file);
   progress(++done,total);
   return b;
  }));
  const raw=await new Response(new Blob(data).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  signal.throwIfAborted();
  if(raw.byteLength!==bytes)throw Error('Dữ liệu gan không đầy đủ.');
  return cache[key]=raw;
 }
 const [gan,lobule,flow]=await Promise.all(['gan','lobule','flow'].map(read));
 signal.throwIfAborted();
 return {gan,lobule,flow};
}
export const sets=[[],[10,11,20,21,23],[8,9,23,24],[12,13,14,15,16,17,22,25]];
export const viewFor=k=>k>=19?3:k<=2||k===5?0:[3,4,6,7,12,18].includes(k)?1:2;
export function isVisible(k,mode,filter,active,isolated){
 if((k>=19)!==(mode===3))return false;
 if(isolated)return k===active;
 return !filter||mode<2||k<=7||k===19||sets[filter].includes(k);
}
// Original respiratory translation in millimetres, inhalation 2 s, exhalation 3 s.
export function breathAt(t){
 const phase=t%5;
 return .5-.5*Math.cos(Math.PI*(phase<2?phase/2:(5-phase)/3));
}
export function flowAt(point,clock,xyz,n){
 const {id,len,path,seed}=point;
 const v=sets[3].includes(id)?13:id>=19?23:32;
 const u=((seed+clock*v/len)%1)*(path.length-1),i=Math.floor(u),f=u-i;
 const a=path[i],b=path[i+1];
 xyz.setXYZ(n,a[0]*(1-f)+b[0]*f,a[1]*(1-f)+b[1]*f,a[2]*(1-f)+b[2]*f);
 return a[3];
}
