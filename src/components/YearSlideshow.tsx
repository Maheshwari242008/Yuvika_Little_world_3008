import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { toast } from 'sonner';
import { loadAlbums, MOMENTS, SLIDE_PREFIX, SLUG, type Album } from '../lib/memories';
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
    const slideSlugs = Array.from({ length: 18 }, (_, n) => `${SLIDE_PREFIX}${n + 1}`);
    Promise.all([loadAlbums('slug', [SLUG.year, ...slideSlugs]), loadAlbums('kind', ['outing', ...MOMENTS.map(m => m[0])])])
      .then(([a, b]) => setAlbums([...a, ...b]), () => { setAlbums([]); toast.error('Could not load the slideshow photos.'); });
  }, []);

  const years = byYear(albums || [], profile.birthday);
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

  const start = (list: Slide[]) => { setI(0); setPlaying(true); setSlides(list); };
  const slide = slides?.[i];
  if (!albums) return <p className="loading">Gathering precious moments…</p>;
  if (!Object.keys(years).length) return <p>No photos yet. Add some from Creator Login and they will play here.</p>;

  return <>
    <div className="chips">
      {Object.entries(years).map(([y, list]) => <button type="button" key={y} onClick={() => start(list)}>▶ Play Year {y}</button>)}
    </div>
    {slide && createPortal(<div className="lightbox" role="dialog" aria-modal="true" aria-label="Slideshow">
      <button type="button" className="round sheet-x" onClick={() => setSlides(null)} aria-label="Close slideshow"><X size={18} /></button>
      <img key={slide.url} className="show-img" src={slide.url} alt={slide.text || 'Memory'} />
      <p>{slide.text} <small>{i + 1} / {slides!.length}</small></p>
      <div>
        <button type="button" className="round" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft size={18} /></button>
        <button type="button" className="round" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <button type="button" className="round" onClick={() => go(1)} aria-label="Next photo"><ChevronRight size={18} /></button>
      </div>
    </div>, document.body)}
  </>;
}