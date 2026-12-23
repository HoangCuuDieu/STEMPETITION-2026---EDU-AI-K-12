import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Calculator, CheckCircle2, ChevronDown, Circle, Flag, Lock, Search } from 'lucide-react';
import { KNOWLEDGE_BASE } from '../../data/knowledgeBase';
import type { InternalModelLink, KnowledgeEntry } from '../../types/assistant';
import { PythagoreLesson } from './PythagoreIntroLesson';

const roadmap = {
  title: 'Định lí Pythagore',
  subject: 'Toán',
  goal: 'Hiểu định lí Pythagore và vận dụng để giải các bài toán hình học, thực tế.',
  relatedLessonIds: ['kb-math-02'],
  steps: [
    {title: 'Nhận biết tam giác vuông', detail: 'Xác định góc vuông và nhận biết tam giác vuông trong các hình vẽ khác nhau.'},
    {title: 'Xác định cạnh huyền, cạnh kề và cạnh đối', detail: 'Nhận biết cạnh huyền là cạnh dài nhất, rồi phân biệt cạnh kề và cạnh đối theo góc nhọn được chọn.'},
    {title: 'Hiểu định lí Pythagore', detail: 'Phát biểu định lí và viết hệ thức a² + b² = c² khi c là cạnh huyền.'},
    {title: 'Khám phá qua hình minh họa', detail: 'So sánh diện tích các hình vuông dựng trên ba cạnh của một tam giác vuông.'},
    {title: 'Tính độ dài cạnh huyền', detail: 'Từ hai cạnh góc vuông, tính tổng bình phương rồi lấy căn bậc hai.'},
    {title: 'Tính độ dài cạnh góc vuông', detail: 'Từ cạnh huyền và cạnh góc vuông đã biết, tính hiệu hai bình phương để tìm cạnh còn lại.'},
    {title: 'Nhận biết bộ ba Pythagore', detail: 'Kiểm tra những bộ số như 3, 4, 5 và 5, 12, 13 thỏa mãn hệ thức.'},
    {title: 'Vận dụng định lí Pythagore đảo', detail: 'Dùng độ dài ba cạnh của tam giác để kiểm tra xem tam giác có vuông hay không.'},
    {title: 'Luyện tập bài toán hình học', detail: 'Tìm đường chéo hình chữ nhật, đường cao tam giác cân và các đoạn thẳng chưa biết.'},
    {title: 'Giải bài toán thực tế', detail: 'Mô hình hóa bài toán chiếc thang, khoảng cách hoặc đường chéo thành tam giác vuông.'},
    {title: 'Ôn tập kiến thức còn chưa hiểu', detail: 'Xem lại từng dạng đã học và làm thêm bài ở các bước còn vướng mắc.'},
    {title: 'Kiểm tra tổng hợp', detail: 'Tự giải các bài kết hợp nhận biết, tính độ dài, định lí đảo và vận dụng thực tế.'},
  ],
};

const subjects = ['Toán', 'Vật lý', 'Hóa học', 'Sinh học', 'Tin học', 'Ngữ văn', 'Tiếng Anh', 'Lịch sử', 'Địa lý', 'GDCD'];
const lessonObjectives = ['intro','sides','theorem','squares','hypotenuse','leg','triples','converse','geometry','real-world','review','assessment'] as const;
const reviewStepIndex = 10;
const filterStyle = 'rounded-xl border border-indigo-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-violet-500';

export function isPythagoreStepUnlocked(index:number, completed:readonly number[]) {
  return index>=0 && index<roadmap.steps.length &&
    (index<reviewStepIndex || roadmap.steps.slice(0,index).every((_,previous)=>completed.includes(previous)));
}

function lockMessage(index:number) {
  return index===reviewStepIndex ? 'Hoàn thành 10 mục tiêu đầu để mở khóa' : 'Hoàn thành mục tiêu 11 để mở khóa';
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
}

