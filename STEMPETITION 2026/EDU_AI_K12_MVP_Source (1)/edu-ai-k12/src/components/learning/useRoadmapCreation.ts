import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../../services/account';
import type { RoadmapGenerationInput } from './roadmapTypes';

interface Job {
  id:string;
  status:'active'|'failed'|'complete';
  phase:string;
  objective:number;
  total:number;
  busy:boolean;
  error:string|null;
  retryable:boolean;
}

function describe(job: Job) {
  const index = job.total ? `${job.objective}/${job.total}` : '';
  switch (job.phase) {
    case 'sources': return 'Đang đối chiếu Kho kiến thức và Phòng thí nghiệm…';
    case 'outline': return 'Đang chia các mục tiêu học tập…';
    case 'lesson': return `Đang soạn bài học ${index}…`;
    case 'practice': return `Đang tạo bài tập ${index}…`;
    case 'review_outline': return 'Đang xác minh kết cấu lộ trình…';
    case 'review': return `Đang giải thử và kiểm tra mục tiêu ${index}…`;
    default: return 'Đang lưu lộ trình…';
  }
}

export function useRoadmapCreation(active: boolean, onComplete: (id:string)=>void) {
  const [job,setJob]=useState<Job|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  const loaded=useRef(false);
  const lastRequest=useRef<{payload:string; id:string}|null>(null);
  const fetching=useRef(false);

  useEffect(()=>{
    if (!active || loaded.current) return;
    loaded.current=true;
    void request('roadmap/generation').then((data:Job|null)=>{
      if (data?.status!=='complete') setJob(previous=>previous??data);
    }).catch(()=>{ loaded.current=false; });
  },[active]);

  const advance=useCallback(async(id:string,retrying=false)=>{
    if (fetching.current) return;
    fetching.current=true;
    setError('');
    try {
      const next:Job=await request(`roadmap/generation/${id}/advance`,{retry:retrying});
      setJob(next);
      if (next.status==='complete') onComplete(next.id);
    } catch (cause) {
      setError(cause instanceof Error?cause.message:'Mất kết nối khi tạo lộ trình.');
    } finally {
      fetching.current=false;
    }
  },[onComplete]);

  useEffect(()=>{
    if (job?.status!=='active' || error) return;
    const timer=window.setTimeout(()=>void advance(job.id),job.busy?2000:100);
    return ()=>window.clearTimeout(timer);
  },[job,error,retry,advance]);

  async function start(input:RoadmapGenerationInput) {
    if (busy || job?.status==='active' || fetching.current) return;
    setBusy(true); setError('');
    const payload=JSON.stringify(input);
    if (lastRequest.current?.payload!==payload) lastRequest.current={payload,id:crypto.randomUUID()};
    try {
      const next:Job=await request('roadmap/generation',{id:lastRequest.current.id,plan:input});
      setJob(next);
      lastRequest.current=null;
      if (next.status==='complete') onComplete(next.id);
    } catch (cause) {
      setError(cause instanceof Error?cause.message:'Chưa thể khởi tạo lộ trình.');
    } finally { setBusy(false); }
  }

  function resume() {
    if (job?.status==='failed') void advance(job.id,true);
    else { setError(''); setRetry(value=>value+1); }
  }

  const savedError = job?.error === 'Gemini trả về bản nháp lộ trình sai cấu trúc.'
    ? 'Bản nháp ở bước trước thiếu hoặc sai định dạng dữ liệu. Bấm “Tiếp tục từ bước đã lưu” để tạo lại phần đó.'
    : job?.error;
  return {
    start, resume, hasJob: job?.status==='active'||job?.status==='failed',
    running:busy||job?.status==='active', error:error||savedError||'',
    canResume: Boolean((job?.status==='active'&&error) || (job?.status==='failed'&&job.retryable)),
    phase:job?.status==='active'?describe(job):'',
  };
}
