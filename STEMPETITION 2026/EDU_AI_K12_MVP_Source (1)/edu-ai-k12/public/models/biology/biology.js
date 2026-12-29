import {createAnatomy,simulations} from './anatomy.js';
import {mountViewer} from './viewer.js';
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
let viewer=null,selected=null,currentModel=null,data,tabIndex=0;
const groups=[{name:'Cấu tạo & chức năng',ids:[0,1]},{name:'Bệnh lý & dấu hiệu',ids:[2,3]},{name:'Nguy cơ & bảo vệ',ids:[4,5]},{name:'Đánh giá y khoa',ids:[6]}];
function showKnowledge(i){
 tabIndex=i;const group=groups[i];$('knowledge-content').replaceChildren(...group.ids.flatMap(n=>{const obj=selected.sections[n];return [make('h4','',obj.title),make('p','',obj.text)];}));
 [...$('tabs').children].forEach((b,j)=>{b.setAttribute('aria-selected',String(i===j));b.tabIndex=i===j?0:-1;});
}
function createTabs(){groups.forEach((g,i)=>{const b=make('button','',g.name);b.type='button';b.setAttribute('role','tab');b.addEventListener('click',()=>showKnowledge(i));b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const next=(i+(e.key==='ArrowRight'?1:-1)+groups.length)%groups.length;showKnowledge(next);$('tabs').children[next].focus();}});$('tabs').append(b);});}
function setState(s){
 $('play').textContent=s.playing?'Ⅱ Tạm dừng':'▶ Phát';$('play').setAttribute('aria-pressed',String(s.playing));$('spin').setAttribute('aria-pressed',String(s.spin));$('labels').setAttribute('aria-pressed',String(s.labels));$('speed').value=s.speed;$('speed-out').textContent=s.speed+'×';$('zoom').value=s.zoom;$('zoom-out').textContent=Math.round(s.zoom*100)+'%';
}
function selectPin(i){
 if(!currentModel?.pins[i])return;const p=currentModel.pins[i];$('pin-title').textContent=(i+1)+'. '+p.name;$('pin-desc').textContent=p.description;
 [...$('landmarks').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));viewer?.select(i);
}
function renderCatalog(){
 const q=norm($('search').value.trim()),matches=data.organs.filter(o=>norm(o.name+' '+o.english+' '+o.system).includes(q));$('empty').hidden=matches.length!==0;
 $('organs').replaceChildren(...matches.map(o=>{const b=make('button','organ-item'+(o.id===selected?.id?' active':''));b.type='button';b.setAttribute('aria-current',o.id===selected?.id?'true':'false');b.dataset.organ=o.id;const txt=make('span');txt.append(make('strong','',o.name),make('small','',o.english));b.append(make('span','number',String(o.order).padStart(2,'0')),txt);b.addEventListener('click',()=>selectOrgan(o));return b;}));
}
function selectOrgan(o){
 viewer?.dispose();viewer=null;selected=o;currentModel=createAnatomy(o.id);
 $('name').textContent=o.name;$('english').textContent=o.english;$('system').textContent=o.system;
 $('canvas').setAttribute('aria-label',o.name+' – mô hình mặt cắt; dùng các phím mũi tên để xoay.');
 $('sim-title').textContent=simulations[o.id][0];$('sim-desc').textContent=simulations[o.id][1];
 $('fallback').hidden=true;
 $('landmarks').replaceChildren(...currentModel.pins.map((p,i)=>{const b=make('button','landmark');b.type='button';b.append(make('span','',String(i+1)),document.createTextNode(p.name));b.addEventListener('click',()=>selectPin(i));return b;}));
 $('sources').replaceChildren(...o.sources.map(i=>data.sources[i]).concat(extraSources[o.id]?[extraSources[o.id]]:[]).filter(Boolean).map(s=>{const li=make('li');const a=make('a','',s.title);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);return li;}));
 showKnowledge(tabIndex);renderCatalog();selectPin(0);
 try{viewer=mountViewer($('canvas'),$('pins'),currentModel,{onSelect:selectPin,onState:setState,onError:showError});viewer.select(0);for(const id of ['play','spin','reset','labels','speed','zoom'])$(id).disabled=false;}
 catch(e){showError(e.message);console.error(e);}
 if(typeof history.replaceState==='function'){const url=new URL(location.href);url.searchParams.set('organ',o.id);history.replaceState(null,'',url);}
}
function showError(message){$('fallback').textContent=message+' Bạn vẫn có thể xem toàn bộ cấu tạo và kiến thức bên cạnh.';$('fallback').hidden=false;for(const id of ['play','spin','reset','labels','speed','zoom'])$(id).disabled=true;}
$('search').addEventListener('input',renderCatalog);
$('play').addEventListener('click',()=>viewer?.play());$('spin').addEventListener('click',()=>viewer?.rotate());$('reset').addEventListener('click',()=>viewer?.reset());$('labels').addEventListener('click',()=>viewer?.toggleLabels());$('speed').addEventListener('input',e=>viewer?.setSpeed(e.target.value));$('zoom').addEventListener('input',e=>viewer?.setZoom(e.target.value));
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.querySelector('.model-card').requestFullscreen();}catch{ $('fullscreen').title='Trình duyệt không cho phép toàn màn hình';}});
const embedded=new URL(location.href).searchParams.get('embed')==='1';
if(embedded){let lastHeight=0;const report=()=>{const h=Math.ceil($('app').getBoundingClientRect().height+8);if(Math.abs(h-lastHeight)>2){lastHeight=h;parent.postMessage({type:'edumind-biology-height',height:h},location.origin);}};const ro=new ResizeObserver(report);ro.observe($('app'));window.addEventListener('pagehide',()=>ro.disconnect(),{once:true});}
window.addEventListener('pagehide',()=>viewer?.dispose(),{once:true});
try{
 const r=await fetch(new URL('./organs.json',import.meta.url));if(!r.ok)throw Error('HTTP '+r.status);data=await r.json();createTabs();selectOrgan(data.organs.find(o=>o.id===new URL(location.href).searchParams.get('organ'))||data.organs[0]);
}catch(e){$('name').textContent='Không tải được thư viện';$('english').textContent='Vui lòng tải lại trang.';showError(e.message);}
