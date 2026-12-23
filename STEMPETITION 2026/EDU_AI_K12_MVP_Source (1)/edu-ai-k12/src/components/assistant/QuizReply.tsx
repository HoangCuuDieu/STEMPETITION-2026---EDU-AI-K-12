import { useRef, useState, type ReactNode } from 'react';
import { ClipboardCheck, CircleHelp, RotateCw } from 'lucide-react';
import { RichMathText } from '../common/RichMathText';
import { QuizArrangement, isCompleteArrangement, type Arrangement } from './QuizArrangement';
import { QuizDiagram, type Diagram } from './QuizDiagram';

const letters = ['A', 'B', 'C', 'D'];
const truthChoices = { true: 'Đúng', false: 'Sai' };
interface Quiz {
  topic: string;
  question: string;

  correct: string;
  explanation: string;
  followUp: string;
  figure?: Diagram;
}

type QuizCard = Quiz & (
  { type?: 'multiple_choice'; options: string[] } |
  { type: 'short_answer'; alternatives: string[]; answerKind: 'number' | 'text' } |
  { type: 'true_false'; correct: keyof typeof truthChoices } |
  Arrangement
);

function readCard(content: string): { text: string; quiz?: QuizCard } {
  const block = /\x60{3}quiz\s*\n([\s\S]*?)(?:\x60{3}|$)/i.exec(content);
  if (!block) return { text: content };
  const text = content.replace(block[0], '').trim();
  const invalid = { text: [text, 'Câu trắc nghiệm chưa đủ dữ liệu. Bạn hãy nhắn “Tạo lại câu trắc nghiệm”.'].filter(Boolean).join('\n\n') };
  try {
    const q = JSON.parse(block[1]);
    const filled = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
    if (!q || ![q.question, q.explanation, q.followUp, q.topic, q.correct].every(filled)) return invalid;
    if (q.type === 'matching' || q.type === 'ordering') {
      const items = (values: unknown, min: number, max: number): values is string[] =>
        Array.isArray(values) && values.length >= min && values.length <= max && values.every(filled);
      if (!items(q.items, 3, q.type === 'matching' ? 5 : 8) ||
          (q.type === 'matching' && !items(q.targets, q.items.length, q.items.length)) ||
          !isCompleteArrangement(q.correct, q.items.length)) return invalid;
      return { text, quiz: q };
    }
    if (q.type === 'true_false') {
      return q.correct === 'true' || q.correct === 'false' ? { text, quiz: q } : invalid;
    }
    if (q.type === 'short_answer') {
      if (!Array.isArray(q.alternatives) || !q.alternatives.every(filled) ||
          !['text', 'number'].includes(q.answerKind)) return invalid;
      return { text, quiz: q };
    }
    if ((q.type != null && q.type !== 'multiple_choice') || !letters.includes(q.correct) || !Array.isArray(q.options) || q.options.length !== 4 ||
        !q.options.every(filled) || new Set(q.options.map((s: string) => s.trim().toLowerCase())).size !== 4) return invalid;
    const conclusions = q.explanation.matchAll(/(?:đáp án(?: đúng)?(?: là)?|chọn)\s*[:–-]?\s*(?:\*\*)?([ABCD])(?![\p{L}\d])/giu);
    if ([...conclusions].some((match) => match[1].toUpperCase() !== q.correct)) {
      return { text: [text, 'Đáp án và lời giải của câu này chưa khớp. Bạn hãy nhắn “Tạo lại câu trắc nghiệm”.'].filter(Boolean).join('\n\n') };
    }
    return { text, quiz: q };
  } catch { return invalid; }
}

export function readReply(content: string) {
  const cards: QuizCard[] = [];
  const text = content.replace(/\x60{3}quiz[^\S\r\n]*\r?\n[\s\S]*?(?:\x60{3}|$)/gi, block => {
    const card = readCard(block);
    if (card.quiz) cards.push(card.quiz);
    return card.text;
  }).trim();
  return { text, cards };
}

function cardChoices(quiz: QuizCard) {
  if (quiz.type === 'short_answer' || quiz.type === 'matching' || quiz.type === 'ordering') return [];
  if (quiz.type === 'true_false') return Object.entries(truthChoices);
  return quiz.options.map((option, i) => [letters[i], option]);
}

