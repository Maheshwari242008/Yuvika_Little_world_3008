import { supabase } from './supabase';
import type { Photo } from './types';
export const FAMILY = 'family-portrait', YEAR = 'first-year';
export async function albumPhotos(slug: string): Promise<Photo[]> {
  if (!supabase) return [];
  const { data: a } = await supabase.from('albums').select('id').eq('slug', slug).maybeSingle();
  if (!a) return [];
  const { data } = await supabase.from('photos').select('*').eq('album_id', a.id).eq('is_published', true).order('created_at', { ascending: false });
  return ((data || []) as Photo[]).filter(p => p.secure_url);
}
