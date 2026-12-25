import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { ageFromBirthday } from '../lib/age';
import { supabase } from '../lib/supabase';
import { deleteAlbum, loadAlbums, MAX_YEAR, sectionAlbum, SLIDE_PREFIX } from '../lib/memories';
import { useProfile } from './ProfileProvider';
import { CollectionSection } from './Studio';

const title = (y: number) => `Year ${y} slideshow`;

/** Upload photos straight into one year's slideshow. Extra years can be added by number. */
export default function YearUploads() {
  const { profile } = useProfile();
  const current = Math.min((ageFromBirthday(profile.birthday)?.years ?? 0) + 1, MAX_YEAR);
  const [added, setAdded] = useState<number[]>([]);
  const [year, setYear] = useState(1);
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('albums').select('slug').like('slug', `${SLIDE_PREFIX}%`);
    if (error) return void toast.error(error.message);
    setAdded(data.map(a => Number(a.slug.slice(SLIDE_PREFIX.length))).filter(n => n >= 1 && n <= MAX_YEAR));
  }, []);
  useEffect(() => { load(); }, [load]);

  const years = [...new Set([...Array.from({ length: current }, (_, n) => n + 1), ...added])].sort((a, b) => a - b);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(custom);
    if (!Number.isInteger(n) || n < 1 || n > MAX_YEAR) return void toast.error(`Enter a year from 1 to ${MAX_YEAR}.`);
    setBusy(true);
    try {
      await sectionAlbum(`${SLIDE_PREFIX}${n}`, title(n));
      await load();
      setYear(n); setCustom('');
      toast.success(`Year ${n} is ready for photos.`);
    } catch (err) { toast.error((err as Error).message); }
    setBusy(false);
  }

  async function remove() {
    try {
      const [album] = await loadAlbums('slug', [`${SLIDE_PREFIX}${year}`], false);
      if (album?.photos.length) return void toast.error('Delete the photos in this year first.');
      if (album) await deleteAlbum(album);
      setYear(1); await load();
      toast.success(`Year ${year} removed.`);
    } catch (err) { toast.error((err as Error).message); }
  }

  return <>
    <div className="editor-card">
      <h2>Choose a year</h2>
      <div className="chips year-chips">
        {years.map(y => <button type="button" key={y} className={y === year ? 'on' : ''} aria-pressed={y === year} onClick={() => setYear(y)}>Year {y}</button>)}
      </div>
      <form className="year-add" onSubmit={add}>
        <input type="number" min={1} max={MAX_YEAR} inputMode="numeric" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Year number, e.g. 5" aria-label="Year number to add" required />
        <button className="primary-button" disabled={busy}><Plus size={18} /> Add year</button>
      </form>
      {year > current && <button type="button" className="year-remove" onClick={remove}><Trash2 size={15} /> Remove Year {year}</button>}
    </div>
    <CollectionSection key={year} slug={`${SLIDE_PREFIX}${year}`} title={title(year)} hint="Choose photos, then press Save. They play in the Slideshow tab." />
  </>;
}