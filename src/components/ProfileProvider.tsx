import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { DEFAULT_PROFILE } from '../lib/family';
import type { Profile } from '../lib/types';

type Ctx = { profile: Profile; photoUrl: string | null; refresh: () => Promise<void> };
const C = createContext<Ctx | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from('profiles').select('*').maybeSingle();
    if (!data) return;
    const merged: Profile = { ...DEFAULT_PROFILE };
    (Object.keys(DEFAULT_PROFILE) as (keyof Profile)[]).forEach(k => {
      if (data[k] !== undefined) (merged as Record<string, unknown>)[k] = data[k];
    });
    setProfile(merged);
    setPhotoUrl(merged.profile_photo_url || null);
  }, []);

  useEffect(() => {
    refresh();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange(() => { refresh(); });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  const value = useMemo(() => ({ profile, photoUrl, refresh }), [profile, photoUrl, refresh]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useProfile() {
  const v = useContext(C);
  if (!v) throw new Error('useProfile must be used inside ProfileProvider');
  return v;
}
