-- Artful Collective Database Schema & RLS Migration
-- Adapts existing enrollments/contact_enquiries into normalized 9-table structure
-- Idempotent and safe to re-run while preserving existing data.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Rename legacy tables if present (preserving all existing data)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'enrollments'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'registrations'
  ) THEN
    ALTER TABLE public.enrollments RENAME TO registrations;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.sequences
    WHERE sequence_schema = 'public' AND sequence_name = 'enrollments_id_seq'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.sequences
    WHERE sequence_schema = 'public' AND sequence_name = 'registrations_id_seq'
  ) THEN
    ALTER SEQUENCE public.enrollments_id_seq RENAME TO registrations_id_seq;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'contact_enquiries'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'enquiries'
  ) THEN
    ALTER TABLE public.contact_enquiries RENAME TO enquiries;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.sequences
    WHERE sequence_schema = 'public' AND sequence_name = 'contact_enquiries_id_seq'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.sequences
    WHERE sequence_schema = 'public' AND sequence_name = 'enquiries_id_seq'
  ) THEN
    ALTER SEQUENCE public.contact_enquiries_id_seq RENAME TO enquiries_id_seq;
  END IF;
END $$;

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 2. Admins Table
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Events Table
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Workshop',
  event_date DATE,
  start_time TEXT,
  end_time TEXT,
  venue TEXT,
  registration_start_date DATE,
  registration_close_date DATE,
  max_capacity INTEGER CHECK (max_capacity IS NULL OR max_capacity >= 0),
  cover_image_id UUID,
  cover_storage_path TEXT,
  chapter TEXT NOT NULL DEFAULT 'chapter-03' CHECK (chapter IN ('chapter-01', 'chapter-02', 'chapter-03', 'chapter-04')),
  event_type TEXT NOT NULL DEFAULT 'upcoming' CHECK (event_type IN ('existing', 'upcoming')),
  parent_slug TEXT,
  item_number TEXT,
  instructor TEXT,
  schedule_label TEXT,
  cohort_limit TEXT,
  tag TEXT,
  short_summary TEXT,
  static_image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Published', 'Unpublished', 'Archived')),
  created_by UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS chapter TEXT NOT NULL DEFAULT 'chapter-03',
  ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'upcoming',
  ADD COLUMN IF NOT EXISTS parent_slug TEXT,
  ADD COLUMN IF NOT EXISTS item_number TEXT,
  ADD COLUMN IF NOT EXISTS instructor TEXT,
  ADD COLUMN IF NOT EXISTS schedule_label TEXT,
  ADD COLUMN IF NOT EXISTS cohort_limit TEXT,
  ADD COLUMN IF NOT EXISTS tag TEXT,
  ADD COLUMN IF NOT EXISTS short_summary TEXT,
  ADD COLUMN IF NOT EXISTS static_image_url TEXT,
  ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_events_chapter_type_order
  ON public.events (chapter, event_type, display_order);

-- 4. Event Images Table (metadata only; binaries stored in Supabase Storage / R2)
CREATE TABLE IF NOT EXISTS public.event_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  storage_provider TEXT NOT NULL DEFAULT 'supabase' CHECK (storage_provider IN ('supabase', 'r2')),
  bucket_name TEXT NOT NULL DEFAULT 'event-media',
  storage_path TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  uploaded_by UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Registrations Table (non-sensitive core participant info)
