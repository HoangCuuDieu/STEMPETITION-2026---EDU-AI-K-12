import { useState } from 'react';
import { ClipboardCheck, CircleHelp, RotateCw } from 'lucide-react';
import { RichMathText } from '../common/RichMathText';

const letters = ['A', 'B', 'C', 'D'];
interface Quiz {
  topic: string;
  question: string;
  options: string[];
  correct: string;
  explanation: string;
  followUp: string;
}

export function readReply(content: string): { text: string; quiz?: Quiz } {
  const block = /\x60{3}quiz\s*\n([\s\S]*?)(?:\x60{3}|$)/i.exec(content);
  if (!block) return { text: content };
  const text = content.replace(block[0], '').trim();
  const invalid = { text: [text, 'Câu trắc nghiệm chưa đủ dữ liệu. Bạn hãy nhắn “Tạo lại câu trắc nghiệm”.'].filter(Boolean).join('\n\n') };
  try {
    const q = JSON.parse(block[1]);
    const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
    if (!q || ![q.question, q.explanation, q.followUp, q.topic].every(filled) ||
        !letters.includes(q.correct) || !Array.isArray(q.options) || q.options.length !== 4 ||
        !q.options.every(filled) || new Set(q.options.map((s: string) => s.trim().toLowerCase())).size !== 4) return invalid;
    const conclusions = q.explanation.matchAll(/(?:đáp án(?: đúng)?(?: là)?|chọn)\s*[:–-]?\s*(?:\*\*)?([ABCD])(?![\p{L}\d])/giu);
    if ([...conclusions].some((match) => match[1].toUpperCase() !== q.correct)) {
      return { text: [text, 'Đáp án và lời giải của câu này chưa khớp. Bạn hãy nhắn “Tạo lại câu trắc nghiệm”.'].filter(Boolean).join('\n\n') };
    }
    return { text, quiz: q };
  } catch { return invalid; }
}

export function quizTranscript(content: string) {
  const { text, quiz } = readReply(content);
  if (!quiz) return text;
  return [text, quiz.question, ...quiz.options.map((s, i) => letters[i] + '. ' + s),
    'Đáp án ' + quiz.correct + '. ' + quiz.explanation].join('\n');
}

export function studentQuestion(raw: string) {
  const clean = raw.trim().replace(/^\*\*|\*\*$/g, '').trim();
  const invitation = /^(?:bạn|em)(?: có)? muốn (?:mình|thầy|cô|tôi) (?:giải thích|nói rõ|phân tích|làm rõ)(?: thêm)?\s*(?:về )?/i;
  if (!invitation.test(clean)) return clean;
  const topic = clean.replace(invitation, '').replace(/\s+(?:hay )?không[?.!]*$/i, '').replace(/[?.!]+$/, '').trim();
  if (!topic) return 'Bạn giải thích thêm về câu này được không?';
  if (/^(tại sao|vì sao|làm sao|như thế nào|vì điều gì|điều gì|khi nào|bằng cách nào)/i.test(topic))
    return topic[0].toLocaleUpperCase('vi') + topic.slice(1) + '?';
  return 'Bạn giải thích thêm về ' + topic + ' được không?';
}

export function QuizReply({ content, number, busy, onAsk, onSimilar, storageKey }: {
  storageKey: string; content: string; number?: number; busy: boolean; onAsk: (s: string) => void; onSimilar: () => void;
}) {
  const { text, quiz } = readReply(content);
  const [savedChoice, setSavedChoice] = useState(() => {
    if (!quiz) return '';
    try {
      const saved = localStorage.getItem(storageKey);
      return saved && letters.includes(saved) ? saved : '';
    } catch {
      return '';
    }
  });
  const [choice, setChoice] = useState(savedChoice);
  const checked = Boolean(savedChoice);
  function checkAnswer() {
    if (!choice || checked) return;
    setSavedChoice(choice);
    try {
      localStorage.setItem(storageKey, choice);
    } catch {
      // The answer still works for this visit if browser storage is unavailable.
    }
  }
  if (!quiz) return <RichMathText text={text} />;
  const right = choice === quiz.correct;
  const followUp = studentQuestion(quiz.followUp);
  return <>
    <RichMathText text={text} />
    <section className="mt-3 overflow-hidden rounded-2xl border border-violet-300 bg-white whitespace-normal">
      <header className="flex flex-wrap items-center gap-2 bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 px-4 py-2 text-white">
        <ClipboardCheck size={20}/><strong>Kiểm tra nhanh - {number}</strong>
        <span className="ml-auto rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-indigo-800">{quiz.topic}</span>
      </header>
      <div className="space-y-3 p-4">
        <div className="font-bold text-slate-900"><RichMathText text={quiz.question}/></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {quiz.options.map((option, i) => {
            const selected = choice === letters[i];
            const style = selected && checked ? (right ? 'border-green-500 bg-green-50' : 'border-amber-500 bg-amber-50') :
              selected ? 'border-violet-500 bg-violet-50' : 'border-slate-300';
            return <label key={letters[i]} className={'flex min-w-0 items-center gap-2 rounded-lg border px-3 py-2 ' + style}>
              <input type="radio" aria-label={letters[i] + '. ' + option} checked={selected} disabled={checked}
                onChange={() => setChoice(letters[i])} className="accent-violet-600"/>
              <b>{letters[i]}</b><span className="min-w-0 break-words"><RichMathText text={option}/></span>
            </label>;
          })}
        </div>
        {checked ? <>
          <div role="status" className={'rounded-xl p-3 ' + (right ? 'bg-green-50 text-green-900' : 'bg-amber-50 text-amber-900')}>
            <strong>{right ? '✓ Chính xác!' : 'Đáp án đúng là ' + quiz.correct + '.'}</strong>
            <div><RichMathText text={quiz.explanation}/></div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold text-violet-800">
            <button disabled={busy} onClick={() => onAsk(followUp)} className="inline-flex items-center gap-2 rounded-lg border border-violet-200 px-2 py-2 text-left"><CircleHelp size={15} className="shrink-0"/>{followUp}</button>
            <button disabled={busy} onClick={onSimilar} className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 px-2 py-2"><RotateCw size={15}/>Thử câu tương tự</button>
          </div>
        </> : <button disabled={!choice} onClick={checkAnswer} className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Kiểm tra đáp án</button>}
      </div>
    </section>
  </>;
}