function answerLabel(quiz: QuizCard, answer = quiz.correct) {
  if (quiz.type === 'true_false') return answer === 'true' ? truthChoices.true : truthChoices.false;
  if (quiz.type === 'ordering') return answer.split(',').map(value => quiz.items[Number(value) - 1]).join(' ');
  if (quiz.type === 'matching') {
    return answer.split(',').map((value, i) => quiz.items[i] + ' ↔ ' + quiz.targets[Number(value) - 1]).join(' · ');
  }
  return answer;
}

const cardTitles = {short_answer: 'Trả lời ngắn', true_false: 'Đúng/Sai', matching: 'Ghép nối', ordering: 'Sắp xếp'};

function cardTranscript(quiz: QuizCard) {
  const kind = !quiz.type || quiz.type === 'multiple_choice' ? 'Trắc nghiệm bốn lựa chọn' : cardTitles[quiz.type];
  const options = cardChoices(quiz).map(([value, label]) => quiz.type === 'true_false' ? label : value + '. ' + label);
  return ['Dạng: ' + kind,
    'Chủ đề: ' + quiz.topic, quiz.question, ...(quiz.figure ? ['Dữ liệu hình: ' + JSON.stringify(quiz.figure)] : []), ...options,
    'Đáp án: ' + answerLabel(quiz), quiz.explanation].join('\n');
}

export function quizTranscript(content: string) {
  const { text, cards } = readReply(content);
  return [text, ...cards.map(cardTranscript)].filter(Boolean).join('\n');
}

export function quizReference(quiz: QuizCard, number: number, storageKey: string, index: number) {
  const context = [`Kiểm tra nhanh - ${number}`, cardTranscript(quiz)];
  try {
    const saved = localStorage.getItem(index === 0 ? storageKey : storageKey + '.' + index);
    if (saved) {
      context.push('Học sinh đã nộp: ' + answerLabel(quiz, saved));
    }
  } catch {
    // The card remains available when browser storage is blocked.
  }
  if (context.length === 2) context.push('Chưa có đáp án học sinh đã nộp trong trình duyệt này.');
  return context.join('\n');
}

function normalizeAnswer(answer: string) {
  return answer.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/−/g, '-');
}

function normalizeNumber(answer: string) {
  const value = normalizeAnswer(answer);
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value)) return null;
  const [integer, fraction = ''] = value.replace(/^[+-]/, '').split(/[.,]/);
  const whole = integer.replace(/^0+/, '') || '0';
  const decimals = fraction.replace(/0+$/, '');
  const sign = value.startsWith('-') && (whole !== '0' || decimals) ? '-' : '';
  return sign + whole + (decimals ? '.' + decimals : '');
}

