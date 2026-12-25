import { useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { LockKeyhole, LogOut, Save, ImagePlus, Camera } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { removeImage, uploadImage } from '../lib/storage';
import { useProfile } from '../components/ProfileProvider';
import { Navigate } from 'react-router-dom';
import { CollectionSection, EventSection } from '../components/Studio';
import OlderUploads from '../components/OlderUploads';
import { SLUG } from '../lib/memories';
import YearUploads from '../components/YearUploads';
import type { Profile } from '../lib/types';

const SECTIONS = [['profile', '👧 Profile'], ['months', '🍼 First 12 Months'], ['dream', '🗺️ Dreamland'], ['moments', '🎂 Special Moments'], ['slides', '🎞️ Yearly Slideshow'], ['older', '📦 Older uploads']];
const PROFILE_ID = '00000000-0000-0000-0000-000000000001';

export default function Admin() {
  const { profile: saved, photoUrl, refresh } = useProfile();
  const [session, setSession] = useState<Session | null>(null);
  const [adminCheck, setAdminCheck] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Profile>(saved);
  useEffect(() => setForm(saved), [saved]);

  const [tab, setTab] = useState('months');
  const profileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Re-check only when the person changes, not every time the session is refreshed.
  const userId = session?.user.id;
  useEffect(() => {
    let active = true;
    if (!userId || !supabase) { setAdminCheck('checking'); return; }
    (async () => {
      const { data, error } = await supabase.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle();
      if (!active) return;
      // A weak network must not sign the family out.
      if (error) { toast.error('Could not check access. Check your internet and reload the page.'); return; }
      if (!data) {
        setAdminCheck('denied');
        await supabase.auth.signOut();
        toast.error('This account is not authorized to access the admin dashboard.');
      } else setAdminCheck('allowed');
    })();
    return () => { active = false; };
  }, [userId]);

  async function persist(p: Profile) {
    if (!supabase) return false;
    const { error } = await supabase.from('profiles').upsert({ ...p, id: PROFILE_ID, is_published: true });
    if (error) { toast.error(error.message); return false; }
    await refresh();
    return true;
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (await persist(form)) toast.success('Profile saved.');
    setBusy(false);
  }

  async function onProfilePhoto(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const oldPublicId = form.profile_photo_public_id;
      const asset = await uploadImage(file, 'profile');
      if (await persist({ ...form, profile_photo_path: null, profile_photo_url: asset.secure_url, profile_photo_public_id: asset.public_id })) {
        if (oldPublicId) await removeImage(oldPublicId);
        toast.success('Profile photo updated.');
      } else {
        await removeImage(asset.public_id);
      }
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Upload failed'); }
    setBusy(false);
    if (profileInput.current) profileInput.current.value = '';
  }

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  if (!isSupabaseConfigured) return (
    <section className="admin-page"><div className="admin-panel"><LockKeyhole size={34} /><h1>Family Admin</h1>
      <p>Connect Supabase to enable secure family sign-in and editing. Add the project URL and anon key to your local <code>.env</code> file.</p>
      <p className="security-note">Private mode is the intended default. No public admin access is enabled.</p></div></section>
  );

  if (ready && !session) return <Navigate to="/creator-login" replace />;

  if (adminCheck !== 'allowed') return (
    <section className="admin-page"><div className="admin-panel"><LockKeyhole size={34} /><h1>Checking admin access…</h1><p>Your account must be listed in the Supabase admin_users table.</p></div></section>
  );

  return (
    <section className="admin-page">
      <div className="admin-dashboard">
        <div className="admin-head">
          <h1>Little World <em>studio</em></h1>
          <button className="outline-button" onClick={() => supabase?.auth.signOut()}><LogOut size={18} /> Sign out</button>
        </div>
        <nav className="studio-nav" aria-label="Upload sections">{SECTIONS.map(([id, label]) => <button key={id} type="button" aria-current={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>)}</nav>
        <div className="studio-body">
        {tab === 'profile' && <><form className="editor-card" onSubmit={saveProfile}>
          <h2>Yuvika's profile</h2>
          <p>Core details used consistently across all themes.</p>
          <div className="avatar-row">
            <div className="avatar-preview">{photoUrl ? <img src={photoUrl} alt="Profile" /> : <Camera size={34} />}</div>
            <div>
              <button type="button" className="outline-button" disabled={busy} onClick={() => profileInput.current?.click()}><ImagePlus size={18} /> {photoUrl ? 'Change profile photo' : 'Upload profile photo'}</button>
              <input ref={profileInput} type="file" accept="image/*" hidden onChange={e => onProfilePhoto(e.target.files?.[0])} />
            </div>
          </div>
          <label>Display name<input value={form.display_name} onChange={set('display_name')} /></label>
          <label>Birthday<input type="date" value={form.birthday} onChange={set('birthday')} /></label>
          <label>Short introduction<textarea value={form.short_intro} onChange={set('short_intro')} /></label>
          <div className="two-fields">
            <label>Father<input value={form.father_name} onChange={set('father_name')} /></label>
            <label>Mother<input value={form.mother_name} onChange={set('mother_name')} /></label>
          </div>
          <div className="two-fields">
            <label>Grandma<input value={form.grandma_name} onChange={set('grandma_name')} /></label>
            <label>Grandpa<input value={form.grandpa_name} onChange={set('grandpa_name')} /></label>
          </div>
          <div className="two-fields">
            <label>Babai<input value={form.babai_name} onChange={set('babai_name')} /></label>
          </div>
          <button className="primary-button" disabled={busy}><Save size={18} /> Save profile</button>
        </form>
          <CollectionSection key="portrait" slug={SLUG.portrait} title="Family picture" hint="The newest visible picture appears on the About page. Its caption shows underneath." /></>}
        {tab === 'months' && <CollectionSection key="months" slug={SLUG.year} title="First 12 Months" hint="Pick a month, then add its photos." months />}
        {tab === 'dream' && <EventSection key="dream" type="outing" />}
        {tab === 'moments' && <EventSection key="moments" type="moment" />}
        {tab === 'slides' && <YearUploads />}
        {tab === 'older' && <OlderUploads />}
        </div>
      </div>
    </section>
  );
}