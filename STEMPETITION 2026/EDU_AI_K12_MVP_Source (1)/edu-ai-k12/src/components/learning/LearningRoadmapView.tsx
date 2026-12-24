import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Calculator, CheckCircle2, ChevronDown, Circle, Flag, Lock, Plus, Search } from 'lucide-react';
import { KNOWLEDGE_BASE } from '../../data/knowledgeBase';
import type { InternalModelLink, KnowledgeEntry } from '../../types/assistant';
import { RoadmapLesson } from './RoadmapLesson';
import { RoadmapCreateForm } from './RoadmapCreateForm';
import type { PersonalRoadmap, PersonalRoadmapSummary, RoadmapObjective, RoadmapTemplate } from './roadmapTypes';
import { request } from '../../services/account';
import { useRoadmapCreation } from './useRoadmapCreation';

const subjects = ['Toán', 'Vật lý', 'Hóa học', 'Sinh học', 'Tin học', 'Ngữ văn', 'Tiếng Anh', 'Lịch sử', 'Địa lý', 'GDCD'];
const filterStyle = 'rounded-xl border border-indigo-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-violet-500';

export function isRoadmapStepUnlocked(steps:RoadmapObjective[], index:number, completed:readonly number[]) {
  const step=steps[index];
  if (!step) return false;
  const completedIds=new Set(completed.map(item=>steps[item]?.id));
  return step.unlock_after.every(id=>completedIds.has(id));
}

