-- Additive only: nothing is dropped or overwritten. Run once in the Supabase SQL Editor.
alter table public.albums add column if not exists kind text, add column if not exists event_date date;

-- Copy old Special Moments into the new structure (originals stay in special_events).
insert into public.albums (title, slug, description, event_date, kind, is_published)
select title, 'moment-' || id, description, event_date, 'other', is_published from public.special_events
on conflict (slug) do nothing;
insert into public.photos (album_id, secure_url, cloudinary_public_id, is_published)
select a.id, e.image_url, e.image_public_id, e.is_published
from public.special_events e join public.albums a on a.slug = 'moment-' || e.id
where e.image_url is not null and not exists (select 1 from public.photos p where p.album_id = a.id)
on conflict do nothing;
