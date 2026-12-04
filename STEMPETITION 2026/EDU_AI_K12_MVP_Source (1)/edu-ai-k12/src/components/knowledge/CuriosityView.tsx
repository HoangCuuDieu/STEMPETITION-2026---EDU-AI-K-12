import { ChevronDown, Lightbulb } from 'lucide-react';
import questions from '../../data/curiosityQuestions.json';

const topics = new Map<string, typeof questions>();
for (const entry of questions) {
  const entries = topics.get(entry.topic);
  if (entries) entries.push(entry);
  else topics.set(entry.topic, [entry]);
}

export function CuriosityView() {
  return (
    <section aria-labelledby="curiosity-heading" className="mx-auto max-w-4xl space-y-6">
      <header className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <span className="rounded-xl bg-amber-100 p-2.5 text-amber-800">
          <Lightbulb size={24} aria-hidden="true" />
        </span>
        <div>
          <h1 id="curiosity-heading" className="text-2xl font-extrabold text-slate-900">Câu hỏi lý thú</h1>
          <p className="mt-1 text-sm text-slate-700">Chọn một câu hỏi để xem lời giải thích và liên hệ thực tế.</p>
        </div>
      </header>
      {[...topics].map(([topic, entries]) => (
        <section key={topic} className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{topic}</h2>
          {entries.map((entry) => (
            <details key={entry.id} className="group overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 font-semibold text-slate-900 hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden sm:px-5">
                <span>{entry.question}</span>
                <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-indigo-700 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <div className="space-y-4 border-t border-indigo-100 p-4 text-sm leading-relaxed text-slate-700 sm:p-5 sm:text-base">
                <div>
                  <h3 className="mb-1 font-semibold text-slate-900">Giải thích</h3>
                  <p>{entry.explanation}</p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-3 sm:p-4">
                  <h3 className="mb-1 font-semibold text-indigo-900">Liên hệ và mở rộng</h3>
                  <p>{entry.extension}</p>
                </div>
              </div>
            </details>
          ))}
        </section>
      ))}
    </section>
  );
}
