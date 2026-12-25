import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { adminRequest, uploadEventImagesWithProgress } from '../services/adminApi';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Workshop',
  event_date: '',
  start_time: '',
  end_time: '',
  venue: '',
  registration_start_date: '',
  registration_close_date: '',
  max_capacity: '',
  status: 'Draft',
};

const CATEGORIES = [
  'Workshop',
  'Theatre',
  'Movement & Dance',
  'Folk Arts',
  'Martial Arts',
  'Exhibition',
  'Camp',
  'Teacher Training',
  'Community Gathering',
];

export default function AdminEventsPage() {
  const { notify } = useOutletContext();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [showEditor, setShowEditor] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [coverFile, setCoverFile] = useState(null);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const data = await adminRequest(`/api/admin/events?${params.toString()}`);
      setEvents(data.events || []);
    } catch (err) {
      notify(err.message || 'Failed to load events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify, search, statusFilter]);

  useEffect(() => {
    document.title = 'Event Management — ARTful Admin';
    loadEvents();
  }, [loadEvents]);

  const openCreate = () => {
    setEditingEvent(null);
    setForm(EMPTY_FORM);
    setCoverFile(null);
    setGalleryFiles([]);
    setUploadProgress(0);
    setFormError('');
    setShowEditor(true);
  };

  const openEdit = (ev) => {
    setEditingEvent(ev);
    setForm({
      title: ev.title || '',
      description: ev.description || '',
      category: ev.category || 'Workshop',
      event_date: ev.event_date || '',
      start_time: ev.start_time || '',
      end_time: ev.end_time || '',
      venue: ev.venue || '',
      registration_start_date: ev.registration_start_date || '',
      registration_close_date: ev.registration_close_date || '',
      max_capacity: ev.max_capacity != null ? String(ev.max_capacity) : '',
      status: ev.status || 'Draft',
    });
    setCoverFile(null);
    setGalleryFiles([]);
    setUploadProgress(0);
    setFormError('');
    setShowEditor(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.title.trim()) {
      setFormError('Event name is required.');
      return;
    }

    setSaving(true);
    try {
      let savedEvent;
      if (editingEvent) {
        const res = await adminRequest(`/api/admin/events/${editingEvent.id}`, {
          method: 'PUT',
          body: form,
        });
        savedEvent = res.event;
      } else {
        const res = await adminRequest('/api/admin/events', {
          method: 'POST',
          body: form,
        });
        savedEvent = res.event;
      }

      if (coverFile) {
        await uploadEventImagesWithProgress(savedEvent.id, [coverFile], true, setUploadProgress);
      }
      if (galleryFiles.length > 0) {
        await uploadEventImagesWithProgress(savedEvent.id, galleryFiles, false, setUploadProgress);
      }

      notify(editingEvent ? 'Event updated successfully.' : 'Event created successfully.');
      setShowEditor(false);
      loadEvents();
    } catch (err) {
      setFormError(err.message || 'Failed to save event.');
    } finally {
      setSaving(false);
      setUploadProgress(0);
    }
  };

  const handleStatusChange = async (ev, nextStatus) => {
    try {
      await adminRequest(`/api/admin/events/${ev.id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      notify(`Event "${ev.title}" marked as ${nextStatus}.`);
      loadEvents();
    } catch (err) {
      notify(err.message || 'Failed to update event status.', 'error');
    }
  };

  const handleRemoveImage = async (imgId) => {
    try {
      await adminRequest(`/api/admin/images/${imgId}`, { method: 'DELETE' });
      notify('Event image removed.');
      loadEvents();
      if (editingEvent) {
        setEditingEvent((prev) =>
          prev ? { ...prev, images: (prev.images || []).filter((i) => i.id !== imgId) } : prev
        );
      }
    } catch (err) {
      notify(err.message || 'Failed to delete image.', 'error');
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminRequest(`/api/admin/events/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`Deleted event "${deleteTarget.title}".`);
      setDeleteTarget(null);
      loadEvents();
    } catch (err) {
      notify(err.message || 'Cannot delete event.', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="adm-stack">
      <section className="adm-panel">
        <div className="adm-panel-head">
          <div>
            <h2>Events ({events.length})</h2>
            <p className="adm-muted">
              Published events automatically appear on the ARTful public website. Events with registrations cannot be deleted—archive them instead.
            </p>
          </div>
          <button type="button" className="adm-btn is-primary" onClick={openCreate}>
            + Create Event
          </button>
        </div>

        <div className="adm-filters-grid">
          <input
            type="text"
            className="adm-input"
            placeholder="Search events by title, category, or venue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="adm-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Unpublished">Unpublished</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        {loading ? (
          <p className="adm-muted">Loading events...</p>
        ) : events.length === 0 ? (
          <div className="adm-empty-box">No events found. Create your first event above.</div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Date &amp; Time</th>
                  <th>Venue</th>
                  <th>Registrations</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <div className="adm-event-cell">
                        {ev.cover_image_url ? (
                          <img src={ev.cover_image_url} alt={ev.title} className="adm-thumb" />
                        ) : (
                          <div className="adm-thumb adm-thumb-empty">No Image</div>
                        )}
                        <div>
                          <strong>{ev.title}</strong>
                          <div className="adm-muted">{(ev.images || []).length} image(s)</div>
                        </div>
                      </div>
                    </td>
                    <td>{ev.category}</td>
                    <td>
                      <div>{ev.event_date || 'TBD'}</div>
                      <small className="adm-muted">
                        {[ev.start_time, ev.end_time].filter(Boolean).join(' – ') || 'Time TBD'}
                      </small>
                    </td>
                    <td>{ev.venue || 'TBD'}</td>
                    <td>
                      {ev.registered_count}
                      {ev.max_capacity != null ? ` / ${ev.max_capacity}` : ''}
                    </td>
                    <td>
                      <select
                        className="adm-input adm-input-compact"
                        value={ev.status}
                        onChange={(e) => handleStatusChange(ev, e.target.value)}
                        aria-label={`Change status for ${ev.title}`}
                      >
                        <option value="Draft">Draft</option>
                        <option value="Published">Published</option>
                        <option value="Unpublished">Unpublished</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </td>
                    <td>
                      <div className="adm-row-actions">
                        <button type="button" className="adm-btn adm-btn-sm" onClick={() => openEdit(ev)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm is-danger"
                          onClick={() => setDeleteTarget(ev)}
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
        )}
      </section>

      {/* Create / Edit Event Modal */}
      {showEditor && (
        <div
          className="adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setShowEditor(false);
          }}
        >
          <div className="adm-modal-card adm-modal-lg">
            <div className="adm-panel-head">
              <h3>{editingEvent ? `Edit Event: ${editingEvent.title}` : 'Create New Event'}</h3>
              <button type="button" className="adm-btn adm-btn-sm" onClick={() => setShowEditor(false)}>
                Close
              </button>
            </div>

            <form onSubmit={handleSave} className="adm-form">
              <div className="adm-form-grid">
                <div className="adm-field">
                  <label htmlFor="ev-title">Event Name *</label>
                  <input
                    id="ev-title"
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-cat">Category</label>
                  <select
                    id="ev-cat"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="ev-desc">Description</label>
                <textarea
                  id="ev-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>

              <div className="adm-form-grid-3">
                <div className="adm-field">
                  <label htmlFor="ev-date">Event Date</label>
                  <input
                    id="ev-date"
                    type="date"
                    value={form.event_date}
                    onChange={(e) => setForm((p) => ({ ...p, event_date: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-start">Start Time</label>
                  <input
                    id="ev-start"
                    type="text"
                    placeholder="e.g., 10:00 AM"
                    value={form.start_time}
                    onChange={(e) => setForm((p) => ({ ...p, start_time: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-end">End Time</label>
                  <input
                    id="ev-end"
                    type="text"
                    placeholder="e.g., 4:00 PM"
                    value={form.end_time}
                    onChange={(e) => setForm((p) => ({ ...p, end_time: e.target.value }))}
                  />
                </div>
              </div>

              <div className="adm-form-grid">
                <div className="adm-field">
                  <label htmlFor="ev-venue">Venue</label>
                  <input
                    id="ev-venue"
                    type="text"
                    placeholder="Cathedral Road Studio, Chennai"
                    value={form.venue}
                    onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-status">Status</label>
                  <select
                    id="ev-status"
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                    <option value="Unpublished">Unpublished</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="adm-form-grid-3">
                <div className="adm-field">
                  <label htmlFor="ev-reg-start">Registration Start Date</label>
                  <input
                    id="ev-reg-start"
                    type="date"
                    value={form.registration_start_date}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, registration_start_date: e.target.value }))
                    }
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-reg-close">Registration Closing Date</label>
                  <input
                    id="ev-reg-close"
                    type="date"
                    value={form.registration_close_date}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, registration_close_date: e.target.value }))
                    }
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-cap">Max Participant Capacity</label>
                  <input
                    id="ev-cap"
                    type="number"
                    min="0"
                    placeholder="Unlimited if empty"
                    value={form.max_capacity}
                    onChange={(e) => setForm((p) => ({ ...p, max_capacity: e.target.value }))}
                  />
                </div>
              </div>

              <div className="adm-form-grid">
                <div className="adm-field">
                  <label htmlFor="ev-cover">
                    {editingEvent ? 'Replace / Set Cover Image' : 'Event Cover Image'}
                  </label>
                  <input
                    id="ev-cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-gallery">Additional Gallery Images</label>
                  <input
                    id="ev-gallery"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => setGalleryFiles(Array.from(e.target.files || []))}
                  />
                </div>
              </div>

              {editingEvent && (editingEvent.images || []).length > 0 && (
                <div className="adm-existing-imgs">
                  <label>Existing Event Images</label>
                  <div className="adm-img-strip">
                    {editingEvent.images.map((img) => (
                      <div key={img.id} className="adm-img-chip">
                        <img src={img.url} alt={img.file_name} />
                        {img.is_cover && <span className="adm-badge">Cover</span>}
                        <button
                          type="button"
                          className="adm-btn adm-btn-sm is-danger"
                          onClick={() => handleRemoveImage(img.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {uploadProgress > 0 && uploadProgress < 100 && (
                <div className="adm-progress-wrap">
                  <div className="adm-progress-bar" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}

              {formError && <div className="adm-alert is-error">{formError}</div>}

              <div className="adm-modal-actions">
                <button type="button" className="adm-btn" onClick={() => setShowEditor(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn is-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingEvent ? 'Update Event' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Event"
        message={
          deleteTarget
            ? `Delete event "${deleteTarget.title}"? If participants have already registered, deletion will be blocked to protect records.`
            : ''
        }
        confirmLabel="Delete Event"
        loading={deleting}
        onConfirm={handleDeleteEvent}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
