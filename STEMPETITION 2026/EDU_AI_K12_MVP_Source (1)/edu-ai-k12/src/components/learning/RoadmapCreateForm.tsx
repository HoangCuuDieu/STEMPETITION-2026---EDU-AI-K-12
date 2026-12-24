import { useState, type FormEvent } from 'react';
import { ArrowLeft, Flag, Save } from 'lucide-react';

interface RoadmapDraft {
  goal: string;
  subject: string;
  objectiveCount: string;
  preferences: string;
}

const emptyDraft: RoadmapDraft = {goal:'', subject:'', objectiveCount:'', preferences:''};
const fieldClass = 'w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100';

function loadDraft(key: string): RoadmapDraft {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return emptyDraft;
    const saved: Partial<RoadmapDraft> | null = JSON.parse(raw);
    return {
      goal: typeof saved?.goal === 'string' ? saved.goal : '',
      subject: typeof saved?.subject === 'string' ? saved.subject : '',
      objectiveCount: typeof saved?.objectiveCount === 'string' ? saved.objectiveCount : '',
      preferences: typeof saved?.preferences === 'string' ? saved.preferences : '',
    };
  } catch {
    return emptyDraft;
  }
}

export function RoadmapCreateForm({accountId, subjects, onBack}: {
  accountId: string;
  subjects: readonly string[];
  onBack: () => void;
}) {
  const storageKey = `edumind.roadmap.${accountId}.creation-draft`;
  const [draft, setDraft] = useState(() => loadDraft(storageKey));
  const [feedback, setFeedback] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);

  function update(field: keyof RoadmapDraft, value: string) {
    setDraft(previous => ({...previous, [field]:value}));
    setFeedback('');
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.goal.trim()) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({...draft, goal:draft.goal.trim(), preferences:draft.preferences.trim()}));
      setSaveFailed(false);
      setFeedback('Đã lưu bản nháp trên thiết bị này.');
    } catch {
      setSaveFailed(true);
      setFeedback('Chưa thể lưu bản nháp trên thiết bị này.');
    }
  }

  return <section className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="roadmap-create-title">
    <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:underline">
      <ArrowLeft size={17}/> Quay lại
    </button>
    <div className="mb-6 flex items-center gap-3 border-b border-indigo-100 pb-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-yellow-300 via-yellow-400 to-amber-500 text-white shadow-sm"><Flag size={24}/></span>
      <div><h2 id="roadmap-create-title" className="text-xl font-extrabold">Tạo lộ trình học tập</h2>
        <p className="mt-1 text-sm text-slate-600">Cho Trợ lý AI biết bạn muốn học gì và học theo cách nào.</p></div>
    </div>
    <form onSubmit={save} className="space-y-6">
      <div>
        <label htmlFor="roadmap-goal" className="mb-2 block font-bold text-slate-900">Mục tiêu trọng tâm <span className="text-red-500">*</span></label>
        <textarea id="roadmap-goal" required maxLength={2000} rows={4} value={draft.goal} onChange={event=>update('goal',event.target.value)}
          placeholder="Ví dụ: Tôi muốn hiểu chuyển động thẳng biến đổi đều từ cơ bản và tự giải được các bài toán về vận tốc, gia tốc, quãng đường." className={fieldClass + ' min-h-28 resize-y'}/>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="roadmap-subject" className="mb-2 block font-semibold">Môn học</label>
          <select id="roadmap-subject" value={draft.subject} onChange={event=>update('subject',event.target.value)} className={fieldClass}>
            <option value="">Để Trợ lý AI xác định</option>
            {subjects.map(subject=><option key={subject} value={subject}>{subject}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="roadmap-count" className="mb-2 block font-semibold">Số mục tiêu nhỏ mong muốn</label>
          <input id="roadmap-count" type="number" min={1} step={1} value={draft.objectiveCount} onChange={event=>update('objectiveCount',event.target.value)}
            placeholder="Tự động đề xuất" className={fieldClass}/>
          <p className="mt-1.5 text-xs text-slate-500">Bạn có thể để trống để Trợ lý AI tự chia mục tiêu.</p>
        </div>
      </div>
      <div>
        <label htmlFor="roadmap-preferences" className="mb-2 block font-bold text-slate-900">Cá nhân hóa lộ trình</label>
        <p className="mb-2 text-sm text-slate-600">Mô tả kiến thức đã biết, mức độ khó, cách giải thích và dạng bài tập bạn muốn.</p>
        <textarea id="roadmap-preferences" maxLength={2000} rows={5} value={draft.preferences} onChange={event=>update('preferences',event.target.value)}
          placeholder="Ví dụ: Tôi chưa biết kiến thức nền tảng. Muốn học từ cơ bản đến nâng cao, có ví dụ thực tế, hình minh họa và nhiều bài trả lời ngắn để luyện tập." className={fieldClass + ' min-h-36 resize-y'}/>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-100 pt-4">
        <p role="status" className={`text-sm ${saveFailed?'text-red-600':feedback?'text-emerald-700':'text-slate-500'}`}>{feedback || 'Lưu yêu cầu trước khi tính năng tạo lộ trình bằng AI được kết nối.'}</p>
        <button type="submit" disabled={!draft.goal.trim()} className="ml-auto inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"><Save size={17}/> Lưu bản nháp</button>
      </div>
    </form>
  </section>;
}
