import { useEffect, useState } from 'react';
import { type Album, MOMENTS, loadAlbums, niceDate } from '../lib/memories';
import Gallery from '../components/Gallery';

function useAlbums(by: 'slug' | 'kind', values: string[]) {
  const [rows, setRows] = useState<Album[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { loadAlbums(by, values).then(setRows, e => { setError(e.message); setRows([]); }); }, [by, values.join()]);
  return { rows, error };
}

export function Moments() {
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const { rows, error } = useAlbums('kind', MOMENTS.map(m => m[0]));
  const shown = (rows || []).filter(a => (cat === 'all' || a.kind === cat) && a.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.event_date || '').localeCompare(a.event_date || ''));
  return <section className="inner-page">
    <div className="page-heading"><h1>Special Moments</h1></div>
    <div className="chips">{[['all', 'All'], ['birthday', '🎂 Birthdays'], ['festival', '🪔 Festivals']].map(([v, l]) => <button type="button" key={v} className={cat === v ? 'on' : ''} onClick={() => setCat(v)}>{l}</button>)}</div>
    <input className="search" placeholder="Search events" aria-label="Search events" value={q} onChange={e => setQ(e.target.value)} />
    {!rows ? <p className="loading">Gathering precious moments…</p> : error ? <p role="alert">Could not load: {error}</p> : !shown.length && <p>No moments here yet.</p>}
    {shown.map(a => <article key={a.id} className="event">
      <h2>{a.title}</h2>
      <p>{[niceDate(a.event_date), a.description].filter(Boolean).join('. ')}</p>
      <Gallery photos={a.photos} />
    </article>)}
  </section>;
}