import {regions as R,groups} from './stomach-regions.js';
export function stomachLayout(container){
 container.innerHTML=`
 <section class="model-card" id="stomach-model">
  <div class="stage-head">
   <div class="stomach-modes" role="group" aria-label="Chế độ xem dạ dày">
    <button>Hình ngoài</button><button>Mặt cắt</button><button>Bữa ăn</button>
   </div>
   <button id="st-full" type="button" class="icon-btn" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
  </div>
  <div class="actions" id="st-filters" role="group" aria-label="Mô hình mặt cắt" hidden>
   <button>Khoang dạ dày</button><button>Lát ngang</button><button>Tuyến vị</button>
  </div>
  <div id="st-steps" role="group" aria-label="Các giai đoạn của bữa ăn" hidden></div>
  <div id="st-stage" class="stage">
   <canvas id="st-world" tabindex="0" aria-label="Dạ dày 3D. Dùng phím mũi tên để xoay, phím cách để phát hoặc dừng."></canvas>
   <div class="pins" id="st-pins"><svg id="st-lines" width="100%" height="100%" aria-hidden="true"></svg></div>
   <div id="st-loading" class="fallback">Đang tải mô hình dạ dày 3D…</div>
  </div>
  <div id="st-hint"></div>
  <div id="st-key" hidden><span></span><span></span></div>
  <div class="controls" id="st-controls">
   <div class="actions">
    <button class="primary" id="st-play">Tạm dừng</button>
    <button id="st-spin">↻ Tự xoay</button><button id="st-reset">↺ Đặt lại</button>
    <button id="st-detail" hidden>Cận cảnh</button><button id="st-labels">Chú thích</button><button id="st-map">Phân màu</button>
   </div>
   <div class="ranges" aria-live="off">
    <label id="st-tempo">Tốc độ <input id="st-speed" type="range" min=".25" max="2" step=".25" value="1"><output id="st-rate">1×</output></label>
    <label>Zoom <input id="st-zoom" type="range" min=".65" max="2.25" step=".01" value="1"><output id="st-zoomval">100%</output></label>
    <label class="wide" id="st-opacity">Độ trong <input id="st-gap" type="range" min="0" max="100" step="1" value="0"><output id="st-pct">0%</output></label>
   </div>
  </div>
  <div id="st-cycle" aria-live="off">
   <strong id="st-phase">Chu kỳ</strong>
   <input type="range" id="st-seek" aria-label="Tua mô phỏng" min="0" max="6" step=".01" value="0">
   <output id="st-time" for="st-seek">0,0 / 6 s</output>
  </div>
  <div class="simulation"><strong id="st-title"></strong><p id="st-explain"></p></div>
 </section>
 <aside class="anatomy-card" id="st-anatomy">
  <h3>Cấu trúc giải phẫu</h3>
  <p class="subtle">Chọn số, bề mặt mô hình hoặc tên cấu trúc.</p>
  <div id="st-card" class="pin-info" hidden>
   <button id="st-clear" type="button" aria-label="Bỏ chọn cấu trúc" title="Bỏ chọn">×</button>
   <strong id="st-name"></strong><div id="st-en"></div>
   <p id="st-where"></p><p id="st-what"></p>
   <div class="actions"><button id="st-solo">Xem riêng</button><button id="st-match">Định vị</button><button id="st-micro">Xem chi tiết</button></div>
  </div>
  <input type="search" id="st-query" placeholder="Tìm trong 23 cấu trúc…" aria-label="Tìm cấu trúc dạ dày theo tên hoặc số">
  <div id="st-list"></div>
 </aside>`;
 const $=id=>container.querySelector('#st-'+id);
 const list=$('list'),buttons=[],sections=[];
 for(const [title,ids] of groups){
  const section=document.createElement('section'),h=document.createElement('h4');
  section.append(h);h.textContent=title;list.append(section);sections.push([section,ids]);
  for(const id of ids){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.className='landmark';b.dataset.stomachRegion=id;num.textContent=id;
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
 return {$,buttons,highlight,tabs:[...container.querySelectorAll('.stomach-modes button')]};
}
