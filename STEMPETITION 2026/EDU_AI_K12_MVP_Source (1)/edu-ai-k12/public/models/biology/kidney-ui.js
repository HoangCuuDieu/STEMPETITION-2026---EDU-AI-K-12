import {regions as R,groups} from './kidney-regions.js';
export function kidneyLayout(container){
 container.innerHTML=`
 <section class="model-card" id="kidney-model">
  <div class="stage-head">
   <div class="kidney-modes" role="group" aria-label="Chế độ xem thận">
    <button>Hai thận</button><button>Mặt cắt</button><button>Lọc máu</button>
   </div>
   <button id="kd-full" type="button" class="icon-btn" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
  </div>
  <div class="actions" id="kd-filters" role="group" aria-label="Mô hình mặt cắt" hidden>
   <button>Thận trái</button><button>Nephron</button><button>Cầu thận</button>
  </div>
  <div id="kd-steps" role="group" aria-label="Các giai đoạn lọc máu và tạo nước tiểu" hidden></div>
  <div id="kd-stage" class="stage">
   <canvas id="kd-world" tabindex="0" aria-label="Thận 3D. Dùng phím mũi tên để xoay, phím cách để phát hoặc dừng."></canvas>
   <div class="pins" id="kd-pins"><svg id="kd-lines" width="100%" height="100%" aria-hidden="true"></svg></div>
   <div id="kd-loading" class="fallback">Đang tải mô hình thận 3D…</div>
  </div>
  <div id="kd-hint"></div>
  <div id="kd-key" hidden><span></span><span></span><span></span></div>
  <div class="controls" id="kd-controls">
   <div class="actions">
    <button class="primary" id="kd-play">Tạm dừng</button>
    <button id="kd-spin">↻ Tự xoay</button><button id="kd-reset">↺ Đặt lại</button>
    <button id="kd-stream" aria-pressed="true" hidden>Dòng chảy</button>
    <button id="kd-detail" hidden>Cận cảnh</button><button id="kd-labels">Chú thích</button><button id="kd-map">Phân màu</button>
   </div>
   <div class="ranges" aria-live="off">
    <label id="kd-tempo">Tốc độ <input id="kd-speed" type="range" min=".25" max="2" step=".25" value="1"><output id="kd-rate">1×</output></label>
    <label>Zoom <input id="kd-zoom" type="range" min=".65" max="2.25" step=".01" value="1"><output id="kd-zoomval">100%</output></label>
    <label class="wide" id="kd-opacity">Độ trong <input id="kd-gap" type="range" min="0" max="100" step="1" value="0"><output id="kd-pct">0%</output></label>
   </div>
  </div>
  <div id="kd-cycle" aria-live="off">
   <strong id="kd-phase">Quan sát</strong>
   <input type="range" id="kd-seek" aria-label="Tua mô phỏng" min="0" max="6" step=".01" value="0">
   <output id="kd-time" for="kd-seek">0,0 / 6 s</output>
  </div>
  <div class="simulation"><strong id="kd-title"></strong><p id="kd-explain"></p></div>
 </section>
 <aside class="anatomy-card" id="kd-anatomy">
  <h3>Cấu trúc giải phẫu</h3>
  <p class="subtle">Chọn số, bề mặt mô hình hoặc tên cấu trúc.</p>
  <div id="kd-card" class="pin-info" hidden>
   <button id="kd-clear" type="button" aria-label="Bỏ chọn cấu trúc" title="Bỏ chọn">×</button>
   <strong id="kd-name"></strong><div id="kd-en"></div>
   <p id="kd-where"></p><p id="kd-what"></p>
   <div class="actions"><button id="kd-solo">Xem riêng</button><button id="kd-match">Định vị</button><button id="kd-micro">Xem chi tiết</button></div>
  </div>
  <input type="search" id="kd-query" placeholder="Tìm trong 27 cấu trúc…" aria-label="Tìm cấu trúc thận theo tên hoặc số">
  <div id="kd-list"></div>
 </aside>`;
 const $=id=>container.querySelector('#kd-'+id);
 const list=$('list'),buttons=[],sections=[];
 for(const [title,ids] of groups){
  const section=document.createElement('section'),h=document.createElement('h4');
  section.append(h);h.textContent=title;list.append(section);sections.push([section,ids]);
  for(const id of ids){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.className='landmark';b.dataset.kidneyRegion=id;num.textContent=id;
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
 return {$,buttons,highlight,tabs:[...container.querySelectorAll('.kidney-modes button')]};
}
