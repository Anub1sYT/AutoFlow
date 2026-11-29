import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Profile, Business } from '@/lib/database.types';

interface AuthState {
  session: import('@supabase/supabase-js').Session | null;
  profile: Profile | null;
  businesses: Business[];
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshBusinesses: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthState['session']>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUserData = useCallback(async (userId: string) => {
    const [profileRes, membersRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase
        .from('business_members')
        .select('business:businesses(*)')
        .eq('user_id', userId),
    ]);
    if (profileRes.error) throw profileRes.error;
    setProfile(profileRes.data ?? null);
    const ownedBusinesses = (membersRes.data ?? [])
      .map((m) => m.business as Business | null)
      .filter((b): b is Business => Boolean(b));
    setBusinesses(ownedBusinesses);
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        await loadUserData(data.session.user.id).catch(() => undefined);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession?.user) {
        (async () => {
          await loadUserData(newSession.user.id).catch(() => undefined);
        })();
      } else {
        setProfile(null);
        setBusinesses([]);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserData]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) await loadUserData(data.user.id);
  }, [loadUserData]);

  const refreshBusinesses = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) await loadUserData(data.user.id);
  }, [loadUserData]);

  return (
    <AuthContext.Provider
      value={{ session, profile, businesses, loading, signOut, refreshProfile, refreshBusinesses }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
