-- Family profile fields and Cloudinary-backed photo metadata.
-- Image binaries live in Cloudinary; Supabase stores only URLs and metadata.
alter table public.profiles
  add column if not exists grandma_name text,
  add column if not exists grandpa_name text,
  add column if not exists babai_name text,
  add column if not exists profile_photo_path text,
  add column if not exists profile_photo_url text,
  add column if not exists profile_photo_public_id text;

alter table public.photos
  add column if not exists cloudinary_public_id text,
  add column if not exists secure_url text,
  add column if not exists storage_path text;

-- Older starter schemas may have required these legacy fields.
alter table public.photos alter column cloudinary_public_id drop not null;
alter table public.photos alter column secure_url drop not null;

-- No Supabase Storage bucket is required for the Cloudinary upload workflow.
