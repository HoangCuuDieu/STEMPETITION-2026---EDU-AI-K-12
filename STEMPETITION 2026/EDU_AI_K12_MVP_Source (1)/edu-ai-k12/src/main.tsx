import {Component, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

class AppRecovery extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed: false};

  static getDerivedStateFromError() {
    return {failed: true};
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-slate-900">
        <section role="alert" className="max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold">EduMind STUDY gặp lỗi hiển thị</h1>
          <p className="mt-2 text-sm text-slate-700">Hãy tải lại trang để tiếp tục. Nội dung bạn chưa gửi có thể bị mất.</p>
          <button type="button" onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-violet-700 px-4 py-2 font-semibold text-white">
            Tải lại trang
          </button>
        </section>
      </main>
    );
  }
}

createRoot(document.getElementById('root')!).render(<AppRecovery><App /></AppRecovery>);

// The top ribbon tracks this document's first load, across all application views.
const progress = document.getElementById('page-progress');
if (progress) {
  const finish = () => { progress.style.width = '100%'; };
  if (document.readyState === 'complete') finish();
  else {
    progress.style.width = '65%';
    window.addEventListener('load', finish, { once: true });
  }
}
