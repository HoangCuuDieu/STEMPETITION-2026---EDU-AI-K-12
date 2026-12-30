import {regions as R,groups} from './liver-regions.js';
export function liverLayout(container){
 container.innerHTML=`
 <section class="model-card" id="liver-model">
  <div class="stage-head">
   <div class="liver-modes" role="group" aria-label="Chế độ xem gan">
    <button>Toàn gan</button><button>Mặt tạng</button><button>Mạch và mật</button><button>Tiểu thùy</button>
   </div>
   <button id="l-full" type="button" class="icon-btn" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button>
  </div>
  <div id="l-stage" class="stage">
   <canvas id="l-world" tabindex="0" aria-label="Gan 3D. Dùng phím mũi tên để xoay, phím cách để phát hoặc dừng."></canvas>
   <div class="pins" id="l-pins"><svg id="l-lines" width="100%" height="100%" aria-hidden="true"></svg></div>
   <div id="l-loading" class="fallback">Đang tải mô hình gan 3D…</div>
  </div>
  <div id="l-hint"></div>
  <div id="l-filters" class="actions" role="group" aria-label="Theo dõi dòng chảy" hidden>
   <button>Tất cả</button><button>Máu vào</button><button>Máu ra</button><button>Đường mật</button>
  </div>
  <div class="controls" id="l-controls">
   <div class="actions">
    <button class="primary" id="l-play">Tạm dừng</button>
    <button id="l-spin">↻ Tự xoay</button><button id="l-reset">↺ Đặt lại</button>
    <button id="l-labels">Chú thích</button><button id="l-map">Phân màu</button>
   </div>
   <div class="ranges" aria-live="off">
    <label>Tốc độ <input id="l-speed" type="range" min=".25" max="2" step=".25" value="1"><output id="l-rate">1×</output></label>
    <label>Zoom <input id="l-zoom" type="range" min=".65" max="2.25" step=".01" value="1"><output id="l-zoomval">100%</output></label>
    <label class="wide" id="l-opacity">Độ trong mô gan <input id="l-gap" type="range" min="0" max="100" step="1" value="0"><output id="l-pct">0%</output></label>
   </div>
  </div>
  <div id="l-resp" aria-live="off">
   <strong id="l-phase">Hít vào</strong>
   <input type="range" id="l-seek" aria-label="Tua chu kỳ hô hấp của gan" min="0" max="5" step=".01" value="0">
   <output id="l-time" for="l-seek">0,0 / 5 s</output>
  </div>
  <div id="l-legend" aria-label="Màu quy ước" hidden>
   <span style="--dot:#8960bb">Tĩnh mạch cửa</span><span style="--dot:#d05345">Động mạch</span>
   <span style="--dot:#4e84bb">Tĩnh mạch dẫn lưu</span><span style="--dot:#79952e">Hệ mật</span>
  </div>
  <div class="simulation"><strong id="l-title"></strong><p id="l-explain"></p></div>
 </section>
 <aside class="anatomy-card" id="l-anatomy">
  <h3>Cấu trúc giải phẫu</h3>
  <p class="subtle">Chọn số, bề mặt mô hình hoặc tên cấu trúc.</p>
  <div id="l-card" class="pin-info" hidden>
   <button id="l-clear" type="button" aria-label="Bỏ chọn cấu trúc" title="Bỏ chọn">×</button>
   <strong id="l-name"></strong><div id="l-en"></div>
   <p id="l-where"></p><p id="l-what"></p>
   <div class="actions"><button id="l-solo">Xem riêng</button><button id="l-match">Định vị</button></div>
  </div>
  <input type="search" id="l-query" placeholder="Tìm trong 26 cấu trúc…" aria-label="Tìm cấu trúc gan theo tên hoặc số">
  <div id="l-list"></div>
 </aside>`;
 const $=id=>container.querySelector('#l-'+id);
 const list=$('list'),buttons=[],sections=[];
 for(const [title,ids] of groups){
  const section=document.createElement('section'),h=document.createElement('h4');
  section.append(h);h.textContent=title;list.append(section);sections.push([section,ids]);
  for(const id of ids){
   const b=document.createElement('button'),num=document.createElement('span');
   b.type='button';b.className='landmark';b.dataset.liverRegion=id;num.textContent=id;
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
 return {$,buttons,highlight,tabs:[...container.querySelectorAll('.liver-modes button')]};
}
