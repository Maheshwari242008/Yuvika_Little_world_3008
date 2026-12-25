alter table public.milestones add column if not exists image_url text, add column if not exists image_public_id text;
alter table public.special_events add column if not exists image_url text, add column if not exists image_public_id text;
