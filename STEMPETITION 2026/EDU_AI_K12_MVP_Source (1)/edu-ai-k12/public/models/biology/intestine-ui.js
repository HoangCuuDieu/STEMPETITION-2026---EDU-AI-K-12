import {regions as R,groups} from './intestine-regions.js';
export function intestineLayout(container){
 container.innerHTML=`
 <section class="model-card" id="intestine-model">
  <div class="stage-head">
   <div class="intestine-modes" role="group" aria-label="Chế độ xem ruột non">
    <button>Toàn bộ</button><button>Thành ruột</button><button>Cắt ngang</button><button>Nhung mao</button>
   </div>
   <button id="si-full" type="button" class="icon-btn" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
  </div>
  <div id="si-stage" class="stage">
   <canvas id="si-world" tabindex="0" aria-label="Ruột non 3D. Dùng phím mũi tên để xoay, phím cách để phát hoặc dừng."></canvas>
   <div class="pins" id="si-pins"><svg id="si-lines" width="100%" height="100%" aria-hidden="true"></svg></div>
   <div id="si-loading" class="fallback">Đang tải mô hình ruột non 3D…</div>
  </div>
  <div id="si-hint"></div>
  <div id="si-filters" class="actions" role="group" aria-label="Đường hấp thu" hidden>
   <button>Tất cả</button><button>Vào máu</button><button>Vào bạch huyết</button>
  </div>
  <div class="controls" id="si-controls">
   <div class="actions">
    <button class="primary" id="si-play">Tạm dừng</button>
    <button id="si-spin">↻ Tự xoay</button><button id="si-reset">↺ Đặt lại</button>
    <button id="si-detail" hidden>Cận cảnh</button><button id="si-labels">Chú thích</button><button id="si-map">Phân màu</button>
   </div>
   <div class="ranges" aria-live="off">
    <label id="si-tempo">Tốc độ <input id="si-speed" type="range" min=".25" max="2" step=".25" value="1"><output id="si-rate">1×</output></label>
    <label>Zoom <input id="si-zoom" type="range" min=".65" max="2.25" step=".01" value="1"><output id="si-zoomval">100%</output></label>
    <label class="wide" id="si-opacity">Độ trong <input id="si-gap" type="range" min="0" max="100" step="1" value="0"><output id="si-pct">0%</output></label>
   </div>
  </div>
  <div id="si-cycle" aria-live="off">
   <strong id="si-phase">Nhu động</strong>
   <input type="range" id="si-seek" aria-label="Tua sóng nhu động" min="0" max="6" step=".01" value="0">
   <output id="si-time" for="si-seek">0,0 / 6 s</output>
  </div>
  <div id="si-legend" aria-label="Màu quy ước" hidden>
   <span style="--dot:#edaa1e">Glucose và axit amin</span>
   <span style="--dot:#77b42e">Chylomicron</span>
  </div>
  <div class="simulation"><strong id="si-title"></strong><p id="si-explain"></p></div>
 </section>
 <aside class="anatomy-card" id="si-anatomy">
  <h3>Cấu trúc giải phẫu</h3>
  <p class="subtle">Chọn số, bề mặt mô hình hoặc tên cấu trúc.</p>
  <div id="si-card" class="pin-info" hidden>
   <button id="si-clear" type="button" aria-label="Bỏ chọn cấu trúc" title="Bỏ chọn">×</button>
   <strong id="si-name"></strong><div id="si-en"></div>
   <p id="si-where"></p><p id="si-what"></p>
   <div class="actions"><button id="si-solo">Xem riêng</button><button id="si-match">Định vị</button><button id="si-micro">Xem nhung mao</button></div>
  </div>
  <input type="search" id="si-query" placeholder="Tìm trong 17 cấu trúc…" aria-label="Tìm cấu trúc ruột non theo tên hoặc số">
  <div id="si-list"></div>
 </aside>`;
 const $=id=>container.querySelector('#si-'+id);
 const list=$('list'),buttons=[],sections=[];
 for(const [title,ids] of groups){
  const section=document.createElement('section'),h=document.createElement('h4');
  section.append(h);h.textContent=title;list.append(section);sections.push([section,ids]);
  for(const id of ids){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.className='landmark';b.dataset.intestineRegion=id;num.textContent=id;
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
 return {$,buttons,highlight,tabs:[...container.querySelectorAll('.intestine-modes button')]};
}