CREATE TABLE IF NOT EXISTS public.registrations (
  id BIGSERIAL PRIMARY KEY,
  registration_code TEXT UNIQUE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  fullname TEXT NOT NULL,
  preferred_name TEXT,
  dob DATE,
  age INTEGER,
  gender TEXT,
  photograph_name TEXT,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  edu_category TEXT,
  education_work TEXT,
  department_course TEXT,
  program TEXT NOT NULL,
  batch TEXT,
  experience TEXT,
  experience_details TEXT,
  languages TEXT,
  interests TEXT,
  goals TEXT,
  referral TEXT,
  whyjoin TEXT,
  registration_status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (registration_status IN ('Pending', 'Confirmed', 'Waitlisted', 'Cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'N/A' CHECK (payment_status IN ('N/A', 'Pending', 'Paid', 'Exempt')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add missing columns if registrations was renamed from legacy enrollments
ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS registration_code TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS registration_status TEXT NOT NULL DEFAULT 'Confirmed',
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'N/A',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE public.registrations
SET registration_code = 'REG-' || LPAD(id::text, 5, '0')
WHERE registration_code IS NULL;

-- 6. Sensitive Tables (Admin-only via RLS)
CREATE TABLE IF NOT EXISTS public.health_accessibility (
  id BIGSERIAL PRIMARY KEY,
  registration_id BIGINT UNIQUE NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  disability TEXT,
  disability_type TEXT,
  accessibility_support TEXT,
  health_conditions TEXT,
  health_allergies TEXT,
  health_injuries TEXT,
  health_meds TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id BIGSERIAL PRIMARY KEY,
  registration_id BIGINT UNIQUE NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  emergency_name TEXT,
  emergency_relationship TEXT,
  emergency_phone TEXT,
  emergency_alt_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.guardian_consents (
  id BIGSERIAL PRIMARY KEY,
  registration_id BIGINT UNIQUE NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  is_minor BOOLEAN NOT NULL DEFAULT FALSE,
  parent_name TEXT,
  parent_relationship TEXT,
  parent_phone TEXT,
  parent_email TEXT,
  parent_signature TEXT,
  consents TEXT,
  participant_sig_name TEXT,
  participant_sig TEXT,
  sig_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Migrate any sensitive columns from legacy enrollments into normalized tables and drop legacy sensitive columns
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'registrations' AND column_name = 'health_conditions'
  ) THEN
    INSERT INTO public.health_accessibility (
      registration_id, disability, disability_type, accessibility_support,
      health_conditions, health_allergies, health_injuries, health_meds
    )
    SELECT id, disability, disability_type, accessibility_support,
           health_conditions, health_allergies, health_injuries, health_meds
    FROM public.registrations
    ON CONFLICT (registration_id) DO NOTHING;

    INSERT INTO public.emergency_contacts (
      registration_id, emergency_name, emergency_relationship, emergency_phone, emergency_alt_phone
    )
    SELECT id, emergency_name, emergency_relationship, emergency_phone, emergency_alt_phone
    FROM public.registrations
    ON CONFLICT (registration_id) DO NOTHING;

    INSERT INTO public.guardian_consents (
      registration_id, is_minor, parent_name, parent_relationship, parent_phone, parent_email,
      parent_signature, consents, participant_sig_name, participant_sig, sig_date
    )
    SELECT id, COALESCE(age < 18, FALSE), parent_name, parent_relationship, parent_phone, parent_email,
           parent_signature, consents, participant_sig_name, participant_sig, sig_date
    FROM public.registrations
    ON CONFLICT (registration_id) DO NOTHING;

    ALTER TABLE public.registrations
      DROP COLUMN IF EXISTS disability,
      DROP COLUMN IF EXISTS disability_type,
      DROP COLUMN IF EXISTS accessibility_support,
      DROP COLUMN IF EXISTS health_conditions,
      DROP COLUMN IF EXISTS health_allergies,
      DROP COLUMN IF EXISTS health_injuries,
      DROP COLUMN IF EXISTS health_meds,
      DROP COLUMN IF EXISTS emergency_name,
      DROP COLUMN IF EXISTS emergency_relationship,
      DROP COLUMN IF EXISTS emergency_phone,
      DROP COLUMN IF EXISTS emergency_alt_phone,
      DROP COLUMN IF EXISTS parent_name,
      DROP COLUMN IF EXISTS parent_relationship,
      DROP COLUMN IF EXISTS parent_phone,
      DROP COLUMN IF EXISTS parent_email,
      DROP COLUMN IF EXISTS parent_signature,
      DROP COLUMN IF EXISTS consents,
      DROP COLUMN IF EXISTS participant_sig_name,
      DROP COLUMN IF EXISTS participant_sig,
      DROP COLUMN IF EXISTS sig_date;
  END IF;
END $$;

-- 7. Enquiries Table
CREATE TABLE IF NOT EXISTS public.enquiries (
  id BIGSERIAL PRIMARY KEY,
  enquiry_code TEXT UNIQUE,
  fullname TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  role TEXT NOT NULL,
  interests TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'General Enquiry',
  enquiry TEXT NOT NULL,
  contact_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'In Progress', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS enquiry_code TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS subject TEXT NOT NULL DEFAULT 'General Enquiry',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'New',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE public.enquiries
SET enquiry_code = 'ENQ-' || LPAD(id::text, 5, '0')
WHERE enquiry_code IS NULL;

-- 8. Admin Activity Logs Table
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id BIGSERIAL PRIMARY KEY,
  admin_id UUID REFERENCES public.admins(id) ON DELETE SET NULL,
  admin_email TEXT,
  admin_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_admins_auth_user_id ON public.admins(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_admins_role_active ON public.admins(role, is_active);
CREATE INDEX IF NOT EXISTS idx_events_status_date ON public.events(status, event_date);
CREATE INDEX IF NOT EXISTS idx_event_images_event_id ON public.event_images(event_id, display_order);
CREATE INDEX IF NOT EXISTS idx_registrations_event_id ON public.registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_created_at ON public.registrations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_registrations_status ON public.registrations(registration_status);
CREATE INDEX IF NOT EXISTS idx_registrations_email ON public.registrations(email);
CREATE INDEX IF NOT EXISTS idx_enquiries_status_created_at ON public.enquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.admin_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_admin_id ON public.admin_activity_logs(admin_id);

-- Auto-code triggers for registrations and enquiries
CREATE OR REPLACE FUNCTION public.assign_registration_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.registration_code IS NULL THEN
    NEW.registration_code := 'REG-' || LPAD(NEW.id::text, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_enquiry_code()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.enquiry_code IS NULL THEN
    NEW.enquiry_code := 'ENQ-' || LPAD(NEW.id::text, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_registrations_code ON public.registrations;
CREATE TRIGGER trg_registrations_code
  BEFORE INSERT ON public.registrations
  FOR EACH ROW EXECUTE FUNCTION public.assign_registration_code();

DROP TRIGGER IF EXISTS trg_enquiries_code ON public.enquiries;
CREATE TRIGGER trg_enquiries_code
  BEFORE INSERT ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.assign_enquiry_code();

-- updated_at triggers
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admins', 'events', 'event_images', 'registrations',
    'health_accessibility', 'emergency_contacts', 'guardian_consents', 'enquiries'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Role Helper Functions for RLS
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins
    WHERE auth_user_id = auth.uid() AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins
    WHERE auth_user_id = auth.uid() AND is_active = TRUE AND role = 'super_admin'
  );
$$;

-- Atomic public registration RPC (inserts core + sensitive records without exposing SELECT)
CREATE OR REPLACE FUNCTION public.submit_public_registration(
  p_registration JSONB,
  p_health JSONB,
  p_emergency JSONB,
  p_guardian JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg_id BIGINT;
  v_reg_code TEXT;
  v_age INTEGER;
  v_dob DATE;
  v_sig_date DATE;
  v_event_id UUID;
BEGIN
  v_age := NULLIF(p_registration->>'age', '')::INTEGER;
  v_dob := NULLIF(p_registration->>'dob', '')::DATE;
  v_sig_date := NULLIF(p_guardian->>'sig_date', '')::DATE;
  v_event_id := NULLIF(p_registration->>'event_id', '')::UUID;

  INSERT INTO public.registrations (
    event_id, fullname, preferred_name, dob, age, gender, photograph_name,
    mobile, email, address, city, state, pincode,
    edu_category, education_work, department_course,
    program, batch, experience, experience_details,
    languages, interests, goals, referral, whyjoin
  )
  VALUES (
    v_event_id,
    p_registration->>'fullname',
    NULLIF(p_registration->>'preferred_name', ''),
    v_dob,
    v_age,
    NULLIF(p_registration->>'gender', ''),
    NULLIF(p_registration->>'photograph_name', ''),
    p_registration->>'mobile',
    p_registration->>'email',
    NULLIF(p_registration->>'address', ''),
    NULLIF(p_registration->>'city', ''),
    NULLIF(p_registration->>'state', ''),
    NULLIF(p_registration->>'pincode', ''),
    NULLIF(p_registration->>'edu_category', ''),
    NULLIF(p_registration->>'education_work', ''),
    NULLIF(p_registration->>'department_course', ''),
    COALESCE(NULLIF(p_registration->>'program', ''), 'General'),
    NULLIF(p_registration->>'batch', ''),
    NULLIF(p_registration->>'experience', ''),
    NULLIF(p_registration->>'experience_details', ''),
    NULLIF(p_registration->>'languages', ''),
    NULLIF(p_registration->>'interests', ''),
    NULLIF(p_registration->>'goals', ''),
    NULLIF(p_registration->>'referral', ''),
    NULLIF(p_registration->>'whyjoin', '')
  )
  RETURNING id, registration_code INTO v_reg_id, v_reg_code;

  INSERT INTO public.health_accessibility (
    registration_id, disability, disability_type, accessibility_support,
    health_conditions, health_allergies, health_injuries, health_meds
  )
  VALUES (
    v_reg_id,
    NULLIF(p_health->>'disability', ''),
    NULLIF(p_health->>'disability_type', ''),
    NULLIF(p_health->>'accessibility_support', ''),
    NULLIF(p_health->>'health_conditions', ''),
    NULLIF(p_health->>'health_allergies', ''),
    NULLIF(p_health->>'health_injuries', ''),
    NULLIF(p_health->>'health_meds', '')
  );

  INSERT INTO public.emergency_contacts (
    registration_id, emergency_name, emergency_relationship, emergency_phone, emergency_alt_phone
  )
  VALUES (
    v_reg_id,
    NULLIF(p_emergency->>'emergency_name', ''),
    NULLIF(p_emergency->>'emergency_relationship', ''),
    NULLIF(p_emergency->>'emergency_phone', ''),
    NULLIF(p_emergency->>'emergency_alt_phone', '')
  );

  INSERT INTO public.guardian_consents (
    registration_id, is_minor, parent_name, parent_relationship, parent_phone, parent_email,
    parent_signature, consents, participant_sig_name, participant_sig, sig_date
  )
  VALUES (
    v_reg_id,
    COALESCE((p_guardian->>'is_minor')::BOOLEAN, COALESCE(v_age < 18, FALSE)),
    NULLIF(p_guardian->>'parent_name', ''),
    NULLIF(p_guardian->>'parent_relationship', ''),
    NULLIF(p_guardian->>'parent_phone', ''),
    NULLIF(p_guardian->>'parent_email', ''),
    NULLIF(p_guardian->>'parent_signature', ''),
    NULLIF(p_guardian->>'consents', ''),
    NULLIF(p_guardian->>'participant_sig_name', ''),
    NULLIF(p_guardian->>'participant_sig', ''),
    v_sig_date
  );

  RETURN jsonb_build_object('id', v_reg_id, 'registration_code', v_reg_code);
END;
$$;

-- Enable RLS on all 9 tables
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_accessibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guardian_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON public.registrations, public.health_accessibility, public.emergency_contacts, public.guardian_consents, public.admins, public.admin_activity_logs FROM anon;
GRANT INSERT ON TABLE public.enquiries TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.enquiries_id_seq TO anon, authenticated;
GRANT SELECT ON TABLE public.events, public.event_images TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_public_registration(JSONB, JSONB, JSONB, JSONB) TO anon, authenticated;

-- Policies (drop existing legacy policies cleanly first)
DROP POLICY IF EXISTS "Allow public enrollment insert" ON public.registrations;
DROP POLICY IF EXISTS "Allow public contact insert" ON public.enquiries;
DROP POLICY IF EXISTS "admins_select_own_or_super" ON public.admins;
DROP POLICY IF EXISTS "super_admin_manage_admins" ON public.admins;
DROP POLICY IF EXISTS "public_view_published_events" ON public.events;
DROP POLICY IF EXISTS "admin_manage_events" ON public.events;
DROP POLICY IF EXISTS "public_view_published_event_images" ON public.event_images;
DROP POLICY IF EXISTS "admin_manage_event_images" ON public.event_images;
DROP POLICY IF EXISTS "admin_manage_registrations" ON public.registrations;
DROP POLICY IF EXISTS "admin_manage_health" ON public.health_accessibility;
DROP POLICY IF EXISTS "admin_manage_emergency" ON public.emergency_contacts;
DROP POLICY IF EXISTS "admin_manage_guardian" ON public.guardian_consents;
DROP POLICY IF EXISTS "public_insert_enquiries" ON public.enquiries;
DROP POLICY IF EXISTS "admin_manage_enquiries" ON public.enquiries;
DROP POLICY IF EXISTS "admin_view_logs" ON public.admin_activity_logs;
DROP POLICY IF EXISTS "admin_insert_logs" ON public.admin_activity_logs;

CREATE POLICY "admins_select_own_or_super" ON public.admins
  FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid() OR public.is_super_admin());

CREATE POLICY "super_admin_manage_admins" ON public.admins
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "public_view_published_events" ON public.events
  FOR SELECT TO anon, authenticated
  USING (status = 'Published' OR public.is_active_admin());

CREATE POLICY "admin_manage_events" ON public.events
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "public_view_published_event_images" ON public.event_images
  FOR SELECT TO anon, authenticated
  USING (
    public.is_active_admin() OR EXISTS (
      SELECT 1 FROM public.events e WHERE e.id = event_id AND e.status = 'Published'
    )
  );

CREATE POLICY "admin_manage_event_images" ON public.event_images
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "admin_manage_registrations" ON public.registrations
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "admin_manage_health" ON public.health_accessibility
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "admin_manage_emergency" ON public.emergency_contacts
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "admin_manage_guardian" ON public.guardian_consents
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "public_insert_enquiries" ON public.enquiries
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'New');

CREATE POLICY "admin_manage_enquiries" ON public.enquiries
  FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "admin_view_logs" ON public.admin_activity_logs
  FOR SELECT TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "admin_insert_logs" ON public.admin_activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

-- Private Storage Bucket for event media (accessed via signed URLs)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-media',
  'event-media',
  FALSE,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public = FALSE,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "admin_storage_select" ON storage.objects;
DROP POLICY IF EXISTS "admin_storage_insert" ON storage.objects;
DROP POLICY IF EXISTS "admin_storage_update" ON storage.objects;
DROP POLICY IF EXISTS "admin_storage_delete" ON storage.objects;

CREATE POLICY "admin_storage_select" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'event-media'
    AND (
      public.is_active_admin()
      OR EXISTS (
        SELECT 1
        FROM public.event_images ei
        JOIN public.events e ON e.id = ei.event_id
        WHERE ei.storage_path = name AND e.status = 'Published'
      )
    )
  );

CREATE POLICY "admin_storage_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-media' AND public.is_active_admin());

CREATE POLICY "admin_storage_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'event-media' AND public.is_active_admin())
  WITH CHECK (bucket_id = 'event-media' AND public.is_active_admin());

CREATE POLICY "admin_storage_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'event-media' AND public.is_active_admin());
