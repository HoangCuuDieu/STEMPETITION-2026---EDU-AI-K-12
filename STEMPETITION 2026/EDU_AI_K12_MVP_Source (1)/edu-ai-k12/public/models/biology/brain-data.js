// The binary payloads are lossless copies of Nao_3D.glb and the atlas volume
// in viewer/scan.dat. See brain-assets/LICENSE.txt for credits and terms.
export const W=229,H=193,N=W*H,offset=N*161;
export const linked=(a,b)=>a===b||(a===1&&b===7)||(a===2&&b===8);
export const viewFor=k=>[5,9,10,11,18,19,20,21].includes(k)?1:k<9?0:2;
export function isShown(k,side,mode,active,isolated){
 if(mode===3)return false;
 if(isolated)return linked(active,k);
 if(mode===1)return (k<=8&&side===2)||[9,11,18,19,20,21].includes(k)||(side===2&&[10,12,13,22].includes(k));
 if(mode===2)return k>=9;
 return !(active===6&&k<=8&&k!==6&&side===1);
}
export function restoreMRI(bytes){
 if(bytes.length!==offset*2)throw Error('Dữ liệu MRI không đủ.');
 for(let i=N;i<offset;i++)bytes[i]+=bytes[i-N];
 return bytes;
}
export function bestSlice(scan,k){
 let best=0,hi=0;
 if(k)for(let i=0;i<=152;i++){
  const x=i%2?-Math.ceil(i/2):i/2,start=offset+(80+x)*N;
  let count=0;for(let j=start;j<start+N;j++)if(linked(k,scan[j]))count++;
  if(count>hi){hi=count;best=x;}
 }
 return best;
}
const cache={};
export async function loadPayload(key,signal){
 signal.throwIfAborted();
 if(cache[key])return cache[key];
 const get=async file=>{
  const res=await fetch(new URL('./brain-assets/'+file,import.meta.url),{signal});
  if(!res.ok)throw Error('Không tải được dữ liệu não ('+res.status+').');
  return res;
 };
 const manifest=cache.manifest??=await(await get('manifest.json')).json();
 const {parts,bytes}=manifest[key];
 if(!globalThis.DecompressionStream)throw Error('Hãy cập nhật trình duyệt để mở dữ liệu 3D.');
 const chunks=await Promise.all(parts.map(async p=>{
  const buf=await(await get(p.file)).arrayBuffer();
  if(buf.byteLength!==p.bytes)throw Error('Dữ liệu bị thiếu. Hãy chọn lại Não.');
  return buf;
 }));
 const raw=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 signal.throwIfAborted();
 if(raw.byteLength!==bytes)throw Error('Tệp não chưa được tải đủ.');
 return cache[key]=key==='mri'?restoreMRI(new Uint8Array(raw)):raw;
}
// Continuous equivalent of both 85-keyframe translation channels in the GLB.
export const period=7,splitAt=phase=>.5-.5*Math.cos(phase),travel=.064;
