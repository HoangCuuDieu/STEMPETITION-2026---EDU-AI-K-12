import {regions as R,groups} from './bladder-regions.js';
export function bladderLayout(container){
 container.innerHTML=`
 <section class="model-card" id="bladder-model">
  <div class="stage-head">
   <div class="bladder-modes" role="group" aria-label="Chế độ xem bàng quang">
    <button>Hình ngoài</button><button>Mặt cắt</button><button>Chu kỳ</button>
   </div>
   <button id="bl-full" type="button" class="icon-btn" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
  </div>
  <div id="bl-steps" role="group" aria-label="Các giai đoạn của chu kỳ" hidden></div>
  <div id="bl-stage" class="stage">
   <canvas id="bl-world" tabindex="0" aria-label="Bàng quang 3D. Dùng phím mũi tên để xoay, phím cách để phát hoặc dừng."></canvas>
   <div class="pins" id="bl-pins"><svg id="bl-lines" width="100%" height="100%" aria-hidden="true"></svg></div>
   <div id="bl-loading" class="fallback">Đang tải mô hình bàng quang 3D…</div>
  </div>
  <div id="bl-hint"></div>
  <div class="actions" id="bl-filters" hidden>
   <button id="bl-switch">Xem ngoài</button><button id="bl-hold">Giữ ở mức đầy</button><button id="bl-void">Đi tiểu</button>
  </div>
  <div class="controls" id="bl-controls">
   <div class="actions">
    <button class="primary" id="bl-play">Tạm dừng</button>
    <button id="bl-spin">↻ Tự xoay</button><button id="bl-reset">↺ Đặt lại</button>
    <button id="bl-back">Mặt sau</button><button id="bl-detail" hidden>Cận cảnh</button><button id="bl-labels">Chú thích</button><button id="bl-map">Phân màu</button>
   </div>
   <div class="ranges" aria-live="off">
    <label id="bl-tempo">Tốc độ <input id="bl-speed" type="range" min=".25" max="2" step=".25" value="1"><output id="bl-rate">1×</output></label>
    <label>Zoom <input id="bl-zoom" type="range" min=".65" max="2.25" step=".01" value="1"><output id="bl-zoomval">100%</output></label>
    <label class="wide" id="bl-opacity">Độ trong <input id="bl-gap" type="range" min="0" max="100" step="1" value="0"><output id="bl-pct">0%</output></label>
   </div>
  </div>
  <div id="bl-cycle" aria-live="off">
   <strong id="bl-phase">Chu kỳ</strong>
   <input type="range" id="bl-seek" aria-label="Tua mô phỏng" min="0" max="38" step=".01" value="0">
   <output id="bl-time" for="bl-seek">0,0 / 38 s</output>
  </div>
  <div id="bl-state"><span id="bl-fill"></span><span class="bl-meter"><span id="bl-volume"></span></span><span id="bl-lock"></span></div>
  <div class="simulation"><strong id="bl-title"></strong><p id="bl-explain"></p></div>
 </section>
 <aside class="anatomy-card" id="bl-anatomy">
  <h3>Cấu trúc giải phẫu</h3>
  <p class="subtle">Chọn số, bề mặt mô hình hoặc tên cấu trúc.</p>
  <div id="bl-card" class="pin-info" hidden>
   <button id="bl-clear" type="button" aria-label="Bỏ chọn cấu trúc" title="Bỏ chọn">×</button>
   <strong id="bl-name"></strong><div id="bl-en"></div>
   <p id="bl-where"></p><p id="bl-what"></p>
   <div class="actions"><button id="bl-solo">Xem riêng</button><button id="bl-match">Định vị</button><button id="bl-micro">Xem chi tiết</button></div>
  </div>
  <input type="search" id="bl-query" placeholder="Tìm trong 15 cấu trúc…" aria-label="Tìm cấu trúc bàng quang theo tên hoặc số">
  <div id="bl-list"></div>
 </aside>`;
 const $=id=>container.querySelector('#bl-'+id);
 const list=$('list'),buttons=[],sections=[];
 for(const [title,ids] of groups){
  const section=document.createElement('section'),h=document.createElement('h4');
  section.append(h);h.textContent=title;list.append(section);sections.push([section,ids]);
  for(const id of ids){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.className='landmark';b.dataset.bladderRegion=id;num.textContent=id;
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
 return {$,buttons,highlight,tabs:[...container.querySelectorAll('.bladder-modes button')]};
}
