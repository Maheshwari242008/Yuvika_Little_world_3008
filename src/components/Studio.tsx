// Upload forms and gallery management, shared by the dashboard and Dreamland.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Eye, EyeOff, Pencil, Trash2, UploadCloud, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { type Album, type Pending, MOMENTS, deleteAlbum, deletePhoto, isAudio, loadAlbums, niceDate, sectionAlbum, uploadAll } from '../lib/memories';
import type { Photo } from '../lib/types';
import { Modal } from './Gallery';

const fail = (e: unknown) => toast.error((e as Error).message || 'Something went wrong. Please try again.');

function Picker({ items, setItems, audio }: { items: Pending[]; setItems: React.Dispatch<React.SetStateAction<Pending[]>>; audio?: boolean }) {
  const add = (list: FileList | null) => {
    const files = Array.from(list || []);
    const ok = files.filter(f => audio ? f.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name) : f.type.startsWith('image/'));
    if (ok.length < files.length) toast.error(`Some files were skipped: choose ${audio ? 'audio' : 'photo'} files only.`);
    setItems(p => [...p, ...ok.map(file => ({ id: crypto.randomUUID(), file, caption: '', preview: URL.createObjectURL(file) }))]);
  };
  return <>
    <label className="dropzone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); add(e.dataTransfer.files); }}>
      <UploadCloud size={30} /><b>{audio ? 'Choose recordings' : 'Choose photos'}</b><span>You can pick several at once</span>
      <input type="file" accept={audio ? 'audio/*' : 'image/*'} multiple hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
    </label>
    {items.length > 0 && <div className="pending-grid">{items.map(p => <div key={p.id} className="pending-item">
      {audio ? <audio controls src={p.preview} /> : <img src={p.preview} alt={p.file.name} />}
      <button type="button" className="pending-x" aria-label={`Remove ${p.file.name}`} onClick={() => { URL.revokeObjectURL(p.preview); setItems(l => l.filter(i => i.id !== p.id)); }}><X size={14} /></button>
      <input placeholder="Caption (optional)" aria-label="Caption" value={p.caption} onChange={e => setItems(l => l.map(i => i.id === p.id ? { ...i, caption: e.target.value } : i))} />
    </div>)}</div>}
  </>;
}

const Progress = ({ done, total }: { done: number; total: number }) =>
  <div className="progress" role="status"><i style={{ width: `${total ? (done / total) * 100 : 100}%` }} /><span>Saving {done} of {total}…</span></div>;

/** Photo (or audio) tiles with caption edit, show/hide and delete. */
function Manage({ photos, reload, move }: { photos: Photo[]; reload: () => void; move?: (p: Photo) => React.ReactNode }) {
  const update = async (p: Photo, patch: Partial<Photo>) => {
    const { error } = await supabase!.from('photos').update(patch).eq('id', p.id);
    if (error) fail(error); else { toast.success('Saved.'); reload(); }
  };
  return <div className="manage-grid">{photos.map(p => <div key={p.id} className={`manage-item ${p.is_published ? '' : 'hidden'}`}>
    {isAudio(p) ? <audio controls preload="none" src={p.secure_url!} /> : <img src={p.secure_url!} alt={p.caption || ''} loading="lazy" />}
    <input key={p.caption} defaultValue={p.caption || ''} placeholder="Caption" aria-label="Caption (saves when you leave the box)" onBlur={e => e.target.value.trim() !== (p.caption || '') && update(p, { caption: e.target.value.trim() || null })} />
    {move?.(p)}
    <div className="manage-actions">
      <button type="button" onClick={() => update(p, { is_published: !p.is_published })} title={p.is_published ? 'Hide from website' : 'Show on website'}>{p.is_published ? <Eye size={16} /> : <EyeOff size={16} />}</button>
      <button type="button" title="Delete" onClick={() => confirm('Delete this permanently?') && deletePhoto(p).then(() => toast.success('Deleted.'), fail).finally(reload)}><Trash2 size={16} /></button>
    </div>
  </div>)}</div>;
}
export { Manage };

