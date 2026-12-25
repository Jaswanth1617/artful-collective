import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  accessibilityOptions,
  artformOptions,
  cityOptions,
  consentDeclarations,
  durationOptions,
  eduCategoryOptions,
  genderOptions,
  goalOptions,
  interestOptions,
  languageOptions,
  referralOptions,
  stateOptions,
} from '../data/enrollOptions';
import { CustomMultiSelect, CustomSingleSelect } from '../components/CustomSelect';
import { submitEnrollment } from '../services/enrollmentApi';

const initialForm = {
  fullname: '',
  preferredname: '',
  dob: '',
  age: '',
  gender: '',
  genderOther: '',
  photograph: null,
  mobile: '',
  email: '',
  address: '',
  city: '',
  cityOther: '',
  state: '',
  stateOther: '',
  pincode: '',
  eduCategory: '',
  educationWork: '',
  departmentCourse: '',
  artforms: [],
  artformsOther: '',
  durations: [],
  durationsOther: '',
  prevExperience: 'No',
  prevExperienceDetails: '',
  languages: [],
  languagesOther: '',
  disability: 'No',
  disabilityType: '',
  accessibilitySupport: [],
  accessibilityOther: '',
  healthConditions: '',
  healthAllergies: '',
  healthInjuries: '',
  healthMeds: '',
  emergencyName: '',
  emergencyRelationship: '',
  emergencyPhone: '',
  emergencyAltPhone: '',
  interests: [],
  interestsOther: '',
  goals: [],
  goalsOther: '',
  referral: [],
  referralOther: '',
  consents: [],
  parentName: '',
  parentRelationship: '',
  parentPhone: '',
  parentEmail: '',
  parentSignature: '',
  participantSigName: '',
  participantSig: '',
  sigDate: '',
};

function calculateAgeFromDob(dobStr) {
  if (!dobStr) return '';
  const dobDate = new Date(dobStr);
  const today = new Date();
  let age = today.getFullYear() - dobDate.getFullYear();
  const monthDiff = today.getMonth() - dobDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dobDate.getDate())) {
    age -= 1;
  }
  return String(age > 0 ? age : 0);
}

function formatMultiList(items, otherText, fallback = 'None') {
  if (!items || items.length === 0) return fallback;
  return items
    .map((val) => (val === 'Other' && otherText?.trim() ? `Other: ${otherText.trim()}` : val))
    .join(', ');
}

