import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { GripVertical } from 'lucide-react';
import { RichMathText } from '../common/RichMathText';

export type Arrangement =
  | { type: 'matching'; items: string[]; targets: string[] }
  | { type: 'ordering'; items: string[] };

export function isCompleteArrangement(value: string, count: number) {
  const parts = value.split(',');
  return parts.length === count && new Set(parts).size === count &&
    parts.every(part => /^[1-8]$/.test(part) && Number(part) <= count);
}

type Props = { quiz: Arrangement; value: string; checked: boolean; onChange: (value: string) => void; cardRef: RefObject<HTMLElement|null> };
type Position = {x:number;y:number};
const contains = (rect:DOMRect,x:number,y:number) => x>=rect.left && x<=rect.right && y>=rect.top && y<=rect.bottom;

function slotsFromValue(value:string,count:number) {
  const parts = value ? value.split(',').map(Number) : [];
  return Array.from({length:count},(_,index)=>parts[index] || 0);
}

export function QuizArrangement(props: Props) {
  return props.quiz.type === 'matching'
    ? <Matching {...props} quiz={props.quiz}/>
    : <Ordering {...props} quiz={props.quiz}/>;
}

const tile = 'min-w-0 break-words rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-violet-600';

function Matching({ quiz,value,checked,onChange,cardRef }: Props & { quiz: Extract<Arrangement,{type:'matching'}> }) {
  const [active,setActive] = useState<number|null>(null);
  const [pointer,setPointer] = useState<Position|null>(null);
  const [snapped,setSnapped] = useState<number|null>(null);
  const [anchors,setAnchors] = useState<{left:Position[];right:Position[];width:number;height:number}>({left:[],right:[],width:1,height:1});
  const wireLayer = useRef<SVGSVGElement|null>(null);
  const leftDots = useRef<(HTMLSpanElement|null)[]>([]);
  const rightDots = useRef<(HTMLSpanElement|null)[]>([]);
  const rightButtons = useRef<(HTMLButtonElement|null)[]>([]);
  const detached = useRef<number|null>(null);
  const pairs = slotsFromValue(value,quiz.items.length);

  useEffect(()=>{
    const card=cardRef.current;
    const layer=wireLayer.current;
    if (!card || !layer) return;
    const measure=()=>{
      const layerBounds=layer.getBoundingClientRect();
      const center=(dot:HTMLSpanElement|null)=>{
        const bounds=dot?.getBoundingClientRect();
        return bounds ? {x:bounds.left+bounds.width/2-layerBounds.left,y:bounds.top+bounds.height/2-layerBounds.top} : {x:0,y:0};
      };
      setAnchors({left:leftDots.current.map(center),right:rightDots.current.map(center),width:layerBounds.width||1,height:layerBounds.height||1});
    };
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(card);
    observer.observe(layer);
    leftDots.current.forEach(dot=>{if(dot) observer.observe(dot);});
    rightDots.current.forEach(dot=>{if(dot) observer.observe(dot);});
    window.addEventListener('resize',measure);
    return ()=>{observer.disconnect();window.removeEventListener('resize',measure);};
  },[cardRef,quiz.items.length]);

  function cancelWire() {
    setActive(null);setPointer(null);setSnapped(null);detached.current=null;
  }
  useEffect(()=>{
    if (active===null || checked) return;
    const card=cardRef.current;
    function move(event:PointerEvent) {
      const card=cardRef.current;
      if (!card) return;
      const bounds=card.getBoundingClientRect();
      if (!contains(bounds,event.clientX,event.clientY)) {
        cancelWire();
        return;
      }
      const layerBounds=wireLayer.current?.getBoundingClientRect() ?? bounds;
      setPointer({x:event.clientX-layerBounds.left,y:event.clientY-layerBounds.top});
      const target=rightButtons.current.findIndex(button=>button && contains(button.getBoundingClientRect(),event.clientX,event.clientY));
      if (detached.current!==null && target!==detached.current) detached.current=null;
      setSnapped(target>=0 && target!==detached.current ? target : null);
    }
    function escape(event:KeyboardEvent) { if(event.key==='Escape') cancelWire(); }
    function leave(event:PointerEvent) { if(event.pointerType==='mouse') cancelWire(); }
    window.addEventListener('pointermove',move);
    window.addEventListener('keydown',escape);
    window.addEventListener('blur',cancelWire);
    card?.addEventListener('pointerleave',leave);
    return ()=>{
      window.removeEventListener('pointermove',move);
      window.removeEventListener('keydown',escape);
      window.removeEventListener('blur',cancelWire);
      card?.removeEventListener('pointerleave',leave);
    };
  },[active,checked,cardRef]);

  function startWire(left:number,event:React.MouseEvent,detachedTarget:number|null=null) {
    if (pairs[left]) onChange(pairs.map((pair,index)=>index===left?0:pair).join(','));
    const bounds=wireLayer.current?.getBoundingClientRect();
    setActive(left);
    detached.current=detachedTarget;
    setSnapped(null);
    setPointer(bounds && event.detail!==0 ? {x:event.clientX-bounds.left,y:event.clientY-bounds.top} : anchors.left[left] ?? null);
  }
  function chooseTarget(index:number,event:React.MouseEvent) {
    if (active!==null) {
      onChange(pairs.map((pair,left)=>left===active?index+1:pair===index+1?0:pair).join(','));
      cancelWire();
    } else {
      const left=pairs.indexOf(index+1);
      if (left>=0) startWire(left,event,index);
    }
  }

  const wireEnd=snapped!==null?anchors.right[snapped]:pointer;
  return <div className="space-y-2">
    {!checked && <p className="text-sm text-slate-600">Bấm một mục bên trái để nối dây. Bấm mục bên phải để ghép hoặc tháo dây đã nối.</p>}
    <svg ref={wireLayer} viewBox={`0 0 ${anchors.width} ${anchors.height}`} preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full">
      {pairs.map((target,index)=>{
        const start=anchors.left[index],end=anchors.right[target-1];
        return target && start && end ? <line key={index} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#7c3aed" strokeWidth="2.3" strokeLinecap="round"/> : null;
      })}
      {!checked && active!==null && anchors.left[active] && wireEnd && <line x1={anchors.left[active].x} y1={anchors.left[active].y} x2={wireEnd.x} y2={wireEnd.y} stroke="#7c3aed" strokeWidth="2.3" strokeLinecap="round"/>}
    </svg>
    <div className="grid auto-rows-fr grid-cols-[minmax(0,1fr)_clamp(1.75rem,12%,5rem)_minmax(0,1fr)] gap-y-2">
      {quiz.items.map((item,index)=><button key={index} type="button" disabled={checked} aria-pressed={active===index}
        aria-label={pairs[index] ? `${item}, đã ghép với ${quiz.targets[pairs[index]-1]}` : item}
        onClick={event=>startWire(index,event)} style={{gridRow:index+1}}
        className={`col-start-1 flex items-center justify-between gap-2 text-left ${tile} ${active===index?'border-violet-600 bg-violet-100':'border-violet-200 bg-white'}`}>
        <span className="min-w-0"><RichMathText text={item}/></span>
        <span ref={element=>{leftDots.current[index]=element;}} aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full border border-violet-600 ${pairs[index]||active===index?'bg-violet-600':''}`}/>
      </button>)}
      {quiz.targets.map((target,index)=>{
        const connected=pairs.includes(index+1);
        return <button key={index} ref={element=>{rightButtons.current[index]=element;}} type="button"
          disabled={checked || (active===null && !connected)} onClick={event=>chooseTarget(index,event)} style={{gridRow:index+1}}
          className={`col-start-3 flex items-center gap-2 text-left ${tile} ${snapped===index?'border-violet-600 bg-violet-100':'border-violet-200 bg-white'} ${!checked&&active===null&&!connected?'opacity-45 cursor-default':''}`}>
          <span ref={element=>{rightDots.current[index]=element;}} aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full border border-violet-600 ${connected||snapped===index?'bg-violet-600':''}`}/>
          <span className="min-w-0"><RichMathText text={target}/></span>
        </button>;
      })}
    </div>
  </div>;
}

