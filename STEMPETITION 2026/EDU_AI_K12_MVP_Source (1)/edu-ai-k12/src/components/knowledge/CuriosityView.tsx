import { useEffect, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Footprints, Heart, Lightbulb, Music2, Repeat2, Snowflake, Sparkles } from 'lucide-react';
import questions from '../../data/curiosityQuestions.json';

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

export function CuriosityView({ onAsk }: { onAsk: (question: string) => void }) {
  const [selected, setSelected] = useState(restoreQuestion);
  const [flipped, setFlipped] = useState(false);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const normalize = (value: string) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  const results = questions.filter((entry) => (!topic || entry.topic === topic) &&
    normalize(entry.question).includes(normalize(query.trim())));
  const entry = results.find(({ id }) => id === selected) ?? results[0];
  const index = results.indexOf(entry);
  useEffect(() => {
    if (!entry) return;
    try { localStorage.setItem(storageKey, String(entry.id)); } catch { /* Reading remains available. */ }
  }, [entry]);
  function select(id: number) {
    setSelected(id);
    setFlipped(false);
  }
  return (
    <section aria-labelledby="curiosity-heading" className="mx-auto max-w-5xl space-y-5">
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
      {entry ? (
        <article className="overflow-hidden rounded-3xl border border-violet-300 bg-white shadow-sm">
          <button type="button" aria-label={flipped ? 'Lật về câu hỏi' : 'Lật thẻ để xem giải thích'}
            aria-pressed={flipped} onClick={() => setFlipped((value) => !value)}
            className="block w-full text-left [perspective:1000px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-600">
            <span className={'grid transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none ' +
              (flipped ? '[transform:rotateY(180deg)]' : '')}>
              <span aria-hidden={flipped} className="col-start-1 row-start-1 flex min-h-80 flex-col items-center justify-center gap-6 bg-gradient-to-br from-amber-50 via-white to-violet-100 px-6 py-10 text-center [backface-visibility:hidden]">
                <span className="text-sm font-semibold text-violet-800">{entry.topic}</span>
                <span className="text-2xl font-extrabold text-slate-900 sm:text-4xl">{entry.question}</span>
                <span aria-hidden="true" className="flex items-center gap-4 sm:gap-8">
                  {entry.id === 1 ? <>
                    <Footprints size={50} className="-rotate-12 text-violet-600" />
                    <Activity size={40} className="text-violet-500" />
                    <Heart size={58} className="fill-rose-200 text-rose-600" />
                  </> : <>
                    <Snowflake size={55} className="text-sky-600" />
                    <Sparkles size={36} className="text-violet-500" />
                    <Music2 size={50} className="rotate-12 text-indigo-600" />
                  </>}
                </span>
              </span>
              <span aria-hidden={!flipped} className="col-start-1 row-start-1 block space-y-4 bg-amber-50/60 p-5 [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-8">
                <strong className="block text-xl text-slate-900">{entry.question}</strong>
                <span className="block rounded-2xl bg-white p-4 leading-relaxed text-slate-700">
                  <strong className="mb-1 block text-violet-900">Giải thích</strong>{entry.explanation}
                </span>
                <span className="block rounded-2xl bg-violet-50 p-4 leading-relaxed text-slate-700">
                  <strong className="mb-1 block text-violet-900">Liên hệ và mở rộng</strong>{entry.extension}
                </span>
              </span>
            </span>
          </button>
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-violet-100 p-4">
            <div className="flex flex-wrap gap-2">
              <button className={control} type="button" onClick={() => setFlipped((value) => !value)}>
                <Repeat2 size={16} /> Lật thẻ
              </button>
              <button className={control + ' bg-violet-100'} type="button" onClick={() => onAsk(entry.question)}>
                <Sparkles size={16} /> Hỏi Trợ lý AI
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button className={control} type="button" disabled={index === 0} onClick={() => select(results[index - 1].id)}><ArrowLeft size={16} /> Câu trước</button>
              <span aria-live="polite" className="whitespace-nowrap px-1 text-sm font-bold text-violet-900">{index + 1} / {results.length}</span>
              <button className={control} type="button" disabled={index === results.length - 1} onClick={() => select(results[index + 1].id)}>Câu sau <ArrowRight size={16} /></button>
            </div>
          </footer>
        </article>
      ) : <p role="status" className="rounded-xl bg-white p-5 text-slate-700">Không tìm thấy câu hỏi phù hợp.</p>}
    </section>
  );
}