/** Create or edit one outing / celebration, with its photos. */
export function EventForm({ type, album, onSaved }: { type: 'outing' | 'moment'; album?: Album; onSaved: () => void }) {
  const outing = type === 'outing';
  const [f, setF] = useState({ title: album?.title || '', date: album?.event_date || '', description: album?.description || '', kind: album?.kind || (outing ? 'outing' : '') });
  const [items, setItems] = useState<Pending[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [id, setId] = useState(album?.id);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !f.title.trim()) return fail(new Error('Please enter a name.'));
    setProgress(0);
    try {
      const row = { title: f.title.trim(), event_date: f.date || null, description: f.description.trim() || null, kind: f.kind };
      const res = id ? await supabase.from('albums').update(row).eq('id', id).select('id').single()
        : await supabase.from('albums').insert({ ...row, slug: crypto.randomUUID(), is_published: true }).select('id').single();
      if (res.error) throw res.error;
      setId(res.data.id); // a retry after a failed photo must not create a second event
      const { failed, message } = await uploadAll(items, res.data.id, 0, setProgress);
      setItems(failed);
      if (failed.length) toast.error(`Details saved, but ${failed.length} photo(s) failed: ${message}. Press save to retry.`);
      else {
        toast.success(outing ? 'Outing saved.' : 'Moment saved.');
        if (!album) { setF({ title: '', date: '', description: '', kind: outing ? 'outing' : '' }); setId(undefined); }
      }
      onSaved();
    } catch (err) { fail(err); }
    setProgress(null);
  }

  return <form className="editor-card" onSubmit={save}>
    <h2>{album ? `Edit ${album.title}` : outing ? 'Add outing' : 'Add a special moment'}</h2>
    {!outing && <label>Category<select value={f.kind} onChange={set('kind')} required><option value="" disabled>Choose a category</option>{MOMENTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
    <label>{outing ? 'Place name' : 'Event title'}<input value={f.title} onChange={set('title')} required /></label>
    <label>Date (optional)<input type="date" value={f.date} onChange={set('date')} /></label>
    <label>Memory description (optional)<textarea value={f.description} onChange={set('description')} /></label>
    <Picker items={items} setItems={setItems} />
    {progress !== null && <Progress done={progress} total={items.length} />}
    <button className="primary-button" disabled={progress !== null}>{outing ? 'Save outing' : 'Save moment'}</button>
  </form>;
}

export function EventSection({ type }: { type: 'outing' | 'moment' }) {
  const [list, setList] = useState<Album[]>([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [editId, setEditId] = useState<string | null>(null);
  const load = useCallback(() => { loadAlbums('kind', type === 'outing' ? ['outing'] : MOMENTS.map(m => m[0]), false).then(setList, fail); }, [type]);
  useEffect(load, [load]);
  const editing = list.find(a => a.id === editId);
  const close = useCallback(() => setEditId(null), []);
  return <>
    <EventForm type={type} onSaved={load} />
    <div className="editor-card">
      <h2>Saved {type === 'outing' ? 'outings' : 'moments'}</h2>
      <input className="search" placeholder="Search by name" aria-label="Search by name" value={q} onChange={e => setQ(e.target.value)} />
      {type === 'moment' && <div className="chips">{[['all', 'All'], ...MOMENTS].map(([v, l]) => <button type="button" key={v} className={cat === v ? 'on' : ''} onClick={() => setCat(v)}>{l}</button>)}</div>}
      {!list.length && <p>Nothing saved yet. Add the first one above.</p>}
      {list.filter(a => a.title.toLowerCase().includes(q.toLowerCase()) && (cat === 'all' || a.kind === cat)).map(a => <div key={a.id} className="row">
        {a.photos[0] ? <img src={a.photos[0].secure_url!} alt="" /> : <span />}
        <div><b>{a.title}</b><small>{[MOMENTS.find(m => m[0] === a.kind)?.[1], niceDate(a.event_date), `${a.photos.length} photos`].filter(Boolean).join(', ')}</small></div>
        <button type="button" className="round" aria-label={`Edit ${a.title}`} onClick={() => setEditId(a.id)}><Pencil size={16} /></button>
        <button type="button" className="round" aria-label={`Delete ${a.title}`} onClick={() => confirm(`Delete "${a.title}" and all its photos?`) && deleteAlbum(a).then(() => toast.success('Deleted.'), fail).finally(load)}><Trash2 size={16} /></button>
      </div>)}
    </div>
    {editing && <Modal onClose={close}><EventForm type={type} album={editing} onSaved={load} /><Manage photos={editing.photos} reload={load} /></Modal>}
  </>;
}

/** A section with one fixed collection: months, memory wall, family, voices, family picture. */
export function CollectionSection({ slug, title, hint, months, audio }: { slug: string; title: string; hint: string; months?: boolean; audio?: boolean }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [items, setItems] = useState<Pending[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [month, setMonth] = useState(1);
  const [q, setQ] = useState('');
  const load = useCallback(() => { loadAlbums('slug', [slug], false).then(a => setPhotos(a[0]?.photos.slice().reverse() || []), fail); }, [slug]);
  useEffect(load, [load]);

  async function save() {
    setProgress(0);
    try {
      const { failed, message } = await uploadAll(items, await sectionAlbum(slug, title), months ? month : 0, setProgress, audio);
      setItems(failed);
      if (failed.length) toast.error(`${failed.length} upload(s) failed: ${message}`); else toast.success(`Saved to ${title}.`);
      load();
    } catch (e) { fail(e); }
    setProgress(null);
  }
  const options = <>{months && photos.some(p => !p.sort_order) && <option value={0}>No month</option>}{Array.from({ length: 12 }, (_, n) => <option key={n} value={n + 1}>Month {n + 1}</option>)}</>;
  const shown = photos.filter(p => (!months || p.sort_order === month || !p.sort_order) && (p.caption || '').toLowerCase().includes(q.toLowerCase()));
  return <div className="editor-card">
    <h2>{title}</h2><p>{hint}</p>
    {months && <label>Month<select value={month} onChange={e => setMonth(+e.target.value)}>{Array.from({ length: 12 }, (_, n) => <option key={n} value={n + 1}>Month {n + 1}</option>)}</select></label>}
    <Picker items={items} setItems={setItems} audio={audio} />
    {progress !== null && <Progress done={progress} total={items.length} />}
    {items.length > 0 && <button type="button" className="primary-button" disabled={progress !== null} onClick={save}>Save {items.length} to {months ? `Month ${month}` : title}</button>}
    <input className="search" placeholder="Search captions" aria-label="Search captions" value={q} onChange={e => setQ(e.target.value)} />
    {!shown.length && <p>Nothing here yet.</p>}
    <Manage photos={shown} reload={load} move={months ? p => <select aria-label="Month" value={p.sort_order} onChange={async e => { const { error } = await supabase!.from('photos').update({ sort_order: +e.target.value }).eq('id', p.id); if (error) fail(error); else load(); }}>{options}</select> : undefined} />
  </div>;
}