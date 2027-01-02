import {createAnatomy,simulations} from './anatomy.js';
import {mountViewer} from './viewer.js';
import {HEART_PINS, HEART_GROUPS, HEART_CIRCUITS, HEART_CREDIT, loadHeartAsset, mountHeartViewer} from './heart-viewer.js';
import {LUNG_PINS,MODES,mountLungs} from './lung-viewer.js';
const $=id=>document.getElementById(id);
const make=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const accessory={title:'OpenStax – Accessory Organs in Digestion',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder'};
const extraSources={
 liver:accessory,pancreas:accessory,gallbladder:accessory,
 kidneys:{title:'OpenStax – Gross Anatomy of the Kidney',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/25-3-gross-anatomy-of-the-kidney'},
 thyroid:{title:'OpenStax – The Thyroid Gland',url:'https://openstax.org/books/anatomy-and-physiology/pages/17-4-the-thyroid-gland'},
 heart:{title:'OpenStax – Heart Anatomy',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy'},
 brain:{title:'NINDS – Brain Basics: Know Your Brain',url:'https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-know-your-brain'},
 lungs:{title:'NHLBI – The Respiratory System',url:'https://www.nhlbi.nih.gov/health/lungs/respiratory-system'},
 stomach:{title:'OpenStax – The Stomach',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/23-4-the-stomach'},
 spleen:{title:'OpenStax – Anatomy of the Lymphatic and Immune Systems',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/21-1-anatomy-of-the-lymphatic-and-immune-systems'},
 'small-intestine':{title:'OpenStax – Digestive System Chapter Review',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/23-chapter-review'},
 'large-intestine':{title:'OpenStax – Overview of the Digestive System',url:'https://openstax.org/books/anatomy-and-physiology-2e/pages/23-1-overview-of-the-digestive-system'}
};
let viewer=null,selected=null,currentModel=null,data,tabIndex=0,selectionEpoch=0,modelAbort=null,activePin=0,heartFilter='all';
const groups=[{name:'Cấu tạo & chức năng',ids:[0,1]},{name:'Bệnh lý & dấu hiệu',ids:[2,3]},{name:'Nguy cơ & bảo vệ',ids:[4,5]},{name:'Đánh giá y khoa',ids:[6]}];
function showKnowledge(i){
 tabIndex=i;const group=groups[i];$('knowledge-content').replaceChildren(...group.ids.flatMap(n=>{const obj=selected.sections[n];return [make('h4','',obj.title),make('p','',obj.text)];}));
 [...$('tabs').children].forEach((b,j)=>{b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1;});
}
function createTabs(){groups.forEach((g,i)=>{const b=make('button','',g.name);b.type='button';b.setAttribute('role','tab');b.addEventListener('click',()=>showKnowledge(i));b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const next=(i+(e.key==='ArrowRight'?1:-1)+groups.length)%groups.length;showKnowledge(next);$('tabs').children[next].focus();}});$('tabs').append(b);});}
function setState(s){
 if(selected?.id==='lungs'){
  $('lung-rate').textContent=(12*s.speed)+' nhịp/phút';
  [...$('lung-modes').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s.mode)));
 }
 $('play').textContent=s.playing?'Ⅱ Tạm dừng':'▶ Phát';$('play').setAttribute('aria-pressed',String(s.playing));$('spin').setAttribute('aria-pressed',String(s.spin));$('labels').setAttribute('aria-pressed',String(s.labels));$('speed').value=s.speed;$('speed-out').textContent=s.speed+'×';$('zoom').value=s.zoom;$('zoom-out').textContent=Math.round(s.zoom*100)+'%';
 if(selected?.id==='lungs'&&!s.playing)$('play').textContent='▶︎ Phát';
}
function selectPin(i){
 if(!currentModel?.pins[i])return;activePin=i;const p=currentModel.pins[i];$('pin-title').textContent=(i+1)+'. '+p.name;$('pin-desc').textContent=p.description;
 [...$('landmarks').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));viewer?.select(i);
 if(selected?.id==='heart'){for(const b of $('heart-circuits').querySelectorAll('button[data-pin]'))b.classList.toggle('selected',Number(b.dataset.pin)===i);}
}
function renderCatalog(){
 const q=norm($('search').value.trim()),matches=data.organs.filter(o=>norm(o.name+' '+o.english+' '+o.system).includes(q));$('empty').hidden=matches.length!==0;
 $('organs').replaceChildren(...matches.map(o=>{const b=make('button','organ-item'+(o.id===selected?.id?' active':''));b.type='button';b.setAttribute('aria-current',o.id===selected?.id?'true':'false');b.dataset.organ=o.id;const txt=make('span');txt.append(make('strong','',o.name),make('small','',o.english));b.append(make('span','number',String(o.order).padStart(2,'0')),txt);b.addEventListener('click',()=>selectOrgan(o));return b;}));
}
function heartControlsVisible(on){
 $('detail').dataset.organ=on?'heart':'other';
 for(const id of ['heart-filters','heart-timeline','heart-credit','heart-circuits'])$(id).hidden=!on;
 $('disclaimer').textContent=on?'Mô hình mặt cắt giáo dục có chuyển động gốc, tốc độ và tỷ lệ minh họa; không phải mô phỏng huyết động hoặc công cụ chẩn đoán. Màu xanh biểu thị máu ít oxy, màu đỏ biểu thị máu giàu oxy; máu thật không có màu xanh.':'Mô hình giáo dục được dựng thủ công bằng hình học 3D, không phải ảnh chụp giải phẫu thật. Kích thước, cấu trúc vi thể và chuyển động được giản lược hoặc phóng đại để hỗ trợ học tập. Nội dung sức khỏe chỉ để tham khảo, không dùng tự chẩn đoán.';
}
function filterHeart(group){
 heartFilter=group;
 for(const b of $('heart-filters').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.group===group));
 [...$('landmarks').children].forEach((b,i)=>b.hidden=group!=='all'&&HEART_PINS[i].group!==group);
 viewer?.setFilter?.(group);
}
function buildHeartControls(){
 const filter=$('heart-filters');filter.append(...HEART_GROUPS.map(([group,label])=>{const b=make('button','',label);b.type='button';b.dataset.group=group;b.setAttribute('aria-pressed',String(group==='all'));b.addEventListener('click',()=>filterHeart(group));return b;}));
 const credit=$('heart-credit'),link=(text,url)=>{const a=make('a','',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
 credit.append(document.createTextNode('Mô hình: '),link(HEART_CREDIT.title,HEART_CREDIT.url),document.createTextNode(' · '),link(HEART_CREDIT.author,HEART_CREDIT.authorUrl),document.createTextNode(' · '),link('CC BY 4.0',HEART_CREDIT.licenseUrl),document.createTextNode(' · Tối ưu và chú thích bởi EduMind STUDY.'));
 const circuits=$('heart-circuits');circuits.append(make('h3','','Đường đi của máu'));
 for(const c of HEART_CIRCUITS){
  const block=make('div','heart-circuit');block.dataset.blood=c.blood;block.append(make('h4','',c.name));const row=make('div','heart-route');
  c.route.forEach(([name,id],i)=>{if(i)row.append(make('span','arrow','›'));if(id===null){row.append(make('span','route-external',name));return;}const b=make('button','',name);b.type='button';b.dataset.pin=id;b.dataset.blood=HEART_PINS[id].blood;b.addEventListener('click',()=>{filterHeart('all');selectPin(id);});row.append(b);});block.append(row);circuits.append(block);
 }
 $('heart-seek').addEventListener('input',e=>viewer?.seek?.(Number(e.target.value)));
}
const lungModes=$('lung-modes');
MODES.forEach((label,i)=>{
 const b=make('button','',label);b.type='button';b.setAttribute('aria-pressed',String(i===1));
 b.addEventListener('click',()=>viewer?.setMode?.(i));lungModes.append(b);
});
$('lung-seek').addEventListener('input',e=>viewer?.seek?.(e.target.value));
function showLungs(on){
 $('canvas').hidden=on;
 for(const id of ['lung-canvas','lung-modes','lung-timeline'])$(id).hidden=!on;
 $('detail').querySelector('.tag').hidden=on;
 $('stage').querySelector('.orientation').hidden=on;
 if(!on)return;
 $('detail').dataset.organ='lungs';
 $('disclaimer').textContent='Mô hình minh họa chuyển động hô hấp. Các nhánh phế quản được giản lược, chưa thể hiện từng phế nang và mạng mao mạch. Nhịp thở hiển thị là nhịp mô phỏng.';
 $('sim-title').textContent='Chu kỳ hô hấp';
 $('sim-desc').textContent='Khi hít vào, cơ hoành hạ xuống và phổi nở ra. Khi thở ra, cơ hoành giãn và vồng lên. Kéo trên đường cong để dừng ở từng thời điểm.';
}
let curve,curveSize;
function lungTime(t,a){
 const phase=t<=2?'Hít vào':'Thở ra';
 if($('lung-phase').textContent!==phase)$('lung-phase').textContent=phase;
 const stamp=t.toFixed(1).replace('.',',')+' / 5 s';
 const seek=$('lung-seek');seek.value=t;
 if($('lung-time').textContent!==stamp||!seek.hasAttribute('aria-valuetext'))$('lung-time').textContent=stamp;
 const accessible=phase+', '+stamp;
 if(seek.getAttribute('aria-valuetext')!==accessible)seek.setAttribute('aria-valuetext',accessible);
 const chart=$('lung-graph'),w=chart.clientWidth,h=chart.clientHeight;
 if(!w||!h)return;
 const scale=Math.min(2,window.devicePixelRatio||1);
 if(chart.width!==Math.round(w*scale)||chart.height!==Math.round(h*scale)){
  chart.width=Math.round(w*scale);chart.height=Math.round(h*scale);
 }
 const ctx=chart.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
 const x=sec=>6+(w-12)*sec/5,y=v=>h-7-(h-14)*v;
 if(curveSize!==w+'x'+h){
  curveSize=w+'x'+h;curve=new Path2D();
  for(let k=0;k<=120;k++){
   const sec=k/24,amount=.5-.5*Math.cos(Math.PI*(sec<2?sec/2:(5-sec)/3));
   curve.lineTo(x(sec),y(amount));
  }
 }
 ctx.lineWidth=2.4;ctx.lineCap='round';ctx.strokeStyle='#c8dadb';ctx.stroke(curve);
 ctx.save();ctx.beginPath();ctx.rect(0,0,x(t),h);ctx.clip();ctx.strokeStyle='#187e70';ctx.stroke(curve);ctx.restore();
 ctx.fillStyle='#187e70';ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(x(t),y(a),5.4,0,2*Math.PI);ctx.fill();ctx.stroke();
}
function disableLungs(value){
 for(const id of ['play','spin','reset','labels','speed','zoom','lung-seek'])$(id).disabled=value;
 for(const b of lungModes.children)b.disabled=value;
}
function selectOrgan(o){
 const epoch=++selectionEpoch;
 modelAbort?.abort();modelAbort=null;
 viewer?.dispose();viewer=null;selected=o;const isHeart=o.id==='heart',isLung=o.id==='lungs',isBrain=o.id==='brain',isLiver=o.id==='liver',isSmall=o.id==='small-intestine',isColon=o.id==='large-intestine',isStomach=o.id==='stomach',isKidney=o.id==='kidneys',isBladder=o.id==='bladder';currentModel=isBrain||isLiver||isSmall||isColon||isStomach||isKidney||isBladder?{pins:[]}:isHeart?{pins:HEART_PINS}:isLung?{pins:LUNG_PINS}:createAnatomy(o.id);heartControlsVisible(isHeart);
 $('name').textContent=o.name;$('english').textContent=o.english;$('system').textContent=o.system;
 $('canvas').setAttribute('aria-label',o.name+' – mô hình mặt cắt; dùng các phím mũi tên để xoay.');
 $('sim-title').textContent=isHeart?'Chu kỳ tim · chuyển động giải phẫu gốc':simulations[o.id][0];$('sim-desc').textContent=isHeart?'Quan sát cơ tim, tâm nhĩ và các van tim hoạt động theo rig gốc. Có thể dừng từng khung hình để học cấu tạo; nhấn sơ đồ hai vòng tuần hoàn để xem vị trí liên quan.':simulations[o.id][1];
 showLungs(isLung);
 $('standard-layout').hidden=isBrain||isLiver||isSmall||isColon||isStomach||isKidney||isBladder;$('intestine-layout').hidden=!isSmall;$('colon-layout').hidden=!isColon;$('stomach-layout').hidden=!isStomach;$('kidney-layout').hidden=!isKidney;$('bladder-layout').hidden=!isBladder;$('liver-layout').hidden=!isLiver;$('brain-layout').hidden=!isBrain;
 if(isBrain){
  $('detail').dataset.organ='brain';$('detail').querySelector('.tag').hidden=true;
  $('disclaimer').textContent='Mô hình từ mẫu não trung bình MNI152, đã giản lược ranh giới thân não và minh họa nếp tiểu não. Dữ liệu dùng để học giải phẫu, không dùng để chẩn đoán.';
 }
 $('fallback').hidden=true;
 $('landmarks').replaceChildren(...currentModel.pins.map((p,i)=>{const b=make('button','landmark');b.type='button';if(isHeart)b.dataset.blood=p.blood;b.append(make('span','',String(i+1)),document.createTextNode(p.name));b.addEventListener('click',()=>selectPin(i));return b;}));
 $('sources').replaceChildren(...o.sources.map(i=>data.sources[i]).concat(extraSources[o.id]?[extraSources[o.id]]:[]).filter(Boolean).map(s=>{const li=make('li');const a=make('a','',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);return li;}));
 if(isBrain){
  for(const [title,url] of [
   ['Johns Hopkins Medicine – Brain Anatomy and How the Brain Works','https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain'],
   ['NCBI Bookshelf – Neuroanatomy, Ventricular System','https://www.ncbi.nlm.nih.gov/books/NBK532932/'],
   ['McGill – Mẫu MRI MNI152, 2009c','https://www.mcgill.ca/bic/icbm152-152-nonlinear-atlases-version-2009'],
   ['Nguồn mô hình, nhãn MRI và các điều chỉnh · CC BY-SA 4.0','./brain-assets/LICENSE.txt']
  ]){const li=make('li'),a=make('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('sources').append(li);}
  const a=make('a','','Nguồn và giấy phép CC BY-SA 4.0');a.href='./brain-assets/LICENSE.txt';a.target='_blank';a.rel='noopener noreferrer';
  $('disclaimer').append(' McGill, Lotter và Neudorfer cùng cộng sự · ',a);
 }
 if(isLiver){
  $('detail').dataset.organ='liver';$('detail').querySelector('.tag').hidden=true;
  $('disclaimer').textContent='Mô hình học tập minh họa bốn thùy hình thể của gan và một tiểu thùy gan phóng đại. Các nhánh mạch, đường mật, tỉ lệ và tốc độ dòng chảy đã được giản lược. Khi xem riêng một thùy, bạn thấy phần bề mặt tương ứng. Mô hình không dùng để chẩn đoán.';
  for(const [title,url] of [
   ['Johns Hopkins Medicine – Liver Anatomy and Functions','https://www.hopkinsmedicine.org/health/conditions-and-diseases/liver-anatomy-and-functions'],
   ['Abdel-Misih & Bloomston – Liver Anatomy','https://pmc.ncbi.nlm.nih.gov/articles/PMC4038911/'],
   ['NCBI Bookshelf – Biliary Ducts','https://www.ncbi.nlm.nih.gov/books/NBK459246/'],
   ['Columbia University – Liver histology','https://histologylab.ctl.columbia.edu/lab17/liver/'],
   ['University of Utah – Liver, Biliary Tract, and Pancreas','https://webpath.med.utah.edu/HISTHTML/NORMAL/NORMAL10.html'],
   ['Duke University – Microscopic Liver Anatomy','https://pathology.oit.duke.edu/siteParts/avaps/06.15.1_Liver_Pathology_Final.pdf']
  ]){const li=make('li'),a=make('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('sources').append(li);}
 }
 if(isSmall){
  $('detail').dataset.organ='small-intestine';$('detail').querySelector('.tag').hidden=true;
  $('disclaimer').textContent='Mô hình học tập đã rút ngắn các quai ruột và phóng đại các lớp mô ở những tỉ lệ khác nhau. Chuyển động và đường đi của các hạt giúp minh họa cơ chế, không thể hiện thời gian tiêu hóa hoặc tốc độ hấp thu thực tế.';
  for(const [title,url] of [
   ['NCBI Bookshelf – Ruột non','https://www.ncbi.nlm.nih.gov/books/NBK532263/'],
   ['NCBI Bookshelf – Tá tràng','https://www.ncbi.nlm.nih.gov/books/NBK482390/'],
   ['NIDDK – Tiêu hóa và hấp thu','https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works'],
   ['Indiana University – Mô học đường tiêu hóa','https://vmicro.iusm.iu.edu/hs_vm/docs/lab12_8.htm'],
   ['University of Minnesota – Hồi tràng','https://cbs-histology02.oit.umn.edu/slideview/MHS-273-ileum/14-slide-1.html']
  ]){const li=make('li'),a=make('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('sources').append(li);}
 }
 if(isColon){
  $('detail').dataset.organ='large-intestine';$('detail').querySelector('.tag').hidden=true;
  $('disclaimer').textContent='Mô hình học tập dùng nhiều mức phóng đại. Các hạt màu chỉ hướng di chuyển và có thể nhìn xuyên mô. Thời gian và độ co được điều chỉnh để dễ quan sát. Nhiều quá trình diễn ra đồng thời trong cơ thể.';
  for(const [title,url] of [
   ['NCBI Bookshelf – Sinh lý ruột già','https://www.ncbi.nlm.nih.gov/books/NBK507857/'],
   ['NCBI Bookshelf – Giải phẫu ruột thừa','https://www.ncbi.nlm.nih.gov/books/NBK459205/'],
   ['Southern Illinois University – Mô học đại tràng','https://histology.siu.edu/erg/colon.htm'],
   ['NCBI Bookshelf – Phản xạ đại tiện','https://www.ncbi.nlm.nih.gov/books/NBK539732/']
  ]){const li=make('li'),a=make('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('sources').append(li);}
 }
 if(isBladder){
  $('detail').dataset.organ='bladder';$('detail').querySelector('.tag').hidden=true;
  $('disclaimer').textContent='Mô hình học tập theo giải phẫu nam, chỉ thể hiện đoạn đầu niệu đạo. Chu kỳ 38 giây và mức chứa tương đối dùng để minh họa. Khoảng trống phía trên mặt dịch giúp quan sát niêm mạc.';
  const li=make('li'),a=make('a','','NCBI Bookshelf – Giải phẫu bàng quang');
  a.href='https://www.ncbi.nlm.nih.gov/books/NBK531465/';a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('sources').append(li);
 }
 if(isKidney){
  $('detail').dataset.organ='kidneys';$('detail').querySelector('.tag').hidden=true;
  $('disclaimer').textContent='Mô hình phục vụ học tập. Nephron và cầu thận được phóng đại. Các hạt màu làm nổi hướng di chuyển của máu và dịch. Năm bước trong 48 giây mô phỏng nhiều quá trình xảy ra đồng thời trong cơ thể, không thể hiện tốc độ lọc thực tế.';
  const li=make('li'),a=make('a','','NCBI Bookshelf – Cấu trúc vi thể của nephron');
  a.href='https://www.ncbi.nlm.nih.gov/books/NBK554411/';a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('sources').append(li);
 }
 if(isStomach){
  $('detail').dataset.organ='stomach';$('detail').querySelector('.tag').hidden=true;
  $('disclaimer').textContent='Mô hình học tập phóng đại độ dày các lớp thành và kích thước tuyến vị. Bữa ăn được rút gọn còn 42 giây. Trong cơ thể, nhiều hoạt động diễn ra đồng thời và thời gian làm rỗng dạ dày thay đổi theo bữa ăn.';
  for(const [title,url] of [
   ['NCBI Bookshelf – Giải phẫu dạ dày','https://www.ncbi.nlm.nih.gov/books/NBK482334/'],
   ['Southern Illinois University – Mô học dạ dày','https://histology.siu.edu/erg/stomach.htm'],
   ['PubMed Central – Vận động và chức năng môn vị','https://pmc.ncbi.nlm.nih.gov/articles/PMC10077918/']
  ]){const li=make('li'),a=make('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);$('sources').append(li);}
 }
 showKnowledge(tabIndex);renderCatalog();selectPin(isHeart?5:0);
 if(isBladder){
  const abort=new AbortController();modelAbort=abort;
  const host=$('bladder-layout');host.replaceChildren(make('p','subtle','Đang tải bàng quang 3D…'));
  import('./bladder-viewer.js').then(async module=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   const mounted=await module.mountBladder(host,abort.signal);
   if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
   viewer=mounted;
  }).catch(e=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   console.error(e);const retry=make('button','landmark','Tải lại bàng quang 3D');retry.onclick=()=>selectOrgan(o);
   host.replaceChildren(make('p','subtle','Không mở được mô hình bàng quang. Hãy kiểm tra kết nối và WebGL 2.'),retry);
  });
 }else if(isKidney){
  const abort=new AbortController();modelAbort=abort;
  const host=$('kidney-layout');host.replaceChildren(make('p','subtle','Đang tải thận 3D…'));
  import('./kidney-viewer.js').then(async module=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   const mounted=await module.mountKidney(host,abort.signal);
   if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
   viewer=mounted;
  }).catch(e=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   console.error(e);const retry=make('button','landmark','Tải lại thận 3D');retry.onclick=()=>selectOrgan(o);
   host.replaceChildren(make('p','subtle','Không mở được mô hình thận. Hãy kiểm tra kết nối và WebGL 2.'),retry);
  });
 }else if(isStomach){
  const abort=new AbortController();modelAbort=abort;
  const host=$('stomach-layout');host.replaceChildren(make('p','subtle','Đang tải dạ dày 3D…'));
  import('./stomach-viewer.js').then(async module=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   const mounted=await module.mountStomach(host,abort.signal);
   if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
   viewer=mounted;
  }).catch(e=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   console.error(e);const retry=make('button','landmark','Tải lại dạ dày 3D');retry.onclick=()=>selectOrgan(o);
   host.replaceChildren(make('p','subtle','Không mở được mô hình dạ dày. Hãy kiểm tra kết nối và WebGL 2.'),retry);
  });
 }else if(isColon){
  const abort=new AbortController();modelAbort=abort;
  const host=$('colon-layout');host.replaceChildren(make('p','subtle','Đang tải ruột già 3D…'));
  import('./colon-viewer.js').then(async module=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   const mounted=await module.mountColon(host,abort.signal);
   if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
   viewer=mounted;
  }).catch(e=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   console.error(e);const retry=make('button','landmark','Tải lại ruột già 3D');retry.onclick=()=>selectOrgan(o);
   host.replaceChildren(make('p','subtle','Không mở được mô hình ruột già. Hãy kiểm tra kết nối và WebGL 2.'),retry);
  });
 }else if(isSmall){
  const abort=new AbortController();modelAbort=abort;
  const host=$('intestine-layout');host.replaceChildren(make('p','subtle','Đang tải ruột non 3D…'));
  import('./intestine-viewer.js').then(async module=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   const mounted=await module.mountIntestine(host,abort.signal);
   if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
   viewer=mounted;
  }).catch(e=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   console.error(e);const retry=make('button','landmark','Tải lại ruột non 3D');retry.onclick=()=>selectOrgan(o);
   host.replaceChildren(make('p','subtle','Không mở được mô hình ruột non. Hãy kiểm tra kết nối và WebGL 2.'),retry);
  });
 }else if(isLiver){
  const abort=new AbortController();modelAbort=abort;
  const host=$('liver-layout');host.replaceChildren(make('p','subtle','Đang tải gan 3D…'));
  import('./liver-viewer.js').then(async module=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   const mounted=await module.mountLiver(host,abort.signal);
   if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
   viewer=mounted;
  }).catch(e=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   console.error(e);const retry=make('button','landmark','Tải lại gan 3D');retry.onclick=()=>selectOrgan(o);
   host.replaceChildren(make('p','subtle','Không mở được mô hình gan. Hãy kiểm tra kết nối và WebGL 2.'),retry);
  });
 }else if(isBrain){
  const abort=new AbortController();modelAbort=abort;
  const host=$('brain-layout');host.replaceChildren(make('p','subtle','Đang tải não 3D…'));
  import('./brain-viewer.js').then(async module=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   const mounted=await module.mountBrain(host,abort.signal);
   if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
   viewer=mounted;
  }).catch(e=>{
   if(abort.signal.aborted||epoch!==selectionEpoch)return;
   console.error(e);const retry=make('button','landmark','Tải lại não 3D');retry.onclick=()=>selectOrgan(o);
   host.replaceChildren(make('p','subtle','Không mở được mô hình. Hãy kiểm tra kết nối và WebGL 2.'),retry);
  });
 }else if(isLung){
  $('fallback').textContent='Đang tải phổi 3D…';$('fallback').hidden=false;disableLungs(true);
  const abort=new AbortController();modelAbort=abort;
  mountLungs($('lung-canvas'),$('pins'),{onSelect:selectPin,onState:setState,onTime:lungTime,onError:showError},abort.signal)
   .then(mounted=>{
    if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
    viewer=mounted;viewer.select(activePin);$('fallback').hidden=true;disableLungs(false);
   }).catch(e=>{if(!abort.signal.aborted&&epoch===selectionEpoch){showError(e.message);console.error(e);}});
 }else if(isHeart){
  filterHeart('all');$('fallback').textContent='Đang tải mô hình tim 3D có texture và chuyển động…';$('fallback').hidden=false;
  for(const id of ['play','spin','reset','labels','speed','zoom','heart-seek'])$(id).disabled=true;
  const abort=new AbortController();modelAbort=abort;
  (async()=>{
   try{
    const a=await loadHeartAsset(abort.signal);if(abort.signal.aborted||epoch!==selectionEpoch)return;
    const mounted=await mountHeartViewer($('canvas'),$('pins'),a,{onSelect:selectPin,onState:setState,onError:showError,onTime:t=>{$('heart-seek').value=t;$('heart-time').textContent=Math.round(t*100)+'%';}},abort.signal);
    if(abort.signal.aborted||epoch!==selectionEpoch){mounted.dispose();return;}
    viewer=mounted;viewer.setFilter(heartFilter);viewer.select(activePin);$('fallback').hidden=true;
    for(const id of ['play','spin','reset','labels','speed','zoom','heart-seek'])$(id).disabled=false;
   }catch(e){if(!abort.signal.aborted&&epoch===selectionEpoch){showError(e.message);console.error(e);}}
  })();
 }else{
  try{viewer=mountViewer($('canvas'),$('pins'),currentModel,{onSelect:selectPin,onState:setState,onError:showError});viewer.select(0);for(const id of ['play','spin','reset','labels','speed','zoom'])$(id).disabled=false;}
  catch(e){showError(e.message);console.error(e);}
 }
 if(typeof history.replaceState==='function'){const url=new URL(location.href);url.searchParams.set('organ',o.id);history.replaceState(null,'',url);}
}
function showError(message){if(selected?.id==='lungs')disableLungs(true);$('fallback').textContent=message+' Bạn vẫn có thể xem toàn bộ cấu tạo và kiến thức bên cạnh.';$('fallback').hidden=false;for(const id of ['play','spin','reset','labels','speed','zoom'])$(id).disabled=true;if(selected?.id==='heart')$('heart-seek').disabled=true;}
buildHeartControls();
$('search').addEventListener('input',renderCatalog);
$('play').addEventListener('click',()=>viewer?.play());$('spin').addEventListener('click',()=>viewer?.rotate());$('reset').addEventListener('click',()=>viewer?.reset());$('labels').addEventListener('click',()=>viewer?.toggleLabels());$('speed').addEventListener('input',e=>viewer?.setSpeed(e.target.value));$('zoom').addEventListener('input',e=>viewer?.setZoom(e.target.value));
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('standard-layout').querySelector('.model-card').requestFullscreen();}catch{ $('fullscreen').title='Trình duyệt không cho phép toàn màn hình';}});
const embedded=new URL(location.href).searchParams.get('embed')==='1';
if(embedded){let lastHeight=0;const report=()=>{const h=Math.ceil($('app').getBoundingClientRect().height+8);if(Math.abs(h-lastHeight)>2){lastHeight=h;parent.postMessage({type:'edumind-biology-height',height:h},location.origin);}};const ro=new ResizeObserver(report);ro.observe($('app'));window.addEventListener('pagehide',()=>ro.disconnect(),{once:true});}
window.addEventListener('pagehide',()=>{modelAbort?.abort();viewer?.dispose();},{once:true});
try{
 const r=await fetch(new URL('./organs.json',import.meta.url));if(!r.ok)throw Error('HTTP '+r.status);data=await r.json();createTabs();selectOrgan(data.organs.find(o=>o.id===new URL(location.href).searchParams.get('organ'))||data.organs[0]);
}catch(e){$('name').textContent='Không tải được thư viện';$('english').textContent='Vui lòng tải lại trang.';showError(e.message);}
