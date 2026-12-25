import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  adminRequest,
  replaceEventImageWithProgress,
  uploadEventImagesWithProgress,
} from '../services/adminApi';
import ConfirmModal from '../components/ConfirmModal';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export default function AdminImagesPage() {
  const { notify } = useOutletContext();
  const [events, setEvents] = useState([]);
  const [images, setImages] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [filterEventId, setFilterEventId] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isCover, setIsCover] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [validationError, setValidationError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filterEventId ? `?event_id=${filterEventId}` : '';
      const [evRes, imgRes] = await Promise.all([
        adminRequest('/api/admin/events'),
        adminRequest(`/api/admin/images${qs}`),
      ]);
      const evList = evRes.events || [];
      setEvents(evList);
      setImages(imgRes.images || []);
      if (!selectedEventId && evList.length > 0) {
        setSelectedEventId(evList[0].id);
      }
    } catch (err) {
      notify(err.message || 'Failed to load event images.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filterEventId, notify, selectedEventId]);

  useEffect(() => {
    document.title = 'Event Images — ARTful Admin';
    loadData();
  }, [loadData]);

  const validateClientFiles = (files) => {
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        return `${file.name}: Unsupported type. Allowed: JPG, PNG, WEBP, GIF.`;
      }
      if (file.size > MAX_BYTES) {
        return `${file.name}: Exceeds 10 MB limit.`;
      }
    }
    return '';
  };

  const handleFilePick = (e) => {
    const picked = Array.from(e.target.files || []);
    const err = validateClientFiles(picked);
    setValidationError(err);
    setSelectedFiles(err ? [] : picked);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedEventId) {
      setValidationError('Please select a target event first.');
      return;
    }
    if (selectedFiles.length === 0) {
      setValidationError('Please select at least one valid image.');
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      await uploadEventImagesWithProgress(selectedEventId, selectedFiles, isCover, setProgress);
      notify(`Uploaded ${selectedFiles.length} image(s) to private storage.`);
      setSelectedFiles([]);
      setIsCover(false);
      loadData();
    } catch (err) {
      setValidationError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleReplace = async (imageId, file) => {
    if (!file) return;
    const err = validateClientFiles([file]);
    if (err) {
      notify(err, 'error');
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      await replaceEventImageWithProgress(imageId, file, setProgress);
      notify('Image replaced successfully.');
      loadData();
    } catch (error) {
      notify(error.message || 'Failed to replace image.', 'error');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleSetCover = async (img) => {
    try {
      await adminRequest(`/api/admin/images/${img.id}/cover`, { method: 'PATCH' });
      notify(`"${img.file_name}" set as event cover.`);
      loadData();
    } catch (err) {
      notify(err.message || 'Failed to set cover image.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminRequest(`/api/admin/images/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`Deleted image "${deleteTarget.file_name}".`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      notify(err.message || 'Failed to delete image.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="adm-stack">
      <section className="adm-panel">
        <div className="adm-panel-head">
          <div>
            <h2>Upload Event Images</h2>
            <p className="adm-muted">
              Images are validated (JPG/PNG/WEBP/GIF, max 10 MB), stored in private Supabase Storage, and served via signed URLs.
            </p>
          </div>
        </div>

        {events.length === 0 ? (
          <div className="adm-empty-box">Create an event first before uploading event images.</div>
        ) : (
          <form onSubmit={handleUpload} className="adm-form">
            <div className="adm-form-grid">
              <div className="adm-field">
                <label htmlFor="img-event-select">Target Event</label>
                <select
                  id="img-event-select"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} ({ev.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="adm-field">
                <label htmlFor="img-files-input">Select Image(s)</label>
                <input
                  id="img-files-input"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFilePick}
                />
              </div>
            </div>

            <label className="adm-checkbox">
              <input
                type="checkbox"
                checked={isCover}
                onChange={(e) => setIsCover(e.target.checked)}
              />
              <span>Set first uploaded image as the Event Cover Image</span>
            </label>

            {selectedFiles.length > 0 && (
              <div className="adm-preview-strip">
                {selectedFiles.map((f, idx) => (
                  <div key={`${f.name}-${idx}`} className="adm-preview-tile">
                    <img src={URL.createObjectURL(f)} alt={f.name} />
                    <small>{f.name}</small>
                  </div>
                ))}
              </div>
            )}

            {uploading && (
              <div className="adm-progress-wrap" aria-label={`Upload progress ${progress}%`}>
                <div className="adm-progress-bar" style={{ width: `${progress}%` }} />
                <span>{progress}%</span>
              </div>
            )}

            {validationError && <div className="adm-alert is-error">{validationError}</div>}

            <div>
              <button type="submit" className="adm-btn is-primary" disabled={uploading}>
                {uploading ? `Uploading (${progress}%)...` : 'Upload Image(s)'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="adm-panel">
        <div className="adm-panel-head">
          <h2>Stored Event Media ({images.length})</h2>
          <select
            className="adm-input"
            style={{ width: 'auto', minWidth: '220px' }}
            value={filterEventId}
            onChange={(e) => setFilterEventId(e.target.value)}
            aria-label="Filter images by event"
          >
            <option value="">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="adm-muted">Loading images...</p>
        ) : images.length === 0 ? (
          <div className="adm-empty-box">No uploaded event images yet.</div>
        ) : (
          <div className="adm-images-grid">
            {images.map((img) => (
              <article key={img.id} className="adm-image-card">
                <div className="adm-image-frame">
                  <img src={img.url} alt={img.file_name} />
                  {img.is_cover && <span className="adm-cover-tag">Cover</span>}
                </div>
                <div className="adm-image-body">
                  <strong>{img.event_title}</strong>
                  <div className="adm-muted">
                    {img.file_name} · {(img.file_size_bytes / 1024).toFixed(1)} KB · {img.storage_provider}
                  </div>
                  <div className="adm-row-actions" style={{ marginTop: '0.75rem', flexWrap: 'wrap' }}>
                    {!img.is_cover && (
                      <button
                        type="button"
                        className="adm-btn adm-btn-sm"
                        onClick={() => handleSetCover(img)}
                      >
                        Set Cover
                      </button>
                    )}
                    <label className="adm-btn adm-btn-sm" style={{ cursor: 'pointer' }}>
                      Replace
                      <input
                        type="file"
                        hidden
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={(e) => handleReplace(img.id, e.target.files?.[0])}
                      />
                    </label>
                    <button
                      type="button"
                      className="adm-btn adm-btn-sm is-danger"
                      onClick={() => setDeleteTarget(img)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Event Image"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.file_name}" from private storage and PostgreSQL metadata?`
            : ''
        }
        confirmLabel="Delete Image"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
