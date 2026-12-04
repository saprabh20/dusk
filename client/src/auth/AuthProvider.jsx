import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { setAuthHandlers } from '../services/api';
import { useTaskStore } from '../store/useTaskStore';

const AuthContext = createContext(null);

// Where OAuth and magic links send the browser back to. Always our own origin, never user input.
const redirectTo = () => `${window.location.origin}/board`;

const isRealSession = (session) => Boolean(session?.user && !session.user.is_anonymous);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(!supabase);
  const resetBoard = useTaskStore((state) => state.reset);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      // Old builds signed people in as anonymous guests; drop those sessions.
      if (data.session && !isRealSession(data.session)) {
        await supabase.auth.signOut({ scope: 'local' });
        setSession(null);
      } else {
        setSession(data.session);
      }
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(isRealSession(nextSession) ? nextSession : null);
      if (event === 'SIGNED_OUT') resetBoard();
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [resetBoard]);

  const signOut = useCallback(async () => {
    resetBoard();
    if (supabase) await supabase.auth.signOut();
  }, [resetBoard]);

  useEffect(() => {
    setAuthHandlers({
      // Always ask Supabase for the current token so refreshed tokens are picked up.
      getToken: async () => {
        if (!supabase) return '';
        const { data } = await supabase.auth.getSession();
        return data.session?.access_token || '';
      },
      onUnauthorized: () => {
        if (supabase) supabase.auth.signOut({ scope: 'local' });
      },
    });
  }, []);

  const value = useMemo(
    () => ({
      ready,
      session,
      user: session?.user ?? null,
      signInWithProvider: (provider) =>
        supabase.auth.signInWithOAuth({ provider, options: { redirectTo: redirectTo() } }),
      signInWithEmail: (email) =>
        supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: true } }),
      signOut,
    }),
    [ready, session, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
};

// eslint-disable-next-line react-refresh/only-export-components
export const displayName = (user) => {
  const meta = user?.user_metadata || {};
  const name = meta.full_name || meta.name || meta.user_name || user?.email?.split('@')[0] || 'there';
  return String(name).trim().split(/\s+/)[0];
};
