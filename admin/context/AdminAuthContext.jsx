import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../../src/utils/supabase';
import { adminRequest } from '../services/adminApi';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const signingInRef = useRef(false);

  const verifyAdminWithBackend = useCallback(async (currentSession) => {
    if (!currentSession?.access_token) {
      setSession(null);
      setAdmin(null);
      setLoading(false);
      return { admin: null, error: '' };
    }

    try {
      const res = await adminRequest('/api/admin/auth/me', {
        token: currentSession.access_token,
      });
      setSession(currentSession);
      setAdmin(res.admin);
      setAuthError('');
      return { admin: res.admin, error: '' };
    } catch (err) {
      const status = err?.status;
      const isDenied = status === 401 || status === 403;

      if (isDenied && supabase) {
        await supabase.auth.signOut().catch(() => {});
      }

      setSession(null);
      setAdmin(null);

      const message = isDenied
        ? err.message || 'This account does not have active administrator access.'
        : 'Cannot reach the Flask backend server on port 5000. Start it with "npm run server" and try again.';

      setAuthError(message);
      return { admin: null, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      setAuthError('Supabase client is not configured.');
      return undefined;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      verifyAdminWithBackend(data?.session || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted || signingInRef.current) return;
      if (!nextSession) {
        setSession(null);
        setAdmin(null);
        setLoading(false);
      } else {
        verifyAdminWithBackend(nextSession);
      }
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [verifyAdminWithBackend]);

  const signIn = useCallback(
    async (email, password) => {
      if (!supabase) throw new Error('Supabase client is not configured.');
      setAuthError('');
      signingInRef.current = true;

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error || !data?.session) {
          throw new Error(error?.message || 'Invalid email or password.');
        }

        const { admin: verifiedAdmin, error: verifyError } = await verifyAdminWithBackend(
          data.session
        );
        if (!verifiedAdmin) {
          throw new Error(
            verifyError || 'This account does not have active administrator access.'
          );
        }

        await adminRequest('/api/admin/auth/login-audit', {
          method: 'POST',
          token: data.session.access_token,
        }).catch(() => {});

        return verifiedAdmin;
      } finally {
        signingInRef.current = false;
      }
    },
    [verifyAdminWithBackend]
  );

  const signOut = useCallback(async () => {
    if (session?.access_token) {
      await adminRequest('/api/admin/auth/logout-audit', {
        method: 'POST',
        token: session.access_token,
      }).catch(() => {});
    }
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setSession(null);
    setAdmin(null);
  }, [session]);

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        admin,
        loading,
        authError,
        isSuperAdmin: admin?.role === 'super_admin',
        signIn,
        signOut,
        refreshAdmin: () => verifyAdminWithBackend(session),
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