export default function EnrollPage() {
  const [searchParams] = useSearchParams();
  const eventIdParam = searchParams.get('event') || '';
  const [linkedEvent, setLinkedEvent] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState(null);
  const [artformNotice, setArtformNotice] = useState('');

  useEffect(() => {
    if (!eventIdParam) {
      setLinkedEvent(null);
      return;
    }
    fetch('/api/public/events')
      .then((r) => (r.ok ? r.json() : { events: [] }))
      .then((data) => {
        const found = (data.events || []).find((ev) => ev.id === eventIdParam);
        if (found) setLinkedEvent(found);
      })
      .catch(() => {});
  }, [eventIdParam]);

  const numericAge = parseInt(form.age, 10);
  const isUnder18 = !Number.isNaN(numericAge) && numericAge < 18;

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: false }));
  };

  const handleDobChange = (dobValue) => {
    const computedAge = calculateAgeFromDob(dobValue);
    setForm((prev) => ({ ...prev, dob: dobValue, age: computedAge }));
    setErrors((prev) => ({ ...prev, dob: false, age: false }));
  };

  const toggleLanguage = (lang) => {
    setForm((prev) => {
      const exists = prev.languages.includes(lang);
      return {
        ...prev,
        languages: exists ? prev.languages.filter((l) => l !== lang) : [...prev.languages, lang],
      };
    });
    setErrors((prev) => ({ ...prev, languages: false }));
  };

  const toggleConsent = (val) => {
    setForm((prev) => {
      const exists = prev.consents.includes(val);
      return {
        ...prev,
        consents: exists ? prev.consents.filter((c) => c !== val) : [...prev.consents, val],
      };
    });
    setErrors((prev) => ({ ...prev, consents: false }));
  };

  const getEduLabels = () => {
    switch (form.eduCategory) {
      case 'School Student':
        return { inst: 'School Name *', dept: 'Class / Grade (if applicable)' };
      case 'College Student':
        return { inst: 'College Name *', dept: 'Department / Course (if applicable)' };
      case 'Working Professional':
        return { inst: 'Workplace & Designation *', dept: 'Department / Team (if applicable)' };
      default:
        return { inst: 'Institution / Workplace Name *', dept: 'Role / Course (if applicable)' };
    }
  };

  const eduLabels = getEduLabels();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const nextErrors = {};

    if (!form.fullname.trim()) nextErrors.fullname = true;
    if (!form.dob) nextErrors.dob = true;
    if (!form.age || Number(form.age) < 1) nextErrors.age = true;
    if (!form.gender) nextErrors.gender = true;
    if (!form.mobile.trim()) nextErrors.mobile = true;
    if (!form.email.trim() || !form.email.includes('@')) nextErrors.email = true;
    if (!form.address.trim()) nextErrors.address = true;
    if (!form.city) nextErrors.city = true;
    if (form.city === 'Other' && !form.cityOther.trim()) nextErrors.cityOther = true;
    if (!form.state) nextErrors.state = true;
    if (form.state === 'Other' && !form.stateOther.trim()) nextErrors.stateOther = true;
    if (!form.pincode.trim()) nextErrors.pincode = true;
    if (!form.eduCategory) nextErrors.eduCategory = true;
    if (form.eduCategory && !form.educationWork.trim()) nextErrors.educationWork = true;
    if (form.artforms.length === 0 || form.artforms.length > 3) nextErrors.artforms = true;
    if (form.durations.length === 0) nextErrors.durations = true;
    if (form.languages.length === 0) nextErrors.languages = true;
    if (!form.emergencyName.trim()) nextErrors.emergencyName = true;
    if (!form.emergencyRelationship.trim()) nextErrors.emergencyRelationship = true;
    if (!form.emergencyPhone.trim()) nextErrors.emergencyPhone = true;
    if (form.consents.length !== consentDeclarations.length) nextErrors.consents = true;
    if (isUnder18) {
      if (!form.parentName.trim()) nextErrors.parentName = true;
      if (!form.parentRelationship.trim()) nextErrors.parentRelationship = true;
      if (!form.parentPhone.trim()) nextErrors.parentPhone = true;
      if (!form.parentEmail.trim() || !form.parentEmail.includes('@')) nextErrors.parentEmail = true;
      if (!form.parentSignature.trim()) nextErrors.parentSignature = true;
    }
    if (!form.participantSigName.trim()) nextErrors.participantSigName = true;
    if (!form.participantSig.trim()) nextErrors.participantSig = true;
    if (!form.sigDate) nextErrors.sigDate = true;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);

    const cityVal = form.city === 'Other' ? `Other: ${form.cityOther.trim()}` : form.city;
    const stateVal = form.state === 'Other' ? `Other: ${form.stateOther.trim()}` : form.state;
    const genderVal =
      form.gender === 'Self-describe' ? `Self-describe: ${form.genderOther.trim()}` : form.gender;
    const artformsVal = formatMultiList(form.artforms, form.artformsOther, '');
    const durationsVal = formatMultiList(form.durations, form.durationsOther, '');
    const languagesVal = formatMultiList(form.languages, form.languagesOther, '');
    const accessibilityVal = formatMultiList(form.accessibilitySupport, form.accessibilityOther, 'None');
    const interestsVal = formatMultiList(form.interests, form.interestsOther, 'None');
    const goalsVal = formatMultiList(form.goals, form.goalsOther, 'None');
    const referralVal = formatMultiList(form.referral, form.referralOther, 'None');

    const compiledDetails = `
Preferred Name: ${form.preferredname.trim() || 'None'}
DOB: ${form.dob}
Gender: ${genderVal}
Residential Address: ${form.address.trim()}, ${cityVal}, ${stateVal} - ${form.pincode.trim()}
Educational / Professional details: [Category: ${form.eduCategory}] ${form.educationWork.trim() || 'N/A'} ${
      form.departmentCourse.trim() ? `(${form.departmentCourse.trim()})` : ''
    }
Previous Experience Details: ${form.prevExperienceDetails.trim() || 'None'}
Languages Spoken: ${languagesVal}
Accessibility Info: Person with disability? ${form.disability} ${
      form.disabilityType.trim() ? `(${form.disabilityType.trim()})` : ''
    }. Support: ${accessibilityVal}
Health & Meds Info: Conditions: ${form.healthConditions.trim() || 'None'} | Allergies: ${
      form.healthAllergies.trim() || 'None'
    } | Injuries: ${form.healthInjuries.trim() || 'None'} | Emergency Meds: ${form.healthMeds.trim() || 'None'}
Emergency Contact: Name: ${form.emergencyName.trim()} | Relationship: ${form.emergencyRelationship.trim()} | Phone: ${form.emergencyPhone.trim()} | Alt Phone: ${
      form.emergencyAltPhone.trim() || 'None'
    }
Interests: ${interestsVal}
Learning Goals: ${goalsVal}
How they heard: ${referralVal}
For Participants Under 18:
- Parent/Guardian Name: ${isUnder18 ? form.parentName.trim() : 'N/A'} (${
      isUnder18 ? form.parentRelationship.trim() : 'N/A'
    })
- Parent Phone: ${isUnder18 ? form.parentPhone.trim() : 'N/A'} | Parent Email: ${
      isUnder18 ? form.parentEmail.trim() : 'N/A'
    }
- Parent Signature: ${isUnder18 ? form.parentSignature.trim() : 'N/A'}
Declaration Consent: Accepted
Participant Name: ${form.participantSigName.trim()}
Digital Signature: ${form.participantSig.trim()} on ${form.sigDate}
    `.trim();

    try {
      await submitEnrollment(
        {
          event_id: linkedEvent?.id || null,
          fullname: form.fullname.trim(),
          preferred_name: form.preferredname.trim() || null,
          dob: form.dob || null,
          age: form.age ? parseInt(form.age, 10) : null,
          gender: genderVal,
          photograph_name: form.photograph ? form.photograph.name : null,
          mobile: form.mobile.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          city: cityVal,
          state: stateVal,
          pincode: form.pincode.trim(),
          edu_category: form.eduCategory,
          education_work: form.educationWork.trim() || null,
          department_course: form.departmentCourse.trim() || null,
          program: artformsVal,
          batch: durationsVal,
          experience: form.prevExperience,
          experience_details: form.prevExperienceDetails.trim() || null,
          languages: languagesVal,
          disability: form.disability,
          disability_type: form.disabilityType.trim() || null,
          accessibility_support: accessibilityVal,
          health_conditions: form.healthConditions.trim() || 'None',
          health_allergies: form.healthAllergies.trim() || 'None',
          health_injuries: form.healthInjuries.trim() || 'None',
          health_meds: form.healthMeds.trim() || 'None',
          emergency_name: form.emergencyName.trim(),
          emergency_relationship: form.emergencyRelationship.trim(),
          emergency_phone: form.emergencyPhone.trim(),
          emergency_alt_phone: form.emergencyAltPhone.trim() || null,
          interests: interestsVal,
          goals: goalsVal,
          referral: referralVal,
          consents: form.consents.join(', '),
          parent_name: isUnder18 ? form.parentName.trim() : null,
          parent_relationship: isUnder18 ? form.parentRelationship.trim() : null,
          parent_phone: isUnder18 ? form.parentPhone.trim() : null,
          parent_email: isUnder18 ? form.parentEmail.trim() : null,
          parent_signature: isUnder18 ? form.parentSignature.trim() : null,
          participant_sig_name: form.participantSigName.trim(),
          participant_sig: form.participantSig.trim(),
          sig_date: form.sigDate || null,
          whyjoin: compiledDetails,
        },
        {
          fullName: form.fullname.trim(),
          age: form.age,
          mobile: form.mobile.trim(),
          email: form.email.trim(),
          city: cityVal,
          program: artformsVal,
          preferredBatch: durationsVal,
          experience: form.prevExperience,
          eventTitle: linkedEvent?.title || '',
          eventDate: linkedEvent?.event_date || '',
          eventVenue: linkedEvent?.venue || '',
          whyJoin: compiledDetails,
          fileInput: form.photograph,
        }
      );

      setSubmittedInfo({
        name: form.fullname.trim(),
        program: artformsVal,
      });
      document.getElementById('enroll')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      console.error('Enrollment submission error:', err);
      setSubmitError('We could not submit your application. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(initialForm);
    setErrors({});
    setSubmitError('');
    setArtformNotice('');
    setSubmittedInfo(null);
    document.getElementById('enroll')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      className="enroll-page-section"
      id="enroll"
      style={{ paddingTop: '160px', paddingBottom: '8rem', minHeight: '80vh', display: 'flex', alignItems: 'center' }}
    >
      <div className="container grid-2-columns">
        <div className="sticky-column-left">
          <span className="section-tag">APPLICATIONS</span>
          <h2 className="section-title">
            Begin your
            <br />
            <span className="italic-serif">practice.</span>
          </h2>
          <p className="section-desc">
            Apply to our courses, intensives, and long-form programs. Space is limited for all cohorts to ensure deep
            mentoring and deliberate group practices.
          </p>
          {linkedEvent && (
            <div
              style={{
                marginTop: '1.25rem',
                padding: '1rem 1.15rem',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.78)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--color-pink)' }}>
                REGISTERING FOR EVENT
              </div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', fontWeight: 600 }}>
                {linkedEvent.title}
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                {[linkedEvent.event_date, linkedEvent.venue].filter(Boolean).join(' · ')}
              </div>
            </div>
          )}
        </div>

        <div className="enroll-form-container">
          {!submittedInfo ? (
            <div className="apply-form-container" id="enroll-form-wrapper">
              <form id="enroll-form" className="enroll-form" noValidate onSubmit={handleSubmit}>
                <h3 className="form-title">Application Form</h3>
                <p className="form-subtitle">
                  Fill in your details below and we will get back to you within 3 business days.
                </p>

                <div className="form-grid">
                  {/* Personal Information */}
                  <div className="form-section-title">Personal Information</div>

                  <div className={`form-group${errors.fullname ? ' has-error' : ''}`}>
                    <input
                      type="text"
                      id="fullname"
                      className="form-input"
                      placeholder=" "
                      required
                      value={form.fullname}
                      onChange={(e) => setField('fullname', e.target.value)}
                    />
                    <label htmlFor="fullname" className="form-label">
                      Full Name *
                    </label>
                    <span className="error-msg">Please enter your full name.</span>
                  </div>

                  <div className="form-group">
                    <input
                      type="text"
                      id="preferredname"
                      className="form-input"
                      placeholder=" "
                      value={form.preferredname}
                      onChange={(e) => setField('preferredname', e.target.value)}
                    />
                    <label htmlFor="preferredname" className="form-label">
                      Preferred Name (Optional)
                    </label>
                  </div>

                  <div className="form-row-2">
                    <div className={`form-group${errors.dob ? ' has-error' : ''}`}>
                      <input
                        type="date"
                        id="dob"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.dob}
                        onChange={(e) => handleDobChange(e.target.value)}
                      />
                      <label htmlFor="dob" className="form-label" style={{ transform: 'translateY(-1.25rem) scale(0.75)' }}>
                        Date of Birth *
                      </label>
                      <span className="error-msg">Please enter your date of birth.</span>
                    </div>

                    <div className={`form-group${errors.age ? ' has-error' : ''}`}>
                      <input
                        type="number"
                        id="age"
                        className="form-input"
                        placeholder=" "
                        min="1"
                        required
                        value={form.age}
                        onChange={(e) => setField('age', e.target.value)}
                      />
                      <label htmlFor="age" className="form-label">
                        Age *
                      </label>
                      <span className="error-msg">Please enter a valid age.</span>
                    </div>
                  </div>

                  <div className={`form-group${errors.gender ? ' has-error' : ''}`}>
                    <label
                      className="form-label-static"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        marginBottom: '0.5rem',
                      }}
                    >
                      Gender / Sex *
                    </label>
                    <div className="form-checkbox-grid grid-3-cols">
                      {genderOptions.map((g) => {
                        const id = `gender-${g.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                        return (
                          <div key={g} className="form-radio-item">
                            <input
                              type="radio"
                              id={id}
                              name="gender"
                              value={g}
                              checked={form.gender === g}
                              onChange={(e) => setField('gender', e.target.value)}
                            />
                            <label htmlFor={id}>
                              {g === 'Self-describe' ? (
                                <>
                                  Self-describe:{' '}
                                  <input
                                    type="text"
                                    id="gender-other-text"
                                    className="form-group-text-input"
                                    placeholder="Specify"
                                    value={form.genderOther}
                                    onChange={(e) => setField('genderOther', e.target.value)}
                                  />
                                </>
                              ) : (
                                g
                              )}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                    <span className="error-msg">Please select a gender option.</span>
                  </div>

                  <div className="form-group">
                    <label
                      className="form-label-static"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        marginBottom: '0.5rem',
                      }}
                    >
                      Photograph (Optional)
                    </label>
                    <div className="file-upload-wrapper">
                      <div className="file-upload-icon">↑</div>
                      <div
                        className="file-upload-text"
                        id="upload-status"
                        style={
                          form.photograph
                            ? { color: 'var(--color-text-primary)', fontWeight: 500 }
                            : { color: 'var(--color-text-muted)', fontWeight: 400 }
                        }
                      >
                        {form.photograph ? `Selected: ${form.photograph.name}` : 'Choose file or drag & drop here'}
                      </div>
                      <input
                        type="file"
                        id="photograph"
                        accept="image/*"
                        className="file-upload-input"
                        onChange={(e) => setField('photograph', e.target.files?.[0] || null)}
                      />
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className={`form-group${errors.mobile ? ' has-error' : ''}`}>
                      <input
                        type="tel"
                        id="mobile"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.mobile}
                        onChange={(e) => setField('mobile', e.target.value)}
                      />
                      <label htmlFor="mobile" className="form-label">
                        Mobile Number *
                      </label>
                      <span className="error-msg">Please enter your mobile number.</span>
                    </div>

                    <div className={`form-group${errors.email ? ' has-error' : ''}`}>
                      <input
                        type="email"
                        id="email"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.email}
                        onChange={(e) => setField('email', e.target.value)}
                      />
                      <label htmlFor="email" className="form-label">
                        Email Address *
                      </label>
                      <span className="error-msg">Please enter your email address.</span>
                    </div>
                  </div>

                  <div className={`form-group${errors.address ? ' has-error' : ''}`}>
                    <input
                      type="text"
                      id="address"
                      className="form-input"
                      placeholder=" "
                      required
                      value={form.address}
                      onChange={(e) => setField('address', e.target.value)}
                    />
                    <label htmlFor="address" className="form-label">
                      Residential Address *
                    </label>
                    <span className="error-msg">Please enter your address.</span>
                  </div>

                  <div className="form-row-3">
                    <CustomSingleSelect
                      id="group-city"
                      label="City *"
                      placeholder="Select City *"
                      options={cityOptions}
                      value={form.city}
                      onChange={(val) => {
                        setField('city', val);
                        if (val !== 'Other') setField('cityOther', '');
                      }}
                      hasError={errors.city}
                      errorMessage="Please select your city."
                    />

                    <CustomSingleSelect
                      id="group-state"
                      label="State *"
                      placeholder="Select State *"
                      options={stateOptions}
                      value={form.state}
                      onChange={(val) => {
                        setField('state', val);
                        if (val !== 'Other') setField('stateOther', '');
                      }}
                      hasError={errors.state}
                      errorMessage="Please select your state."
                    />

                    <div className={`form-group${errors.pincode ? ' has-error' : ''}`}>
                      <input
                        type="text"
                        id="pincode"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.pincode}
                        onChange={(e) => setField('pincode', e.target.value)}
                      />
                      <label htmlFor="pincode" className="form-label">
                        PIN Code *
                      </label>
                      <span className="error-msg">Please enter your PIN code.</span>
                    </div>
                  </div>

                  {(form.city === 'Other' || form.state === 'Other') && (
                    <div className="form-row-2">
                      {form.city === 'Other' && (
                        <div className={`form-group${errors.cityOther ? ' has-error' : ''}`} id="city-other-group">
                          <input
                            type="text"
                            id="city-other"
                            className="form-input"
                            placeholder=" "
                            value={form.cityOther}
                            onChange={(e) => setField('cityOther', e.target.value)}
                          />
                          <label htmlFor="city-other" className="form-label">
                            Specify City *
                          </label>
                          <span className="error-msg">Please specify your city.</span>
                        </div>
                      )}
                      {form.state === 'Other' && (
                        <div className={`form-group${errors.stateOther ? ' has-error' : ''}`} id="state-other-group">
                          <input
                            type="text"
                            id="state-other"
                            className="form-input"
                            placeholder=" "
                            value={form.stateOther}
                            onChange={(e) => setField('stateOther', e.target.value)}
                          />
                          <label htmlFor="state-other" className="form-label">
                            Specify State *
                          </label>
                          <span className="error-msg">Please specify your state.</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Educational / Professional Details */}
                  <div className="form-section-title">Educational / Professional Details</div>

                  <CustomSingleSelect
                    id="group-edu-category"
                    label="Education / Profession Status *"
                    placeholder="Select Category *"
                    options={eduCategoryOptions}
                    value={form.eduCategory}
                    onChange={(val) => setField('eduCategory', val)}
                    hasError={errors.eduCategory}
                    errorMessage="Please select a category."
                  />

                  {form.eduCategory && (
                    <>
                      <div className={`form-group${errors.educationWork ? ' has-error' : ''}`} id="edu-inst-group">
                        <input
                          type="text"
                          id="education-work"
                          className="form-input"
                          placeholder=" "
                          value={form.educationWork}
                          onChange={(e) => setField('educationWork', e.target.value)}
                        />
                        <label htmlFor="education-work" className="form-label" id="label-education-work">
                          {eduLabels.inst}
                        </label>
                        <span className="error-msg" id="err-education-work">
                          Please enter name.
                        </span>
                      </div>

                      <div className="form-group" id="edu-dept-group">
                        <input
                          type="text"
                          id="department-course"
                          className="form-input"
                          placeholder=" "
                          value={form.departmentCourse}
                          onChange={(e) => setField('departmentCourse', e.target.value)}
                        />
                        <label htmlFor="department-course" className="form-label" id="label-department-course">
                          {eduLabels.dept}
                        </label>
                      </div>
                    </>
                  )}

                  {/* Programme Details */}
                  <div className="form-section-title">Programme Details</div>

                  <CustomMultiSelect
                    id="group-artforms"
                    label="Interested Art Form(s) *"
                    placeholder="Select Art Forms (Max 3) *"
                    options={artformOptions}
                    selected={form.artforms}
                    onChange={(vals) => {
                      setArtformNotice('');
                      setField('artforms', vals);
                    }}
                    otherText={form.artformsOther}
                    onOtherTextChange={(val) => setField('artformsOther', val)}
                    maxItems={3}
                    onMaxExceeded={() => setArtformNotice('You can select up to three art forms.')}
                    hasError={errors.artforms}
                    errorMessage={artformNotice || 'Please select up to three art forms.'}
                    errorId="artforms-error"
                  />

                  <CustomMultiSelect
                    id="group-duration"
                    label="Programme Duration *"
                    placeholder="Select Programme Duration *"
                    options={durationOptions}
                    selected={form.durations}
                    onChange={(vals) => setField('durations', vals)}
                    otherText={form.durationsOther}
                    onOtherTextChange={(val) => setField('durationsOther', val)}
                    hasError={errors.durations}
                    errorMessage="Please select a programme duration."
                    errorId="duration-error"
                  />

                  {/* Previous Experience */}
                  <div className="form-section-title">Previous Experience</div>

                  <div className="form-group">
                    <label
                      className="form-label-static"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        marginBottom: '0.5rem',
                      }}
                    >
                      Have you learnt any art form before? *
                    </label>
                    <div className="form-checkbox-grid grid-2-cols">
                      {['No', 'Yes'].map((val) => (
                        <div key={val} className="form-radio-item">
                          <input
                            type="radio"
                            id={`prev-exp-${val.toLowerCase()}`}
                            name="prev_experience"
                            value={val}
                            checked={form.prevExperience === val}
                            onChange={(e) => {
                              setField('prevExperience', e.target.value);
                              if (e.target.value === 'No') setField('prevExperienceDetails', '');
                            }}
                          />
                          <label htmlFor={`prev-exp-${val.toLowerCase()}`}>{val}</label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {form.prevExperience === 'Yes' && (
                    <div className="form-group" id="prev-experience-specify-group">
                      <input
                        type="text"
                        id="prev-experience-details"
                        className="form-input"
                        placeholder=" "
                        value={form.prevExperienceDetails}
                        onChange={(e) => setField('prevExperienceDetails', e.target.value)}
                      />
                      <label htmlFor="prev-experience-details" className="form-label">
                        If yes, please specify art form &amp; duration
                      </label>
                    </div>
                  )}

                  {/* Languages Spoken */}
                  <div className="form-section-title">Languages Spoken</div>

                  <div className={`form-group${errors.languages ? ' has-error' : ''}`}>
                    <div className="form-checkbox-grid grid-3-cols">
                      {languageOptions.map((lang) => {
                        const id = `lang-${lang.toLowerCase()}`;
                        return (
                          <div key={lang} className="form-checkbox-item">
                            <input
                              type="checkbox"
                              id={id}
                              checked={form.languages.includes(lang)}
                              onChange={() => toggleLanguage(lang)}
                            />
                            <label htmlFor={id}>
                              {lang === 'Other' ? (
                                <>
                                  Other:{' '}
                                  <input
                                    type="text"
                                    id="languages-other-text"
                                    className="form-group-text-input"
                                    placeholder="Specify"
                                    value={form.languagesOther}
                                    onChange={(e) => setField('languagesOther', e.target.value)}
                                  />
                                </>
                              ) : (
                                lang
                              )}
                            </label>
                          </div>
                        );
                      })}
                    </div>
                    <span
                      className="error-msg"
                      id="languages-error"
                      style={errors.languages ? { opacity: 1, height: 'auto' } : { opacity: 0, height: 0 }}
                    >
                      Please select at least one language.
                    </span>
                  </div>

                  {/* Accessibility & Inclusion */}
                  <div className="form-section-title">Accessibility &amp; Inclusion</div>

                  <div className="form-group">
                    <label
                      className="form-label-static"
                      style={{
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.85rem',
                        color: 'var(--color-text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'block',
                        marginBottom: '0.5rem',
                      }}
                    >
                      Do you identify as a person with disability? *
                    </label>
                    <div className="form-checkbox-grid grid-2-cols">
                      {['No', 'Yes'].map((val) => (
                        <div key={val} className="form-radio-item">
                          <input
                            type="radio"
                            id={`disability-${val.toLowerCase()}`}
                            name="disability"
                            value={val}
                            checked={form.disability === val}
                            onChange={(e) => {
                              setField('disability', e.target.value);
                              if (e.target.value === 'No') setField('disabilityType', '');
                            }}
                          />
                          <label htmlFor={`disability-${val.toLowerCase()}`}>{val}</label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {form.disability === 'Yes' && (
                    <div className="form-group" id="disability-type-group">
                      <input
                        type="text"
                        id="disability-type"
                        className="form-input"
                        placeholder=" "
                        value={form.disabilityType}
                        onChange={(e) => setField('disabilityType', e.target.value)}
                      />
                      <label htmlFor="disability-type" className="form-label">
                        If yes, please specify type
                      </label>
                    </div>
                  )}

                  <CustomMultiSelect
                    id="group-accessibility"
                    label="Accessibility Support"
                    placeholder="Select Accessibility Support (Optional)"
                    options={accessibilityOptions}
                    selected={form.accessibilitySupport}
                    onChange={(vals) => setField('accessibilitySupport', vals)}
                    otherText={form.accessibilityOther}
                    onOtherTextChange={(val) => setField('accessibilityOther', val)}
                  />

                  {/* Health Information */}
                  <div className="form-section-title">Health Information</div>

                  <div className="form-group">
                    <input
                      type="text"
                      id="health-conditions"
                      className="form-input"
                      placeholder=" "
                      value={form.healthConditions}
                      onChange={(e) => setField('healthConditions', e.target.value)}
                    />
                    <label htmlFor="health-conditions" className="form-label">
                      Do you have any medical conditions we should know about? (Optional)
                    </label>
                  </div>

                  <div className="form-group">
                    <input
                      type="text"
                      id="health-allergies"
                      className="form-input"
                      placeholder=" "
                      value={form.healthAllergies}
                      onChange={(e) => setField('healthAllergies', e.target.value)}
                    />
                    <label htmlFor="health-allergies" className="form-label">
                      Any allergies? (Optional)
                    </label>
                  </div>

                  <div className="form-group">
                    <input
                      type="text"
                      id="health-injuries"
                      className="form-input"
                      placeholder=" "
                      value={form.healthInjuries}
                      onChange={(e) => setField('healthInjuries', e.target.value)}
                    />
                    <label htmlFor="health-injuries" className="form-label">
                      Any injuries or physical limitations? (Optional)
                    </label>
                  </div>

                  <div className="form-group">
                    <input
                      type="text"
                      id="health-meds"
                      className="form-input"
                      placeholder=" "
                      value={form.healthMeds}
                      onChange={(e) => setField('healthMeds', e.target.value)}
                    />
                    <label htmlFor="health-meds" className="form-label">
                      Emergency medications carried? (Optional)
                    </label>
                  </div>

                  {/* Emergency Contact */}
                  <div className="form-section-title">Emergency Contact Details</div>

                  <div className="form-row-2">
                    <div className={`form-group${errors.emergencyName ? ' has-error' : ''}`}>
                      <input
                        type="text"
                        id="emergency-name"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.emergencyName}
                        onChange={(e) => setField('emergencyName', e.target.value)}
                      />
                      <label htmlFor="emergency-name" className="form-label">
                        Contact Name *
                      </label>
                      <span className="error-msg">Please enter contact name.</span>
                    </div>
                    <div className={`form-group${errors.emergencyRelationship ? ' has-error' : ''}`}>
                      <input
                        type="text"
                        id="emergency-relationship"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.emergencyRelationship}
                        onChange={(e) => setField('emergencyRelationship', e.target.value)}
                      />
                      <label htmlFor="emergency-relationship" className="form-label">
                        Relationship *
                      </label>
                      <span className="error-msg">Please enter relationship.</span>
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className={`form-group${errors.emergencyPhone ? ' has-error' : ''}`}>
                      <input
                        type="tel"
                        id="emergency-phone"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.emergencyPhone}
                        onChange={(e) => setField('emergencyPhone', e.target.value)}
                      />
                      <label htmlFor="emergency-phone" className="form-label">
                        Phone Number *
                      </label>
                      <span className="error-msg">Please enter emergency phone number.</span>
                    </div>
                    <div className="form-group">
                      <input
                        type="tel"
                        id="emergency-alt-phone"
                        className="form-input"
                        placeholder=" "
                        value={form.emergencyAltPhone}
                        onChange={(e) => setField('emergencyAltPhone', e.target.value)}
                      />
                      <label htmlFor="emergency-alt-phone" className="form-label">
                        Alternative Phone Number
                      </label>
                    </div>
                  </div>

                  {/* Areas of Interest */}
                  <div className="form-section-title">Areas of Interest</div>

                  <CustomMultiSelect
                    id="group-interests"
                    label="Apart from selected art forms, what else interests you?"
                    placeholder="Select Areas of Interest (Optional)"
                    options={interestOptions}
                    selected={form.interests}
                    onChange={(vals) => setField('interests', vals)}
                    otherText={form.interestsOther}
                    onOtherTextChange={(val) => setField('interestsOther', val)}
                  />

                  {/* Learning Goals */}
                  <div className="form-section-title">Learning Goals</div>

                  <CustomMultiSelect
                    id="group-goals"
                    label="What do you hope to gain from this programme?"
                    placeholder="Select Learning Goals (Optional)"
                    options={goalOptions}
                    selected={form.goals}
                    onChange={(vals) => setField('goals', vals)}
                    otherText={form.goalsOther}
                    onOtherTextChange={(val) => setField('goalsOther', val)}
                  />

                  {/* Referral */}
                  <div className="form-section-title">How did you hear about us?</div>

                  <CustomMultiSelect
                    id="group-referral"
                    label="How did you hear about us?"
                    placeholder="Select Source (Optional)"
                    options={referralOptions}
                    selected={form.referral}
                    onChange={(vals) => setField('referral', vals)}
                    otherText={form.referralOther}
                    onOtherTextChange={(val) => setField('referralOther', val)}
                  />

                  {/* Consent */}
                  <div className="form-section-title">Declaration &amp; Consent</div>

                  <div className={`form-group${errors.consents ? ' has-error' : ''}`}>
                    <div className="form-checkbox-grid">
                      {consentDeclarations.map((c) => (
                        <div key={c.id} className="form-checkbox-item">
                          <input
                            type="checkbox"
                            id={c.id}
                            checked={form.consents.includes(c.value)}
                            onChange={() => toggleConsent(c.value)}
                          />
                          <label htmlFor={c.id}>{c.label}</label>
                        </div>
                      ))}
                    </div>
                    <span
                      className="error-msg"
                      id="consent-error"
                      style={errors.consents ? { opacity: 1, height: 'auto' } : { opacity: 0, height: 0 }}
                    >
                      Please accept all declarations to proceed.
                    </span>
                  </div>

                  {/* For Participants Below 18 Years */}
                  <div id="parent-guardian-section">
                    <div className="form-section-title">For Participants Below 18 Years</div>

                    <div className="form-row-2">
                      <div className={`form-group${errors.parentName ? ' has-error' : ''}`}>
                        <input
                          type="text"
                          id="parent-name"
                          className="form-input"
                          placeholder=" "
                          required={isUnder18}
                          value={form.parentName}
                          onChange={(e) => setField('parentName', e.target.value)}
                        />
                        <label htmlFor="parent-name" className="form-label" id="label-parent-name">
                          Parent / Guardian Name{isUnder18 ? ' *' : ''}
                        </label>
                        <span className="error-msg">Please enter Parent/Guardian name.</span>
                      </div>
                      <div className={`form-group${errors.parentRelationship ? ' has-error' : ''}`}>
                        <input
                          type="text"
                          id="parent-relationship"
                          className="form-input"
                          placeholder=" "
                          required={isUnder18}
                          value={form.parentRelationship}
                          onChange={(e) => setField('parentRelationship', e.target.value)}
                        />
                        <label htmlFor="parent-relationship" className="form-label" id="label-parent-relationship">
                          Relationship{isUnder18 ? ' *' : ''}
                        </label>
                        <span className="error-msg">Please enter relationship.</span>
                      </div>
                    </div>

                    <div className="form-row-2">
                      <div className={`form-group${errors.parentPhone ? ' has-error' : ''}`}>
                        <input
                          type="tel"
                          id="parent-phone"
                          className="form-input"
                          placeholder=" "
                          required={isUnder18}
                          value={form.parentPhone}
                          onChange={(e) => setField('parentPhone', e.target.value)}
                        />
                        <label htmlFor="parent-phone" className="form-label" id="label-parent-phone">
                          Phone Number{isUnder18 ? ' *' : ''}
                        </label>
                        <span className="error-msg">Please enter phone number.</span>
                      </div>
                      <div className={`form-group${errors.parentEmail ? ' has-error' : ''}`}>
                        <input
                          type="email"
                          id="parent-email"
                          className="form-input"
                          placeholder=" "
                          required={isUnder18}
                          value={form.parentEmail}
                          onChange={(e) => setField('parentEmail', e.target.value)}
                        />
                        <label htmlFor="parent-email" className="form-label" id="label-parent-email">
                          Email{isUnder18 ? ' *' : ''}
                        </label>
                        <span className="error-msg">Please enter email.</span>
                      </div>
                    </div>

                    <div className={`form-group${errors.parentSignature ? ' has-error' : ''}`}>
                      <input
                        type="text"
                        id="parent-signature"
                        className="form-input"
                        placeholder=" "
                        required={isUnder18}
                        value={form.parentSignature}
                        onChange={(e) => setField('parentSignature', e.target.value)}
                      />
                      <label htmlFor="parent-signature" className="form-label" id="label-parent-signature">
                        Signature{isUnder18 ? ' *' : ''}
                      </label>
                      <span className="error-msg">Please sign the form.</span>
                    </div>
                  </div>

                  {/* Participant Signature */}
                  <div className="form-section-title">Participant Signature</div>

                  <div className={`form-group${errors.participantSigName ? ' has-error' : ''}`}>
                    <input
                      type="text"
                      id="participant-sig-name"
                      className="form-input"
                      placeholder=" "
                      required
                      value={form.participantSigName}
                      onChange={(e) => setField('participantSigName', e.target.value)}
                    />
                    <label htmlFor="participant-sig-name" className="form-label">
                      Name *
                    </label>
                    <span className="error-msg">Please enter name.</span>
                  </div>

                  <div className="form-row-2">
                    <div className={`form-group${errors.participantSig ? ' has-error' : ''}`}>
                      <input
                        type="text"
                        id="participant-sig"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.participantSig}
                        onChange={(e) => setField('participantSig', e.target.value)}
                      />
                      <label htmlFor="participant-sig" className="form-label">
                        Signature *
                      </label>
                      <span className="error-msg">Please sign the form.</span>
                    </div>
                    <div className={`form-group${errors.sigDate ? ' has-error' : ''}`}>
                      <input
                        type="date"
                        id="sig-date"
                        className="form-input"
                        placeholder=" "
                        required
                        value={form.sigDate}
                        onChange={(e) => setField('sigDate', e.target.value)}
                      />
                      <label
                        htmlFor="sig-date"
                        className="form-label"
                        style={{ transform: 'translateY(-1.25rem) scale(0.75)' }}
                      >
                        Date *
                      </label>
                      <span className="error-msg">Please select date.</span>
                    </div>
                  </div>
                </div>

                {submitError && (
                  <p role="alert" style={{ color: '#c62828', marginBottom: '1rem', fontWeight: 500 }}>
                    {submitError}
                  </p>
                )}

                <button type="submit" className="btn btn-primary btn-submit-app" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting...' : 'Apply Now'}
                </button>
              </form>
            </div>
          ) : (
            <div id="enroll-success" className="apply-success-container">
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
              <h3 className="success-title">Application Received</h3>
              <p className="success-desc">
                Thank you, <span className="highlight-text" id="success-name">{submittedInfo.name}</span>. Your application
                for <span className="highlight-text" id="success-program">{submittedInfo.program}</span> has been
                registered. We will contact you soon.
              </p>
              <button type="button" id="success-reset-btn" className="btn btn-primary" onClick={handleReset}>
                Submit Another Application
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
