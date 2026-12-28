import { apiUrl } from '../utils/api';

const WEB3FORMS_ACCESS_KEY =
  import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '0b448041-8c7f-4983-ace4-c567e6f3792f';
const ADMIN_NOTIFICATION_EMAIL =
  import.meta.env.VITE_ADMIN_NOTIFICATION_EMAIL || 'jaswanth16117@gmail.com';

function val(value, fallback = 'Not provided') {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

function formatSections(title, subtitle, sections) {
  const lines = [title, subtitle, '========================================================', ''];

  for (const [heading, rows] of sections) {
    lines.push(heading.toUpperCase());
    lines.push('-'.repeat(heading.length));
    for (const [label, value] of rows) {
      lines.push(`${label}: ${val(value)}`);
    }
    lines.push('');
  }

  lines.push(`Submitted At: ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`);
  return lines.join('\n').trim();
}

export function buildRegistrationNotification(details) {
  const fullname = val(details.fullname, 'Applicant');
  const program = val(details.program, 'General Practice');
  const eventTitle = details.event_title || details.eventTitle || '';
  const regCode = details.registration_code || '';
  const isMinor = details.age !== null && details.age !== '' && Number(details.age) < 18;

  const subject = eventTitle
    ? `[ARTful Event Registration] ${fullname} — ${eventTitle}`
    : `[ARTful Application] ${fullname} — ${program}`;

  const sections = [];
  if (eventTitle || regCode) {
    sections.push([
      'Application Reference',
      [
        ['Registration ID', regCode || 'Saved in Database'],
        ['Applied Event', eventTitle || 'General Program Application'],
        ['Event Date', details.event_date || details.eventDate || '—'],
        ['Event Venue', details.event_venue || details.eventVenue || '—'],
      ],
    ]);
  }

  sections.push(
    [
      'Applicant Profile',
      [
        ['Full Name', details.fullname],
        ['Preferred Name', details.preferred_name || 'None'],
        ['Date of Birth', details.dob],
        ['Age', details.age],
        ['Gender', details.gender],
        ['Photograph File', details.photograph_name || 'Not uploaded'],
      ],
    ],
    [
      'Contact & Residential Address',
      [
        ['Mobile Number', details.mobile],
        ['Email Address', details.email],
        ['Street Address', details.address],
        ['City', details.city],
        ['State', details.state],
        ['Pincode', details.pincode],
      ],
    ],
    [
      'Education & Profession',
      [
        ['Category', details.edu_category],
        ['Institution / Workplace', details.education_work],
        ['Class / Department / Course', details.department_course || 'None'],
      ],
    ],
    [
      'Programme & Practice Preferences',
      [
        ['Selected Artforms', details.program],
        ['Preferred Batch / Duration', details.batch],
        ['Previous Experience', details.experience],
        ['Experience Details', details.experience_details || 'None'],
        ['Languages Spoken', details.languages],
      ],
    ],
    [
      'Accessibility & Health Information',
      [
        ['Person with Disability', details.disability],
        ['Disability Details', details.disability_type || 'None'],
        ['Accessibility Support', details.accessibility_support || 'None'],
        ['Health Conditions', details.health_conditions || 'None'],
        ['Allergies', details.health_allergies || 'None'],
        ['Past / Current Injuries', details.health_injuries || 'None'],
        ['Emergency Medication', details.health_meds || 'None'],
      ],
    ],
    [
      'Emergency Contact',
      [
        ['Contact Name', details.emergency_name],
        ['Relationship', details.emergency_relationship],
        ['Primary Phone', details.emergency_phone],
        ['Alternate Phone', details.emergency_alt_phone || 'None'],
      ],
    ],
    [
      'Interests, Goals & Referral',
      [
        ['Areas of Interest', details.interests || 'None'],
        ['Learning Goals', details.goals || 'None'],
        ['How They Heard About Us', details.referral || 'None'],
      ],
    ],
    [
      'Guardian Consent (If Under 18)',
      [
        ['Minor Applicant', isMinor ? 'Yes' : 'No'],
        ['Parent / Guardian Name', details.parent_name || 'N/A'],
        ['Relationship', details.parent_relationship || 'N/A'],
        ['Guardian Phone', details.parent_phone || 'N/A'],
        ['Guardian Email', details.parent_email || 'N/A'],
        ['Guardian Signature', details.parent_signature || 'N/A'],
      ],
    ],
    [
      'Declaration & Digital Signature',
      [
        ['Consents Accepted', details.consents || 'Accepted'],
        ['Participant Signatory Name', details.participant_sig_name],
        ['Digital Signature', details.participant_sig],
        ['Signature Date', details.sig_date],
      ],
    ]
  );

  return {
    formType: 'registration',
    subject,
    fromName: fullname,
    replyTo: details.email || 'no-reply@artfulcollective.in',
    message: formatSections(
      'ARTful Collective — New Program Application',
      `${fullname} submitted an application for ${program}`,
      sections
    ),
    payload: details,
  };
}

export function buildEnquiryNotification(details) {
  const fullname = val(details.fullname, 'Visitor');
  const subjectText = val(details.subject || details.role, 'General Enquiry');

  return {
    formType: 'enquiry',
    subject: `[ARTful Enquiry] ${fullname} — ${subjectText}`,
    fromName: fullname,
    replyTo: details.email || 'no-reply@artfulcollective.in',
    message: formatSections(
      'ARTful Collective — New Contact Enquiry',
      `Enquiry received from ${fullname}`,
      [
        [
          'Contact Information',
          [
            ['Enquiry ID', details.enquiry_code || 'Saved in Database'],
            ['Full Name', details.fullname],
            ['Email Address', details.email],
            ['Phone Number', details.phone],
            ['City / Location', details.city],
          ],
        ],
        [
          'Profile & Preferences',
          [
            ['Role', details.role],
            ['Areas of Interest', details.interests],
            ['Preferred Contact Method', details.contact_method],
          ],
        ],
        [
          'Enquiry Message',
          [
            ['Subject', subjectText],
            ['Message', details.enquiry],
          ],
        ],
      ]
    ),
    payload: details,
  };
}

export function buildSubscriptionNotification(details) {
  const subscriberEmail = val(details.email, 'Unknown');

  return {
    formType: 'subscription',
    subject: `[ARTful Newsletter] New Subscriber — ${subscriberEmail}`,
    fromName: 'ARTful Website Subscriber',
    replyTo: details.email || 'no-reply@artfulcollective.in',
    message: formatSections(
      'ARTful Collective — New Newsletter Subscription',
      `${subscriberEmail} subscribed to studio updates`,
      [
        [
          'Subscriber Details',
          [
            ['Subscriber Email', subscriberEmail],
            ['Submitted From Page', details.source || '/'],
          ],
        ],
      ]
    ),
    payload: details,
  };
}

async function submitViaWeb3Forms({ subject, fromName, replyTo, message, fileInput }) {
  const sendForm = async (includeAttachment) => {
    const formData = new FormData();
    formData.append('access_key', WEB3FORMS_ACCESS_KEY);
    formData.append('to_email', ADMIN_NOTIFICATION_EMAIL);
    formData.append('subject', subject);
    formData.append('from_name', fromName);
    formData.append('email', replyTo);
    formData.append('replyto', replyTo);
    formData.append(
      'message',
      includeAttachment || !fileInput
        ? message
        : `${message}\n\n[Note: Applicant selected file "${fileInput.name}", omitted from email attachment limits.]`
    );

    if (includeAttachment && fileInput) {
      formData.append('attachment', fileInput);
    }

    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      body: formData,
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  };

  let { response, data } = await submitViaWeb3FormsAttempt(sendForm, Boolean(fileInput));
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to send notification email');
  }

  return { sent: true, provider: 'web3forms', recipient: ADMIN_NOTIFICATION_EMAIL };
}

