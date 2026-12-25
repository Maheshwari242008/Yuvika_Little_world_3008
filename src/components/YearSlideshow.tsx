import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { toast } from 'sonner';
import { loadAlbums, MOMENTS, MAX_YEAR, SLIDE_PREFIX, SLUG, type Album } from '../lib/memories';
import { ageFromBirthday } from '../lib/age';
import { useProfile } from './ProfileProvider';

type Slide = { url: string; text: string; order: string };
const SECONDS = 4;

/** Groups photos by year of age: Year 1 is birth to first birthday. */
function byYear(albums: Album[], birthday: string) {
  const years: Record<number, Slide[]> = {};
  for (const a of albums) {
    const first = a.slug === SLUG.year;
    const direct = a.slug.startsWith(SLIDE_PREFIX);
    let year = 1;
    if (direct) year = Number(a.slug.slice(SLIDE_PREFIX.length));
    else if (!first) {
      const age = a.event_date ? ageFromBirthday(birthday, new Date(`${a.event_date}T00:00:00`)) : null;
      if (!age) continue; // no date, so we cannot tell which year it belongs to
      year = age.years + 1;
    }
    for (const p of a.photos) {
      const month = String(p.sort_order).padStart(2, '0');
      (years[year] ||= []).push({
        url: p.secure_url!,
        text: p.caption || (direct ? '' : first ? (p.sort_order ? `Month ${p.sort_order}` : '') : a.title),
        // First 12 Months photos (by month) come before dated events.
        order: first ? `0-${month}` : direct ? '2' : `1-${a.event_date}`,
      });
    }
  }
  Object.values(years).forEach(list => list.sort((x, y) => x.order.localeCompare(y.order)));
  return years;
}

export default function YearSlideshow() {
  const { profile } = useProfile();
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const slideSlugs = Array.from({ length: MAX_YEAR }, (_, n) => `${SLIDE_PREFIX}${n + 1}`);
    Promise.all([loadAlbums('slug', [SLUG.year, ...slideSlugs]), loadAlbums('kind', ['outing', ...MOMENTS.map(m => m[0])])])
      .then(([a, b]) => setAlbums([...a, ...b]), () => { setAlbums([]); toast.error('Could not load the slideshow photos.'); });
  }, []);

  const years = byYear(albums || [], profile.birthday);
  const [x0, setX0] = useState<number | null>(null);
  const go = (d: number) => setI(n => slides ? (n + d + slides.length) % slides.length : 0);

  useEffect(() => {
    if (!slides || !playing) return;
    const t = setTimeout(() => go(1), SECONDS * 1000);
    return () => clearTimeout(t);
  }, [slides, playing, i]);

  useEffect(() => {
    if (!slides) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setSlides(null); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const [openYear, setOpenYear] = useState('');
  const start = (year: string, list: Slide[]) => { setOpenYear(year); setI(0); setPlaying(true); setSlides(list); };
  const slide = slides?.[i];
  if (!albums) return <p className="loading">Gathering precious moments…</p>;
  if (!Object.keys(years).length) return <p>No photos yet. Add some from Creator Login and they will play here.</p>;

  return <>
    <div className="yearbooks">
      {Object.entries(years).map(([y, list]) => <button type="button" className="yearbook" key={y} onClick={() => start(y, list)} aria-label={`Play Year ${y}, ${list.length} photos`}>
        <span className="yearbook-stack">
          {[2, 1, 0].map(n => list[n] && <img key={n} className={`print print-${n}`} src={list[n].url} alt="" loading="lazy" />)}
          <span className="yearbook-play"><Play size={22} fill="currentColor" /></span>
        </span>
        <b>Year {y}</b>
        <small>{list.length} {list.length === 1 ? 'photo' : 'photos'}</small>
      </button>)}
    </div>
    {slide && createPortal(<div className="show" role="dialog" aria-modal="true" aria-label={`Year ${openYear} slideshow`}>
      <img className="show-backdrop" src={slide.url} alt="" />
      <div className="show-top">
        <b>Year {openYear}</b><small>{i + 1} of {slides!.length}</small>
        <button type="button" className="show-btn" onClick={() => setSlides(null)} aria-label="Close slideshow"><X size={18} /></button>
      </div>
      <div className="show-progress"><i key={`${i}-${playing}`} className={playing ? 'run' : ''} style={{ animationDuration: `${SECONDS}s` }} /></div>
      <div className="show-stage" onPointerDown={e => setX0(e.clientX)} onPointerUp={e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) go(e.clientX < x0 ? 1 : -1); setX0(null); }}>
        <img key={slide.url} className="show-img" src={slide.url} alt={slide.text || 'Memory'} draggable={false} />
      </div>
      <p className="show-caption">{slide.text}</p>
      <div className="show-controls">
        <button type="button" className="show-btn" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft size={20} /></button>
        <button type="button" className="show-btn big" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={22} /> : <Play size={22} />}</button>
        <button type="button" className="show-btn" onClick={() => go(1)} aria-label="Next photo"><ChevronRight size={20} /></button>
      </div>
      <div className="show-strip">
        {slides!.map((s, n) => <button type="button" key={s.url} className={n === i ? 'on' : ''} ref={el => { if (n === i) el?.scrollIntoView({ block: 'nearest', inline: 'center' }); }} onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`}><img src={s.url} alt="" loading="lazy" /></button>)}
      </div>
    </div>, document.body)}
  </>;
}