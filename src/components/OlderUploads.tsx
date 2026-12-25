import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { SLIDE_PREFIX, SLUG, allPhotos, isAudio, sectionAlbum } from '../lib/memories';
import type { Photo } from '../lib/types';
import { Manage } from './Studio';

/** Photos saved before the sections existed ("No album" or a custom album). Nothing moves unless you choose. */
export default function OlderUploads() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const load = useCallback(() => {
    (async () => {
      const { data, error } = await supabase!.from('albums').select('id,slug,kind');
      if (error) throw error;
      const used = new Set(data.filter(a => a.kind || a.slug === SLUG.year || a.slug === SLUG.portrait || a.slug.startsWith(SLIDE_PREFIX)).map(a => a.id));
      setPhotos((await allPhotos()).filter(p => !used.has(p.album_id) && p.secure_url && !isAudio(p)));
    })().catch(e => toast.error(e.message));
  }, []);
  useEffect(load, [load]);
  async function moveTo(p: Photo, slug: string, title: string) {
    try {
      const { error } = await supabase!.from('photos').update({ album_id: await sectionAlbum(slug, title), sort_order: slug === SLUG.year ? 1 : 0 }).eq('id', p.id);
      if (error) throw error;
      toast.success(`Moved to ${title}.`); load();
    } catch (e) { toast.error((e as Error).message); }
  }
  const targets = [[SLUG.year, 'First 12 Months'], [SLUG.portrait, 'Family picture']];
  return <div className="editor-card"><h2>Older uploads</h2><p>{photos.length ? 'These are not in a section yet. Choose where each belongs.' : 'Every photo is in a section.'}</p>
    <Manage photos={photos} reload={load} move={p => <select aria-label="Move to section" value="" onChange={e => { const t = targets.find(x => x[0] === e.target.value)!; moveTo(p, t[0], t[1]); }}>
      <option value="" disabled>Move to…</option>{targets.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>} />
  </div>;
}