function RelatedLessonsMenu({lessons,onOpenKnowledge}: {
  lessons: KnowledgeEntry[];
  onOpenKnowledge: (lesson: KnowledgeEntry) => void;
}) {
  const [open,setOpen] = useState(false);
  const primaryRef = useRef<HTMLButtonElement>(null);
  if (!lessons.length) return null;

  function openLesson(lesson:KnowledgeEntry) {
    setOpen(false);
    onOpenKnowledge(lesson);
  }

  return <div className="relative"
    onPointerEnter={event=>{if (event.pointerType==='mouse') setOpen(true);}}
    onPointerLeave={event=>{if (event.pointerType==='mouse') setOpen(false);}}
    onBlur={event=>{if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);}}
    onKeyDown={event=>{
      if (event.key==='Escape') {
        setOpen(false);
        primaryRef.current?.focus();
      }
    }}>
    <div className="inline-flex overflow-hidden rounded-xl border border-teal-200 bg-teal-50 text-sm font-bold text-teal-800">
      <button ref={primaryRef} type="button" onClick={()=>openLesson(lessons[0])}
        onKeyDown={event=>{if (event.key==='ArrowDown') {event.preventDefault();setOpen(true);}}}
        className="px-4 py-2 hover:bg-teal-100">Mở chuyên đề</button>
      <button type="button" aria-label="Danh sách chuyên đề liên quan" aria-expanded={open} onClick={()=>setOpen(value=>!value)}
        className="flex items-center border-l border-teal-200 px-2 hover:bg-teal-100">
        <ChevronDown size={15} className={`transition-transform ${open?'rotate-180':''}`}/>
      </button>
    </div>
    <div className={`absolute left-0 top-full z-30 w-max max-w-[calc(100vw-4rem)] origin-top pt-1 transition-all duration-150 ${open?'visible translate-y-0 scale-y-100 opacity-100':'invisible -translate-y-1 scale-y-95 opacity-0 pointer-events-none'}`}>
      <div className="overflow-hidden rounded-xl border border-teal-100 bg-white p-1 shadow-lg">
        {lessons.map(lesson=><button type="button" key={lesson.id} onClick={()=>openLesson(lesson)}
          className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-teal-50 hover:text-teal-800 focus-visible:bg-teal-50">
          {lesson.title}
        </button>)}
      </div>
    </div>
  </div>;
}

