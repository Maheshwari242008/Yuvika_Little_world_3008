import { supabase } from './supabase';
import { removeImage, uploadImage } from './storage';
import type { Photo } from './types';

export type Album = { id: string; title: string; slug: string; description: string | null; event_date: string | null; kind: string | null; created_at: string; photos: Photo[] };
export type Pending = { id: string; file: File; preview: string; caption: string };
export const SLUG = { year: 'first-year', portrait: 'family-portrait', wall: 'memory-wall', family: 'family-memories', voices: 'little-voices' } as const;
/** Photos uploaded directly for one year's slideshow live in an album per year. */
export const SLIDE_PREFIX = 'slideshow-year-';
export const MAX_YEAR = 50;
export const MOMENTS = [['birthday', '🎂 Birthdays'], ['festival', '🪔 Festivals'], ['family-outing', '👨‍👩‍👧 Family Outings'], ['weekend', '🌈 Weekends'], ['other', '🎉 Other celebrations']] as const;
export const niceDate = (d?: string | null) => d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
export const isAudio = (p: Photo) => !!p.secure_url?.includes('/video/upload/');

function db() { if (!supabase) throw new Error('Supabase is not configured.'); return supabase; }

export async function allPhotos(albumIds?: string[]) {
  const out: Photo[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db().from('photos').select('*').order('created_at').order('id').range(from, from + 999);
    if (albumIds) q = q.in('album_id', albumIds);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...(data as Photo[]));
    if (data.length < 1000) return out;
  }
}

/** Albums (by slug or kind) with their photos. Visitors only get published items. */
export async function loadAlbums(by: 'slug' | 'kind', values: string[], publicOnly = true): Promise<Album[]> {
  if (!supabase) return [];
  let q = supabase.from('albums').select('*').in(by, values).order('created_at').order('id');
  if (publicOnly) q = q.eq('is_published', true);
  const { data, error } = await q;
  if (error) throw error;
  const photos = data.length ? await allPhotos(data.map(a => a.id)) : [];
  return (data as Album[]).map(a => ({ ...a, photos: photos.filter(p => p.album_id === a.id && p.secure_url && (!publicOnly || p.is_published)) }));
}

/** Returns a fixed section album, creating it on first use. */
export async function sectionAlbum(slug: string, title: string) {
  const { error } = await db().from('albums').upsert({ slug, title, is_published: true }, { onConflict: 'slug', ignoreDuplicates: true });
  if (error) throw error;
  const found = await db().from('albums').select('id').eq('slug', slug).single();
  if (found.error) throw found.error;
  return found.data.id as string;
}

/** Uploads one by one; returns the items that failed so the form can keep them. */
export async function uploadAll(items: Pending[], albumId: string, sortOrder: number, onStep: (done: number) => void, audio = false) {
  const failed: Pending[] = []; let message = '';
  for (const [n, item] of items.entries()) {
    const kind = audio ? 'video' : 'image';
    try {
      const a = await uploadImage(item.file, 'gallery', kind);
      const { error } = await db().from('photos').insert({ album_id: albumId, cloudinary_public_id: a.public_id, secure_url: a.secure_url, caption: item.caption.trim() || null, sort_order: sortOrder, is_published: true });
      if (error) { await removeImage(a.public_id, kind).catch(() => {}); throw error; }
    } catch (e) { failed.push(item); message = (e as Error).message; }
    onStep(n + 1);
  }
  return { failed, message };
}

export async function deletePhoto(p: Photo) {
  // Row first: a failed file cleanup must never leave a broken picture on the site.
  const { error } = await db().from('photos').delete().eq('id', p.id);
  if (error) throw error;
  if (p.cloudinary_public_id) await removeImage(p.cloudinary_public_id, isAudio(p) ? 'video' : 'image');
}

export async function deleteAlbum(a: Album) {
  for (const p of a.photos) await deletePhoto(p);
  const { error } = await db().from('albums').delete().eq('id', a.id);
  if (error) throw error;
}