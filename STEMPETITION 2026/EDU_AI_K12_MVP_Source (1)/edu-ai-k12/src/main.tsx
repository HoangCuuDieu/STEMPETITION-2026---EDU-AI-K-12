import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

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