function matchesAnswer(quiz: QuizCard, input: string) {
  if (quiz.type !== 'short_answer') return input === quiz.correct;
  return [quiz.correct, ...quiz.alternatives].some(answer => {
    if (normalizeAnswer(input) === normalizeAnswer(answer)) return true;
    if (quiz.answerKind !== 'number') return false;
    const value = normalizeNumber(answer);
    return value !== null && normalizeNumber(input) === value;
  });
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

export function QuizReply({ content, number, busy, onAsk, onSimilar, storageKey, onAnswer, figure }: {
  storageKey: string; content: string; number?: number; busy: boolean;
  onAsk: (question: string, number: number, context: string) => void;
  onSimilar: (number: number, context: string) => void;
  onAnswer: (index: number, answer: string, question: string) => void;
  figure?: ReactNode;
}) {
  const { text, cards } = readReply(content);
  return <>
    <RichMathText text={text} />
    {cards.map((quiz, index) => {
      const cardNumber = (number ?? 1) + index;
      const key = index === 0 ? storageKey : storageKey + '.' + index;
      return <QuizCardView key={key} quiz={quiz} number={cardNumber} busy={busy} storageKey={key}
        figure={index===0 ? figure : undefined}
        onAnswer={answer => onAnswer(index, answer, quiz.question)}
        onAsk={question => onAsk(question, cardNumber, quizReference(quiz, cardNumber, storageKey, index))}
        onSimilar={() => onSimilar(cardNumber, cardTranscript(quiz))} />;
    })}
  </>;
}

function QuizCardView({ quiz, number, busy, onAsk, onSimilar, storageKey, onAnswer, figure }: {
  quiz: QuizCard; storageKey: string; number: number; busy: boolean;
  onAsk: (question: string) => void; onSimilar: () => void;
  onAnswer: (answer: string) => void;
  figure?: ReactNode;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const short = quiz.type === 'short_answer';
  const truth = quiz.type === 'true_false';
  const arrangement = quiz.type === 'matching' || quiz.type === 'ordering' ? quiz : null;
  const choices = cardChoices(quiz);
  const [savedChoice, setSavedChoice] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return '';
      if (arrangement) return isCompleteArrangement(saved, arrangement.items.length) ? saved : '';
      return short || choices.some(([value]) => value === saved) ? saved : '';
    } catch {
      return '';
    }
  });
  const [choice, setChoice] = useState(savedChoice);
  const checked = Boolean(savedChoice);
  const canCheck = arrangement ? isCompleteArrangement(choice, arrangement.items.length) : Boolean(choice.trim());
  function checkAnswer() {
    if (!canCheck || checked) return;
    setSavedChoice(choice);
    onAnswer(choice);
    try {
      localStorage.setItem(storageKey, choice);
    } catch {
      // The answer still works for this visit if browser storage is unavailable.
    }
  }
  const right = matchesAnswer(quiz, choice);
  const followUp = studentQuestion(quiz.followUp);
  return <section ref={cardRef} className="relative mt-3 overflow-hidden rounded-2xl border border-violet-300 bg-white whitespace-normal">
      <header className="flex flex-wrap items-center gap-2 bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 px-4 py-2 text-white">
        <ClipboardCheck size={20}/><strong>Kiểm tra nhanh - {number}</strong>
        <span className="ml-auto rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-indigo-800">{quiz.topic}</span>
      </header>
      <form className="space-y-3 p-4" onSubmit={event => { event.preventDefault(); checkAnswer(); }}>
        {figure ?? (quiz.figure ? <QuizDiagram figure={quiz.figure}/> : null)}
        <div className="font-bold text-slate-900"><RichMathText text={quiz.question}/></div>
        {arrangement ? <QuizArrangement quiz={arrangement} value={choice} onChange={setChoice} checked={checked} cardRef={cardRef} />
          : short ? <input aria-label="Đáp án của bạn" placeholder="Nhập đáp án" value={choice}
          readOnly={checked} maxLength={160} onChange={event => setChoice(event.target.value)}
          className="w-full rounded-lg border border-violet-200 px-3 py-2" /> :
        <div className="grid gap-2 sm:grid-cols-2">
          {choices.map(([value, option]) => {
            const selected = choice === value;
            const style = selected && checked ? (right ? 'border-green-500 bg-green-50' : 'border-amber-500 bg-amber-50') :
              selected ? 'border-violet-500 bg-violet-50' : 'border-slate-300';
            return <label key={value} className={'flex min-w-0 items-center gap-2 rounded-lg border px-3 py-2 ' + style}>
              <input type="radio" aria-label={truth ? option : value + '. ' + option} checked={selected} disabled={checked}
                onChange={() => setChoice(value)} className="accent-violet-600"/>
              {!truth && <b>{value}</b>}<span className="min-w-0 break-words"><RichMathText text={option}/></span>
            </label>;
          })}
        </div>}
        {checked ? <>
          <div role="status" className={'rounded-xl p-3 ' + (right ? 'bg-green-50 text-green-900' : 'bg-amber-50 text-amber-900')}>
            <strong>{right ? '✓ Chính xác!' : 'Đáp án đúng là ' + answerLabel(quiz)}</strong>
            <div><RichMathText text={quiz.explanation}/></div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold text-violet-800">
            <button type="button" disabled={busy} onClick={() => onAsk(followUp)} className="inline-flex items-center gap-2 rounded-lg border border-violet-200 px-2 py-2 text-left"><CircleHelp size={15} className="shrink-0"/>{followUp}</button>
            <button type="button" disabled={busy} onClick={onSimilar} className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 px-2 py-2"><RotateCw size={15}/>Thử câu tương tự</button>
          </div>
        </> : <button type="submit" disabled={!canCheck} className={'rounded-lg bg-violet-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50' + (arrangement ? ' w-full' : '')}>Kiểm tra đáp án</button>}
      </form>
    </section>;
}
