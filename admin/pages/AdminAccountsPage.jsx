import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminRequest } from '../services/adminApi';
import ConfirmModal from '../components/ConfirmModal';

export default function AdminAccountsPage() {
  const { admin: currentAdmin } = useAdminAuth();
  const { notify } = useOutletContext();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'admin',
  });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminRequest('/api/admin/accounts');
      setAccounts(data.accounts || []);
    } catch (err) {
      notify(err.message || 'Failed to load administrator accounts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    document.title = 'Admin Management — ARTful Admin';
    loadAccounts();
  }, [loadAccounts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.full_name.trim() || !form.email.trim() || form.password.length < 8) {
      setFormError('Enter full name, valid email, and a password of at least 8 characters.');
      return;
    }

    setCreating(true);
    try {
      await adminRequest('/api/admin/accounts', {
        method: 'POST',
        body: form,
      });
      notify(`Created ${form.role} account for ${form.email}.`);
      setForm({ full_name: '', email: '', password: '', role: 'admin' });
      loadAccounts();
    } catch (err) {
      setFormError(err.message || 'Failed to create administrator.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (acc) => {
    try {
      await adminRequest(`/api/admin/accounts/${acc.id}`, {
        method: 'PATCH',
        body: { is_active: !acc.is_active },
      });
      notify(`${acc.email} ${acc.is_active ? 'deactivated' : 'activated'}.`);
      loadAccounts();
    } catch (err) {
      notify(err.message || 'Failed to update status.', 'error');
    }
  };

  const handleRoleChange = async (acc, nextRole) => {
    try {
      await adminRequest(`/api/admin/accounts/${acc.id}`, {
        method: 'PATCH',
        body: { role: nextRole },
      });
      notify(`Updated role for ${acc.email} to ${nextRole}.`);
      loadAccounts();
    } catch (err) {
      notify(err.message || 'Failed to update role.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminRequest(`/api/admin/accounts/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`Removed administrator ${deleteTarget.email}.`);
      setDeleteTarget(null);
      loadAccounts();
    } catch (err) {
      notify(err.message || 'Failed to delete administrator.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="adm-two-col">
      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Create Administrator Account</h2>
        </div>

        <form onSubmit={handleCreate} className="adm-form">
          <div className="adm-field">
            <label htmlFor="acc-name">Full Name *</label>
            <input
              id="acc-name"
              type="text"
              value={form.full_name}
              onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
              required
            />
          </div>

          <div className="adm-field">
            <label htmlFor="acc-email">Email Address *</label>
            <input
              id="acc-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>

          <div className="adm-field">
            <label htmlFor="acc-pass">Initial Password (min 8 chars) *</label>
            <input
              id="acc-pass"
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              required
            />
          </div>

          <div className="adm-field">
            <label htmlFor="acc-role">Role</label>
            <select
              id="acc-role"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
            >
              <option value="admin">Admin (Registrations, Events, Enquiries)</option>
              <option value="super_admin">Super Admin (Full Access + Admin Accounts)</option>
            </select>
          </div>

          {formError && <div className="adm-alert is-error">{formError}</div>}

          <button type="submit" className="adm-btn is-primary" disabled={creating}>
            {creating ? 'Creating Account...' : 'Create Admin Account'}
          </button>
        </form>
      </section>

      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Administrator Accounts ({accounts.length})</h2>
        </div>

        {loading ? (
          <p className="adm-muted">Loading administrator accounts...</p>
        ) : accounts.length === 0 ? (
          <div className="adm-empty-box">No administrator accounts found.</div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Administrator</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => {
                  const isSelf = acc.id === currentAdmin?.id;
                  return (
                    <tr key={acc.id}>
                      <td>
                        <strong>{acc.full_name}</strong>
                        <div className="adm-muted">{acc.email}</div>
                      </td>
                      <td>
                        <select
                          className="adm-input adm-input-compact"
                          value={acc.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(acc, e.target.value)}
                          aria-label={`Role for ${acc.email}`}
                        >
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={`adm-badge ${acc.is_active ? 'status-published' : 'status-archived'}`}>
                          {acc.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{acc.last_login_at ? new Date(acc.last_login_at).toLocaleString() : 'Never'}</td>
                      <td>
                        <div className="adm-row-actions">
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(acc)}
                          >
                            {acc.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm is-danger"
                            disabled={isSelf}
                            onClick={() => setDeleteTarget(acc)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Administrator Account"
        message={
          deleteTarget
            ? `Permanently remove administrator access for ${deleteTarget.email}?`
            : ''
        }
        confirmLabel="Delete Admin"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
