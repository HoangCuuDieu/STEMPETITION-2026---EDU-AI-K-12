export const modes=['outer','cut'];
export const viewFor=(id,mode)=>[9,10,11,12,13,15].includes(id)?1:[2,3,4,5].includes(id)?0:mode;
export const duration=38;
export const lessonAt=time=>lessons.findLastIndex(l=>time>=l[0]);
export const ease=(a,b,t)=>{
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return x*x*x*(10+x*(-15+6*x));
};
export const weightsAt=t=>[ease(0,22,t)*(1-ease(27.5,36,t)),ease(26,27.5,t)*(1-ease(36,37.4,t))];
export const lessons=[
 [0,'Tiếp nhận','Hai niệu quản đưa nước tiểu từ thận vào theo từng đợt. Quan sát hai tia vàng xuất phát từ hai góc trên của tam giác bàng quang.'],
 [7,'Tích trữ','Cơ detrusor thư giãn, niêm mạc dần trải phẳng và vòm nâng lên. Cơ thắt vẫn khép nên nước tiểu được giữ trong bàng quang.'],
 [20,'Căng đầy','Thành căng gửi tín hiệu về tủy sống và não. Ta cảm thấy buồn tiểu nhưng vẫn có thể giữ cơ thắt ngoài co khi chưa thuận tiện.'],
 [26,'Đi tiểu','Khi quyết định đi tiểu, các cơ thắt giãn phối hợp với cơ detrusor co. Nước tiểu đi qua cổ bàng quang rồi xuống niệu đạo.'],
 [36,'Khép lại','Đường ra khép lại, cơ detrusor thư giãn. Các nếp niêm mạc hiện rõ trở lại. Bàng quang sẵn sàng nhận đợt nước tiểu tiếp theo.']
]
export const outerNotes=['Hai niệu quản dẫn nước tiểu tới phía sau bàng quang. Chọn Mặt cắt ở thanh dưới để quan sát dòng chảy bên trong.','Vòm bàng quang nâng cao, thân và thành giãn để chứa thêm nước tiểu. Vùng cổ vẫn ở thấp.','Thành bàng quang căng. Tín hiệu truyền về tủy sống và não tạo cảm giác buồn tiểu. Đường ra vẫn đóng.','Cơ detrusor co lại khi cơ thắt giãn. Quan sát phần vòm hạ xuống khi thể tích giảm.','Bàng quang trở về trạng thái gần rỗng và các cơ thắt khép lại, chuẩn bị cho chu kỳ tiếp theo.']
const cache=new Map();
export async function loadBladder(key,signal,progress=()=>{}){
 signal.throwIfAborted();
 if(cache.has(key))return cache.get(key);
 async function get(file){
  const res=await fetch(new URL('./bladder-assets/'+file,import.meta.url),{signal});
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
 if(raw.byteLength!==bytes)throw Error('Dữ liệu bàng quang không đầy đủ.');
 cache.set(key,raw);
 return raw;
}
