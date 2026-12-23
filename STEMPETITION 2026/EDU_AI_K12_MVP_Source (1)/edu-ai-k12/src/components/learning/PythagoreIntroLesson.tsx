import { useEffect, useRef, useState } from 'react';
import { ClipboardCheck, Sparkles, Send } from 'lucide-react';
import { QuizReply, quizReference, readReply } from '../assistant/QuizReply';
import { RichMathText } from '../common/RichMathText';
import { GeminiGrading } from '../grading/GeminiGrading';
import { request } from '../../services/account';
import { sidesExercises, SidesExerciseFigure, SidesTheory } from './PythagoreSidesContent';
import { theoremExercises, TheoremExerciseFigure, TheoremTheory } from './PythagoreTheoremContent';
import { squaresExercises, SquaresExerciseFigure, SquaresTheory } from './PythagoreSquaresContent';
import { hypotenuseExercises, HypotenuseExerciseFigure, HypotenuseTheory } from './PythagoreHypotenuseContent';
import { legExercises, LegExerciseFigure, LegTheory } from './PythagoreLegContent';
import { triplesExercises, TriplesExerciseFigure, TriplesTheory } from './PythagoreTriplesContent';
import { converseExercises, ConverseExerciseFigure, ConverseTheory } from './PythagoreConverseContent';
import { geometryExercises, GeometryExerciseFigure, GeometryTheory } from './PythagoreGeometryContent';
import { realWorldExercises, RealWorldExerciseFigure, RealWorldTheory } from './PythagoreRealWorldContent';
import { reviewExercises, ReviewExerciseFigure, ReviewTheory } from './PythagoreReviewContent';
import { assessmentExercises, AssessmentExerciseFigure, AssessmentTheory } from './PythagoreAssessmentContent';

const topic = 'Toán · Tam giác vuông';
const panel = 'rounded-2xl border border-indigo-200 bg-white p-4 sm:p-5';

const introExercises = [
  {topic, question: 'Trong hình phía trên, góc vuông nằm ở đỉnh nào?', options:['Đỉnh A','Đỉnh B','Đỉnh C','Cả ba đỉnh'], correct:'A',
    explanation:'Ô vuông nhỏ đánh dấu góc 90° tại đỉnh A. Vì vậy tam giác ABC vuông tại A.', followUp:'Vì sao ô vuông nhỏ biểu thị góc 90°?'},
  {topic, type:'true_false', question:'Tam giác DEF trong hình là tam giác vuông mặc dù hai cạnh tạo góc vuông đều nghiêng.',
    correct:'true', explanation:'Góc tại E được đánh dấu là 90°. Việc xoay hình giữ nguyên độ lớn các góc nên DEF vẫn là tam giác vuông.', followUp:'Khi xoay hình, độ lớn các góc thay đổi không?'},
  {topic, type:'short_answer', question:'Tam giác MNP có góc M = 35° và góc N = 55°. Góc P bằng bao nhiêu độ? Chỉ nhập số.',
    correct:'90', alternatives:[], answerKind:'number', explanation:'Tổng ba góc bằng 180°. Góc P = 180° − 35° − 55° = 90°, nên MNP vuông tại P.', followUp:'Vì sao có thể nhận biết tam giác vuông từ tổng ba góc?'},
  {topic, type:'matching', question:'Ghép tên loại góc với dấu hiệu nhận biết.',
    items:['Góc nhọn','Góc vuông','Góc tù'], targets:['Lớn hơn 90° và nhỏ hơn 180°','Bằng 90°','Nhỏ hơn 90°'],
    correct:'3,2,1', explanation:'Góc nhọn nhỏ hơn 90°, góc vuông bằng 90°, góc tù lớn hơn 90° và nhỏ hơn 180°.', followUp:'Một tam giác có góc tù có thể là tam giác vuông không?'},
];
const quizBlock = (exercise: object) => '```quiz\n' + JSON.stringify(exercise) + '\n```';
type TutorTurn = {id:string; role:'user'|'assistant'; content:string};

