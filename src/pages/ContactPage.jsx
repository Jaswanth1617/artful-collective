import { useState } from 'react';
import { contactInterests, contactMethods, contactRoles } from '../data/contactOptions';
import { submitContactEnquiry } from '../services/contactApi';

const initialFormState = {
  fullname: '',
  email: '',
  phone: '',
  city: '',
  role: '',
  roleOther: '',
  interests: [],
  interestOther: '',
  enquiry: '',
  contactMethod: 'Phone Call',
};

export default function ContactPage() {
  const [form, setForm] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedName, setSubmittedName] = useState('');

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: false }));
  };

  const toggleInterest = (item) => {
    setForm((prev) => {
      const exists = prev.interests.includes(item);
      const next = exists ? prev.interests.filter((i) => i !== item) : [...prev.interests, item];
      return { ...prev, interests: next };
    });
    setErrors((prev) => ({ ...prev, interests: false }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const nextErrors = {};

    if (!form.fullname.trim()) nextErrors.fullname = true;
    if (!form.email.trim() || !form.email.includes('@')) nextErrors.email = true;
    if (!form.phone.trim()) nextErrors.phone = true;
    if (!form.city.trim()) nextErrors.city = true;
    if (!form.role) nextErrors.role = true;
    if (form.interests.length === 0) nextErrors.interests = true;
    if (!form.enquiry.trim()) nextErrors.enquiry = true;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const roleValue =
      form.role === 'Other' && form.roleOther.trim()
        ? `Other: ${form.roleOther.trim()}`
        : form.role;
    const interestsValue = form.interests
      .map((item) =>
        item === 'Other' && form.interestOther.trim()
          ? `Other: ${form.interestOther.trim()}`
          : item
      )
      .join(', ');

    setIsSubmitting(true);
    try {
      await submitContactEnquiry({
        fullname: form.fullname.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        role: roleValue,
        interests: interestsValue,
        enquiry: form.enquiry.trim(),
        contact_method: form.contactMethod,
      });

      setSubmittedName(form.fullname.trim());
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error('Contact enquiry submission error:', err);
      setSubmitError('We could not send your enquiry right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(initialFormState);
    setErrors({});
    setSubmitError('');
    setSubmittedName('');
  };

  return (
    <section
      className="enroll-page-section"
      id="contact"
      style={{ paddingTop: '160px', paddingBottom: '8rem', minHeight: '80vh', display: 'flex', alignItems: 'center' }}
    >
      <div className="container grid-2-columns">
        <div className="sticky-column-left">
          <span className="section-tag">GET IN TOUCH</span>
          <h2 className="section-title">
            We’d love to
            <br />
            hear from
            <br />
            <span className="italic-serif">you.</span>
          </h2>
          <p className="section-desc">
            Whether you’re looking for workshops, long-term programmes, collaborations, or simply want to know more
            about A Artful Collective, we’d be happy to connect.
          </p>
        </div>

        <div className="enroll-form-container">
          {!submittedName ? (
            <div className="apply-form-container" id="contact-form-wrapper">
              <form id="contact-form" className="enroll-form" noValidate onSubmit={handleSubmit}>
                <h3 className="form-title">Enquiry Form</h3>
                <p className="form-subtitle">Fill in details below and we will get back to you soon.</p>

                <div className="form-grid">
                  <div className="form-section-title">Contact Information</div>

                  <div className={`form-group${errors.fullname ? ' has-error' : ''}`}>
                    <input
                      type="text"
                      id="fullname"
                      name="fullname"
                      className="form-input"
                      placeholder=" "
                      required
                      value={form.fullname}
                      onChange={(e) => handleFieldChange('fullname', e.target.value)}
                    />
                    <label htmlFor="fullname" className="form-label">
                      Full Name *
                    </label>
                    <span className="error-msg">Please enter your full name.</span>
                  </div>

                  <div className={`form-group${errors.email ? ' has-error' : ''}`}>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      className="form-input"
                      placeholder=" "
                      required
                      value={form.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                    />
                    <label htmlFor="email" className="form-label">
                      Email Address *
                    </label>
                    <span className="error-msg">Please enter a valid email address.</span>
                  </div>

                  <div className={`form-group${errors.phone ? ' has-error' : ''}`}>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      className="form-input"
                      placeholder=" "
                      required
                      value={form.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                    />
                    <label htmlFor="phone" className="form-label">
                      Phone Number *
                    </label>
                    <span className="error-msg">Please enter your phone number.</span>
                  </div>

                  <div className={`form-group${errors.city ? ' has-error' : ''}`}>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      className="form-input"
                      placeholder=" "
                      required
                      value={form.city}
                      onChange={(e) => handleFieldChange('city', e.target.value)}
                    />
                    <label htmlFor="city" className="form-label">
                      City / Location *
                    </label>
                    <span className="error-msg">Please enter your city or location.</span>
                  </div>

                  {/* I am a... */}
                  <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label
                      className="form-label-static"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        marginBottom: '0.75rem',
                      }}
                    >
                      I am a…
                    </label>
                    <div className="form-checkbox-grid grid-2-cols">
                      {contactRoles.map((role) => {
                        const id = `role-${role.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                        return (
                          <div key={role} className="form-radio-item">
                            <input
                              type="radio"
                              id={id}
                              name="role"
                              value={role}
                              checked={form.role === role}
                              onChange={(e) => handleFieldChange('role', e.target.value)}
                            />
                            <label
                              htmlFor={id}
                              style={role === 'Other' ? { display: 'flex', alignItems: 'center', width: '100%' } : undefined}
                            >
                              {role === 'Other' ? (
                                <>
                                  Other:{' '}
                                  <input
                                    type="text"
                                    id="role-other-text"
                                    className="form-group-text-input"
                                    placeholder="Specify"
                                    value={form.roleOther}
                                    onChange={(e) => handleFieldChange('roleOther', e.target.value)}
                                  />
                                </>
                              ) : (
                                role
                              )}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                    {errors.role && (
                      <span
                        className="error-msg"
                        id="role-error"
                        style={{ color: 'var(--color-error)', fontSize: '0.8rem', display: 'block', opacity: 1, height: 'auto' }}
                      >
                        Please select a role.
                      </span>
                    )}
                  </div>

                  {/* I'm interested in... */}
                  <div className="form-group" style={{ marginTop: '1.5rem' }}>
                    <label
                      className="form-label-static"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        marginBottom: '0.75rem',
                      }}
                    >
                      I’m interested in…
                    </label>
                    <div className="form-checkbox-grid grid-2-cols">
                      {contactInterests.map((interest) => {
                        const id = `int-${interest.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                        return (
                          <div key={interest} className="form-checkbox-item">
                            <input
                              type="checkbox"
                              id={id}
                              name="interest"
                              value={interest}
                              checked={form.interests.includes(interest)}
                              onChange={() => toggleInterest(interest)}
                            />
                            <label
                              htmlFor={id}
                              style={interest === 'Other' ? { display: 'flex', alignItems: 'center', width: '100%' } : undefined}
                            >
                              {interest === 'Other' ? (
                                <>
                                  Other:{' '}
                                  <input
                                    type="text"
                                    id="int-other-text"
                                    className="form-group-text-input"
                                    placeholder="Specify"
                                    value={form.interestOther}
                                    onChange={(e) => handleFieldChange('interestOther', e.target.value)}
                                  />
                                </>
                              ) : (
                                interest
                              )}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                    {errors.interests && (
                      <span
                        className="error-msg"
                        id="interest-error"
                        style={{ color: 'var(--color-error)', fontSize: '0.8rem', display: 'block', opacity: 1, height: 'auto' }}
                      >
                        Please select at least one interest.
                      </span>
                    )}
                  </div>

                  {/* Tell us about your enquiry* */}
                  <div className={`form-group${errors.enquiry ? ' has-error' : ''}`} style={{ marginTop: '1.5rem' }}>
                    <textarea
                      id="enquiry"
                      name="enquiry"
                      className="form-input form-textarea"
                      placeholder="Tell us what you’re looking for, the number of participants (if applicable), preferred dates, or any specific requirements."
                      required
                      value={form.enquiry}
                      onChange={(e) => handleFieldChange('enquiry', e.target.value)}
                    />
                    <label
                      htmlFor="enquiry"
                      className="form-label"
                      style={{ transform: 'translateY(-1.4rem) scale(0.75)', color: 'var(--color-text-primary)' }}
                    >
                      Tell us about your enquiry *
                    </label>
                    <span className="error-msg">Please enter your enquiry details.</span>
                  </div>

                  {/* Preferred Contact Method */}
                  <div className="form-group" style={{ marginTop: '1.5rem' }}>
                    <label
                      className="form-label-static"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        marginBottom: '0.75rem',
                      }}
                    >
                      Preferred Contact Method
                    </label>
                    <div className="form-checkbox-grid grid-3-cols">
                      {contactMethods.map((method) => {
                        const id = `contact-${method.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                        return (
                          <div key={method} className="form-radio-item">
                            <input
                              type="radio"
                              id={id}
                              name="contact_method"
                              value={method}
                              checked={form.contactMethod === method}
                              onChange={(e) => handleFieldChange('contactMethod', e.target.value)}
                            />
                            <label htmlFor={id}>{method}</label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {submitError && (
                  <p role="alert" style={{ color: '#c62828', marginTop: '1rem', fontWeight: 500 }}>
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-primary btn-submit-app"
                  style={{ marginTop: '2rem' }}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'SENDING...' : 'LET’S CREATE TOGETHER →'}
                </button>
              </form>
            </div>
          ) : (
            <div id="contact-success" className="apply-success-container" style={{ transition: 'all 0.3s ease' }}>
              <div className="success-icon-wrapper">
                <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="32" cy="32" r="30" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M20 32L28 40L44 24"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="success-title">Message Sent</h3>
              <p className="success-desc">
                Thank you, <span className="highlight-text" id="success-name">{submittedName}</span>. We have received
                your enquiry. We will contact you soon.
              </p>
              <button type="button" id="success-reset-btn" className="btn btn-primary" onClick={handleReset}>
                Send Another Message
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
