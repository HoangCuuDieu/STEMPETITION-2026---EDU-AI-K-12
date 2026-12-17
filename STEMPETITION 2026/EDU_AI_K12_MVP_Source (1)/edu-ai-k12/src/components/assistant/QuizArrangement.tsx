import { useId, useState } from 'react';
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

type Props = { quiz: Arrangement; value: string; checked: boolean; onChange: (value: string) => void };

export function QuizArrangement(props: Props) {
  return props.quiz.type === 'matching'
    ? <Matching {...props} quiz={props.quiz} />
    : <Ordering {...props} quiz={props.quiz} />;
}

const tile = 'min-w-0 break-words rounded-xl border px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-violet-600';

function Matching({ quiz, value, checked, onChange }: Props & { quiz: Extract<Arrangement, { type: 'matching' }> }) {
  const [active, setActive] = useState<number | null>(null);
  const pairs = value ? value.split(',').map(Number) : quiz.items.map(() => 0);
  function pair(target: number) {
    if (active === null) return;
    onChange(pairs.map((existing, i) => i === active ? target : existing === target ? 0 : existing).join(','));
    setActive(null);
  }

  return <div className="space-y-2">
    {!checked && <p className="text-sm text-slate-600">Chọn một mục ở cột trái, rồi chọn mục tương ứng ở cột phải.</p>}
    <div className="grid auto-rows-fr grid-cols-[minmax(0,1fr)_clamp(1.75rem,12%,5rem)_minmax(0,1fr)] gap-y-2">
      <div aria-hidden="true" className="pointer-events-none relative col-start-2 row-start-1" style={{ gridRowEnd: quiz.items.length + 1 }}>
        {pairs.map((target, i) => {
          if (!target) return null;
          const row = 100 / quiz.items.length;
          const padding = (quiz.items.length - 1) * 0.5 / quiz.items.length;
          const left = `calc(${(i + 0.5) * row}% + ${(i - (quiz.items.length - 1) / 2) * (0.5 - padding)}rem)`;
          const right = `calc(${(target - 0.5) * row}% + ${(target - 1 - (quiz.items.length - 1) / 2) * (0.5 - padding)}rem)`;
          return <div key={i} className="absolute inset-0 bg-violet-600"
            style={{ clipPath: `polygon(0 calc(${left} - 1px), 100% calc(${right} - 1px), 100% calc(${right} + 1px), 0 calc(${left} + 1px))` }} />;
        })}
      </div>
      {quiz.items.map((item, i) => <button key={i} type="button" disabled={checked}
        aria-pressed={active === i}
        aria-label={pairs[i] ? `${item}, đã ghép với ${quiz.targets[pairs[i] - 1]}` : item}
        onClick={() => setActive(active === i ? null : i)}
        style={{ gridRow: i + 1 }}
        className={`col-start-1 flex items-center justify-between gap-2 text-left ${tile} ${active === i ? 'border-violet-600 bg-violet-100' : 'border-violet-200 bg-white'}`}>
        <span className="min-w-0"><RichMathText text={item} /></span>
        <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full border border-violet-600 ${pairs[i] ? 'bg-violet-600' : ''}`} />
      </button>)}
      {quiz.targets.map((target, i) => <button key={i} type="button" disabled={checked || active === null}
        onClick={() => pair(i + 1)} style={{ gridRow: i + 1 }}
        className={`col-start-3 flex items-center gap-2 border-violet-200 bg-white text-left ${tile}`}>
        <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full border border-violet-600 ${pairs.includes(i + 1) ? 'bg-violet-600' : ''}`} />
        <span className="min-w-0"><RichMathText text={target} /></span>
      </button>)}
    </div>
    {!checked && pairs.some(Boolean) && <button type="button" onClick={() => { onChange(''); setActive(null); }}
      className="text-sm font-semibold text-violet-700">Xóa các cặp</button>}
  </div>;
}

function Ordering({ quiz, value, checked, onChange }: Props) {
  const dragType = 'application/x-edumind-order-' + useId().toLowerCase();
  const order = value ? value.split(',').map(Number) : [];
  function place(item: number, position: number) {
    const next = order.filter(entry => entry !== item);
    next.splice(position, 0, item);
    onChange(next.join(','));
  }
  function chip(item: number, placed: boolean) {
    return <button key={item} type="button" disabled={checked} draggable={!checked}
      title={checked ? undefined : placed ? 'Bấm để bỏ khỏi hàng' : 'Bấm để thêm vào hàng'}
      onDragStart={event => { event.dataTransfer.setData(dragType, String(item)); }}
      onClick={() => placed ? onChange(order.filter(entry => entry !== item).join(',')) : place(item, order.length)}
      className={`${tile} flex items-center gap-1 border-violet-200 ${placed ? 'bg-violet-50' : 'bg-white'}`}>
      {!checked && <GripVertical size={15} className="shrink-0 text-violet-600" aria-hidden="true" />}
      <RichMathText text={quiz.items[item - 1]} />
    </button>;
  }
  return <div className="space-y-3">
    {!checked && <p className="text-sm text-slate-600">Chạm hoặc kéo thẻ vào hàng. Chạm lại để đưa thẻ xuống.</p>}
    <div aria-label="Thứ tự của bạn" className="flex min-h-12 flex-wrap gap-2">
      {quiz.items.map((_, index) => <div key={index}
        onDragOver={event => { if (!checked && event.dataTransfer.types.includes(dragType)) event.preventDefault(); }}
        onDrop={event => {
          event.preventDefault();
          const item = Number(event.dataTransfer.getData(dragType));
          if (!checked && Number.isInteger(item) && item >= 1 && item <= quiz.items.length) place(item, index);
        }}>
        {order[index] ? chip(order[index], true) :
          <span className="block h-10 w-14 rounded-xl border border-dashed border-violet-400 bg-violet-50" aria-label={`Vị trí ${index + 1}`} />}
      </div>)}
    </div>
    {order.length < quiz.items.length && <div aria-label="Các thẻ còn lại" className="flex flex-wrap gap-2">
      {quiz.items.map((_, index) => index + 1).filter(item => !order.includes(item)).map(item => chip(item, false))}
    </div>}
  </div>;
}