export function LearningRoadmapView({accountId, active, onOpenKnowledge, onOpenModel}: {
  accountId: string;
  active: boolean;
  onOpenKnowledge: (lesson: KnowledgeEntry) => void;
  onOpenModel: (model: InternalModelLink) => void;
}) {
  const storageKey = `edumind.roadmap.${accountId}.pythagore`;
  const [completed, setCompleted] = useState<number[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(value)) {
        const steps = [...new Set(value.filter(item => Number.isInteger(item) && item >= 0 && item < lessonObjectives.length))];
        return steps.filter(index=>isPythagoreStepUnlocked(index,steps));
      }
    } catch { /* Browser storage may be unavailable. */ }
    return [];
  });
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');
  const [status, setStatus] = useState('all');
  const [showDetail, setShowDetail] = useState(false);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [visitedLessons, setVisitedLessons] = useState<number[]>([]);
  const total = roadmap.steps.length;
  const progress = completed.length;
  const visible = (subject === 'all' || subject === roadmap.subject) &&
    (status === 'all' || status === (progress === 0 ? 'new' : progress === total ? 'done' : 'active')) &&
    normalize(roadmap.title + ' ' + roadmap.goal).includes(normalize(query.trim()));
  const relatedLessons = roadmap.relatedLessonIds.flatMap(id => {
    const lesson = KNOWLEDGE_BASE.find(item => item.id === id);
    return lesson ? [lesson] : [];
  });

  function setStepComplete(index:number, done:boolean) {
    if (done && (index>=lessonObjectives.length || !isPythagoreStepUnlocked(index,completed))) return;
    const changed = done ? [...new Set([...completed,index])] : completed.filter(item=>item!==index);
    const next = changed.filter(item=>isPythagoreStepUnlocked(item,changed));
    setCompleted(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep progress in this session. */ }
  }
  function openStep(index:number | null) {
    if (index !== null && !isPythagoreStepUnlocked(index,completed)) return;
    if (index !== null && index < lessonObjectives.length) setVisitedLessons(previous => previous.includes(index) ? previous : [...previous,index]);
    setSelectedStep(index);
    window.scrollTo({top: 0, behavior:'instant'});
  }
  function objectiveFooter(index:number) {
    const done = completed.includes(index);
    const nextUnlocked = isPythagoreStepUnlocked(index+1,completed);
    const ready = index<lessonObjectives.length;
    const navStyle = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-40';
    return <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-100 pt-4">
      <button type="button" disabled={!done} onClick={()=>setStepComplete(index,false)}
        className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-bold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40">Chưa học xong</button>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <button type="button" disabled={index===0} onClick={()=>openStep(index-1)} className={navStyle}><ArrowLeft size={16}/> Mục tiêu trước</button>
        <button type="button" disabled={!nextUnlocked} onClick={()=>openStep(index+1)} className={navStyle} title={!nextUnlocked&&index<total-1?lockMessage(index+1):undefined}>Mục tiêu sau <ArrowRight size={16}/></button>
        <button type="button" disabled={!ready} onClick={()=>done ? openStep(null) : setStepComplete(index,true)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40">
          <CheckCircle2 size={18}/>{done?'Đã hoàn thành - Quay lại':'Xác nhận hoàn thành'}
        </button>
      </div>
    </footer>;
  }

  const progressBar = <div>
    <div className="mb-2 flex items-center justify-between text-sm"><span>Tiến độ</span><strong>{progress}/{total}</strong></div>
    <div role="progressbar" aria-label="Tiến độ Định lí Pythagore" aria-valuemin={0} aria-valuemax={total} aria-valuenow={progress}
      className="h-2.5 overflow-hidden rounded-full bg-violet-200">
      <div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all" style={{width:`${progress / total * 100}%`}}/>
    </div>
  </div>;

  function backWithProgress(onBack:()=>void) {
    return <div className="flex items-center justify-between gap-4">
      <button type="button" onClick={onBack} className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-violet-700 hover:underline"><ArrowLeft size={17}/> Quay lại</button>
      <div className="w-36 max-w-full sm:w-56">{progressBar}</div>
    </div>;
  }

  function objectiveHeader(index:number) {
    const done = completed.includes(index);
    return <>
      {backWithProgress(()=>openStep(null))}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-800">Mục tiêu {index+1}/{total}</span>
          <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${done ? 'bg-emerald-100 text-emerald-800' : 'bg-yellow-100 text-amber-800'}`}>{done?'Đã hoàn thành':'Chưa hoàn thành'}</span>
        </div>
        <h2 className="mt-2 text-2xl font-extrabold">{roadmap.steps[index].title}</h2>
        {index > 0 && <p className="mt-2 text-slate-600">{roadmap.steps[index].detail}</p>}
      </div>
    </>;
  }

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-white/85 p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-yellow-300 via-yellow-400 to-amber-500 text-white shadow-sm"><Flag size={24}/></span>
        <div><h1 className="text-lg font-extrabold">Lộ trình học tập</h1><p className="text-xs font-medium text-amber-800">{visible ? 1 : 0} lộ trình</p></div>
      </div>
      {!showDetail && <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
        <label className="relative min-w-[12rem] flex-1 lg:w-56 lg:flex-none">
          <Search size={16} className="pointer-events-none absolute left-3 top-3 text-amber-600"/>
          <input aria-label="Tìm lộ trình" placeholder="Tìm lộ trình..." value={query} onChange={event => setQuery(event.target.value)} className={filterStyle + ' w-full pl-9'}/>
        </label>
        <select aria-label="Môn học" value={subject} onChange={event => setSubject(event.target.value)} className={filterStyle}>
          <option value="all">Tất cả môn</option>{subjects.map(item => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="Trạng thái" value={status} onChange={event => setStatus(event.target.value)} className={filterStyle}>
          <option value="all">Tất cả trạng thái</option><option value="new">Chưa bắt đầu</option><option value="active">Đang học</option><option value="done">Hoàn thành</option>
        </select>
      </div>}
    </header>
    {visitedLessons.map(index=><section key={index} hidden={!showDetail || selectedStep!==index} className="space-y-5 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
      {objectiveHeader(index)}
      <PythagoreLesson accountId={accountId} objective={lessonObjectives[index]} active={active && showDetail && selectedStep===index}/>
      {objectiveFooter(index)}
    </section>)}
    {showDetail && selectedStep!==null && selectedStep>=lessonObjectives.length && <section className="space-y-5 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
      {objectiveHeader(selectedStep)}
      <div className="rounded-xl border border-indigo-100 bg-slate-50 p-4 text-sm text-slate-600">Nội dung chi tiết của mục tiêu này đang được chuẩn bị.</div>
      {objectiveFooter(selectedStep)}
    </section>}
    {showDetail && selectedStep===null ? <section className="space-y-5 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
      {backWithProgress(()=>setShowDetail(false))}
      <div><h2 className="text-2xl font-extrabold">{roadmap.title}</h2><p className="mt-2 max-w-xl text-slate-600">{roadmap.goal}</p></div>
      <div className="flex flex-wrap gap-2">
        <RelatedLessonsMenu lessons={relatedLessons} onOpenKnowledge={onOpenKnowledge}/>
        <button type="button" onClick={() => onOpenModel({domain:'math',id:'math-plane',label:'Toán học 2D'})} className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-bold text-violet-800">Mở Toán học 2D</button>
      </div>
      <ol className="space-y-2">
        {roadmap.steps.map((step,index) => {
          const done = completed.includes(index);
          const locked = !isPythagoreStepUnlocked(index,completed);
          return <li key={step.title}>
            <button type="button" disabled={locked} title={locked?lockMessage(index):undefined} onClick={()=>openStep(index)} className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${locked?'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500':done ? 'border-emerald-200 bg-emerald-50' : 'border-indigo-100 hover:bg-violet-50'}`}>
              {locked ? <Lock className="mt-0.5 shrink-0 text-slate-400" size={20}/> : done ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={20}/> : <Circle className="mt-0.5 shrink-0 text-slate-400" size={20}/>}
              <span className="flex-1"><strong className="block">{index+1}. {step.title}</strong><span className="mt-1 block text-sm font-normal text-slate-600">{step.detail}</span></span>
              {locked ? <span className="mt-1 max-w-[10rem] text-right text-xs font-medium text-slate-500">{lockMessage(index)}</span> : index >= lessonObjectives.length && !done && <span className="mt-1 text-xs text-slate-400">Đang chuẩn bị</span>}
            </button>
          </li>;
        })}
      </ol>
    </section> : !showDetail ? <section className="min-h-[18rem] rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
      {visible ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button type="button" onClick={() => setShowDetail(true)} className="flex min-h-[15rem] flex-col gap-3 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50/70 p-4 text-left transition hover:border-violet-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-violet-600">
          <span className="inline-flex w-fit items-center gap-2 rounded-xl bg-violet-100 px-3 py-1.5 text-sm font-bold text-violet-800"><Calculator size={17}/> Toán</span>
          <h2 className="text-lg font-extrabold">{roadmap.title}</h2>
          <div className="flex-1"><p className="text-sm font-semibold text-slate-700">Mục tiêu trọng tâm</p><p className="mt-1 text-sm leading-relaxed text-slate-600">{roadmap.goal}</p></div>
          <div className="border-t border-violet-200 pt-3">{progressBar}</div>
        </button>
      </div> : <p className="py-12 text-center text-slate-500">Không tìm thấy lộ trình phù hợp.</p>}
    </section> : null}
  </div>;
}
