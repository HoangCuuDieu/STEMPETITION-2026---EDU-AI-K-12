// Each view is loaded independently, from the original compressed GLB files.
const cache=new Map();
export const modes=['whole','wall','cross','villus'];
export const viewFor=(k,current)=>k<=3?0:k>=11?3:current===2&&k!==9?2:1;
export const sets=[[],[14],[15]];
export function waveAt(seconds){
 const a=seconds*Math.PI/3;
 return [Math.cos(a),Math.sin(a),Math.cos(2*a),Math.sin(2*a)];
}
export async function loadIntestine(key,signal,progress=()=>{}){
 signal.throwIfAborted();
 if(cache.has(key))return cache.get(key);
 async function get(file){
  const res=await fetch(new URL('./intestine-assets/'+file,import.meta.url),{signal});
  if(!res.ok)throw Error('Không tải được '+file);
  return res;
 }
 if(!cache.has('manifest'))cache.set('manifest',await (await get('manifest.json')).json());
 const {parts,bytes}=cache.get('manifest')[key];
 let done=0;
 const chunks=await Promise.all(parts.map(async p=>{
  const b=await (await get(p.file)).arrayBuffer();
  if(b.byteLength!==p.bytes)throw Error('Thiếu dữ liệu '+p.file);
  progress(++done,parts.length);
  return b;
 }));
 const raw=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 signal.throwIfAborted();
 if(raw.byteLength!==bytes)throw Error('Dữ liệu ruột non không đầy đủ.');
 cache.set(key,raw);
 return raw;
}