function Triangle({rotated = false, letters = ['A','B','C'], mark = true}: {rotated?:boolean; letters?:string[]; mark?:boolean}) {
  return <svg viewBox="0 0 250 168" className="mx-auto h-auto w-full max-w-[250px]" role="img"
    aria-label={`Tam giác ${letters.join('')}${mark ? ', dấu góc vuông tại ' + letters[0] : ''}`}>
    <g transform={rotated ? 'rotate(-26 125 84)' : undefined}>
      <path d="M66 122 L66 34 L202 122 Z" fill="#ede9fe" stroke="#6d28d9" strokeWidth="3" strokeLinejoin="round"/>
      {mark && <path d="M66 106 H82 V122" stroke="#6d28d9" strokeWidth="2" fill="none"/>}
      <g fill="#6d28d9"><circle cx="66" cy="122" r="3"/><circle cx="66" cy="34" r="3"/><circle cx="202" cy="122" r="3"/></g>
      <g fill="#1e293b" fontSize="15" fontWeight="600">
        <text x="51" y="141">{letters[0]}</text><text x="49" y="29">{letters[1]}</text><text x="205" y="140">{letters[2]}</text>
      </g>
    </g>
  </svg>;
}

function AngleDiagram() {
  const angles = [{degrees:45,label:'Góc nhọn',color:'#7c3aed'},{degrees:90,label:'Góc vuông',color:'#0d9488'},{degrees:125,label:'Góc tù',color:'#d97706'}];
  return <div className="grid grid-cols-3 gap-2">
    {angles.map(angle => {
      const radians = angle.degrees * Math.PI/180;
      const endX = 56 + 42 * Math.cos(radians);
      const endY = 59 - 42 * Math.sin(radians);
      return <figure key={angle.degrees} className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-center">
        <svg viewBox="0 0 112 72" role="img" aria-label={angle.label + ' ' + angle.degrees + ' độ'} className="mx-auto w-full max-w-[110px]">
          <path d={`M98 59 L56 59 L${endX} ${endY}`} stroke={angle.color} strokeWidth="3" fill="none" strokeLinecap="round"/>
          {angle.degrees === 90 ? <path d="M56 47 H68 V59" stroke={angle.color} strokeWidth="1.5" fill="none"/> :
            <path d={`M72 59 A16 16 0 0 0 ${56 + 16*Math.cos(radians)} ${59-16*Math.sin(radians)}`} stroke={angle.color} strokeWidth="1.5" fill="none"/>}
        </svg>
        <figcaption className="text-xs font-semibold">{angle.label}<span className="block font-normal text-slate-600">{angle.degrees}°</span></figcaption>
      </figure>;
    })}
  </div>;
}

