import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { albumPhotos, YEAR } from '../lib/albums';
import Gallery from '../components/Gallery';
import type { Photo } from '../lib/types';

export default function FirstYear() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => { albumPhotos(YEAR).then(setPhotos); }, []);
  const go = (n: number) => setI((n + 12) % 12);
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => go(i + 1), 5000);
    return () => clearTimeout(t);
  }, [i, auto]);
  const month = photos.filter(x => x.sort_order === i + 1);
  const p = month[0];
  return (
    <section className="inner-page year">
      <div className="page-heading"><h1>Her first 12 months</h1><p className="section-lead">Twelve little chapters, one very big love.</p></div>
      <div className="slide-frame">
        <AnimatePresence mode="wait">
          <motion.figure key={i} initial={{ opacity: 0, x: 40, rotate: 1.5 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: -40, rotate: -1.5 }} transition={{ duration: 0.45 }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} onDragEnd={(_, d) => { if (Math.abs(d.offset.x) > 60) go(i + (d.offset.x < 0 ? 1 : -1)); }}>
            <div className="slide-img">
              {p ? <><img className="blur" src={p.secure_url!} alt="" /><img src={p.secure_url!} alt={p.caption || `Month ${i + 1}`} draggable={false} /></> : <span>This month’s photo is waiting to be added ✨</span>}
            </div>
            <figcaption><h2>Month {i + 1}</h2>{p?.caption && <p>{p.caption}</p>}{p?.description && <small>{p.description}</small>}</figcaption>
          </motion.figure>
        </AnimatePresence>
      </div>
      <div className="slide-controls">
        <button onClick={() => go(i - 1)} aria-label="Previous month"><ChevronLeft /></button>
        <button onClick={() => setAuto(!auto)} aria-label={auto ? 'Pause slideshow' : 'Play slideshow'}>{auto ? <Pause /> : <Play />}</button>
        <button onClick={() => go(i + 1)} aria-label="Next month"><ChevronRight /></button>
      </div>
      <div className="months">{Array.from({ length: 12 }, (_, n) => <button key={n} className={n === i ? 'on' : ''} onClick={() => go(n)} aria-label={`Month ${n + 1}`}>{n + 1}</button>)}</div>
      {month.length > 1 && <div onClickCapture={() => setAuto(false)}><Gallery key={i} photos={month} /></div>}
    </section>
  );
}
