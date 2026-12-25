import { useCallback, useEffect, useState } from 'react';
import { adminRequest } from '../services/adminApi';

export default function AdminLogsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [entityType, setEntityType] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (entityType) params.set('entity_type', entityType);
      if (search.trim()) params.set('search', search.trim());
      params.set('page', String(page));
      params.set('limit', '25');

      const data = await adminRequest(`/api/admin/activity-logs?${params.toString()}`);
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, total_pages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load activity logs.');
    } finally {
      setLoading(false);
    }
  }, [entityType, page, search]);

  useEffect(() => {
    document.title = 'Activity Logs — ARTful Admin';
    loadLogs();
  }, [loadLogs]);

  return (
    <section className="adm-panel">
      <div className="adm-panel-head">
        <h2>Audit &amp; Activity Logs ({pagination.total})</h2>
      </div>

      <div className="adm-filters-grid">
        <input
          type="text"
          className="adm-input"
          placeholder="Search admin email or action..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="adm-input"
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Entities</option>
          <option value="admin_session">Sessions</option>
          <option value="registration">Registrations</option>
          <option value="event">Events</option>
          <option value="event_image">Event Images</option>
          <option value="enquiry">Enquiries</option>
          <option value="admin">Admin Accounts</option>
        </select>
      </div>

      {error && <div className="adm-alert is-error">{error}</div>}

      {loading ? (
        <p className="adm-muted">Loading audit logs...</p>
      ) : items.length === 0 ? (
        <div className="adm-empty-box">No activity log entries recorded yet.</div>
      ) : (
        <>
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Admin</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => (
                  <tr key={log.id}>
                    <td>{log.created_at ? new Date(log.created_at).toLocaleString() : '-'}</td>
                    <td>{log.admin_email || 'System'}</td>
                    <td>
                      <span className="adm-badge">{log.admin_role || '—'}</span>
                    </td>
                    <td>
                      <code>{log.action}</code>
                    </td>
                    <td>
                      {log.entity_type}
                      {log.entity_id ? ` #${log.entity_id}` : ''}
                    </td>
                    <td>
                      <code className="adm-json-inline">{JSON.stringify(log.details || {})}</code>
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
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-sm"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
