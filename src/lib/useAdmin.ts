import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/** True only for a signed-in user listed in admin_users (the database enforces this too). */
export function useAdmin() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    const check = async (id?: string) => {
      if (!id) return setAdmin(false);
      const { data } = await supabase!.from('admin_users').select('user_id').eq('user_id', id).maybeSingle();
      setAdmin(!!data);
    };
    supabase.auth.getSession().then(({ data }) => check(data.session?.user.id));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setTimeout(() => check(s?.user.id), 0); });
    return () => data.subscription.unsubscribe();
  }, []);
  return admin;
}
