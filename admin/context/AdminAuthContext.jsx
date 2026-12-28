import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '../../src/utils/supabase';
import { apiUrl } from '../../src/utils/api';
import { adminRequest, clearAdminApiCache } from '../services/adminApi';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children, standalone = false }) {
  const basePath = standalone ? '' : '/admin';
  const adminPath = useCallback(
    (sub = '') => {
      const clean = String(sub || '').replace(/^\/+/, '');
      if (!clean) return basePath || '/';
      return basePath ? `${basePath}/${clean}` : `/${clean}`;
    },
    [basePath]
  );

  const [session, setSession] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const signingInRef = useRef(false);
  const verifyInFlightRef = useRef({ token: null, promise: null });
  const verifiedTokenRef = useRef({ token: null, admin: null });

  const verifyAdminWithBackend = useCallback(async (currentSession, forceRefresh = false) => {
    const token = currentSession?.access_token || null;
    if (!token) {
      verifiedTokenRef.current = { token: null, admin: null };
      setSession(null);
      setAdmin(null);
      setLoading(false);
      return { admin: null, error: '' };
    }

    if (!forceRefresh && verifiedTokenRef.current.token === token && verifiedTokenRef.current.admin) {
      setSession(currentSession);
      setAdmin(verifiedTokenRef.current.admin);
      setAuthError('');
      setLoading(false);
      return { admin: verifiedTokenRef.current.admin, error: '' };
    }

    if (verifyInFlightRef.current.token === token && verifyInFlightRef.current.promise) {
      return verifyInFlightRef.current.promise;
    }

    const promise = (async () => {
      try {
        const res = await adminRequest('/api/admin/auth/me', { token });
        verifiedTokenRef.current = { token, admin: res.admin };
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

        verifiedTokenRef.current = { token: null, admin: null };
        setSession(null);
        setAdmin(null);

        let message;
        if (isDenied) {
          message = err.message || 'This account does not have active administrator access.';
        } else if (status >= 500) {
          message =
            err.message && err.message !== 'Internal server error.'
              ? err.message
              : `Backend API returned an error (${status}). Check the backend server logs and database configuration.`;
        } else if (apiUrl('')) {
          message = `Cannot reach the backend API (${apiUrl('')}). Check that the backend deployment is online.`;
        } else {
          message =
            'Cannot reach the Flask backend server on port 5000. Start it with "npm run server" and try again.';
        }

        setAuthError(message);
        return { admin: null, error: message };
      } finally {
        verifyInFlightRef.current = { token: null, promise: null };
        setLoading(false);
      }
    })();

    verifyInFlightRef.current = { token, promise };
    return promise;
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

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted || signingInRef.current || event === 'INITIAL_SESSION') return;
      if (!nextSession) {
        verifiedTokenRef.current = { token: null, admin: null };
        clearAdminApiCache();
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
      clearAdminApiCache();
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
          data.session,
          true
        );
        if (!verifiedAdmin) {
          throw new Error(
            verifyError || 'This account does not have active administrator access.'
          );
        }

        void adminRequest('/api/admin/auth/login-audit', {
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
    const activeToken = session?.access_token;
    verifiedTokenRef.current = { token: null, admin: null };
    clearAdminApiCache();
    setSession(null);
    setAdmin(null);

    if (activeToken) {
      void adminRequest('/api/admin/auth/logout-audit', {
        method: 'POST',
        token: activeToken,
      }).catch(() => {});
    }
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
  }, [session]);

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        admin,
        loading,
        authError,
        standalone,
        basePath,
        adminPath,
        isSuperAdmin: admin?.role === 'super_admin',
        signIn,
        signOut,
        refreshAdmin: () => verifyAdminWithBackend(session, true),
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
