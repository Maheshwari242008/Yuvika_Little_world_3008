import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';

const fromResetEmail = window.location.hash.includes('type=recovery');

export default function CreatorLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState(fromResetEmail);
  const navigate = useNavigate();

  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange(e => { if (e === 'PASSWORD_RECOVERY') setRecovery(true); });
    return () => sub?.data.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return toast.error('Add your Supabase keys to .env first.');
    setBusy(true);
    const { error } = recovery
      ? await supabase.auth.updateUser({ password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) toast.error(error.message); else navigate('/creator-dashboard');
  }

  async function reset() {
    if (!supabase || !email) return toast.error('Enter your email first.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/creator-login` });
    error ? toast.error(error.message) : toast.success('Check your email for the reset link.');
  }

  return (
    <section className="admin-page">
      <form className="admin-panel" onSubmit={submit}>
        <LockKeyhole size={34} />
        <h1>{recovery ? 'Set a new password' : 'Creator Login'}</h1>
        <p>For the family members who add Yuvika's photos.</p>
        {!recovery && <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>}
        <label>{recovery ? 'New password' : 'Password'}<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} /></label>
        <button className="primary-button" disabled={busy}>{busy ? 'Please wait…' : recovery ? 'Save password' : 'Sign in'}</button>
        {!recovery && <button type="button" className="text-button" onClick={reset}>Forgot password?</button>}
      </form>
    </section>
  );
}
