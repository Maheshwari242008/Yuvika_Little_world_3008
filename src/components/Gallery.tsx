import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Photo } from '../lib/types';

export function Modal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return createPortal(<div className="modal" role="dialog" aria-modal="true" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="sheet"><button type="button" className="round sheet-x" onClick={onClose} aria-label="Close"><X size={18} /></button>{children}</div>
  </div>, document.body);
}

export default function Gallery({ photos }: { photos: Photo[] }) {
  const [i, setI] = useState<number | null>(null);
  const [x0, setX0] = useState(0);
  const go = (d: number) => setI(n => n === null ? n : (n + d + photos.length) % photos.length);
  const open = i !== null ? photos[i] : null;
  useEffect(() => {
    if (i === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); if (e.key === 'Escape') { e.stopImmediatePropagation(); setI(null); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
  return <>
    <div className="thumbs">{photos.map((p, n) => <button type="button" key={p.id} onClick={() => setI(n)}>
      <img src={p.secure_url!} alt={p.caption || 'Memory'} loading="lazy" />{p.caption && <span>{p.caption}</span>}
    </button>)}</div>
    {open && createPortal(<div className="lightbox" role="dialog" aria-modal="true" onPointerDown={e => setX0(e.clientX)} onPointerUp={e => Math.abs(e.clientX - x0) > 60 && go(e.clientX < x0 ? 1 : -1)}>
      <button type="button" className="round sheet-x" onClick={() => setI(null)} aria-label="Close photo"><X size={18} /></button>
      <img src={open.secure_url!} alt={open.caption || 'Memory'} draggable={false} />
      <div>
        <button type="button" className="round" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft size={18} /></button>
        <p>{open.caption} <small>{i! + 1} / {photos.length}</small></p>
        <button type="button" className="round" onClick={() => go(1)} aria-label="Next photo"><ChevronRight size={18} /></button>
      </div>
    </div>, document.body)}
  </>;
}
