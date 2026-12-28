import { supabase } from '../utils/supabase';
import { apiUrl } from '../utils/api';
import { sendEnquiryNotification } from './notificationApi';

export async function submitContactEnquiry(payload) {
  const row = {
    fullname: payload.fullname,
    email: payload.email,
    phone: payload.phone,
    city: payload.city,
    role: payload.role,
    interests: payload.interests,
    subject: payload.subject || `${payload.role} — ${payload.interests}`.slice(0, 120),
    enquiry: payload.enquiry,
    contact_method: payload.contact_method,
    status: 'New',
  };

  let dbSaved = false;
  let source = 'email';
  let enquiryCode = '';

  if (supabase) {
    const { error } = await supabase.from('enquiries').insert([row]);
    if (!error) {
      dbSaved = true;
      source = 'supabase';
    } else {
      console.warn('Supabase enquiry insert failed, falling back to Flask API:', error.message);
    }
  }

  if (!dbSaved) {
    try {
      const res = await fetch(apiUrl('/api/public/enquiries'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(row),
      });

      if (res.ok) {
        const resData = await res.json().catch(() => ({}));
        dbSaved = true;
        source = 'api';
        enquiryCode = resData.enquiry_code || '';
      } else {
        console.warn('Backend enquiry API returned non-OK status:', res.status);
      }
    } catch (err) {
      console.warn('Backend enquiry API unreachable:', err);
    }
  }

  try {
    await sendEnquiryNotification({
      ...row,
      enquiry_code: enquiryCode,
    });
  } catch (emailErr) {
    if (!dbSaved) {
      throw emailErr;
    }
    console.warn('Enquiry email notification failed, but enquiry was saved to database:', emailErr);
  }

  return { saved: true, source, enquiry_code: enquiryCode };
}
