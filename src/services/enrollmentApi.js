import { supabase } from '../utils/supabase';
import { apiUrl } from '../utils/api';
import { sendRegistrationNotification } from './notificationApi';

export async function sendEnrollmentEmail(details) {
  return sendRegistrationNotification(details, details.fileInput || null);
}

export async function submitEnrollment(dbPayload, emailPackage = {}) {
  let dbSaved = false;
  let registrationCode = '';

  // 1. Save atomically into registrations + health_accessibility + emergency_contacts + guardian_consents via Supabase RPC
  if (supabase) {
    const { data, error } = await supabase.rpc('submit_public_registration', {
      p_registration: {
        event_id: dbPayload.event_id || null,
        fullname: dbPayload.fullname,
        preferred_name: dbPayload.preferred_name,
        dob: dbPayload.dob,
        age: dbPayload.age,
        gender: dbPayload.gender,
        photograph_name: dbPayload.photograph_name,
        mobile: dbPayload.mobile,
        email: dbPayload.email,
        address: dbPayload.address,
        city: dbPayload.city,
        state: dbPayload.state,
        pincode: dbPayload.pincode,
        edu_category: dbPayload.edu_category,
        education_work: dbPayload.education_work,
        department_course: dbPayload.department_course,
        program: dbPayload.program,
        batch: dbPayload.batch,
        experience: dbPayload.experience,
        experience_details: dbPayload.experience_details,
        languages: dbPayload.languages,
        interests: dbPayload.interests,
        goals: dbPayload.goals,
        referral: dbPayload.referral,
        whyjoin: dbPayload.whyjoin,
      },
      p_health: {
        disability: dbPayload.disability,
        disability_type: dbPayload.disability_type,
        accessibility_support: dbPayload.accessibility_support,
        health_conditions: dbPayload.health_conditions,
        health_allergies: dbPayload.health_allergies,
        health_injuries: dbPayload.health_injuries,
        health_meds: dbPayload.health_meds,
      },
      p_emergency: {
        emergency_name: dbPayload.emergency_name,
        emergency_relationship: dbPayload.emergency_relationship,
        emergency_phone: dbPayload.emergency_phone,
        emergency_alt_phone: dbPayload.emergency_alt_phone,
      },
      p_guardian: {
        is_minor: dbPayload.age != null && Number(dbPayload.age) < 18,
        parent_name: dbPayload.parent_name,
        parent_relationship: dbPayload.parent_relationship,
        parent_phone: dbPayload.parent_phone,
        parent_email: dbPayload.parent_email,
        parent_signature: dbPayload.parent_signature,
        consents: dbPayload.consents,
        participant_sig_name: dbPayload.participant_sig_name,
        participant_sig: dbPayload.participant_sig,
        sig_date: dbPayload.sig_date,
      },
    });

    if (error) {
      console.warn('Supabase registration RPC failed:', error.message);
    } else {
      dbSaved = true;
      registrationCode = data?.registration_code || '';
    }
  }

  // 2. Fallback to Flask backend endpoint if needed
  if (!dbSaved) {
    try {
      const dbRes = await fetch(apiUrl('/api/public/registrations'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbPayload),
      });
      if (dbRes.ok) {
        const resData = await dbRes.json().catch(() => ({}));
        dbSaved = true;
        registrationCode = resData.registration_code || '';
      } else {
        console.warn('Backend registration API returned non-OK status:', dbRes.status);
      }
    } catch (err) {
      console.warn('Backend registration API unreachable:', err);
    }
  }

  try {
    await sendRegistrationNotification(
      {
        ...dbPayload,
        registration_code: registrationCode,
        event_title: emailPackage.eventTitle || '',
        event_date: emailPackage.eventDate || '',
        event_venue: emailPackage.eventVenue || '',
      },
      emailPackage.fileInput || null
    );
  } catch (emailErr) {
    if (!dbSaved) {
      throw emailErr;
    }
    console.warn('Email notification failed, but registration was saved to database:', emailErr);
  }
}