function validCompletions(steps:RoadmapObjective[], completed:number[]) {
  return completed.slice().sort((a,b)=>a-b).reduce<number[]>((valid,item)=>
    isRoadmapStepUnlocked(steps,item,valid)?[...valid,item]:valid,[]);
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

type RoadmapViewProps = {
  accountId: string;
  active: boolean;
  onOpenKnowledge: (lesson: KnowledgeEntry) => void;
  onOpenModel: (model: InternalModelLink) => void;
};

export function LearningRoadmapView(props:RoadmapViewProps) {
  const [template,setTemplate]=useState<RoadmapTemplate|null>(null);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  const [personalList,setPersonalList]=useState<PersonalRoadmapSummary[]>([]);
  const [personal,setPersonal]=useState<PersonalRoadmap|null>(null);
  const [personalError,setPersonalError]=useState('');
  const [opening,setOpening]=useState(false);

  const loadPersonalList=useCallback(async()=>{
    try {
      setPersonalList(await request('roadmap/student'));
      setPersonalError('');
    } catch (cause) {
      setPersonalError(cause instanceof Error?cause.message:'Chưa tải được lộ trình của bạn.');
    }
  },[]);

  const openPersonal=useCallback(async(id:string)=>{
    setOpening(true);
    setPersonalError('');
    try {
      const roadmap:PersonalRoadmap=await request(`roadmap/student/${encodeURIComponent(id)}`);
      setPersonal(roadmap);
      window.scrollTo({top:0,behavior:'instant'});
    } catch (cause) {
      setPersonalError(cause instanceof Error?cause.message:'Chưa mở được lộ trình.');
    } finally { setOpening(false); }
  },[]);

  const onComplete=useCallback((id:string)=>{
    void loadPersonalList();
    void openPersonal(id);
  },[loadPersonalList,openPersonal]);
  const creation=useRoadmapCreation(props.active,onComplete);

  useEffect(()=>{
    if (props.active) void loadPersonalList();
  },[props.active,props.accountId,loadPersonalList]);

  useEffect(()=>{
    if (!props.active || template) return;
    let cancelled=false;
    setError('');
    void request('roadmap/templates/pythagore').then((data:RoadmapTemplate)=>{
      if (data.schema_version!==1 || !Array.isArray(data.knowledge_instruction?.objectives) || !data.knowledge_instruction.objectives.length) {
        throw new Error('Mẫu lộ trình chưa hợp lệ.');
      }
      if (!cancelled) setTemplate(data);
    }).catch(cause=>{
      if (!cancelled) setError(cause instanceof Error?cause.message:'Không tải được lộ trình.');
    });
    return ()=>{cancelled=true;};
  },[props.active,template,retry,props.accountId]);
  if (personal) {
    const viewTemplate:RoadmapTemplate={...personal,version:1,default_adaptive_instruction:{learning_preferences:[],knowledge_to_improve:[],knowledge_to_advance:[]}};
    return <RoadmapTemplateView key={`${props.accountId}:${personal.id}`} {...props}
      template={viewTemplate} personal={personal} onBack={()=>{setPersonal(null);void loadPersonalList();}}/>;
  }
  if (template) return <RoadmapTemplateView key={`${props.accountId}:${template.id}:${template.version}`} {...props}
    template={template} personalList={personalList} personalError={personalError} opening={opening}
    onOpenPersonal={openPersonal} creation={creation} onRetryList={()=>void loadPersonalList()}/>;
  return <section className="rounded-2xl border border-indigo-100 bg-white p-6 text-center text-sm text-slate-600">
    {error ? <><p role="alert">{error}</p><button type="button" onClick={()=>setRetry(value=>value+1)} className="mt-3 rounded-lg bg-violet-600 px-4 py-2 font-bold text-white">Thử lại</button></> : <p role="status">Đang tải lộ trình học tập...</p>}
  </section>;
}

type RoadmapTemplateViewProps = RoadmapViewProps & {
  template:RoadmapTemplate;
  personal?:PersonalRoadmap;
  personalList?:PersonalRoadmapSummary[];
  personalError?:string;
  opening?:boolean;
  onOpenPersonal?:(id:string)=>void;
  onRetryList?:()=>void;
  onBack?:()=>void;
  creation?:ReturnType<typeof useRoadmapCreation>;
};

export function RoadmapTemplateView({
  accountId, active, onOpenKnowledge, onOpenModel, template, personal, personalList=[], personalError,
  opening, onOpenPersonal, onRetryList, onBack, creation,
}:RoadmapTemplateViewProps) {
  const roadmap={...template,steps:template.knowledge_instruction.objectives};
  const storageKey = `edumind.roadmap.${accountId}.${template.id}`;
  const isUnlocked=(index:number,completed:readonly number[])=>isRoadmapStepUnlocked(roadmap.steps,index,completed);
  function lockMessage(index:number) {
    const step=roadmap.steps[index];
    if (step?.kind==='review') return `Hoàn thành ${step.unlock_after.length} mục tiêu đầu để mở khóa`;
    if (step?.kind==='assessment') return `Hoàn thành mục tiêu ${index} để mở khóa`;
    return 'Hoàn thành các mục tiêu tiên quyết để mở khóa';
  }
  const [completed, setCompleted] = useState<number[]>(() => {
    if (personal) return roadmap.steps.flatMap((step,index)=>personal.completed_objective_ids.includes(step.id)?[index]:[]);
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(value)) {
        const steps = [...new Set(value.filter(item => Number.isInteger(item) && item >= 0 && item < roadmap.steps.length))];
        return validCompletions(roadmap.steps,steps);
      }
    } catch { /* Browser storage may be unavailable. */ }
    return [];
  });
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');
  const [status, setStatus] = useState('all');
  const [showDetail, setShowDetail] = useState(Boolean(personal));
  const [savingProgress, setSavingProgress] = useState(false);
  const [progressError, setProgressError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const [visitedLessons, setVisitedLessons] = useState<number[]>([]);
  const total = roadmap.steps.length;
  const progress = completed.length;
  const visible = (subject === 'all' || subject === roadmap.subject) &&
    (status === 'all' || status === (progress === 0 ? 'new' : progress === total ? 'done' : 'active')) &&
    normalize(roadmap.title + ' ' + roadmap.goal).includes(normalize(query.trim()));
  const visiblePersonal=personalList.filter(item=>{
    const done=item.completed_objective_ids.length;
    return (subject==='all'||subject===item.subject) &&
      (status==='all'||status===(done===0?'new':done===item.objective_count?'done':'active')) &&
      normalize(item.title+' '+item.goal).includes(normalize(query.trim()));
  });
  const relatedLessons = template.knowledge_instruction.source_topic_ids.flatMap(id => {
    const lesson = KNOWLEDGE_BASE.find(item => item.id === id);
    return lesson ? [lesson] : [];
  });

  async function setStepComplete(index:number, done:boolean) {
    if (savingProgress) return;
    if (done && !isUnlocked(index,completed)) return;
    const changed = done ? [...new Set([...completed,index])] : completed.filter(item=>item!==index);
    // Recheck in objective order so dependent completions cannot survive a rollback.
    const next = validCompletions(roadmap.steps,changed);
    if (personal) {
      setSavingProgress(true);
      setProgressError('');
      try {
        await request(`roadmap/student/${encodeURIComponent(personal.id)}/progress`,{
          completed_objective_ids:next.map(item=>roadmap.steps[item].id),
        });
      } catch (cause) {
        setProgressError(cause instanceof Error?cause.message:'Chưa lưu được tiến độ.');
        return;
      } finally { setSavingProgress(false); }
    }
    setCompleted(next);
    if (personal) return;
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep progress in this session. */ }
  }
  function openStep(index:number | null) {
    if (index !== null && !isUnlocked(index,completed)) return;
    if (index !== null) setVisitedLessons(previous => previous.includes(index) ? previous : [...previous,index]);
    setSelectedStep(index);
    window.scrollTo({top: 0, behavior:'instant'});
  }
  function objectiveFooter(index:number) {
    const done = completed.includes(index);
    const nextUnlocked = isUnlocked(index+1,completed);
    const navStyle = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-40';
    return <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-100 pt-4">
      <button type="button" disabled={!done||savingProgress} onClick={()=>void setStepComplete(index,false)}
        className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-bold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40">Chưa học xong</button>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <button type="button" disabled={index===0} onClick={()=>openStep(index-1)} className={navStyle}><ArrowLeft size={16}/> Mục tiêu trước</button>
        <button type="button" disabled={!nextUnlocked} onClick={()=>openStep(index+1)} className={navStyle} title={!nextUnlocked&&index<total-1?lockMessage(index+1):undefined}>Mục tiêu sau <ArrowRight size={16}/></button>
        <button type="button" disabled={savingProgress} onClick={()=>done ? openStep(null) : void setStepComplete(index,true)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40">
          <CheckCircle2 size={18}/>{done?'Đã hoàn thành - Quay lại':'Xác nhận hoàn thành'}
        </button>
      </div>
    </footer>;
  }

  const progressBar = <div>
    <div className="mb-2 flex items-center justify-between text-sm"><span>Tiến độ</span><strong>{progress}/{total}</strong></div>
    <div role="progressbar" aria-label={`Tiến độ ${roadmap.title}`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={progress}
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
        <div><h1 className="text-lg font-extrabold">Lộ trình học tập</h1><p className="text-xs font-medium text-amber-800">{personal ? 1 : Number(visible)+visiblePersonal.length} lộ trình</p></div>
      </div>
      {!showDetail && !showCreate && <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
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
    {personalError && <p role="alert" className="rounded-xl border border-red-200 bg-white p-3 text-sm text-red-700">
      {personalError} <button type="button" onClick={onRetryList} className="ml-2 underline">Thử lại danh sách</button></p>}
    {progressError && <p role="alert" className="text-sm text-red-700">{progressError}</p>}
    {opening && <p role="status" className="text-sm text-violet-700">Đang mở lộ trình…</p>}
    {creation && !showDetail && !showCreate && <button type="button" onClick={()=>{setShowCreate(true);window.scrollTo({top:0,behavior:'instant'});}}
      className="flex min-h-[5.25rem] w-full items-center justify-center gap-2.5 rounded-2xl border border-amber-300 bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-400 px-5 py-5 text-lg font-extrabold text-amber-950 shadow-sm transition hover:brightness-105 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600">
      <Plus size={24} strokeWidth={2.5}/> {creation.hasJob?'Xem tiến trình tạo lộ trình':'Tạo lộ trình học tập'}
    </button>}
    {showCreate && creation && <RoadmapCreateForm key={accountId} accountId={accountId} subjects={subjects} creation={creation} onBack={()=>setShowCreate(false)}/>}
    {visitedLessons.map(index=><section key={index} hidden={!showDetail || selectedStep!==index} className="space-y-5 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
      {objectiveHeader(index)}
      <RoadmapLesson accountId={accountId} template={template} objective={roadmap.steps[index]} personal={Boolean(personal)} onOpenModel={onOpenModel} active={active && showDetail && selectedStep===index}/>
      {objectiveFooter(index)}
    </section>)}
    {showDetail && selectedStep===null ? <section className="space-y-5 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
      {backWithProgress(onBack??(()=>setShowDetail(false)))}
      <div><h2 className="text-2xl font-extrabold">{roadmap.title}</h2><p className="mt-2 max-w-xl text-slate-600">{roadmap.goal}</p></div>
      <div className="flex flex-wrap gap-2">
        <RelatedLessonsMenu lessons={relatedLessons} onOpenKnowledge={onOpenKnowledge}/>
        {template.knowledge_instruction.related_models.map(model=><button key={model.id} type="button" onClick={()=>onOpenModel(model)} className="rounded-xl border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-bold text-violet-800">Mở {model.label}</button>)}
      </div>
      <ol className="space-y-2">
        {roadmap.steps.map((step,index) => {
          const done = completed.includes(index);
          const locked = !isUnlocked(index,completed);
          return <li key={step.title}>
            <button type="button" disabled={locked} title={locked?lockMessage(index):undefined} onClick={()=>openStep(index)} className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${locked?'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500':done ? 'border-emerald-200 bg-emerald-50' : 'border-indigo-100 hover:bg-violet-50'}`}>
              {locked ? <Lock className="mt-0.5 shrink-0 text-slate-400" size={20}/> : done ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={20}/> : <Circle className="mt-0.5 shrink-0 text-slate-400" size={20}/>}
              <span className="flex-1"><strong className="block">{index+1}. {step.title}</strong><span className="mt-1 block text-sm font-normal text-slate-600">{step.detail}</span></span>
              {locked && <span className="mt-1 max-w-[10rem] text-right text-xs font-medium text-slate-500">{lockMessage(index)}</span>}
            </button>
          </li>;
        })}
      </ol>
    </section> : !showDetail && !showCreate ? <section className="min-h-[18rem] rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
      {visible || visiblePersonal.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {visible && <button type="button" onClick={() => setShowDetail(true)} className="flex min-h-[15rem] flex-col gap-3 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50/70 p-4 text-left transition hover:border-violet-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-violet-600">
          <span className="inline-flex w-fit items-center gap-2 rounded-xl bg-violet-100 px-3 py-1.5 text-sm font-bold text-violet-800"><Calculator size={17}/> {roadmap.subject}</span>
          <h2 className="text-lg font-extrabold">{roadmap.title}</h2>
          <div className="flex-1"><p className="text-sm font-semibold text-slate-700">Mục tiêu trọng tâm</p><p className="mt-1 text-sm leading-relaxed text-slate-600">{roadmap.goal}</p></div>
          <div className="border-t border-violet-200 pt-3">{progressBar}</div>
        </button>}
        {visiblePersonal.map(item=><button key={item.id} type="button" disabled={opening} onClick={()=>onOpenPersonal?.(item.id)}
          className="flex min-h-[15rem] flex-col gap-3 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50/70 p-4 text-left transition hover:border-violet-400 hover:shadow-md disabled:opacity-60">
          <span className="w-fit rounded-xl bg-violet-100 px-3 py-1.5 text-sm font-bold text-violet-800">{item.subject}</span>
          <h2 className="text-lg font-extrabold">{item.title}</h2>
          <p className="flex-1 text-sm leading-relaxed text-slate-600">{item.goal}</p>
          <div className="w-full border-t border-violet-200 pt-3 text-sm">Tiến độ
            <strong className="float-right">{item.completed_objective_ids.length}/{item.objective_count}</strong>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-violet-200">
              <div className="h-full rounded-full bg-violet-600" style={{width:`${item.completed_objective_ids.length/item.objective_count*100}%`}}/>
            </div>
          </div>
        </button>)}
      </div> : <p className="py-12 text-center text-slate-500">Không tìm thấy lộ trình phù hợp.</p>}
    </section> : null}
  </div>;
}
