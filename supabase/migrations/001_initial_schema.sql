-- =============================================================================
-- HAUSY LEAD TRACKER - INITIAL DATABASE SCHEMA (PostgreSQL / Supabase)
-- PRD v1.0 | Sections 16, 18, 19
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Sequence for human-readable Lead Numbers (LD-0001, LD-0002, ...)
CREATE SEQUENCE IF NOT EXISTS lead_number_seq START 1;

-- =============================================================================
-- 1. PROFILES
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Owner',
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'admin', 'sales')),
  daily_outreach_target INTEGER NOT NULL DEFAULT 10 CHECK (daily_outreach_target >= 1),
  working_days TEXT[] NOT NULL DEFAULT ARRAY['Mon','Tue','Wed','Thu','Fri','Sat'],
  date_format TEXT NOT NULL DEFAULT 'MMM d, yyyy',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  default_dashboard_range TEXT NOT NULL DEFAULT '30d',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 2. CATEGORIES & SOURCES (Configurable via Settings)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.business_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lead_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 3. LEADS (Central Lead Record)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_number TEXT UNIQUE NOT NULL DEFAULT ('LD-' || LPAD(nextval('lead_number_seq')::TEXT, 4, '0')),
  company_name TEXT NOT NULL,
  brand_name TEXT,
  business_category_id UUID REFERENCES public.business_categories(id) ON DELETE SET NULL,
  business_category_name TEXT NOT NULL DEFAULT 'Other',
  location TEXT NOT NULL,
  lead_source_id UUID REFERENCES public.lead_sources(id) ON DELETE SET NULL,
  lead_source_name TEXT NOT NULL DEFAULT 'Other',
  description TEXT,

  lead_status TEXT NOT NULL DEFAULT 'New Lead' CHECK (
    lead_status IN (
      'New Lead',
      'Contacted',
      'Interested',
      'Follow-up Required',
      'Meeting Scheduled',
      'Proposal Sent',
      'Negotiation',
      'Converted',
      'Lost',
      'On Hold'
    )
  ),

  client_response TEXT CHECK (
    client_response IS NULL OR client_response IN (
      'Interested',
      'Not Interested',
      'Rejected',
      'No Response',
      'Awaiting Decision'
    )
  ),
  rejection_reason TEXT,
  client_feedback TEXT,
  response_date TIMESTAMPTZ,

  next_action TEXT,
  next_action_date DATE,

  first_contacted_at TIMESTAMPTZ,
  last_contacted_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,

  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 4. LEAD CONTACTS (Multiple phone numbers per lead; never overwrite old ones)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.lead_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  contact_person TEXT,
  designation TEXT,
  phone_number TEXT NOT NULL,
  email TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 5. LEAD ACTIVITIES (Immutable Call & Communication History)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.lead_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (
    activity_type IN (
      'Phone Call',
      'WhatsApp',
      'Email',
      'In-person Visit',
      'Online Meeting',
      'Document Sent',
      'Other'
    )
  ),
  contact_id UUID REFERENCES public.lead_contacts(id) ON DELETE SET NULL,
  contact_number_used TEXT,
  activity_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  outcome TEXT NOT NULL DEFAULT 'Completed' CHECK (
    outcome IN (
      'Interested',
      'No Answer',
      'Rejected',
      'Awaiting Decision',
      'Callback Requested',
      'Completed',
      'Other'
    )
  ),
  discussion_notes TEXT,
  -- Section F: Improvement Notes stored per interaction
  what_went_wrong TEXT,
  what_to_explain_better TEXT,
  what_learned TEXT,
  what_to_improve TEXT,
  next_action TEXT,
  next_action_date DATE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 6. LEAD DOCUMENTS (Proposals, Brochures, Portfolios, Quotations)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.lead_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  document_type TEXT NOT NULL DEFAULT 'Proposal' CHECK (
    document_type IN ('Proposal', 'Brochure', 'Portfolio', 'Quotation', 'Other')
  ),
  file_path TEXT,
  file_size BIGINT,
  mime_type TEXT,
  document_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    document_status IN ('Pending', 'Sent', 'Not Sent')
  ),
  sent_at TIMESTAMPTZ,
  notes TEXT,
  uploaded_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 7. FOLLOW-UPS (Task records; completion/reschedule preserves history)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.follow_ups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  purpose TEXT,
  due_date DATE NOT NULL,
  due_time TIME,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN ('Pending', 'Completed', 'Rescheduled', 'Cancelled', 'Missed')
  ),
  completed_at TIMESTAMPTZ,
  rescheduled_from_id UUID REFERENCES public.follow_ups(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 8. MEETINGS
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  meeting_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME,
  meeting_type TEXT NOT NULL DEFAULT 'Online' CHECK (
    meeting_type IN ('Online', 'In-person', 'Phone')
  ),
  meeting_location TEXT,
  meeting_link TEXT,
  agenda TEXT,
  outcome TEXT,
  next_action TEXT,
  status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (
    status IN ('Scheduled', 'Completed', 'Cancelled', 'Rescheduled', 'Missed')
  ),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 9. LEAD STATUS HISTORY
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.lead_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  changed_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

-- =============================================================================
-- 10. DAILY TARGETS
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.daily_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_date DATE NOT NULL,
  target_count INTEGER NOT NULL DEFAULT 10 CHECK (target_count >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, target_date)
);

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_leads_created_by_status ON public.leads(created_by, lead_status) WHERE is_archived = FALSE;
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_company_brand ON public.leads(company_name, brand_name);
CREATE INDEX IF NOT EXISTS idx_lead_contacts_lead_id ON public.lead_contacts(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_contacts_phone ON public.lead_contacts(phone_number);
CREATE INDEX IF NOT EXISTS idx_lead_activities_lead_date ON public.lead_activities(lead_id, activity_date DESC);
CREATE INDEX IF NOT EXISTS idx_lead_activities_date ON public.lead_activities(activity_date DESC);
CREATE INDEX IF NOT EXISTS idx_lead_documents_lead_id ON public.lead_documents(lead_id);
CREATE INDEX IF NOT EXISTS idx_follow_ups_due_status ON public.follow_ups(due_date, status);
CREATE INDEX IF NOT EXISTS idx_meetings_date_status ON public.meetings(meeting_date, status);
CREATE INDEX IF NOT EXISTS idx_status_history_lead ON public.lead_status_history(lead_id, changed_at DESC);

-- =============================================================================
-- TRIGGERS: Auto-update updated_at & auto-create profile on user signup
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_leads_updated_at ON public.leads;
CREATE TRIGGER set_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile + default categories/sources on auth.users insert
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_targets ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users manage own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Categories & Sources (own or global NULL)
CREATE POLICY "Users read own or default categories" ON public.business_categories
  FOR SELECT USING (created_by IS NULL OR auth.uid() = created_by);
CREATE POLICY "Users manage own categories" ON public.business_categories
  FOR ALL USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users read own or default sources" ON public.lead_sources
  FOR SELECT USING (created_by IS NULL OR auth.uid() = created_by);
CREATE POLICY "Users manage own sources" ON public.lead_sources
  FOR ALL USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

-- Leads
CREATE POLICY "Users manage own leads" ON public.leads
  FOR ALL USING (auth.uid() = created_by OR auth.uid() = assigned_to)
  WITH CHECK (auth.uid() = created_by);

-- Contacts, Activities, Documents, Follow-ups, Meetings, Status History
CREATE POLICY "Users manage own contacts" ON public.lead_contacts
  FOR ALL USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users manage own activities" ON public.lead_activities
  FOR ALL USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users manage own documents" ON public.lead_documents
  FOR ALL USING (auth.uid() = uploaded_by) WITH CHECK (auth.uid() = uploaded_by);

CREATE POLICY "Users manage own follow_ups" ON public.follow_ups
  FOR ALL USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users manage own meetings" ON public.meetings
  FOR ALL USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users manage own status history" ON public.lead_status_history
  FOR ALL USING (auth.uid() = changed_by) WITH CHECK (auth.uid() = changed_by);

CREATE POLICY "Users manage own daily targets" ON public.daily_targets
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =============================================================================
-- SEED DEFAULT CATEGORIES & SOURCES (Global defaults, created_by IS NULL)
-- =============================================================================
INSERT INTO public.business_categories (name, sort_order, created_by) VALUES
  ('Furniture', 1, NULL),
  ('Restaurants', 2, NULL),
  ('Real Estate', 3, NULL),
  ('Retail', 4, NULL),
  ('Healthcare', 5, NULL),
  ('Technology', 6, NULL),
  ('Manufacturing', 7, NULL),
  ('Hospitality', 8, NULL),
  ('Education', 9, NULL),
  ('Other', 10, NULL)
ON CONFLICT DO NOTHING;

INSERT INTO public.lead_sources (name, sort_order, created_by) VALUES
  ('Google Search', 1, NULL),
  ('Instagram', 2, NULL),
  ('Facebook', 3, NULL),
  ('LinkedIn', 4, NULL),
  ('Website Enquiry', 5, NULL),
  ('Referral', 6, NULL),
  ('Walk-in', 7, NULL),
  ('Cold Outreach', 8, NULL),
  ('Existing Network', 9, NULL),
  ('Other', 10, NULL)
ON CONFLICT DO NOTHING;

-- =============================================================================
-- PRIVATE STORAGE BUCKET FOR LEAD DOCUMENTS
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lead-documents',
  'lead-documents',
  FALSE,
  10485760, -- 10 MB
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/png',
    'image/jpeg',
    'text/plain'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users upload own lead documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'lead-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Authenticated users read own lead documents" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'lead-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Authenticated users delete own lead documents" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'lead-documents' AND (storage.foldername(name))[1] = auth.uid()::text);
