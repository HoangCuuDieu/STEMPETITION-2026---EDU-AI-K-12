import {mountAtom,electronStructure,SUBSHELL_COLORS} from './atom.js';
const $=id=>document.getElementById(id);
const make=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const get=async file=>{const r=await fetch(new URL(file,import.meta.url));if(!r.ok)throw new Error('HTTP '+r.status);return r.json();};
const grid=$('grid'),dialog=$('detail'),body=$('detail-body'),search=$('search'),status=$('status');
const sup=n=>String(n).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
const normalize=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d').toLowerCase();
let elements=[],colors={},imageIndex={},chosenCategory='',selected=null,disposeAtom=null,lastButton=null,modelMode=new URLSearchParams(location.search).get('mode')==='2d'?'2d':'3d';
const buttons=new Map(),cache=new Map();
function gridPlace(node,row,col,span=1){node.style.gridRow=String(row);node.style.gridColumn=col+' / span '+span;grid.append(node);}
function buildGrid(){
 for(let group=1;group<=18;group++)gridPlace(make('span','axis',String(group)),1,group+1);
 for(let p=1;p<=7;p++)gridPlace(make('span','axis',String(p)),p+1,1);
 for(const [label,row] of [['57–71',7],['89–103',8]])gridPlace(make('span','range-marker',label),row,4);
 gridPlace(make('span','axis series-label','6 · La–Lu'),10,1,3);
 gridPlace(make('span','axis series-label','7 · Ac–Lr'),11,1,3);
 for(const data of elements){
  const btn=make('button','element');btn.type='button';btn.dataset.z=String(data.z);btn.style.setProperty('--element-color',colors[data.category]);btn.title=data.name+' · Z = '+data.z+' · '+data.atomicWeight;btn.setAttribute('aria-label',btn.title);
  btn.append(make('span','number',String(data.z)),make('span','symbol',data.symbol),make('span','ename',data.name.split(' (')[0]),make('span','mass',data.atomicWeight.split(' (')[0]));
  const row=data.row<=7?data.row+1:data.row+2;
  gridPlace(btn,row,data.col+1);buttons.set(data.z,btn);btn.addEventListener('click',()=>{lastButton=btn;openElement(data.z);});
 }
 for(const [name,color] of Object.entries(colors)){
  const b=make('button','',name);b.type='button';b.setAttribute('aria-pressed','false');const dot=make('span','swatch');dot.style.background=color;b.prepend(dot);
  b.addEventListener('click',()=>{chosenCategory=chosenCategory===name?'':name;for(const child of $('legend').children)child.setAttribute('aria-pressed',String(child.textContent===chosenCategory));applyFilter();});$('legend').append(b);
 }
 applyFilter();
}
function applyFilter(){
 const q=normalize(search.value.trim());let count=0;
 elements.forEach(e=>{const match=(!chosenCategory||chosenCategory===e.category)&&(!q||normalize(e.name).includes(q)||normalize(e.symbol)===q||String(e.z)===q);buttons.get(e.z).classList.toggle('dim',!match);if(match)count++;});
 status.textContent=q||chosenCategory?count+' / 118 nguyên tố phù hợp · Nhấn ô để xem chi tiết':'118 nguyên tố · 7 chu kỳ · 18 nhóm';
}
function createFacts(e){
 const panel=make('section','panel');panel.append(make('h3','panel-title','Thông số nguyên tố'));
 const dl=make('dl','facts');
 const items=[['Vị trí',e.position],['Số hiệu nguyên tử Z',e.z],['Đồng vị mô phỏng',e.symbol+'-'+e.A],['Aᵣ chuẩn / [A]',e.atomicWeight],['Phát hiện (cẩm nang)',e.discovery],['Cấu hình electron',e.configuration],['Trạng thái',e.state],['Khối lượng riêng ρ',e.density],['Nóng chảy / sôi',e.temperature],['Độ âm điện χ (Pauling)',e.electronegativity],['Số oxi hóa',e.oxidation]];
 for(const [key,value] of items){const row=make('div');row.append(make('dt','',key),make('dd','',String(value)));dl.append(row);}
 panel.append(dl);return panel;
}
function createModel(e){
 const panel=make('section','panel');
 const heading=make('div','model-heading');heading.append(make('h3','','Cấu tạo nguyên tử'));
 const modes=make('div','model-modes');modes.setAttribute('role','group');modes.setAttribute('aria-label','Chế độ mô hình');
 const mode3d=make('button','','3D · Không gian'),mode2d=make('button','','2D · Trên giấy');
 for(const [button,mode] of [[mode3d,'3d'],[mode2d,'2d']]){button.type='button';button.setAttribute('aria-pressed',String(modelMode===mode));modes.append(button);}
 heading.append(modes);panel.append(heading);
 const stage=make('div','atom-stage'),canvas=make('canvas');canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',e.name+': '+e.z+' proton, '+(e.A-e.z)+' neutron, '+e.z+' electron. Dùng phím mũi tên để xoay.');
 const label=make('div','stage-label');label.append(make('strong','',sup(e.A)+e.symbol),make('span','','Đồng vị đại diện · nguyên tử trung hòa'));
 const tip=make('p','stage-tip');stage.append(canvas,label,tip);panel.append(stage);
 const controls=make('div','model-controls'),row=make('div','control-row');
 const play=make('button','primary','Tạm dừng'),rotate=make('button','','↻ Xoay'),reset=make('button','','⟲ Đặt lại');
 for(const b of [play,rotate,reset])b.type='button';
 const shell=make('select');shell.setAttribute('aria-label','Làm nổi bật lớp electron');shell.title='Làm nổi bật lớp electron; các vòng khác vẫn hiển thị';shell.append(new Option('Tất cả lớp','-1'));e.shells.forEach((n,i)=>{if(n)shell.append(new Option('Lớp '+(i+1)+' ('+n+'e)',String(i)));});row.append(play,rotate,reset,shell);
 const sliders=make('div','sliders');
 const range=(label,min,max,step,value)=>{const l=make('label','',label),input=make('input'),out=make('output','',value===1?'1×':'100%');input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;input.setAttribute('aria-label',label);l.append(input,out);sliders.append(l);return[input,out];};
 const [speed,speedOut]=range('Tốc độ','.25','2.5','.25','1'),[zoom,zoomOut]=range('Zoom','55','175','5','100');
 speedOut.textContent='1×';zoomOut.textContent='100%';
 const structure=electronStructure(e);
 const colorLabel=make('label','subshell-toggle'),colorToggle=make('input');
 colorToggle.type='checkbox';colorToggle.setAttribute('aria-label','Phân biệt electron theo phân lớp s, p, d, f');
 colorLabel.append(colorToggle,document.createTextNode('Tô màu electron theo phân lớp'));
 const subshellLegend=make('div','subshell-legend');subshellLegend.hidden=true;
 for(const [type,color] of Object.entries(SUBSHELL_COLORS)){
   if(!structure.subshells.some(x=>x.type===type))continue;
   const item=make('span'),dot=make('i','dot');dot.style.background=color;item.append(dot,document.createTextNode(type));subshellLegend.append(item);
 }
 const particles=make('div','particle-legend');
 for(const [type,count,name] of [['p',e.z,'proton'],['n',e.A-e.z,'neutron'],['e',e.z,'electron']]){const span=make('span');span.append(make('i','dot '+type),document.createTextNode(count+' '+name));particles.append(span);}
 const paperLegend=make('div','paper-legend');for(const [type,name] of [['core',e.symbol+' · Hạt nhân'],['e',e.z+' electron']]){const span=make('span');span.append(make('i','dot '+type),document.createTextNode(name));paperLegend.append(span);}particles.append(paperLegend);
 const shells=make('div','shells'),shellCards=[];
 structure.shells.forEach((n,i)=>{
   if(!n)return;
   const card=make('button','shell-card');card.type='button';card.setAttribute('aria-pressed','false');
   const notation=structure.subshells.filter(x=>x.n===i+1).map(x=>x.n+x.type+sup(x.count)).join(' ');
   card.append(make('strong','',String.fromCharCode(75+i)+' · '+n+'e'),make('small','',notation));
   card.title='Lớp '+(i+1)+': '+notation;
   card.addEventListener('click',()=>{shell.value=shell.value===String(i)?'-1':String(i);shell.dispatchEvent(new Event('change'));});
   shells.append(card);shellCards.push([i,card]);
 });
 const note=make('p','model-note','Các vòng chỉ minh họa phân bố electron theo lớp/phân lớp, không phải quỹ đạo thật hoặc tỷ lệ vật lý. Dây phụ của phân lớp s² được giữ để hiển thị. Hạt nhân: '+e.symbol+'-'+e.A+'; N = A − Z. '+(e.z>=104?'Cấu hình nguyên tố siêu nặng là dự đoán.':''));
 const sources=make('p','model-note','Đối chiếu cấu hình: ');
 const nist=make('a','','NIST SP 966 (2024)');nist.href='https://www.nist.gov/system/files/documents/2024/06/25/NIST_periodictable_June24_iupac.pdf';nist.target='_blank';nist.rel='noopener noreferrer';sources.append(nist);
 if(e.z===110||e.z===111){
   const pub=make('a','','PubChem / LANL');pub.href='https://pubchem.ncbi.nlm.nih.gov/element/'+e.z;pub.target='_blank';pub.rel='noopener noreferrer';
   sources.append(document.createTextNode(' · Mô hình chọn dự đoán của '),pub,document.createTextNode(e.z===110?'; NIST 2024 dự đoán 6d⁹ 7s¹.':'; NIST 2024 dự đoán 6d¹⁰ 7s¹.'));
 }
 controls.append(row,sliders,particles,colorLabel,subshellLegend,shells,note,sources);
 panel.append(controls);
 return{panel,canvas,controls:{play,rotate,reset,shell,speed,speedOut,zoom,zoomOut,mode3d,mode2d,stage,tip,legend:particles,colorLabel,colorToggle,subshellLegend,onShellChange:i=>{for(const [n,b] of shellCards)b.setAttribute('aria-pressed',String(n===i));},onModeChange:mode=>{modelMode=mode;shells.dataset.mode=mode;}}};
}
function safeLink(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}}
function photoImage(key){
 const file=imageIndex[key];if(!file||!/^images-\d+\.json$/.test(file))return Promise.reject(new Error('Missing image data'));
 if(!cache.has(file)){const load=get('elementImages/'+file).catch(e=>{cache.delete(file);throw e;});cache.set(file,load);}
 return cache.get(file).then(obj=>{const url=obj[key];if(!url?.startsWith('data:image/webp;base64,'))throw new Error('Invalid image');return url;});
}
function createPhotos(e){
 const group=make('div','photos');
 for(const photo of e.photos){
  if(!photo.key){group.append(make('p','no-photo',photo.caption));continue;}
  const fig=make('figure','photo'),img=make('img');img.alt=photo.caption;img.decoding='async';img.loading='lazy';const caption=make('figcaption','',photo.caption);
  if(photo.source){const credit=make('p','credit',photo.source.credit+' · ');const url=safeLink(photo.source.url),license=safeLink(photo.source.licenseUrl);
    if(url){const a=make('a','','Nguồn ảnh');a.href=url;a.target='_blank';a.rel='noopener noreferrer';credit.append(a);}
    if(license){const a=make('a','',' · Giấy phép');a.href=license;a.target='_blank';a.rel='noopener noreferrer';credit.append(a);}caption.append(credit);}
  photoImage(photo.key).then(url=>{if(img.isConnected)img.src=url;}).catch(()=>{if(img.isConnected)img.replaceWith(make('p','no-photo','Không tải được ảnh nguồn.'));});
  fig.append(img,caption);group.append(fig);
 }
 return group;
}
function openElement(z){
 const e=elements[z-1];if(!e)return;
 if(disposeAtom){disposeAtom();disposeAtom=null;}
 selected=e;body.replaceChildren();$('element-heading').replaceChildren();
 const badge=make('div','element-badge');badge.style.setProperty('--element-color',colors[e.category]);badge.append(make('small','',String(e.z)),make('b','',e.symbol),make('small','',e.atomicWeight.split(' (')[0]));
 const hl=make('div'),title=make('h2','',e.name);title.id='detail-title';hl.append(title,make('p','',e.category+' · Chu kỳ '+e.period));$('element-heading').append(badge,hl);
 const content=make('div','detail-content'),cols=make('div','detail-columns'),model=createModel(e);
 cols.append(model.panel,createFacts(e));content.append(cols);
 const sections=make('div','sections');
 for(const [label,value] of [['Trong tự nhiên',e.nature],['Tính chất',e.properties],['Ứng dụng và vai trò',e.uses],['Đồng vị tiêu biểu',e.isotopes]]){const s=make('section','record-section');s.append(make('h3','',label),make('p','',value));sections.append(s);}
 content.append(sections,createPhotos(e));
 const source=make('p','source','Nguồn nội dung: Cẩm nang 118 nguyên tố hóa học (tài liệu người dùng cung cấp; '+e.source+'). Giá trị — là chưa có dữ liệu đáng tin cậy trong cẩm nang. Thông tin dự đoán không phải kết quả thực nghiệm.');
 content.append(source);
 const nav=make('div','detail-nav'),prev=make('button','','← '+(z>1?elements[z-2].symbol:'Trước')),next=make('button','',(z<118?elements[z].symbol:'Sau')+' →');
 prev.disabled=z===1;next.disabled=z===118;prev.type=next.type='button';prev.addEventListener('click',()=>openElement(z-1));next.addEventListener('click',()=>openElement(z+1));nav.append(prev,make('span','source',z+' / 118'),next);content.append(nav);
 body.append(content);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;disposeAtom=mountAtom(model.canvas,e,model.controls,modelMode);
 $('close-detail').focus({preventScroll:true});
}
$('close-detail').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>{if(disposeAtom)disposeAtom();disposeAtom=null;selected=null;body.replaceChildren();lastButton?.focus({preventScroll:true});});
search.addEventListener('input',applyFilter);
search.addEventListener('keydown',e=>{if(e.key==='Enter'){const btn=[...buttons.values()].find(x=>!x.classList.contains('dim'));btn?.click();}});
const embedded=new URLSearchParams(location.search).get('embed')==='1';
if(embedded){
 let last=0;
 const sendHeight=()=>{const height=Math.max(720,Math.ceil($('periodic-app').getBoundingClientRect().height+4));if(height!==last){last=height;parent.postMessage({type:'edumind-periodic-height',height},location.origin);}};
 new ResizeObserver(sendHeight).observe($('periodic-app'));window.addEventListener('resize',sendHeight);sendHeight();
}
Promise.all([get('periodicElements.json'),get('elementColors.json'),get('elementImageIndex.json')]).then(([data,palette,index])=>{
 elements=data;colors=palette;imageIndex=index;if(elements.length!==118||elements.some((e,i)=>e.z!==i+1))throw new Error('Bảng tuần hoàn không đầy đủ');
 buildGrid();const z=Number(new URLSearchParams(location.search).get('z'));if(z>=1&&z<=118&&Number.isInteger(z))openElement(z);
 window.addEventListener('message',event=>{if(event.origin===location.origin&&event.source===parent&&event.data?.type==='edumind-periodic-open'){const z=Number(event.data.z);if(Number.isInteger(z)&&z>=1&&z<=118)openElement(z);}});
}).catch(error=>{status.textContent='Không tải được bảng tuần hoàn. Hãy tải lại trang.';console.error(error);});
