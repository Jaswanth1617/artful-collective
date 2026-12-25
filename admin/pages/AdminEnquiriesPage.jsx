import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { adminRequest } from '../services/adminApi';
import ConfirmModal from '../components/ConfirmModal';

export default function AdminEnquiriesPage() {
  const { notify } = useOutletContext();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [activeEnquiry, setActiveEnquiry] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      params.set('page', String(page));
      params.set('limit', '15');

      const data = await adminRequest(`/api/admin/enquiries?${params.toString()}`);
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, total_pages: 1, total: 0 });
    } catch (err) {
      notify(err.message || 'Failed to load enquiries.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, page, search, status]);

  useEffect(() => {
    document.title = 'Enquiries — ARTful Admin';
    loadEnquiries();
  }, [loadEnquiries]);

  const handleStatusUpdate = async (enq, nextStatus) => {
    try {
      const res = await adminRequest(`/api/admin/enquiries/${enq.id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      notify(`Enquiry ${enq.enquiry_code} marked as ${nextStatus}.`);
      setItems((prev) => prev.map((x) => (x.id === enq.id ? res.enquiry : x)));
      if (activeEnquiry?.id === enq.id) {
        setActiveEnquiry(res.enquiry);
      }
    } catch (err) {
      notify(err.message || 'Failed to update enquiry status.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminRequest(`/api/admin/enquiries/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`Deleted enquiry ${deleteTarget.enquiry_code}.`);
      if (activeEnquiry?.id === deleteTarget.id) setActiveEnquiry(null);
      setDeleteTarget(null);
      loadEnquiries();
    } catch (err) {
      notify(err.message || 'Failed to delete enquiry.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="adm-stack">
      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Enquiries ({pagination.total})</h2>
        </div>

        <div className="adm-filters-grid">
          <input
            type="text"
            className="adm-input"
            placeholder="Search by name, email, subject, or message..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="adm-input"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        {loading ? (
          <p className="adm-muted">Loading enquiries...</p>
        ) : items.length === 0 ? (
          <div className="adm-empty-box">No enquiries found.</div>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Enquiry ID</th>
                    <th>Name</th>
                    <th>Email / Phone</th>
                    <th>Subject</th>
                    <th>Message</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((enq) => (
                    <tr key={enq.id}>
                      <td>
                        <strong>{enq.enquiry_code}</strong>
                      </td>
                      <td>
                        <div>{enq.fullname}</div>
                        <small className="adm-muted">{enq.city}</small>
                      </td>
                      <td>
                        <div>{enq.email}</div>
                        <small className="adm-muted">{enq.phone}</small>
                      </td>
                      <td>{enq.subject}</td>
                      <td className="adm-msg-cell">{enq.enquiry}</td>
                      <td>{enq.created_at ? new Date(enq.created_at).toLocaleDateString() : '-'}</td>
                      <td>
                        <select
                          className="adm-input adm-input-compact"
                          value={enq.status}
                          onChange={(e) => handleStatusUpdate(enq, e.target.value)}
                          aria-label={`Status for ${enq.enquiry_code}`}
                        >
                          <option value="New">New</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </td>
                      <td>
                        <div className="adm-row-actions">
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm"
                            onClick={() => setActiveEnquiry(enq)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-sm is-danger"
                            onClick={() => setDeleteTarget(enq)}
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

      {activeEnquiry && (
        <div
          className="adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveEnquiry(null);
          }}
        >
          <div className="adm-modal-card adm-modal-lg">
            <div className="adm-panel-head">
              <div>
                <span className="adm-eyebrow">{activeEnquiry.enquiry_code}</span>
                <h3>{activeEnquiry.fullname}</h3>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn-sm"
                onClick={() => setActiveEnquiry(null)}
              >
                Close
              </button>
            </div>

            <dl className="adm-dl">
              <dt>Email</dt>
              <dd>{activeEnquiry.email}</dd>
              <dt>Phone</dt>
              <dd>{activeEnquiry.phone}</dd>
              <dt>City</dt>
              <dd>{activeEnquiry.city}</dd>
              <dt>Role</dt>
              <dd>{activeEnquiry.role}</dd>
              <dt>Interests</dt>
              <dd>{activeEnquiry.interests}</dd>
              <dt>Preferred Contact Method</dt>
              <dd>{activeEnquiry.contact_method}</dd>
              <dt>Subject</dt>
              <dd>{activeEnquiry.subject}</dd>
              <dt>Message</dt>
              <dd style={{ whiteSpace: 'pre-wrap' }}>{activeEnquiry.enquiry}</dd>
            </dl>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Enquiry"
        message={
          deleteTarget
            ? `Permanently delete enquiry ${deleteTarget.enquiry_code} from ${deleteTarget.fullname}?`
            : ''
        }
        confirmLabel="Delete Enquiry"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
