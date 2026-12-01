import { fetchWithGeminiRetry } from './geminiRetry';
import { createContext } from 'react';
export interface Account { id: string; name: string; grade?: number; first_login?: boolean }
// Each batch covers document readiness and API requests, including overlapping loads.
let pending = 0;
let completed = 0;
export function startLoad() {
  if (!pending) completed = 0;
  pending++;
  const bar = document.getElementById('page-progress');
  function paint() {
    if (bar) bar.style.transform = 'scaleX(' + (pending ? .08 + .84 * completed / (pending + completed) : 1) + ')';
  }
  paint();
  return () => { pending--; completed++; paint(); };
}
if (document.readyState !== 'complete') {
  window.addEventListener('load', startLoad(), {once: true});
}
export async function request(path: string, body?: FormData | Record<string, unknown>, onRetry?: () => void) {
  const finish = startLoad();
  try {
    const headers: Record<string, string> = {};
    if (body) headers['X-Requested-With'] = 'XMLHttpRequest';
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const response = await fetchWithGeminiRetry(() => fetch('/api/' + path, {
      method: body ? 'POST' : 'GET', headers, credentials: 'same-origin',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }), onRetry);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Yêu cầu thất bại (' + response.status + ').');
    return data;
  } finally { finish(); }
}


export const AccountContext = createContext<Account | null>(null);

