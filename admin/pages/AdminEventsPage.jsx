import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CHAPTERS } from '../../src/data/chapters';
import { adminRequest, uploadEventImagesWithProgress } from '../services/adminApi';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY_FORM = {
  chapter: 'chapter-01',
  event_type: 'upcoming',
  parent_slug: '',
  item_number: '',
  display_order: '0',
  title: '',
  short_summary: '',
  description: '',
  category: '',
  tag: '',
  instructor: '',
  schedule_label: '',
  cohort_limit: '',
  event_date: '',
  start_time: '',
  end_time: '',
  venue: '',
  registration_start_date: '',
  registration_close_date: '',
  max_capacity: '',
  static_image_url: '',
  status: 'Published',
};

export default function AdminEventsPage() {
  const { notify } = useOutletContext();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedChapter, setSelectedChapter] = useState('all');
  const [eventTypeFilter, setEventTypeFilter] = useState('');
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
      const data = await adminRequest('/api/admin/events');
      setEvents(data.events || []);
    } catch (err) {
      notify(err.message || 'Failed to load chapter events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    document.title = 'Chapters & Events — ARTful Admin';
    loadEvents();
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter && ev.status !== statusFilter) return false;
      if (eventTypeFilter && ev.event_type !== eventTypeFilter) return false;
      if (q) {
        const haystack = [
          ev.title,
          ev.category,
          ev.tag,
          ev.instructor,
          ev.venue,
          ev.short_summary,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [eventTypeFilter, events, search, statusFilter]);

  const eventsByChapter = useMemo(() => {
    const grouped = {};
    for (const ch of CHAPTERS) {
      grouped[ch.id] = { existing: [], upcoming: [], total: 0 };
    }
    for (const ev of filteredEvents) {
      const bucket = grouped[ev.chapter] || grouped['chapter-03'];
      if (ev.event_type === 'existing') {
        bucket.existing.push(ev);
      } else {
        bucket.upcoming.push(ev);
      }
      bucket.total += 1;
    }
    return grouped;
  }, [filteredEvents]);

  const slugTitleMap = useMemo(() => {
    const map = {};
    for (const ev of events) {
      if (ev.slug) map[ev.slug] = ev.title;
    }
    return map;
  }, [events]);

  const targetOptionsForSelectedChapter = useMemo(() => {
    return events
      .filter((ev) => ev.chapter === form.chapter && ev.event_type === 'existing')
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  }, [events, form.chapter]);

  const visibleChapters = useMemo(() => {
    if (selectedChapter === 'all') return CHAPTERS;
    return CHAPTERS.filter((ch) => ch.id === selectedChapter);
  }, [selectedChapter]);

  const openCreate = (chapterId = 'chapter-01', eventType = 'upcoming', parentItem = null) => {
    setEditingEvent(null);
    setForm({
      ...EMPTY_FORM,
      chapter: chapterId,
      event_type: eventType,
      parent_slug: eventType === 'upcoming' ? parentItem?.slug || '' : '',
      category: parentItem?.category || '',
      instructor: parentItem?.instructor || '',
      venue: parentItem?.venue || '',
      status: eventType === 'existing' ? 'Published' : 'Published',
    });
    setCoverFile(null);
    setGalleryFiles([]);
    setUploadProgress(0);
    setFormError('');
    setShowEditor(true);
  };

  const openEdit = (ev) => {
    setEditingEvent(ev);
    setForm({
      chapter: ev.chapter || 'chapter-03',
      event_type: ev.event_type || 'upcoming',
      parent_slug: ev.parent_slug || '',
      item_number: ev.item_number || '',
      display_order: ev.display_order != null ? String(ev.display_order) : '0',
      title: ev.title || '',
      short_summary: ev.short_summary || '',
      description: ev.description || '',
      category: ev.category || '',
      tag: ev.tag || '',
      instructor: ev.instructor || '',
      schedule_label: ev.schedule_label || '',
      cohort_limit: ev.cohort_limit || '',
      event_date: ev.event_date || '',
      start_time: ev.start_time || '',
      end_time: ev.end_time || '',
      venue: ev.venue || '',
      registration_start_date: ev.registration_start_date || '',
      registration_close_date: ev.registration_close_date || '',
      max_capacity: ev.max_capacity != null ? String(ev.max_capacity) : '',
      static_image_url: ev.static_image_url || '',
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
      setFormError('Event / programme name is required.');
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

      notify(editingEvent ? 'Event details updated successfully.' : 'Event created successfully.');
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
      notify(`"${ev.title}" marked as ${nextStatus}.`);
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
      notify(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      loadEvents();
    } catch (err) {
      notify(err.message || 'Cannot delete event.', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const renderEventsTable = (items, typeLabel) => (
    <div className="adm-table-wrap">
      <table className="adm-table">
        <thead>
          <tr>
            <th>{typeLabel === 'existing' ? 'Programme / Event' : 'Upcoming Event'}</th>
            <th>Category &amp; Tag</th>
            <th>Schedule / Date</th>
            <th>Instructor &amp; Venue</th>
            <th>Registrations</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((ev) => (
            <tr key={ev.id}>
              <td>
                <div className="adm-event-cell">
                  {ev.cover_image_url ? (
                    <img src={ev.cover_image_url} alt={ev.title} className="adm-thumb" />
                  ) : (
                    <div className="adm-thumb adm-thumb-empty">No Image</div>
                  )}
                  <div>
                    <strong>
                      {ev.item_number ? `${ev.item_number} · ` : ''}
                      {ev.title}
                    </strong>
                    {ev.event_type === 'upcoming' && (
                      <div className="adm-muted">
                        {ev.parent_slug ? (
                          <>
                            Target: <strong>{slugTitleMap[ev.parent_slug] || ev.parent_slug}</strong>
                          </>
                        ) : (
                          'Scope: Whole Chapter'
                        )}
                      </div>
                    )}
                    {ev.short_summary && <div className="adm-muted">{ev.short_summary}</div>}
                    <div className="adm-muted">
                      {(ev.images || []).length} uploaded image(s)
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <div>{ev.category}</div>
                {ev.tag && <small className="adm-muted">{ev.tag}</small>}
              </td>
              <td>
                <div>{ev.event_date || ev.schedule_label || 'Flexible'}</div>
                <small className="adm-muted">
                  {[ev.start_time, ev.end_time].filter(Boolean).join(' – ') ||
                    (ev.event_date && ev.schedule_label ? ev.schedule_label : ev.cohort_limit || 'Schedule editable')}
                </small>
              </td>
              <td>
                <div>{ev.instructor || 'ARTful Faculty'}</div>
                <small className="adm-muted">{ev.venue || 'Campus Studio'}</small>
              </td>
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
                  {typeLabel === 'existing' && (
                    <button
                      type="button"
                      className="adm-btn adm-btn-sm is-primary"
                      onClick={() => openCreate(ev.chapter, 'upcoming', ev)}
                      title={`Add upcoming event inside ${ev.title}`}
                    >
                      + Upcoming
                    </button>
                  )}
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
  );

  return (
    <div className="adm-stack">
      <section className="adm-panel">
        <div className="adm-panel-head">
          <div>
            <h2>All Chapters &amp; Events ({events.length})</h2>
            <p className="adm-muted">
              Manage both already existing events and upcoming events across all 4 ARTful Chapters. Published changes sync directly to the public website.
            </p>
          </div>
          <button
            type="button"
            className="adm-btn is-primary"
            onClick={() =>
              openCreate(selectedChapter === 'all' ? 'chapter-01' : selectedChapter, 'upcoming')
            }
          >
            + Add Upcoming Event
          </button>
        </div>

        <div className="adm-chapter-tabs" role="tablist" aria-label="Filter by chapter">
          <button
            type="button"
            role="tab"
            aria-selected={selectedChapter === 'all'}
            className={`adm-chapter-tab${selectedChapter === 'all' ? ' is-active' : ''}`}
            onClick={() => setSelectedChapter('all')}
          >
            All Chapters
            <span className="adm-chapter-tab-count">{events.length}</span>
          </button>
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={selectedChapter === ch.id}
              className={`adm-chapter-tab${selectedChapter === ch.id ? ' is-active' : ''}`}
              onClick={() => setSelectedChapter(ch.id)}
            >
              {ch.shortLabel} · {ch.title}
              <span className="adm-chapter-tab-count">
                {eventsByChapter[ch.id]?.total || 0}
              </span>
            </button>
          ))}
        </div>

        <div className="adm-filters-grid">
          <input
            type="text"
            className="adm-input"
            placeholder="Search across chapters by title, instructor, tag, category, or venue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="adm-input"
            value={eventTypeFilter}
            onChange={(e) => setEventTypeFilter(e.target.value)}
          >
            <option value="">Upcoming &amp; Existing Events</option>
            <option value="upcoming">Upcoming Events Only</option>
            <option value="existing">Already Existing Events Only</option>
          </select>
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
      </section>

      {loading ? (
        <section className="adm-panel">
          <p className="adm-muted">Loading chapters and events...</p>
        </section>
      ) : (
        visibleChapters.map((ch) => {
          const bucket = eventsByChapter[ch.id] || { existing: [], upcoming: [] };
          const showUpcoming = eventTypeFilter !== 'existing';
          const showExisting = eventTypeFilter !== 'upcoming';

          return (
            <section key={ch.id} className="adm-panel adm-chapter-card">
              <div className="adm-panel-head">
                <div>
                  <span className="adm-chapter-kicker">{ch.code}</span>
                  <h3>{ch.title}</h3>
                  <p className="adm-muted">{ch.subtitle}</p>
                </div>
                <div className="adm-chapter-actions">
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm is-primary"
                    onClick={() => openCreate(ch.id, 'upcoming')}
                  >
                    + Add Upcoming Event
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm"
                    onClick={() => openCreate(ch.id, 'existing')}
                  >
                    + Add Existing Event
                  </button>
                </div>
              </div>

              {showUpcoming && (
                <div className="adm-chapter-subsection">
                  <div className="adm-subsection-head">
                    <h4 className="adm-subsection-title">
                      <span className="adm-type-pill is-upcoming">Upcoming</span>
                      Upcoming Events ({bucket.upcoming.length})
                    </h4>
                  </div>
                  {bucket.upcoming.length === 0 ? (
                    <div className="adm-empty-inline">
                      <span>No upcoming events added in {ch.title} yet.</span>
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => openCreate(ch.id, 'upcoming')}
                      >
                        + Add Upcoming Event to {ch.shortLabel}
                      </button>
                    </div>
                  ) : (
                    renderEventsTable(bucket.upcoming, 'upcoming')
                  )}
                </div>
              )}

              {showExisting && (
                <div className="adm-chapter-subsection">
                  <div className="adm-subsection-head">
                    <h4 className="adm-subsection-title">
                      <span className="adm-type-pill is-existing">Existing</span>
                      Already Existing Events &amp; Programmes ({bucket.existing.length})
                    </h4>
                  </div>
                  {bucket.existing.length === 0 ? (
                    <div className="adm-empty-inline">
                      <span>No existing events match the current filter in {ch.title}.</span>
                    </div>
                  ) : (
                    renderEventsTable(bucket.existing, 'existing')
                  )}
                </div>
              )}
            </section>
          );
        })
      )}

      {/* Create / Edit Event Modal (Upcoming & Existing across all chapters) */}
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
              <h3>
                {editingEvent
                  ? `Edit ${editingEvent.event_type === 'existing' ? 'Existing' : 'Upcoming'} Event: ${editingEvent.title}`
                  : `Add ${form.event_type === 'existing' ? 'Existing' : 'Upcoming'} Event`}
              </h3>
              <button type="button" className="adm-btn adm-btn-sm" onClick={() => setShowEditor(false)}>
                Close
              </button>
            </div>

            <form onSubmit={handleSave} className="adm-form">
              <div className="adm-form-grid">
                <div className="adm-field">
                  <label htmlFor="ev-chapter">Chapter *</label>
                  <select
                    id="ev-chapter"
                    value={form.chapter}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, chapter: e.target.value, parent_slug: '' }))
                    }
                  >
                    {CHAPTERS.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.shortLabel} · {ch.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-type">Event Section *</label>
                  <select
                    id="ev-type"
                    value={form.event_type}
                    onChange={(e) => setForm((p) => ({ ...p, event_type: e.target.value }))}
                  >
                    <option value="upcoming">Upcoming Event</option>
                    <option value="existing">Already Existing Event / Programme</option>
                  </select>
                </div>
              </div>

              {form.event_type === 'upcoming' && (
                <div className="adm-field">
                  <label htmlFor="ev-parent-slug">
                    Specific Programme / Chapter Item (Upcoming Events box target)
                  </label>
                  <select
                    id="ev-parent-slug"
                    value={form.parent_slug}
                    onChange={(e) => setForm((p) => ({ ...p, parent_slug: e.target.value }))}
                  >
                    <option value="">
                      All items in this Chapter (shows across this chapter only)
                    </option>
                    {targetOptionsForSelectedChapter.map((opt) => (
                      <option key={opt.slug} value={opt.slug}>
                        Only on: {opt.item_number ? `${opt.item_number} · ` : ''}
                        {opt.title}
                      </option>
                    ))}
                  </select>
                  <small className="adm-muted">
                    Leave as &quot;All items in this Chapter&quot; to show across this chapter&apos;s pages, or pick a specific item (e.g., I Have a Dream) to show only on that page.
                  </small>
                </div>
              )}

              <div className="adm-form-grid-3">
                <div className="adm-field">
                  <label htmlFor="ev-title">Event / Programme Name *</label>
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
                  <input
                    id="ev-cat"
                    type="text"
                    placeholder="e.g., Workshop, Theatre, Exhibition"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-tag">Display Tag</label>
                  <input
                    id="ev-tag"
                    type="text"
                    placeholder="e.g., PERFORMANCE, FILM, CAMP"
                    value={form.tag}
                    onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))}
                  />
                </div>
              </div>

              <div className="adm-field">
                <label htmlFor="ev-summary">Short Tagline / Card Summary</label>
                <input
                  id="ev-summary"
                  type="text"
                  placeholder="Brief 1-line tagline shown on the Chapter card"
                  value={form.short_summary}
                  onChange={(e) => setForm((p) => ({ ...p, short_summary: e.target.value }))}
                />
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
                  <label htmlFor="ev-instructor">Instructor / Mentor</label>
                  <input
                    id="ev-instructor"
                    type="text"
                    placeholder="e.g., Karthik Sundar"
                    value={form.instructor}
                    onChange={(e) => setForm((p) => ({ ...p, instructor: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-sched">Schedule Label</label>
                  <input
                    id="ev-sched"
                    type="text"
                    placeholder="e.g., Mon, Wed, Fri"
                    value={form.schedule_label}
                    onChange={(e) => setForm((p) => ({ ...p, schedule_label: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-cohort">Cohort Limit Label</label>
                  <input
                    id="ev-cohort"
                    type="text"
                    placeholder="e.g., 20 participants"
                    value={form.cohort_limit}
                    onChange={(e) => setForm((p) => ({ ...p, cohort_limit: e.target.value }))}
                  />
                </div>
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

              <div className="adm-form-grid-3">
                <div className="adm-field">
                  <label htmlFor="ev-venue">Venue / Location</label>
                  <input
                    id="ev-venue"
                    type="text"
                    placeholder="Cathedral Road Studio, Chennai"
                    value={form.venue}
                    onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label htmlFor="ev-num">Item # / Order</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      id="ev-num"
                      type="text"
                      placeholder="01"
                      style={{ width: '45%' }}
                      value={form.item_number}
                      onChange={(e) => setForm((p) => ({ ...p, item_number: e.target.value }))}
                    />
                    <input
                      id="ev-order"
                      type="number"
                      min="0"
                      placeholder="Order"
                      style={{ width: '55%' }}
                      value={form.display_order}
                      onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))}
                    />
                  </div>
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
                    {editingEvent ? 'Replace / Upload Cover Image' : 'Event Cover Image'}
                  </label>
                  <input
                    id="ev-cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  />
                  {editingEvent?.cover_image_url && !coverFile && (
                    <small className="adm-muted">Current cover: {editingEvent.cover_image_url}</small>
                  )}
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
                  <label>Uploaded Storage Images</label>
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
            ? `Delete "${deleteTarget.title}"? If participants have already registered, deletion will be blocked to protect records.`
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
