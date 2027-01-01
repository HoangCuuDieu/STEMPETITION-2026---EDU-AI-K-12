export const modes=['outer','open','cross','gland'];
const range=(start,n)=>Array.from({length:n},(_,i)=>i+start);
export const ids=[range(1,10),range(1,17),range(12,6),range(18,6)];
export const viewFor=(id,mode)=>mode===1&&[1,7,8].includes(id)?1:id<=10?0:id===11?1:id<=17?2:3;
export const lessons=[
 [0,'Tiếp nhận','Thức ăn đã nhai đi qua thực quản và tâm vị. Phần trên dạ dày giãn để tiếp nhận từng đợt thức ăn.'],
 [6.8,'Tiết dịch','Các tuyến vị tiết dịch vào lòng dạ dày. Axit HCl giúp làm biến tính protein và hoạt hóa pepsinogen thành pepsin.'],
 [13.5,'Đảo trộn','Sóng co lan về phía hang vị. Khi môn vị gần khép, thức ăn bị đẩy ngược lại, trộn với dịch vị và vỡ nhỏ hơn.'],
 [24,'Dịch nhuyễn','Pepsin cắt protein thành các peptit ngắn hơn. Co bóp tiếp tục nghiền trộn thức ăn thành dịch nhuyễn gọi là vị trấp.'],
 [32,'Qua môn vị','Cơ thắt môn vị giãn từng đợt. Một lượng nhỏ vị trấp đi vào tá tràng. Phần còn lại tiếp tục được đảo trộn.']
]
export const duration=42

export const lessonAt=time=>lessons.findLastIndex(l=>time>=l[0]);
export function waveAt(phase,strength=1,opening=1){
 const c=Math.cos,s=Math.sin;
 return [strength*c(phase),strength*s(phase),strength*c(2*phase),strength*s(2*phase),opening*Math.max(0,c(phase-5.25))**6];
}
const cache=new Map();
export async function loadStomach(key,signal,progress=()=>{}){
 signal.throwIfAborted();
 if(cache.has(key))return cache.get(key);
 async function get(file){
  const res=await fetch(new URL('./stomach-assets/'+file,import.meta.url),{signal});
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
 if(raw.byteLength!==bytes)throw Error('Dữ liệu dạ dày không đầy đủ.');
 cache.set(key,raw);
 return raw;
}
