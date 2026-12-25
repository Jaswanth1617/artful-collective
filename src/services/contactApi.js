import { supabase } from '../utils/supabase';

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

  if (supabase) {
    const { error } = await supabase.from('enquiries').insert([row]);
    if (!error) {
      return { saved: true, source: 'supabase' };
    }
    console.warn('Supabase enquiry insert failed, falling back to Flask API:', error.message);
  }

  const res = await fetch('/api/public/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(row),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to submit contact enquiry');
  }

  return { saved: true, source: 'api' };
}
