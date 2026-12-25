import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { supabase } from '../../src/utils/supabase';

export default function AdminSettingsPage() {
  const { admin, isSuperAdmin } = useAdminAuth();
  const { notify } = useOutletContext();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Settings — ARTful Admin';
  }, []);

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!supabase) return;

    setSaving(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: newPassword });
      if (err) throw err;
      setNewPassword('');
      setConfirmPassword('');
      notify('Your administrator password has been updated.');
    } catch (err) {
      setError(err.message || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adm-two-col">
      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Your Administrator Profile</h2>
        </div>
        <dl className="adm-dl">
          <dt>Full Name</dt>
          <dd>{admin?.full_name}</dd>
          <dt>Email</dt>
          <dd>{admin?.email}</dd>
          <dt>Role</dt>
          <dd>{isSuperAdmin ? 'Super Admin' : 'Admin'}</dd>
          <dt>Last Login</dt>
          <dd>{admin?.last_login_at ? new Date(admin.last_login_at).toLocaleString() : 'Current session'}</dd>
        </dl>

        <h3 style={{ marginTop: '1.75rem', marginBottom: '0.75rem' }}>Change Password</h3>
        <form onSubmit={handlePasswordUpdate} className="adm-form">
          <div className="adm-field">
            <label htmlFor="set-new-pw">New Password</label>
            <input
              id="set-new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="adm-field">
            <label htmlFor="set-confirm-pw">Confirm Password</label>
            <input
              id="set-confirm-pw"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          {error && <div className="adm-alert is-error">{error}</div>}
          <div>
            <button type="submit" className="adm-btn is-primary" disabled={saving}>
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Storage &amp; Security Architecture</h2>
        </div>
        <dl className="adm-dl">
          <dt>Authentication</dt>
          <dd>Supabase Auth JWT verified via Flask JWKS + active session check</dd>
          <dt>Authorization</dt>
          <dd>Server-side role check in <code>public.admins</code> + PostgreSQL RLS</dd>
          <dt>Media Storage</dt>
          <dd>Private Supabase Storage bucket (<code>event-media</code>) with signed URLs</dd>
          <dt>Future R2 Readiness</dt>
          <dd>
            Modular <code>StorageBackend</code> adapter in <code>backend/storage.py</code> (set{' '}
            <code>STORAGE_PROVIDER=r2</code> and <code>R2_*</code> variables when migrating large media)
          </dd>
        </dl>
      </section>
    </div>
  );
}