export function PythagoreLesson({accountId, active, objective}: {
  accountId:string; active:boolean; objective:'intro'|'sides'|'theorem'|'squares'|'hypotenuse'|'leg'|'triples'|'converse'|'geometry'|'real-world'|'review'|'assessment';
}) {
  const exercises = {intro:introExercises,sides:sidesExercises,theorem:theoremExercises,squares:squaresExercises,hypotenuse:hypotenuseExercises,leg:legExercises,triples:triplesExercises,converse:converseExercises,geometry:geometryExercises,'real-world':realWorldExercises,review:reviewExercises,assessment:assessmentExercises}[objective];
  const endpoint = {intro:'right-triangle',sides:'triangle-sides',theorem:'theorem',squares:'squares',hypotenuse:'hypotenuse',leg:'leg',triples:'triples',converse:'converse',geometry:'geometry','real-world':'real-world',review:'review',assessment:'assessment'}[objective];
  const Theory = {intro:null,sides:SidesTheory,theorem:TheoremTheory,squares:SquaresTheory,hypotenuse:HypotenuseTheory,leg:LegTheory,triples:TriplesTheory,converse:ConverseTheory,geometry:GeometryTheory,'real-world':RealWorldTheory,review:ReviewTheory,assessment:AssessmentTheory}[objective];
  const ExerciseFigure = {intro:null,sides:SidesExerciseFigure,theorem:TheoremExerciseFigure,squares:SquaresExerciseFigure,hypotenuse:HypotenuseExerciseFigure,leg:LegExerciseFigure,triples:TriplesExerciseFigure,converse:ConverseExerciseFigure,geometry:GeometryExerciseFigure,'real-world':RealWorldExerciseFigure,review:ReviewExerciseFigure,assessment:AssessmentExerciseFigure}[objective];
  const storageKey = `edumind.roadmap.${accountId}.pythagore.${objective}`;
  const [turns,setTurns] = useState<TutorTurn[]>(() => {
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
    if (active) chatRef.current?.scrollTo({top:chatRef.current.scrollHeight,behavior:'smooth'});
  },[turns,busy,active]);
  useEffect(() => {
    if (!active || !newPracticeTurn || !newPracticeRef.current) return;
    newPracticeRef.current.scrollIntoView({block:'start',behavior:'smooth'});
    setNewPracticeTurn('');
  },[newPracticeTurn,active]);

  let nextQuizNumber = exercises.length + 1;
  const additionalExercises = turns.flatMap(turn => {
    if (turn.role !== 'assistant') return [];
    return readReply(turn.content).cards.map((card,index) => ({
      card, turnId:turn.id, index, number:nextQuizNumber++,
      key:storageKey + '.tutor.' + turn.id + (index ? '.' + index : ''),
    }));
  });

  function saveTurns(next:TutorTurn[]) {
    setTurns(next);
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
    const userTurn:TutorTurn = {id:crypto.randomUUID(),role:'user',content:text};
    const next = [...turns,userTurn];
    saveTurns(next);
    setInput(''); setFollowUp(''); setBusy(true); setError('');
    try {
      const practice = exercises.map((exercise,index) => {
        if (!submitted[index]) return '';
        const card = readReply(quizBlock(exercise)).cards[0];
        return card ? quizReference(card,index+1,storageKey + '.exercise.' + index,0) : '';
      }).filter(Boolean).join('\n\n');
      let quizNumber = exercises.length;
      const additionalPractice = turns.filter(turn=>turn.role==='assistant').flatMap(turn =>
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
      const data = await request(`roadmap/pythagore/${endpoint}/tutor`, {
        message:text, history:turns.slice(-12).map(({role,content})=>({role,content:content.slice(0,7000)})),
        practice_context:[context,practice,additionalPractice,'Các câu đã có trong bài:\n' + alreadyAssigned].filter(Boolean).join('\n\n').slice(0,10000),
        create_practice:createPractice,
      });
      if (!data.reply) throw new Error('Chưa nhận được phản hồi.');
      const id = data.id ?? crypto.randomUUID();
      saveTurns([...next,{id,role:'assistant',content:data.reply}]);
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
          {Theory?<Theory/>:<>
          <div className="space-y-2">
            <h4 className="font-bold">1. Góc là gì?</h4>
            <p>Hai tia chung gốc tạo thành một góc. Điểm chung là đỉnh của góc, hai tia là hai cạnh của góc. Độ lớn của góc được đo bằng độ (°).</p>
            <p>Góc vuông bằng đúng <strong>90°</strong>, như góc giữa hai mép liền nhau của một tờ giấy hình chữ nhật. Trên hình vẽ, góc vuông thường được đánh dấu bằng một ô vuông nhỏ.</p>
            <AngleDiagram/>
          </div>
          <div className="space-y-2">
            <h4 className="font-bold">2. Tam giác vuông là gì?</h4>
            <p>Tam giác là hình có ba đỉnh, ba cạnh và ba góc. Nếu một trong ba góc bằng 90° thì tam giác đó là tam giác vuông. Tổng ba góc trong một tam giác bằng 180°, vì vậy hai góc còn lại của tam giác vuông là góc nhọn và có tổng bằng 90°.</p>
            <div className="grid items-center gap-3 rounded-xl bg-violet-50 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <Triangle/>
              <p className="text-sm"><strong>Tam giác ABC vuông tại A.</strong> Ô vuông ở đỉnh A xác nhận góc BAC = 90°. Hai cạnh AB và AC tạo thành góc vuông. Cạnh BC nằm đối diện góc vuông.</p>
            </div>
          </div>
          <div className="space-y-2">
            <h4 className="font-bold">3. Hình xoay vẫn giữ nguyên góc</h4>
            <p>Không cần hai cạnh nằm ngang và dọc trên trang giấy. Hãy tìm đỉnh có góc bằng 90° hoặc kí hiệu ô vuông. Đó là đỉnh vuông.</p>
            <div className="grid items-center gap-3 rounded-xl border border-indigo-100 p-3 sm:grid-cols-2">
              <Triangle rotated letters={['E','D','F']}/>
              <p className="text-sm">Hình đã xoay nhưng góc DEF vẫn là 90°. Do đó tam giác DEF vuông tại E.</p>
            </div>
          </div>
          <div className="rounded-xl bg-violet-50 p-4">
            <h4 className="font-bold text-violet-900">Ví dụ giải từng bước</h4>
            <p className="mt-2">Cho tam giác XYZ có góc X = 40° và góc Y = 50°. Tam giác này có vuông không?</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Tổng ba góc của tam giác là 180°.</li>
              <li>Tính góc Z = 180° − 40° − 50° = 90°.</li>
              <li>Vì góc Z bằng 90°, tam giác XYZ vuông tại Z.</li>
            </ol>
            <p className="mt-2 text-sm text-slate-700">Ở mục tiêu sau, bạn sẽ học cách nhận biết cạnh huyền và hai cạnh góc vuông. Cạnh huyền luôn đối diện góc vuông và là cạnh dài nhất.</p>
          </div>
          </>}
        </section>
        <section className={panel + ' space-y-4'}>
          <h3 className="border-l-4 border-violet-600 pl-3 text-lg font-bold">Bài tập luyện tập</h3>
          {exercises.map((exercise,index) => <div key={index} className="rounded-xl border border-indigo-100 p-3">
            <QuizReply content={quizBlock(exercise)} number={index+1} storageKey={storageKey + '.exercise.' + index}
              figure={ExerciseFigure ? <ExerciseFigure index={index}/> : <>
              {index===0 && <Triangle/>}
              {index===1 && <Triangle rotated letters={['E','D','F']}/>}
            </>}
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
            {turns.length===0 && <p className="max-w-[91%] rounded-xl bg-violet-50 p-3">{{
              intro:'Bạn có thể hỏi tôi về góc hoặc tam giác vuông, hoặc yêu cầu một bài luyện tập khi cần.',
              sides:'Bạn có thể hỏi tôi cách xác định cạnh huyền, cạnh kề và cạnh đối, hoặc yêu cầu thêm bài tập về các cạnh của tam giác vuông.',
              theorem:'Bạn có thể hỏi tôi về hệ thức Pythagore, điều kiện áp dụng hoặc yêu cầu thêm bài tập viết và kiểm tra hệ thức.',
              squares:'Bạn có thể hỏi tôi vì sao diện tích ba hình vuông liên hệ với nhau, cách ghép hình chứng minh định lí hoặc yêu cầu thêm bài tập diện tích.',
              hypotenuse:'Bạn có thể hỏi tôi cách tính cạnh huyền, lấy căn bậc hai, làm tròn kết quả hoặc yêu cầu thêm bài tập phù hợp với mục tiêu này.',
              leg:'Bạn có thể hỏi tôi cách tìm cạnh góc vuông, chọn đúng thứ tự hai bình phương, kiểm tra dữ kiện hoặc yêu cầu thêm bài tập phù hợp.',
              triples:'Bạn có thể hỏi tôi cách kiểm tra, ghi nhớ hoặc tạo các bộ ba Pythagore từ những bộ số đã biết, và luyện tập tính nhanh.',
              converse:'Bạn có thể hỏi tôi cách dùng định lí Pythagore đảo, xác định đỉnh góc vuông, kiểm tra điều kiện tạo thành tam giác hoặc luyện tập thêm.',
              geometry:'Bạn có thể hỏi tôi gợi ý dựng đường phụ, chọn tam giác vuông, kiểm tra lời giải hoặc tạo thêm bài hình học để luyện tập.',
              'real-world':'Bạn có thể hỏi tôi cách chuyển tình huống thực tế thành tam giác vuông, xác định đại lượng cần tìm, hoặc yêu cầu thêm bài toán tương tự.',
              review:'Bạn có thể hỏi tôi về bất kỳ kiến thức nào trong lộ trình Pythagore, yêu cầu giải thích lỗi sai hoặc luyện tập thêm chủ đề muốn nâng cao.',
              assessment:'Bạn có thể hỏi tôi về các bước giải hoặc lỗi sai sau khi tự làm bài kiểm tra tổng hợp, hoặc yêu cầu thêm bài luyện tập cùng phạm vi.',
            }[objective]}</p>}
            {turns.map(turn=>{
              const reply = turn.role === 'assistant' ? readReply(turn.content) : null;
              return <div key={turn.id} className={turn.role==='user'?'ml-auto w-fit max-w-[90%] break-words rounded-xl bg-violet-700 p-2.5 text-white':'w-fit max-w-[91%] break-words rounded-xl border border-violet-100 bg-white p-2.5'}>
                {turn.role==='user'?<RichMathText text={turn.content} isUser/>:<>
                  {reply?.cards.length ? <p className="text-sm text-violet-700">Đã thêm {reply.cards.length} câu vào phần Bài tập luyện tập.</p> :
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
