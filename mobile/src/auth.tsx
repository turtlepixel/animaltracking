import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { hasConfig, supabase } from './supabase';

interface AuthState {
  session: Session | null;
  loading: boolean;
  /** True once we have any usable identity (anonymous or real). */
  ready: boolean;
}

const AuthContext = createContext<AuthState>({ session: null, loading: true, ready: false });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const { data } = await supabase.auth.getSession();
      if (!active) return;

      if (data.session) {
        setSession(data.session);
      } else if (hasConfig) {
        // MVP: give every visitor an anonymous identity so claim_animal() works
        // immediately. Upgrade to email/Apple/Google later without losing the collection.
        const { data: anon } = await supabase.auth.signInAnonymously();
        if (active) setSession(anon.session ?? null);
      }
      if (active) setLoading(false);
    }

    bootstrap();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, loading, ready: !loading && !!session }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
