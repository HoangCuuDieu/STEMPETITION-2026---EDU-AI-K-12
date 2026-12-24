import { useEffect, useRef, useState } from 'react';
import { ClipboardCheck, Sparkles, Send } from 'lucide-react';
import { QuizReply, quizReference, readReply } from '../assistant/QuizReply';
import { RichMathText } from '../common/RichMathText';
import { GeminiGrading } from '../grading/GeminiGrading';
import { request } from '../../services/account';
import { RoadmapContent } from './RoadmapContent';
import type { InternalModelLink } from '../../types/assistant';
import type { RoadmapObjective, RoadmapTemplate } from './roadmapTypes';

const panel = 'rounded-2xl border border-indigo-200 bg-white p-4 sm:p-5';
const quizBlock = (exercise: object) => '```quiz\n' + JSON.stringify(exercise).replaceAll('```', '\\u0060\\u0060\\u0060') + '\n```';
type TutorTurn = {id:string; role:'user'|'assistant'; content:string; objective_id?:string};

export function RoadmapLesson({accountId, active, template, objective, personal=false, onOpenModel}: {
  accountId:string; active:boolean; template:RoadmapTemplate; objective:RoadmapObjective; personal?:boolean;
  onOpenModel?:(model:InternalModelLink)=>void;
}) {
  const exercises = objective.exercises;
  const fixedQuizBlock = ({illustration, ...quiz}: RoadmapObjective["exercises"][number]) => quizBlock(quiz);
  const storageKey = `edumind.roadmap.${accountId}.${template.id}.${objective.legacy_key ?? objective.id}`;
  const [turns,setTurns] = useState<TutorTurn[]>(() => {
    if (personal) return [];
    try { const stored = JSON.parse(localStorage.getItem(storageKey + '.tutor') ?? '[]'); return Array.isArray(stored) ? stored : []; } catch { return []; }
  });
  const [input,setInput] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [gradingOpen,setGradingOpen] = useState(false);
  const [followUp,setFollowUp] = useState('');
  const [newPracticeTurn,setNewPracticeTurn] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const newPracticeRef = useRef<HTMLDivElement>(null);
  const [submitted,setSubmitted] = useState<Record<number,string>>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey + '.practice') ?? '{}'); } catch { return {}; }
  });
  useEffect(() => {
    if (!personal || !active || busy) return;
    let cancelled=false;
    void request(`roadmap/student/${encodeURIComponent(template.id)}/messages`).then((messages:TutorTurn[])=>{
      if (!cancelled) setTurns(messages);
    }).catch(cause=>{
      if (!cancelled) setError(cause instanceof Error?cause.message:'Chưa tải được hội thoại.');
    });
    return ()=>{cancelled=true;};
  },[personal,active,busy,template.id]);
  useEffect(() => {
    if (active) chatRef.current?.scrollTo({top:chatRef.current.scrollHeight,behavior:'smooth'});
  },[turns,busy,active]);
  useEffect(() => {
    if (!active || !newPracticeTurn || !newPracticeRef.current) return;
    newPracticeRef.current.scrollIntoView({block:'start',behavior:'smooth'});
    setNewPracticeTurn('');
  },[newPracticeTurn,active]);

  let nextQuizNumber = exercises.length + 1;
  const additionalExercises = turns.flatMap(turn => {
    if (turn.role !== 'assistant' || (personal && turn.objective_id!==objective.id)) return [];
    return readReply(turn.content).cards.map((card,index) => ({
      card, turnId:turn.id, index, number:nextQuizNumber++,
      key:storageKey + '.tutor.' + turn.id + (index ? '.' + index : ''),
    }));
  });

  function saveTurns(next:TutorTurn[]) {
    setTurns(next);
    if (personal) return;
    try { localStorage.setItem(storageKey + '.tutor',JSON.stringify(next)); } catch { /* Keep the current session. */ }
  }
  function saveExercise(index:number, answer:string) {
    const next = {...submitted,[index]:answer};
    setSubmitted(next);
    try { localStorage.setItem(storageKey + '.practice',JSON.stringify(next)); } catch { /* Keep the current session. */ }
  }
  async function ask(question = input, context = followUp, createPractice = false) {
    const text = question.trim();
    if (!text || busy) return;
    const userTurn:TutorTurn = {id:crypto.randomUUID(),role:'user',content:text,objective_id:objective.id};
    const next = [...turns,userTurn];
    saveTurns(next);
    setInput(''); setFollowUp(''); setBusy(true); setError('');
    try {
      const practice = exercises.map((exercise,index) => {
        if (!submitted[index]) return '';
        const card = readReply(fixedQuizBlock(exercise)).cards[0];
        return card ? quizReference(card,index+1,storageKey + '.exercise.' + index,0) : '';
      }).filter(Boolean).join('\n\n');
      let quizNumber = exercises.length;
      const additionalPractice = turns.filter(turn=>turn.role==='assistant'&&(!personal||turn.objective_id===objective.id)).flatMap(turn =>
        readReply(turn.content).cards.map((card,index) => {
          quizNumber += 1;
          const key = storageKey + '.tutor.' + turn.id;
          try {
            if (localStorage.getItem(index === 0 ? key : key + '.' + index)) return quizReference(card,quizNumber,key,index);
          } catch { /* Browser storage may be unavailable. */ }
          return '';
        })).filter(Boolean).slice(-8).join('\n\n');
      const alreadyAssigned = [...exercises.map(exercise => exercise.question), ...additionalExercises.map(item => item.card.question)]
        .slice(-20).join('\n');
      const data = await request(`roadmap/${encodeURIComponent(template.id)}/${encodeURIComponent(objective.id)}/tutor${personal?'':`?version=${template.version}`}`, {
        message:text, history:turns.slice(-12).map(({role,content})=>({role,content:content.slice(0,7000)})),
        practice_context:[context,practice,additionalPractice,'Các câu đã có trong bài:\n' + alreadyAssigned].filter(Boolean).join('\n\n').slice(0,10000),
        create_practice:createPractice,
      });
      if (!data.reply) throw new Error('Chưa nhận được phản hồi.');
      const id = data.id ?? crypto.randomUUID();
      saveTurns([...turns,{...userTurn,id:data.user_message_id??userTurn.id},{id,role:'assistant',content:data.reply,objective_id:objective.id}]);
      if (readReply(data.reply).cards.length) setNewPracticeTurn(id);
    } catch (err) {
      saveTurns(turns);
      setInput(text); setFollowUp(context); setError(err instanceof Error ? err.message : 'Không gửi được câu hỏi.');
    } finally { setBusy(false); }
  }
  function prepareQuestion(question:string, context:string) {
    setInput(question); setFollowUp(context);
    inputRef.current?.focus({preventScroll:true});
    inputRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  return <div className="space-y-5">
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <section className={panel + ' space-y-4 leading-relaxed'}>
          <h3 className="border-l-4 border-violet-600 pl-3 text-lg font-bold">Kiến thức cần nắm</h3>
          <RoadmapContent nodes={objective.theory}/>
        </section>
        {Boolean(objective.lab_activities?.length) && <section className={panel + ' space-y-4'}>
          <h3 className="border-l-4 border-teal-500 pl-3 text-lg font-bold">Quan sát trong Phòng thí nghiệm</h3>
          {objective.lab_activities?.map((activity,index)=>{
            const model=template.knowledge_instruction.related_models.find(item=>item.id===activity.model_id);
            return <div key={`${activity.model_id}:${index}`} className="space-y-2 rounded-xl bg-teal-50 p-4 text-sm">
              {model && <button type="button" onClick={()=>onOpenModel?.(model)} className="font-bold text-teal-800 underline">Mở {model.label}</button>}
              <p><strong>Thiết lập</strong> <RichMathText text={activity.setup}/></p>
              <p><strong>Quan sát</strong> <RichMathText text={activity.observe}/></p>
              <p><strong>Câu hỏi</strong> <RichMathText text={activity.question}/></p>
            </div>;
          })}
        </section>}
        <section className={panel + ' space-y-4'}>
          <h3 className="border-l-4 border-violet-600 pl-3 text-lg font-bold">Bài tập luyện tập</h3>
          {exercises.map((exercise,index) => <div key={index} className="rounded-xl border border-indigo-100 p-3">
            <QuizReply content={fixedQuizBlock(exercise)} number={index+1} storageKey={storageKey + '.exercise.' + index}
              figure={exercise.illustration ? <RoadmapContent nodes={exercise.illustration}/> : undefined}
              busy={busy} onAnswer={(_,answer)=>saveExercise(index,answer)}
              onAsk={(question,_,context)=>prepareQuestion(question,context)}
              onSimilar={(_,context)=>{void ask('Tạo một câu tương tự để tôi luyện tập.',context,true);}}/>
          </div>)}
          {additionalExercises.map(({card,turnId,index,number,key}) => <div key={key}
            ref={turnId===newPracticeTurn && index===0 ? newPracticeRef : undefined}
            className="scroll-mt-24 rounded-xl border border-indigo-100 p-3">
            <QuizReply content={quizBlock(card)} number={number} storageKey={key} busy={busy} onAnswer={()=>{}}
              onAsk={(question,_,context)=>prepareQuestion(question,context)}
              onSimilar={(_,context)=>{void ask('Tạo một câu tương tự để tôi luyện tập.',context,true);}}/>
          </div>)}
        </section>
      </div>
      <aside className="min-w-0 space-y-3 xl:sticky xl:top-20">
        <section className="overflow-hidden rounded-2xl border border-violet-200 bg-white">
          <header className="bg-violet-50 px-4 py-3 text-violet-800"><h3 className="flex items-center gap-2 font-bold"><Sparkles size={20}/> Trợ lý AI</h3><p className="mt-1 text-xs">Hỗ trợ mục tiêu hiện tại</p></header>
          <div ref={chatRef} className="max-h-[48vh] min-h-48 space-y-3 overflow-y-auto p-3 text-sm">
            {turns.length===0 && <p className="max-w-[91%] rounded-xl bg-violet-50 p-3">{objective.greeting}</p>}
            {turns.map(turn=>{
              const reply = turn.role === 'assistant' ? readReply(turn.content) : null;
              return <div key={turn.id} className={turn.role==='user'?'ml-auto w-fit max-w-[90%] break-words rounded-xl bg-violet-700 p-2.5 text-white':'w-fit max-w-[91%] break-words rounded-xl border border-violet-100 bg-white p-2.5'}>
                {turn.role==='user'?<RichMathText text={turn.content} isUser/>:<>
                  {reply?.cards.length ? <p className="text-sm text-violet-700">{personal && turn.objective_id!==objective.id ? 'Đã thêm bài tập vào mục tiêu khác.' : `Đã thêm ${reply.cards.length} câu vào phần Bài tập luyện tập.`}</p> :
                    reply?.text && <RichMathText text={reply.text}/>}
                </>}
              </div>;
            })}
            {busy && <div role="status" aria-label="Trợ lý đang trả lời" className="flex w-fit gap-1.5 rounded-2xl border border-violet-200 bg-white px-4 py-3 shadow-xs">
              {[0,1,2].map(index=><span key={index} aria-hidden="true" className="size-2.5 rounded-full bg-violet-500 motion-safe:animate-pulse" style={{animationDelay:`${index*150}ms`}}/>)}
            </div>}
          </div>
          <form onSubmit={event=>{event.preventDefault(); void ask();}} className="space-y-2 border-t border-violet-100 p-3">
            {followUp && <p className="text-xs text-violet-700">Đã đính kèm câu kiểm tra đang hỏi.</p>}
            {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
            <div className="flex items-end gap-2"><textarea ref={inputRef} rows={1} maxLength={5000} value={input} onChange={event=>setInput(event.target.value)} onKeyDown={event=>{
              if (event.key==='Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void ask();
              }
            }} placeholder="Nhập câu hỏi..." aria-label="Nhập câu hỏi cho Trợ lý AI" className="min-w-0 flex-1 resize-y rounded-xl border border-violet-200 p-2.5 text-sm"/>
              <button type="submit" disabled={busy||!input.trim()} className="rounded-xl bg-violet-700 p-2.5 text-white disabled:opacity-40" aria-label="Gửi"><Send size={18}/></button></div>
          </form>
        </section>
        <section className="rounded-xl border border-indigo-200 bg-white">
          <button type="button" onClick={()=>setGradingOpen(value=>!value)} aria-expanded={gradingOpen} className="flex w-full items-center justify-between gap-2 px-4 py-3 font-bold"><span className="flex items-center gap-2"><ClipboardCheck size={19}/> Chấm bài</span><span aria-hidden="true">{gradingOpen?'⌃':'⌄'}</span></button>
          <div hidden={!gradingOpen} className="border-t border-indigo-100 p-2">{gradingOpen && <GeminiGrading compact/>}</div>
        </section>
      </aside>
    </div>
  </div>;
}
