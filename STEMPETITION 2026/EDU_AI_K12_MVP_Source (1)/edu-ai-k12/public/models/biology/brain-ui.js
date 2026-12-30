import {regions as R,groups} from './brain-regions.js';
export function brainLayout(container){
 container.innerHTML=`
 <section class="model-card" id="brain-model">
  <div class="stage-head">
   <div class="brain-modes" role="group" aria-label="Chế độ xem não">
    <button>Toàn não</button><button>Mặt trong</button><button>Vùng sâu</button><button>Lát cắt MRI</button>
   </div>
   <button id="b-full" type="button" class="icon-btn" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
  </div>
  <div id="b-stage" class="stage">
   <canvas id="b-world" tabindex="0" aria-label="Não 3D. Dùng phím mũi tên để xoay, phím cách để tách hoặc dừng."></canvas>
   <div class="pins" id="b-pins"></div>
   <div id="b-mri" hidden><canvas id="b-scan" width="229" height="193" tabindex="0" aria-label="Lát cắt MRI. Dùng phím trái hoặc phải để đổi lát cắt."></canvas></div>
   <div id="b-loading" class="fallback">Đang tải mô hình não 3D…</div>
  </div>
  <div id="b-hint"></div>
  <div class="controls" id="b-controls">
   <div class="actions">
    <button class="primary" id="b-play">Tách bán cầu</button>
    <button id="b-spin">↻ Tự xoay</button><button id="b-reset">↺ Đặt lại</button>
    <button id="b-labels">Chú thích</button><button id="b-colors">Phân màu</button>
   </div>
   <div class="ranges" aria-live="off">
    <label>Tốc độ <input id="b-speed" type="range" min=".25" max="2" step=".25" value="1"><output id="b-rate">1×</output></label>
    <label>Zoom <input id="b-zoom" type="range" min=".65" max="2.25" step=".01" value="1"><output id="b-zoomval">100%</output></label>
    <label class="wide">Độ tách <input id="b-gap" type="range" min="0" max="100" step=".1" value="0"><output id="b-percent">0%</output></label>
   </div>
  </div>
  <div id="b-slices" hidden>
   <div class="actions"><button id="b-mid">Đường giữa</button><button id="b-best">Đến vùng đã chọn</button><button id="b-back">Trở về 3D</button></div>
   <div class="ranges" aria-live="off"><label class="wide">Trái <input id="b-slice" aria-label="Tọa độ lát cắt dọc MNI" type="range" min="-76" max="76" step="1" value="0"> Phải <output id="b-mm">0 mm</output></label></div>
  </div>
  <div class="simulation"><strong id="b-title"></strong><p id="b-explain"></p></div>
 </section>
 <aside class="anatomy-card" id="b-anatomy">
  <h3>Cấu trúc giải phẫu</h3>
  <p class="subtle">Chọn số, bề mặt mô hình hoặc tên cấu trúc.</p>
  <div id="b-card" class="pin-info" hidden>
   <button id="b-clear" type="button" aria-label="Bỏ chọn cấu trúc" title="Bỏ chọn">×</button>
   <strong id="b-name"></strong><div id="b-en"></div>
   <p id="b-where"></p><p id="b-what"></p>
   <div class="actions"><button id="b-solo">Xem riêng</button><button id="b-match">Xem MRI</button></div>
  </div>
  <input type="search" id="b-query" placeholder="Tìm trong 24 cấu trúc…" aria-label="Tìm cấu trúc não theo tên hoặc số">
  <div id="b-list"></div>
 </aside>`;
 const $=id=>container.querySelector('#b-'+id);
 const list=$('list'),buttons=[],sections=[];
 for(const [title,ids] of groups){
  const section=document.createElement('section'),h=document.createElement('h4');
  section.append(h);h.textContent=title;list.append(section);sections.push([section,ids]);
  for(const id of ids){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.className='landmark';b.dataset.region=id;num.textContent=id;
   b.style.setProperty('--region','#'+R[id][4]);b.append(num,document.createTextNode(R[id][0]));buttons[id]=b;section.append(b);
  }
 }
 const empty=document.createElement('p');empty.className='subtle';empty.textContent='Không tìm thấy cấu trúc.';empty.hidden=true;list.append(empty);
 const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim();
 function filter(){
  const q=clean($('query').value);
  buttons.forEach((b,i)=>b.hidden=!!q&&!(String(i)===q||clean(R[i][0]+' '+R[i][1]).includes(q)));
  for(const [s,ids] of sections)s.hidden=ids.every(i=>buttons[i].hidden);
  empty.hidden=sections.some(([s])=>!s.hidden);
 }
 $('query').oninput=filter;
 function highlight(k){
  if(k&&buttons[k].hidden){$('query').value='';filter();}
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
  $('card').hidden=!k;
  if(k){
   const [label,en,where,what]=R[k];
   $('name').textContent=k+'. '+label;$('en').textContent=en;$('where').textContent=where;$('what').textContent=what;
   const b=buttons[k],top=b.offsetTop;
   if(top<list.scrollTop||top+b.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=top-list.clientHeight*.35;
  }
 }
 return {$,buttons,highlight,tabs:[...container.querySelectorAll('.brain-modes button')]};
}
