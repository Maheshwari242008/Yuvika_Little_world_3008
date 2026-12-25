-- Run ONLY if anyone with the link should see the profile and published items without logging in.
insert into public.site_settings (id, private_family_mode, public_sharing_enabled)
values ('00000000-0000-0000-0000-000000000001', false, true)
on conflict (id) do update set private_family_mode = false, public_sharing_enabled = true;
