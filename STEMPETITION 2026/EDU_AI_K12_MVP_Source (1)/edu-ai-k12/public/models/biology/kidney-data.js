export const modes=['pair','cut','unit','tuft'];
const range=(start,n)=>Array.from({length:n},(_,i)=>i+start);
export const ids=[range(1,8),range(5,14),range(19,9),range(19,5)];
export const viewFor=(id,mode)=>ids[mode].includes(id)?mode:id<=8?0:id<=18?1:id<=22?3:2;
export const lessons=[
 [0,'Máu đến',1,'Động mạch thận đưa máu tới các nhánh nhỏ trong vỏ thận. Mỗi tiểu động mạch đến cấp máu cho một búi mao mạch cầu thận.'],
 [7,'Lọc',3,'Nước và chất tan nhỏ đi qua hàng rào lọc vào bao Bowman. Hồng cầu và phần lớn protein ở lại trong mạch, theo tiểu động mạch đi.'],
 [18,'Tái hấp thu',2,'Dịch lọc chảy dọc ống thận. Nước, glucose và nhiều ion đi từ lòng ống qua mô kẽ vào mao mạch. Nhánh lên quai Henle đưa muối ra, ít thấm nước.'],
 [29,'Bài tiết thêm',2,'Một số chất từ máu đi qua tế bào ống thận vào lòng ống. Sự bài tiết ion và tái hấp thu phối hợp điều chỉnh pH và thành phần dịch ống.'],
 [38,'Nước tiểu',1,'Nước tiểu từ các ống nhú lần lượt đi qua đài nhỏ, đài lớn, bể thận và niệu quản để tới bàng quang.']
]
export const duration=48;
export const lessonAt=t=>lessons.findLastIndex(l=>t>=l[0]);
export function waveAt(t){
 const phi=Math.PI*t/3;
 return [Math.cos(phi),Math.sin(phi),Math.cos(2*phi),Math.sin(2*phi),Math.max(0,Math.cos(phi*7))**4];
}
const cache=new Map();
export async function loadKidney(key,signal,progress=()=>{}){
 signal.throwIfAborted();
 if(cache.has(key))return cache.get(key);
 async function get(file){
  const res=await fetch(new URL('./kidney-assets/'+file,import.meta.url),{signal});
  if(!res.ok)throw Error('Không tải được '+file);
  return res;
 }
 const catalog=key==='unit'||key==='tuft'?'micro':'manifest';
 if(!cache.has(catalog))cache.set(catalog,await (await get(catalog+'.json')).json());
 const {parts,bytes}=cache.get(catalog)[key];
 let done=0;
 const chunks=await Promise.all(parts.map(async p=>{
  const b=await (await get(p.file)).arrayBuffer();
  if(b.byteLength!==p.bytes)throw Error('Thiếu dữ liệu '+p.file);
  progress(++done,parts.length);
  return b;
 }));
 const raw=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 signal.throwIfAborted();
 if(raw.byteLength!==bytes)throw Error('Dữ liệu thận không đầy đủ.');
 cache.set(key,raw);
 return raw;
}
