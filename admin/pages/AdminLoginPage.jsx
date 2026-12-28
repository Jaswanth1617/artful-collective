import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

export default function AdminLoginPage() {
  const { admin, loading, authError, signIn, standalone, adminPath } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const publicSiteUrl = (import.meta.env.VITE_PUBLIC_SITE_URL || '').trim();

  const redirectTo = location.state?.from || adminPath('');

  useEffect(() => {
    document.title = 'Admin Login — ARTful Collective';
  }, []);

  useEffect(() => {
    if (!loading && admin) {
      navigate(redirectTo, { replace: true });
    }
  }, [admin, loading, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="adm-login-page">
      <div className="adm-login-card">
        <div className="adm-login-brand">
          <img src="/artful-logo.png" alt="ARTful Collective Logo" className="adm-login-logo" />
          <div>
            <span className="adm-eyebrow">ARTFUL COLLECTIVE</span>
            <h1 className="adm-login-title">Administrator Portal</h1>
          </div>
        </div>

        <p className="adm-login-subtitle">
          Sign in with your Supabase administrator credentials. Role permissions are verified on the server.
        </p>

        <form onSubmit={handleSubmit} className="adm-form" noValidate>
          <div className="adm-field">
            <label htmlFor="adm-login-email">Administrator Email</label>
            <input
              id="adm-login-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="adm-field">
            <label htmlFor="adm-login-password">Password</label>
            <input
              id="adm-login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {(error || authError) && (
            <div className="adm-alert is-error" role="alert">
              {error || authError}
            </div>
          )}

          <button type="submit" className="adm-btn is-primary adm-btn-full" disabled={submitting}>
            {submitting ? 'Verifying Access...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="adm-login-footer">
          {standalone && publicSiteUrl ? (
            <a href={publicSiteUrl} className="adm-text-link">
              &larr; Return to ARTful Public Website
            </a>
          ) : !standalone ? (
            <Link to="/" className="adm-text-link">
              &larr; Return to ARTful Public Website
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
