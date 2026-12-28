import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminRequest } from '../services/adminApi';
import ConfirmModal from '../components/ConfirmModal';

export default function AdminParticipantsPage() {
  const { adminPath } = useAdminAuth();
  const { notify } = useOutletContext();
  const [items, setItems] = useState([]);
  const [eventsList, setEventsList] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    event_id: '',
    status: '',
    date_from: '',
    date_to: '',
    page: 1,
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = 'Participants — ARTful Admin';
    adminRequest('/api/admin/events')
      .then((data) => setEventsList(data.events || []))
      .catch(() => {});
  }, []);

  const loadParticipants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.event_id) params.set('event_id', filters.event_id);
      if (filters.status) params.set('status', filters.status);
      if (filters.date_from) params.set('date_from', filters.date_from);
      if (filters.date_to) params.set('date_to', filters.date_to);
      params.set('page', String(filters.page));
      params.set('limit', '15');

      const data = await adminRequest(`/api/admin/participants?${params.toString()}`);
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, total_pages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load participants.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  const handleExportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.event_id) params.set('event_id', filters.event_id);
      if (filters.status) params.set('status', filters.status);
      if (filters.date_from) params.set('date_from', filters.date_from);
      if (filters.date_to) params.set('date_to', filters.date_to);

      const blob = await adminRequest(`/api/admin/participants/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `artful-participants-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      notify('Participant CSV exported.');
    } catch (err) {
      notify(err.message || 'Failed to export CSV.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminRequest(`/api/admin/participants/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`Deleted registration ${deleteTarget.registration_code}.`);
      setDeleteTarget(null);
      loadParticipants();
    } catch (err) {
      notify(err.message || 'Failed to delete registration.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="adm-stack">
      <section className="adm-panel">
        <div className="adm-panel-head">
          <div>
            <h2>Registered Participants ({pagination.total})</h2>
            <p className="adm-muted">
              Sensitive health, emergency, and guardian records are restricted to individual participant detail views.
            </p>
          </div>
          <button type="button" className="adm-btn is-primary" onClick={handleExportCsv}>
            Export CSV
          </button>
        </div>

        <div className="adm-filters-grid">
          <input
            type="text"
            className="adm-input"
            placeholder="Search name, email, phone, or ID..."
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
          />
          <select
            className="adm-input"
            value={filters.event_id}
            onChange={(e) => setFilters((p) => ({ ...p, event_id: e.target.value, page: 1 }))}
          >
            <option value="">All Events</option>
            {eventsList.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            className="adm-input"
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
          >
            <option value="">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Pending">Pending</option>
            <option value="Waitlisted">Waitlisted</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input
            type="date"
            className="adm-input"
            aria-label="Filter from date"
            value={filters.date_from}
            onChange={(e) => setFilters((p) => ({ ...p, date_from: e.target.value, page: 1 }))}
          />
          <input
            type="date"
            className="adm-input"
            aria-label="Filter to date"
            value={filters.date_to}
            onChange={(e) => setFilters((p) => ({ ...p, date_to: e.target.value, page: 1 }))}
          />
        </div>

        {error && <div className="adm-alert is-error">{error}</div>}

        {loading ? (
          <p className="adm-muted">Loading participants...</p>
        ) : items.length === 0 ? (
          <div className="adm-empty-box">No participants match the current filters.</div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Registration ID</th>
                    <th>Participant Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Event / Program</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.registration_code}</strong>
                      </td>
                      <td>{p.fullname}</td>
                      <td>{p.email}</td>
                      <td>{p.mobile}</td>
                      <td>{p.event_name || p.program}</td>
                      <td>{p.created_at ? new Date(p.created_at).toLocaleDateString() : '-'}</td>
                      <td>
                        <span className="adm-badge">{p.registration_status}</span>
                        {p.payment_status && p.payment_status !== 'N/A' && (
                          <span className="adm-badge" style={{ marginLeft: '0.35rem' }}>
                            {p.payment_status}
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="adm-row-actions">
                          <Link to={adminPath(`participants/${p.id}`)} className="adm-btn adm-btn-sm">
                            View
                          </Link>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm is-danger"
                            onClick={() => setDeleteTarget(p)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="adm-pagination">
              <span className="adm-muted">
                Page {pagination.page} of {pagination.total_pages}
              </span>
              <div className="adm-row-actions">
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  disabled={pagination.page >= pagination.total_pages}
                  onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Participant Registration"
        message={
          deleteTarget
            ? `Permanently delete registration ${deleteTarget.registration_code} for ${deleteTarget.fullname}? This also deletes linked health, emergency, and guardian consent records.`
            : ''
        }
        confirmLabel="Delete Registration"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