async function submitViaWeb3FormsAttempt(sendForm, hasFile) {
  const first = await sendForm(hasFile);
  if (first.response.ok && first.data.success) {
    return first;
  }

  const msg = String(first.data?.message || '').toLowerCase();
  if (hasFile && (msg.includes('file') || msg.includes('attach') || msg.includes('pro') || first.response.status === 400)) {
    return sendForm(false);
  }
  return first;
}

export async function dispatchAdminEmail({ formType, subject, fromName, replyTo, message, payload, fileInput }) {
  // Prefer backend SMTP delivery when configured on the Flask server
  try {
    const backendRes = await fetch(apiUrl('/api/public/notify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ form_type: formType, payload }),
    });
    if (backendRes.ok) {
      const backendData = await backendRes.json().catch(() => ({}));
      if (backendData.sent) {
        return backendData;
      }
    }
  } catch {
    // Backend may not be running or SMTP not configured; fall back to Web3Forms
  }

  return submitViaWeb3Forms({ subject, fromName, replyTo, message, fileInput });
}

export async function sendRegistrationNotification(details, fileInput = null) {
  const emailSpec = buildRegistrationNotification(details);
  return dispatchAdminEmail({ ...emailSpec, fileInput });
}

export async function sendEnquiryNotification(details) {
  const emailSpec = buildEnquiryNotification(details);
  return dispatchAdminEmail(emailSpec);
}

export async function sendSubscriptionNotification(details) {
  const emailSpec = buildSubscriptionNotification(details);
  return dispatchAdminEmail(emailSpec);
}
