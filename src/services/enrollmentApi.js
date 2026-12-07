const WEB3FORMS_ACCESS_KEY = '0b448041-8c7f-4983-ace4-c567e6f3792f';
const ADMIN_EMAIL = 'jaswanth16117@gmail.com';

export async function sendEnrollmentEmail(details) {
  const formData = new FormData();
  formData.append('access_key', WEB3FORMS_ACCESS_KEY);
  formData.append('to_email', ADMIN_EMAIL);
  formData.append('subject', `New Enrollment: ${details.fullName} - ${details.program}`);
  formData.append('from_name', details.fullName);
  formData.append('reply_to', details.email || 'no-reply@artfulcollective.in');

  const messageText = `
New Enrollment Application

=====================================
APPLICANT DETAILS
=====================================
Name: ${details.fullName}
Age: ${details.age}
Mobile: ${details.mobile}
Email: ${details.email || 'Not provided'}
City: ${details.city}

=====================================
PROGRAM DETAILS
=====================================
Program: ${details.program}
Preferred Batch: ${details.preferredBatch}
Experience Level: ${details.experience}

=====================================
DETAILS & DECLARATION
=====================================
${details.whyJoin || 'Not provided'}

Submitted: ${new Date().toLocaleString()}
  `.trim();

  formData.append('message', messageText);

  if (details.fileInput) {
    formData.append('attachment', details.fileInput);
  }

  const response = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    body: formData,
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to send email');
  }

  return data;
}

export async function submitEnrollment(dbPayload, emailPackage) {
  let dbSaved = false;
  try {
    const dbRes = await fetch('/enroll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dbPayload),
    });
    if (dbRes.ok) {
      dbSaved = true;
    } else {
      console.warn('Local enrollment API returned non-OK status:', dbRes.status);
    }
  } catch (err) {
    console.warn('Local enrollment API unreachable, continuing with email submission:', err);
  }

  try {
    await sendEnrollmentEmail(emailPackage);
  } catch (emailErr) {
    if (!dbSaved) {
      throw emailErr;
    }
    console.warn('Email submission failed, but enrollment was saved to database:', emailErr);
  }
}
