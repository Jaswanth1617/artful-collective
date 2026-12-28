import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminRequest } from '../services/adminApi';
import ConfirmModal from '../components/ConfirmModal';

export default function AdminParticipantDetailPage() {
  const { adminPath } = useAdminAuth();
  const { id } = useParams();
  const { notify } = useOutletContext();
  const navigate = useNavigate();

  const [participant, setParticipant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [regStatus, setRegStatus] = useState('Confirmed');
  const [payStatus, setPayStatus] = useState('N/A');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = 'Participant Details — ARTful Admin';
    setLoading(true);
    adminRequest(`/api/admin/participants/${id}`)
      .then((data) => {
        setParticipant(data.participant);
        setRegStatus(data.participant.registration_status || 'Confirmed');
        setPayStatus(data.participant.payment_status || 'N/A');
      })
      .catch((err) => setError(err.message || 'Unable to load participant details.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusSave = async () => {
    setSaving(true);
    try {
      await adminRequest(`/api/admin/participants/${id}/status`, {
        method: 'PATCH',
        body: { registration_status: regStatus, payment_status: payStatus },
      });
      setParticipant((prev) => ({
        ...prev,
        registration_status: regStatus,
        payment_status: payStatus,
      }));
      notify('Participant status updated.');
    } catch (err) {
      notify(err.message || 'Failed to update status.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await adminRequest(`/api/admin/participants/${id}`, { method: 'DELETE' });
      notify('Participant registration deleted.');
      navigate(adminPath('participants'), { replace: true });
    } catch (err) {
      notify(err.message || 'Failed to delete participant.', 'error');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="adm-panel">
        <p className="adm-muted">Loading complete participant dossier...</p>
      </div>
    );
  }

  if (error || !participant) {
    return (
      <div className="adm-stack">
        <div className="adm-alert is-error">{error || 'Participant not found.'}</div>
        <Link to={adminPath('participants')} className="adm-text-link">
          &larr; Back to Participants
        </Link>
      </div>
    );
  }

  const health = participant.sensitive?.health_accessibility || {};
  const emergency = participant.sensitive?.emergency_contact || {};
  const guardian = participant.sensitive?.guardian_consent || {};

  return (
    <div className="adm-stack">
      <div className="adm-panel-head">
        <Link to={adminPath('participants')} className="adm-text-link">
          &larr; Back to Participants
        </Link>
        <button type="button" className="adm-btn is-danger" onClick={() => setConfirmDelete(true)}>
          Delete Registration
        </button>
      </div>

      <section className="adm-panel">
        <div className="adm-panel-head">
          <div>
            <span className="adm-eyebrow">{participant.registration_code}</span>
            <h2 style={{ marginTop: '0.25rem' }}>{participant.fullname}</h2>
            <p className="adm-muted">
              Registered {participant.created_at ? new Date(participant.created_at).toLocaleString() : '-'} ·{' '}
              {participant.event_title}
            </p>
          </div>

          <div className="adm-status-bar">
            <select
              className="adm-input"
              value={regStatus}
              onChange={(e) => setRegStatus(e.target.value)}
              aria-label="Registration status"
            >
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Waitlisted">Waitlisted</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <select
              className="adm-input"
              value={payStatus}
              onChange={(e) => setPayStatus(e.target.value)}
              aria-label="Payment status"
            >
              <option value="N/A">Payment: N/A</option>
              <option value="Pending">Payment: Pending</option>
              <option value="Paid">Payment: Paid</option>
              <option value="Exempt">Payment: Exempt</option>
            </select>
            <button type="button" className="adm-btn is-primary" onClick={handleStatusSave} disabled={saving}>
              {saving ? 'Saving...' : 'Update Status'}
            </button>
          </div>
        </div>

        <div className="adm-detail-grid">
          <div className="adm-detail-block">
            <h3>Personal &amp; Contact Information</h3>
            <dl className="adm-dl">
              <dt>Preferred Name</dt>
              <dd>{participant.preferred_name || '—'}</dd>
              <dt>Date of Birth / Age</dt>
              <dd>{[participant.dob, participant.age ? `${participant.age} yrs` : null].filter(Boolean).join(' · ') || '—'}</dd>
              <dt>Gender</dt>
              <dd>{participant.gender || '—'}</dd>
              <dt>Email</dt>
              <dd>{participant.email}</dd>
              <dt>Mobile</dt>
              <dd>{participant.mobile}</dd>
              <dt>Address</dt>
              <dd>
                {[participant.address, participant.city, participant.state, participant.pincode]
                  .filter(Boolean)
                  .join(', ') || '—'}
              </dd>
            </dl>
          </div>

          <div className="adm-detail-block">
            <h3>Education &amp; Programme Details</h3>
            <dl className="adm-dl">
              <dt>Category</dt>
              <dd>{participant.edu_category || '—'}</dd>
              <dt>Institution / Workplace</dt>
              <dd>{participant.education_work || '—'}</dd>
              <dt>Department / Course</dt>
              <dd>{participant.department_course || '—'}</dd>
              <dt>Art Forms / Program</dt>
              <dd>{participant.program}</dd>
              <dt>Duration / Batch</dt>
              <dd>{participant.batch || '—'}</dd>
              <dt>Previous Experience</dt>
              <dd>
                {participant.experience || 'No'}
                {participant.experience_details ? ` (${participant.experience_details})` : ''}
              </dd>
              <dt>Languages</dt>
              <dd>{participant.languages || '—'}</dd>
              <dt>Interests / Goals</dt>
              <dd>{[participant.interests, participant.goals].filter(Boolean).join(' · ') || '—'}</dd>
              <dt>Referral</dt>
              <dd>{participant.referral || '—'}</dd>
            </dl>
          </div>
        </div>
      </section>

      {/* Sensitive Admin-Only Records */}
      <section className="adm-panel adm-sensitive-panel">
        <div className="adm-panel-head">
          <div>
            <span className="adm-badge status-archived">RESTRICTED · ADMIN ONLY</span>
            <h2 style={{ marginTop: '0.4rem' }}>Sensitive Health, Emergency &amp; Guardian Records</h2>
          </div>
        </div>

        <div className="adm-detail-grid">
          <div className="adm-detail-block">
            <h3>Health &amp; Accessibility</h3>
            <dl className="adm-dl">
              <dt>Person with Disability</dt>
              <dd>
                {health.disability || 'No'}
                {health.disability_type ? ` (${health.disability_type})` : ''}
              </dd>
              <dt>Accessibility Support</dt>
              <dd>{health.accessibility_support || 'None'}</dd>
              <dt>Medical Conditions</dt>
              <dd>{health.health_conditions || 'None'}</dd>
              <dt>Allergies</dt>
              <dd>{health.health_allergies || 'None'}</dd>
              <dt>Injuries / Limitations</dt>
              <dd>{health.health_injuries || 'None'}</dd>
              <dt>Emergency Medications</dt>
              <dd>{health.health_meds || 'None'}</dd>
            </dl>
          </div>

          <div className="adm-detail-block">
            <h3>Emergency Contact</h3>
            <dl className="adm-dl">
              <dt>Contact Name</dt>
              <dd>{emergency.emergency_name || '—'}</dd>
              <dt>Relationship</dt>
              <dd>{emergency.emergency_relationship || '—'}</dd>
              <dt>Phone</dt>
              <dd>{emergency.emergency_phone || '—'}</dd>
              <dt>Alternative Phone</dt>
              <dd>{emergency.emergency_alt_phone || '—'}</dd>
            </dl>

            <h3 style={{ marginTop: '1.5rem' }}>Guardian &amp; Minor Consent</h3>
            <dl className="adm-dl">
              <dt>Minor Participant</dt>
              <dd>{guardian.is_minor ? 'Yes (Under 18)' : 'No'}</dd>
              <dt>Parent / Guardian</dt>
              <dd>
                {guardian.parent_name
                  ? `${guardian.parent_name} (${guardian.parent_relationship || 'Guardian'})`
                  : 'N/A'}
              </dd>
              <dt>Guardian Contact</dt>
              <dd>
                {[guardian.parent_phone, guardian.parent_email].filter(Boolean).join(' · ') || 'N/A'}
              </dd>
              <dt>Guardian Signature</dt>
              <dd>{guardian.parent_signature || 'N/A'}</dd>
              <dt>Declarations Accepted</dt>
              <dd>{guardian.consents || '—'}</dd>
              <dt>Participant Signature</dt>
              <dd>
                {[guardian.participant_sig_name, guardian.participant_sig, guardian.sig_date]
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </dd>
            </dl>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={confirmDelete}
        title="Delete Participant Registration"
        message={`Permanently delete ${participant.registration_code} (${participant.fullname})? This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
