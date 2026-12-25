# Yuvika's Little World

A responsive React + Vite + TypeScript family memory website starter, with three persistent visual themes and a private-by-default Supabase data model. Yuvika's supplied profile facts are prefilled; optional traits, milestones, and family memories are not fabricated.

## What's in this project

- Three complete theme palettes: Enchanted Fairy Garden (default), Little Princess Royal, Cotton Candy Dreamland. Theme preference persists in `localStorage` and does not touch content records.
- Responsive home, profile, photo, timeline, favorites, moments, family letters, and admin routes.
- Birthday-based age calculation (30 August 2023) instead of a hard-coded age.
- Supabase client and initial schema migration with RLS, admin allowlist table, public-publish gating, indexes, timestamps, and relationships.
- Supabase Edge Function foundations for administrator-verified Cloudinary signed upload parameters and authenticated asset deletion.
- Private-mode-first architecture. No credentials are included.

## Photo storage architecture

- Supabase Auth handles admin sign-in.
- Supabase Postgres stores photo metadata (`cloudinary_public_id`, `secure_url`, captions, descriptions and publish state).
- Cloudinary stores the actual image files.
- Browser uploads use a short-lived signature returned by the authenticated `cloudinary-sign` Supabase Edge Function. The Cloudinary API secret is never sent to the browser.
- The `cloudinary-delete` Edge Function verifies the signed-in user's admin allowlist membership before deleting an asset.
- Published photos are displayed publicly using their Cloudinary `secure_url`. Unpublished photos are hidden from the public gallery, but their direct Cloudinary URLs are not private; anyone who obtains a URL can view it.

The old `yuvika-photos` Supabase Storage bucket is not used by this Cloudinary workflow. It can be left empty.

## Local setup

1. Install Node.js 20+ and npm.
2. Create a Supabase project. In SQL Editor, run `supabase/migrations/202612190001_init.sql`.
3. Create an administrator account using Supabase Auth (email/password). Disable public sign-ups after creating the family accounts.
4. Add that account's UUID to the allowlist from the SQL Editor:

   ```sql
   insert into public.admin_users(user_id) values ('YOUR_AUTH_USER_UUID');
   ```

   Never expose or accept admin allowlist writes from the browser.
5. Copy `.env.example` to `.env` and fill in the Supabase project URL and anon key. The anon key is intended for browser use; never use a service-role key in Vite.
6. Install and run:

   ```bash
   npm install
   npm run dev
   ```

7. Check production compilation with `npm run build`.

## Supabase Edge Functions

Set server-side secrets (never `VITE_` prefixed):

```bash
supabase secrets set CLOUDINARY_CLOUD_NAME=... CLOUDINARY_API_KEY=... CLOUDINARY_API_SECRET=...
```

Deploy:

```bash
supabase functions deploy cloudinary-sign
supabase functions deploy cloudinary-delete
```

The functions also rely on the standard Supabase function environment variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) supplied in the Edge Function runtime. The signed upload function uses Cloudinary `upload` delivery so published images can be viewed publicly. Keep the Cloudinary API secret and service-role key in Supabase secrets only.

## Vercel deployment

- Import the repository into Vercel; framework preset: Vite.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the Vercel environment.
- Deploy. Add a rewrite for SPA routes if needed (`vercel.json` can be added to map all non-file paths to `/`).
- Deploy Edge Functions separately with Supabase CLI. Keep Cloudinary API secret and Supabase service-role key only in the Supabase secret store.

## Privacy checklist before inviting family

- Keep `private_family_mode=true` and `public_sharing_enabled=false`.
- Add only trusted family Auth accounts to `admin_users`.
- Disable public registration; configure email confirmation and strong passwords.
- Test anonymous reads and writes against every table; RLS should deny them in private mode.
- Use authenticated Cloudinary delivery and a server-side signed URL proxy for private photos. A database policy alone does not protect a directly accessible image URL.
- Do not add precise event locations to public content. Keep public sharing disabled unless you deliberately review all publish flags and media access rules.

## Project structure

- `src/components`: shared site shell, theme provider, theme selector.
- `src/pages`: public pages and initial protected admin sign-in/profile editor.
- `src/lib`: Supabase client, types, birthday age helper.
- `supabase/migrations`: PostgreSQL schema and RLS.
- `supabase/functions`: Cloudinary server-side function foundations.

## Supplied profile facts

- Display name: Yuvika
- Birthday: 30 August 2023
- Parents: Deepak and Namrata
- Website: Yuvika's Little World
- Tagline: A little girl, a million precious memories.

The app does not infer personality, favorite things, milestones, or authentic family memories.


## Update: uploads, family, music

- Run the second migration `supabase/migrations/202612190002_family_and_storage.sql` in the Supabase SQL Editor. It adds family profile fields and Cloudinary metadata columns; it does not create or use a Supabase Storage bucket.
- Family Admin now has: profile photo upload to Cloudinary, drag-and-drop multi-photo upload with captions, edit captions/descriptions, publish/hide, and delete.
- Music: copy your song into `public/` and name it `music.mp3` (or change `MUSIC_SRC` in `src/components/MusicPlayer.tsx`).
- My Favorites and Family Letters were removed from the navigation and routes (old links redirect home).

## Update: Dreamland, Special Moments, new studio

Do these **in order**, once:

1. Back up: in Supabase, export the `albums`, `photos` and `special_events` tables (Table Editor → Export CSV).
2. SQL Editor: run `supabase/migrations/202612250004_sections.sql`. It only adds two columns and copies old Special Moments across.
3. Redeploy the delete function (needed to remove audio files): `supabase functions deploy cloudinary-delete`
4. Deploy the website as usual (your `.env` / Vercel variables stay the same).

Notes: the Growing Up pages are removed, but the `milestones` table is left in the database untouched.
Copied old moments start as "Other celebrations"; to give one a category, open Studio → Special Moments → edit.