type DragState = {
  item:number; source:number|null; pointerId:number; element:HTMLButtonElement;
  startX:number;startY:number;offsetX:number;offsetY:number;width:number;moved:boolean;
};
type DragPreview = {item:number;x:number;y:number;width:number;target:number|null};

function Ordering({quiz,value,checked,onChange,cardRef}:Props) {
  const order=slotsFromValue(value,quiz.items.length);
  const slotRefs=useRef<(HTMLDivElement|null)[]>([]);
  const drag=useRef<DragState|null>(null);
  const [preview,setPreview]=useState<DragPreview|null>(null);

  function remove(item:number) {
    onChange(order.map(entry=>entry===item?0:entry).join(','));
  }
  function place(item:number,target:number) {
    const next=order.map(entry=>entry===item?0:entry);
    next[target]=item;
    onChange(next.join(','));
  }
  function select(item:number,source:number|null) {
    if (source!==null) remove(item);
    else {
      const empty=order.indexOf(0);
      if (empty>=0) place(item,empty);
    }
  }
  function targetAt(x:number,y:number) {
    const index=slotRefs.current.findIndex(slot=>slot&&contains(slot.getBoundingClientRect(),x,y));
    return index===-1?null:index;
  }
  function endDrag() {
    const current=drag.current;
    drag.current=null;setPreview(null);
    if (current?.element.hasPointerCapture(current.pointerId)) current.element.releasePointerCapture(current.pointerId);
  }
  function begin(event:ReactPointerEvent<HTMLButtonElement>,item:number,source:number|null) {
    if (checked || event.button!==0 || drag.current) return;
    const bounds=event.currentTarget.getBoundingClientRect();
    drag.current={item,source,pointerId:event.pointerId,element:event.currentTarget,startX:event.clientX,startY:event.clientY,
      offsetX:event.clientX-bounds.left,offsetY:event.clientY-bounds.top,width:bounds.width,moved:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event:ReactPointerEvent<HTMLButtonElement>) {
    const current=drag.current;
    if (!current || current.pointerId!==event.pointerId) return;
    if (!current.moved && Math.hypot(event.clientX-current.startX,event.clientY-current.startY)<4) return;
    current.moved=true;
    const bounds=cardRef.current?.getBoundingClientRect();
    if (!bounds || !contains(bounds,event.clientX,event.clientY)) {
      endDrag();
      if (current.source!==null) remove(current.item);
      return;
    }
    setPreview({item:current.item,x:event.clientX-current.offsetX,y:event.clientY-current.offsetY,width:current.width,target:targetAt(event.clientX,event.clientY)});
  }
  function finish(event:ReactPointerEvent<HTMLButtonElement>) {
    const current=drag.current;
    if (!current || current.pointerId!==event.pointerId) return;
    endDrag();
    if (!current.moved) {
      select(current.item,current.source);
      return;
    }
    const target=targetAt(event.clientX,event.clientY);
    if (target!==null) place(current.item,target);
    else if (current.source!==null) remove(current.item);
  }

  function chip(item:number,source:number|null) {
    return <button key={item} type="button" disabled={checked}
      title={checked?undefined:source!==null?'Bấm để bỏ khỏi hàng':'Bấm để thêm vào ô trống đầu tiên'}
      onPointerDown={event=>begin(event,item,source)} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={endDrag} onLostPointerCapture={()=>{if (drag.current) endDrag();}}
      onClick={event=>{if (event.detail===0) select(item,source);}}
      className={`${tile} flex touch-none select-none items-center gap-1 border-violet-200 ${source!==null?'bg-violet-50':'bg-white'} ${preview?.item===item?'opacity-30':''} ${!checked?'cursor-grab active:cursor-grabbing':''}`}>
      {!checked && <GripVertical size={15} className="shrink-0 text-violet-600" aria-hidden="true"/>}
      <span className="min-w-0 text-left"><RichMathText text={quiz.items[item-1]}/></span>
    </button>;
  }
  const unplaced=quiz.items.map((_,index)=>index+1).filter(item=>!order.includes(item));
  const slots=order.map((item,index)=>({item,index}));
  const firstEmpty=order.indexOf(0);
  const hasGap=firstEmpty>=0 && order.slice(firstEmpty+1).some(Boolean);
  const visibleSlots=[...slots.filter(slot=>slot.item),...slots.filter(slot=>!slot.item)];
  return <div className="space-y-3">
    {!checked && <p className="text-sm text-slate-600">Bấm hoặc kéo thẻ vào ô bất kỳ. Thẻ trong ô có thể kéo sang ô khác hoặc đưa xuống dưới.</p>}
    <div aria-label="Thứ tự của bạn" className="flex min-h-12 flex-wrap items-start gap-2">
      {visibleSlots.map(({item,index})=><div key={index} className={item?'w-full min-w-0':''}>
        <div ref={element=>{slotRefs.current[index]=element;}}
          className={`flex min-h-10 min-w-14 w-fit max-w-full items-center gap-1.5 rounded-xl ${preview?.target===index?'ring-2 ring-violet-500 ring-offset-1':''}`}>
          {item ? <>
            {hasGap && <span className="shrink-0 text-xs font-semibold text-violet-600" aria-label={`Vị trí ${index+1}`}>{index+1}.</span>}
            {chip(item,index)}
          </> : <span className="grid h-10 w-14 place-items-center rounded-xl border border-dashed border-violet-400 bg-violet-50 text-xs font-semibold text-violet-600" aria-label={`Vị trí ${index+1}`}>{hasGap?index+1:null}</span>}
        </div>
      </div>)}
    </div>
    {unplaced.length>0 && <div aria-label="Các thẻ còn lại" className="flex flex-col items-start gap-2">
      {unplaced.map(item=>chip(item,null))}
    </div>}
    {preview && !checked && createPortal(<div aria-hidden="true" className={`pointer-events-none fixed z-[100] flex items-center gap-1 border-violet-300 bg-white shadow-lg ${tile}`}
      style={{left:preview.x,top:preview.y,width:preview.width}}>
      <GripVertical size={15} className="shrink-0 text-violet-600"/><span className="min-w-0 text-left"><RichMathText text={quiz.items[preview.item-1]}/></span>
    </div>,document.body)}
  </div>;
}
