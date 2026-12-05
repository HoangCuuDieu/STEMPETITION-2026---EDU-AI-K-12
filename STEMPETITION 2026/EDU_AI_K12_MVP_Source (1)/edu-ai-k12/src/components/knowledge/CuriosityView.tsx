import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Heart, Lightbulb, Repeat2, Sparkles } from 'lucide-react';
import { request, AccountContext } from '../../services/account';
import { useContext } from 'react';
import { RichMathText } from '../common/RichMathText';
import questions from '../../data/curiosityQuestions.json';

const earlyBackgrounds = ["running.webp", "winter.webp"];

const topics = [...new Set(questions.map(({ topic }) => topic))];
const storageKey = 'edumind.curiosity.lastQuestion';
const control = 'inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-50 disabled:opacity-40';

function restoreQuestion() {
  try {
    return questions.find(({ id }) => String(id) === localStorage.getItem(storageKey))?.id ?? questions[0].id;
  } catch {
    return questions[0].id;
  }
}

export function CuriosityView() {
  const account = useContext(AccountContext);
  const composer = useRef<HTMLInputElement>(null);
  const [attached, setAttached] = useState('');
  const [draft, setDraft] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [rotating, setRotating] = useState(false);
  const flipTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(flipTimer.current), []);

  async function sendQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || (!draft.trim() && !attached)) return;
    setSending(true);
    setError('');
    try {
      const result = await request('chat', {
        message: draft.trim() || attached,
        lesson_context: attached ? 'Câu hỏi lý thú: ' + attached : '',
        grade: account?.grade ?? 11,
      });
      setReply(result.reply);
      setDraft('');
      setAttached('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chưa nhận được phản hồi.');
    } finally {
      setSending(false);
    }
  }
  const [selected, setSelected] = useState(restoreQuestion);
  const [flipped, setFlipped] = useState(false);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const normalize = (value: string) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  const results = questions.filter((entry) => (!topic || entry.topic === topic) &&
    normalize(entry.question).includes(normalize(query.trim())));
  const entry = results.find(({ id }) => id === selected) ?? results[0];
  const index = results.indexOf(entry);
  const background = entry && (earlyBackgrounds[entry.id - 1] ?? "question-" + entry.id + ".jpg");
  useEffect(() => {
    if (!entry) return;
    try { localStorage.setItem(storageKey, String(entry.id)); } catch { /* Reading remains available. */ }
  }, [entry]);
  function finishFlip() {
    clearTimeout(flipTimer.current);
    setRotating(false);
  }
  function flip() {
    if (rotating) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRotating(true);
      flipTimer.current = setTimeout(finishFlip, 550);
    }
    setFlipped((value) => !value);
  }
  function select(id: number) {
    setSelected(id);
    setFlipped(false);
  }
  return (
    <section aria-labelledby="curiosity-heading" className="w-full space-y-5">
      <header className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <Lightbulb size={26} className="shrink-0 text-amber-700" aria-hidden="true" />
        <h1 id="curiosity-heading" className="text-2xl font-extrabold text-slate-900">Câu hỏi lý thú</h1>
      </header>
      <div className="flex flex-wrap gap-3">
        <input aria-label="Tìm câu hỏi" placeholder="Tìm câu hỏi…" value={query}
          onChange={(event) => { setQuery(event.target.value); setFlipped(false); }}
          className="min-w-0 flex-1 rounded-xl border border-violet-200 bg-white px-4 py-2" />
        <select aria-label="Chủ đề" value={topic}
          onChange={(event) => { setTopic(event.target.value); setFlipped(false); }}
          className="max-w-full rounded-xl border border-violet-200 bg-white px-3 py-2">
          <option value="">Tất cả chủ đề</option>
          {topics.map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
        {entry ? (
          <div className="[perspective:1200px]">
            <article
              onTransitionEnd={(event) => {
                if (event.target === event.currentTarget && event.propertyName === 'transform') finishFlip();
              }}
              className={'grid transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none ' +
                (flipped ? '[transform:rotateY(180deg)]' : '')}>
              {[false, true].map((back) => {
                const hidden = flipped !== back;
                const locked = hidden || rotating;
                return (
                  <div key={String(back)} inert={locked} aria-hidden={hidden}
                    className={'col-start-1 row-start-1 flex min-w-0 flex-col overflow-hidden rounded-3xl border border-violet-300 shadow-sm [backface-visibility:hidden] ' +
                      (back ? 'bg-white [transform:rotateY(180deg)]' : 'bg-amber-50')}>
                    <button type="button" aria-label={back ? 'Lật về câu hỏi' : 'Lật thẻ để xem giải thích'}
                      onClick={flip} className="relative block min-h-80 w-full flex-1 overflow-hidden text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-600">
                      {back ? (
                        <span className="block space-y-4 p-5 sm:p-8">
                          <strong className="block text-xl text-slate-900">{entry.question}</strong>
                          <span className={entry.id <= 10 ? 'grid items-start gap-5 border-t border-violet-100 pt-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : 'block'}>
                            {entry.id <= 10 && (
                              <img src={'/curiosity/answer-' + entry.id + '.jpg'} alt=""
                                width={780} height={585} loading="lazy" decoding="async"
                                className="aspect-[4/3] w-full rounded-xl object-cover" />
                            )}
                            <span className={'block leading-relaxed text-slate-700 ' + (entry.id <= 10 ? '' : 'rounded-2xl bg-slate-50 p-4')}>
                              <strong className="mb-1 block text-violet-900">Giải thích</strong>{entry.explanation}
                            </span>
                            <span className={'col-span-full grid items-center gap-4 rounded-2xl bg-violet-50 p-4 leading-relaxed text-slate-700 ' +
                              (entry.id <= 10 ? 'md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'mt-4')}>
                              <span>
                                <strong className="mb-1 block text-violet-900">Liên hệ và mở rộng</strong>{entry.extension}
                              </span>
                              {entry.id <= 10 && (
                                <img src={'/curiosity/extension-' + entry.id + '.jpg'} alt=""
                                  width={680} height={383} loading="lazy" decoding="async"
                                  className="aspect-video w-full rounded-xl object-cover" />
                              )}
                            </span>
                          </span>
                        </span>
                      ) : (
                        <>
                          {background && <img alt="" aria-hidden="true" src={'/curiosity/' + background}
                            className={'absolute inset-0 h-full w-full object-cover opacity-35 ' + (entry.id === 2 ? 'object-[center_35%]' : 'object-center')} />}
                          <span className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/50 to-white/25" />
                          <span className="relative flex min-h-80 flex-col justify-center gap-4 px-6 py-10 sm:px-10">
                            <span className="text-sm font-bold text-violet-800">{entry.topic}</span>
                            <strong className="max-w-3xl text-2xl font-extrabold text-slate-900 sm:text-4xl">{entry.question}</strong>
                            {entry.id === 1 && <span aria-hidden="true" className="flex items-center gap-2 text-rose-700"><Heart size={24} /><Activity size={40} /></span>}
                          </span>
                        </>
                      )}
                    </button>
                    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-violet-100 bg-white p-4">
                      <div className="flex flex-wrap gap-2">
                        <button className={control} type="button" onClick={flip}><Repeat2 size={16} /> Lật thẻ</button>
                        <button className={control + ' bg-violet-100'} type="button" disabled={sending} onClick={() => {
                          setAttached(entry.question);
                          composer.current?.focus();
                        }}><Sparkles size={16} /> Hỏi Trợ lý AI</button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className={control} type="button" disabled={index === 0} onClick={() => select(results[index - 1].id)}><ArrowLeft size={16} /> Câu trước</button>
                        <span aria-live="polite" className="whitespace-nowrap px-1 text-sm font-bold text-violet-900">{index + 1} / {results.length}</span>
                        <button className={control} type="button" disabled={index === results.length - 1} onClick={() => select(results[index + 1].id)}>Câu sau <ArrowRight size={16} /></button>
                      </div>
                    </footer>
                  </div>
                );
              })}
            </article>
          </div>
        ) : <p role="status" className="rounded-xl bg-white p-5 text-slate-700">Không tìm thấy câu hỏi phù hợp.</p>}
        <aside aria-labelledby="curiosity-assistant" className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-violet-200 bg-white shadow-sm lg:min-h-96">
          <h2 id="curiosity-assistant" className="flex items-center gap-2 bg-violet-50 p-4 text-lg font-bold text-violet-900">
            <Sparkles size={20} aria-hidden="true" /> Trợ lý AI
          </h2>
          <div aria-live="polite" className="flex-1 space-y-2 break-words p-4 text-sm text-slate-700">
            {sending ? <p>Đang trả lời…</p> : reply ? <RichMathText text={reply} /> : <p>Chọn «Hỏi Trợ lý AI» để đính kèm câu trên thẻ.</p>}
            {error && <p role="alert" className="text-rose-700">{error}</p>}
          </div>
          <form onSubmit={sendQuestion} className="space-y-2 border-t border-violet-100 p-3">
            {attached && <div className="flex items-start justify-between gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-900">
              <span>{attached}</span>
              <button type="button" aria-label="Bỏ câu đính kèm" disabled={sending} onClick={() => setAttached('')}>×</button>
            </div>}
            <div className="flex gap-2">
              <input ref={composer} value={draft} onChange={(event) => setDraft(event.target.value)}
                disabled={sending} aria-label="Nhập câu hỏi cho Trợ lý AI" placeholder="Nhập câu hỏi…"
                className="min-w-0 flex-1 rounded-xl border border-violet-200 px-3 py-2 text-sm" />
              <button type="submit" disabled={sending || (!attached && !draft.trim())}
                className="rounded-xl bg-violet-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Gửi</button>
            </div>
          </form>
        </aside>
      </div>
    </section>
  );
}
