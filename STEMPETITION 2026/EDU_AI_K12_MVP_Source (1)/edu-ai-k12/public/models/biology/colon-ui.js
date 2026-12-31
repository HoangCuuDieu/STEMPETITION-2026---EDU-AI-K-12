import {regions as R,groups} from './colon-regions.js';
export function colonLayout(container){
 container.innerHTML=`
 <section class="model-card" id="colon-model">
  <div class="stage-head">
   <div class="colon-modes" role="group" aria-label="Chế độ xem ruột già">
    <button>Toàn bộ</button><button>Manh tràng</button><button>Thành ruột</button><button>Niêm mạc</button><button>Trực tràng</button><button>Quá trình</button>
   </div>
   <button id="li-full" type="button" class="icon-btn" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
  </div>
  <div class="actions" id="li-filters" role="group" aria-label="Góc xem thành đại tràng" hidden>
   <button>Tách lớp</button><button>Cắt ngang</button>
  </div>
  <div id="li-steps" role="group" aria-label="Sáu bước mô phỏng" hidden></div>
  <div id="li-stage" class="stage">
   <canvas id="li-world" tabindex="0" aria-label="Ruột già 3D. Dùng phím mũi tên để xoay, phím cách để phát hoặc dừng."></canvas>
   <div class="pins" id="li-pins"><svg id="li-lines" width="100%" height="100%" aria-hidden="true"></svg></div>
   <div id="li-loading" class="fallback">Đang tải mô hình ruột già 3D…</div>
  </div>
  <div id="li-hint"></div>
  <div class="controls" id="li-controls">
   <div class="actions">
    <button class="primary" id="li-play">Tạm dừng</button>
    <button id="li-spin">↻ Tự xoay</button><button id="li-reset">↺ Đặt lại</button>
    <button id="li-detail" hidden>Cận cảnh</button><button id="li-labels">Chú thích</button><button id="li-map">Phân màu</button>
   </div>
   <div class="ranges" aria-live="off">
    <label id="li-tempo">Tốc độ <input id="li-speed" type="range" min=".25" max="2" step=".25" value="1"><output id="li-rate">1×</output></label>
    <label>Zoom <input id="li-zoom" type="range" min=".65" max="2.25" step=".01" value="1"><output id="li-zoomval">100%</output></label>
    <label class="wide" id="li-opacity">Độ trong <input id="li-gap" type="range" min="0" max="100" step="1" value="0"><output id="li-pct">0%</output></label>
   </div>
  </div>
  <div id="li-cycle" aria-live="off">
   <strong id="li-phase">Chu kỳ</strong>
   <input type="range" id="li-seek" aria-label="Tua mô phỏng" min="0" max="10" step=".01" value="0">
   <output id="li-time" for="li-seek">0,0 / 10 s</output>
  </div>
  <div class="simulation"><strong id="li-title"></strong><p id="li-explain"></p></div>
 </section>
 <aside class="anatomy-card" id="li-anatomy">
  <h3>Cấu trúc giải phẫu</h3>
  <p class="subtle">Chọn số, bề mặt mô hình hoặc tên cấu trúc.</p>
  <div id="li-card" class="pin-info" hidden>
   <button id="li-clear" type="button" aria-label="Bỏ chọn cấu trúc" title="Bỏ chọn">×</button>
   <strong id="li-name"></strong><div id="li-en"></div>
   <p id="li-where"></p><p id="li-what"></p>
   <div class="actions"><button id="li-solo">Xem riêng</button><button id="li-match">Định vị</button><button id="li-micro">Xem chi tiết</button></div>
  </div>
  <input type="search" id="li-query" placeholder="Tìm trong 30 cấu trúc…" aria-label="Tìm cấu trúc ruột già theo tên hoặc số">
  <div id="li-list"></div>
 </aside>`;
 const $=id=>container.querySelector('#li-'+id);
 const list=$('list'),buttons=[],sections=[];
 for(const [title,ids] of groups){
  const section=document.createElement('section'),h=document.createElement('h4');
  section.append(h);h.textContent=title;list.append(section);sections.push([section,ids]);
  for(const id of ids){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.className='landmark';b.dataset.colonRegion=id;num.textContent=id;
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
 return {$,buttons,highlight,tabs:[...container.querySelectorAll('.colon-modes button')]};
}
