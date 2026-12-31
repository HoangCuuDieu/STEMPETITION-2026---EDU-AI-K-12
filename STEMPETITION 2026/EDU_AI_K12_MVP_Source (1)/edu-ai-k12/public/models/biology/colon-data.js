// Order follows the six source GLBs. The transverse view is a subview of the wall.
export const modes=['whole','cecum','wall','mucosa','rectum','cross'];
export const ids=[
 [1,2,3,4,5,6,7,8,9,10,11,12,13],[1,2,11,15,16],[14,17,18,19,20,21,22],
 [23,24,25,26,27,28],[9,10,29,30],[17,18,19,20,21,22]
];
export const viewFor=(k,current)=>ids[current].includes(k)?current:ids.findIndex(group=>group.includes(k));
export const duration=11;
export const lessons=[
 [1,'Tiếp nhận','Dịch từ hồi tràng đi qua van vào manh tràng. Van hạn chế dòng trào ngược. Lỗ ruột thừa mở riêng ở phía dưới, dẫn tới một ống có đầu kín.','Hạt vàng đi theo đường vào của dịch ruột',[11,15,1,16,2]],
 [0,'Đảo trộn','Các túi phình co rồi giãn, trộn chất chứa và đưa dịch tiếp xúc với niêm mạc. Một phần dịch di chuyển dần từ túi này sang túi kế tiếp.','Hạt vàng dao động trong đại tràng lên',[1,3,4]],
 [3,'Hấp thu','Biểu mô hấp thu ion, trong đó có Na⁺. Nước đi theo chênh lệch thẩm thấu vào mô và mao mạch. Phần chất bã còn lại dần đặc hơn.','Xanh lam · Nước và điện giải đi từ lòng ruột vào mô',[24,26,23]],
 [3,'Lên men','Vi sinh vật lên men một phần chất xơ, tạo axit béo chuỗi ngắn. Tế bào đại tràng hấp thu và sử dụng butyrat làm nguồn năng lượng.','Xanh lục · Sản phẩm lên men đi tới biểu mô',[27,24,28]],
 [0,'Co đẩy','Các đợt co mạnh lan dọc đoạn dài của đại tràng, đẩy khối phân qua đại tràng xuống và sigma đến trực tràng. Chất nhầy giúp bôi trơn.','Hạt vàng · Hướng di chuyển của chất chứa',[5,7,8,9]],
 [4,'Đại tiện','Trực tràng căng làm cơ thắt trong giãn theo phản xạ. Khi thích hợp, cơ thắt ngoài và sàn chậu giãn, trực tràng co để tống phân ra.','Mặt cắt dọc · Quan sát hai vòng cơ ở cuối ống',[9,10,29,30]]
]

export function waveAt(cycle,step=-1){
 const ph=2*Math.PI*(step===4?(.32+cycle*.642)*850/300-.18:step===1?cycle*1.5:cycle);
 return [Math.cos(ph),Math.sin(ph),Math.cos(ph*2),Math.sin(ph*2)];
}
const cache=new Map();
export async function loadColon(key,signal,progress=()=>{}){
 signal.throwIfAborted();
 if(cache.has(key))return cache.get(key);
 async function get(file){
  const res=await fetch(new URL('./colon-assets/'+file,import.meta.url),{signal});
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
 if(raw.byteLength!==bytes)throw Error('Dữ liệu ruột già không đầy đủ.');
 cache.set(key,raw);
 return raw;
}
