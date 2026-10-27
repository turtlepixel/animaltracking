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

      let current = data.session;

      // A persisted anonymous session may already be expired (token lives ~1h).
      // Force a refresh; if the refresh token is stale/invalid, drop it so we
      // fall through to a fresh anonymous sign-in instead of using a dead token.
      if (current && (current.expires_at ?? 0) * 1000 < Date.now()) {
        const { data: refreshed } = await supabase.auth.refreshSession();
        current = refreshed.session ?? null;
      }

      if (!current && hasConfig) {
        // MVP: give every visitor an anonymous identity so claim_animal() works
        // immediately. Upgrade to email/Apple/Google later without losing the collection.
        const { data: anon } = await supabase.auth.signInAnonymously();
        current = anon.session ?? null;
      }

      if (active) {
        setSession(current);
        setLoading(false);
      }
    }

    bootstrap();
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // After signing out (or deleting the account) start a fresh guest so the
      // app keeps working. Deferred: supabase calls inside this callback deadlock.
      if (event === 'SIGNED_OUT' && hasConfig) {
        setTimeout(() => {
          supabase.auth.signInAnonymously().catch(() => {});
        }, 0);
      }
    });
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
