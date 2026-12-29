import { useEffect, useRef, useState } from 'react';
import { periodicElementId } from '../../data/chemistry/periodicLinks';

interface ChemistryLabViewProps { initialModelId?: string }

export function ChemistryLabView({ initialModelId }: ChemistryLabViewProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(820);
  const elementId = periodicElementId(initialModelId);
  const z = elementId ? Number(elementId.slice(8)) : undefined;
  const url = `/models/periodic/index.html?embed=1${z ? `&z=${z}` : ''}`;

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type !== 'edumind-periodic-height') return;
      const requested = Number(event.data.height);
      if (Number.isFinite(requested)) setHeight(Math.max(720, Math.min(1600, requested)));
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  return (
    <iframe
      ref={frame}
      title="Bảng tuần hoàn 118 nguyên tố hóa học và mô hình nguyên tử 3D"
      src={url}
      style={{ width: '100%', height, border: 0, display: 'block', background: 'transparent' }}
      className="rounded-2xl"
    />
  );
}
