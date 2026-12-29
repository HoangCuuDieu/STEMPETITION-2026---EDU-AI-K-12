import { useEffect, useRef, useState } from 'react';

export function BiologyLabView() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(950);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type !== 'edumind-biology-height') return;
      const requested = Number(event.data.height);
      if (Number.isFinite(requested)) setHeight(Math.max(650, Math.min(2600, requested)));
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  return <iframe ref={frame}
    title="Sinh học – 15 cơ quan trong cơ thể người, mô hình giải phẫu 3D"
    src="/models/biology/index.html?embed=1"
    allow="fullscreen"
    style={{ width: '100%', height, border: 0, display: 'block', background: 'transparent' }}
    className="rounded-2xl" />;
}
