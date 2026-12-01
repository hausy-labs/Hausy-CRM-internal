-- =============================================================================
-- HAUSY LEAD TRACKER - DELIVERY MILESTONES, SCOPE REVISIONS & PAYMENTS
-- =============================================================================

-- 1. Add 5 timestamped delivery & payment milestone ticks to leads
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS quote_uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS advance_received_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS project_completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS project_handover_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS full_payment_received_at TIMESTAMPTZ;

-- 2. Extend lead_documents for Project Scope & Quote Revisions (v1, v2, ...)
ALTER TABLE public.lead_documents
  DROP CONSTRAINT IF EXISTS lead_documents_document_type_check;

ALTER TABLE public.lead_documents
  ADD CONSTRAINT lead_documents_document_type_check CHECK (
    document_type IN ('Project Scope', 'Proposal', 'Brochure', 'Portfolio', 'Quotation', 'Other')
  );

ALTER TABLE public.lead_documents
  ADD COLUMN IF NOT EXISTS version_label TEXT DEFAULT 'v1',
  ADD COLUMN IF NOT EXISTS quote_amount NUMERIC(12, 2);

-- 3. Create lead_payments table (Advance, Milestone, Final Payment + Receipt)
CREATE TABLE IF NOT EXISTS public.lead_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  payment_stage TEXT NOT NULL DEFAULT 'Advance' CHECK (
    payment_stage IN ('Advance', 'Milestone', 'Final Payment')
  ),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_mode TEXT NOT NULL DEFAULT 'Bank Transfer' CHECK (
    payment_mode IN ('UPI', 'Bank Transfer', 'Card', 'Cash', 'Other')
  ),
  receipt_name TEXT,
  receipt_path TEXT,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lead_payments_lead_id ON public.lead_payments(lead_id, payment_date DESC);

ALTER TABLE public.lead_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own lead payments" ON public.lead_payments
  FOR ALL USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);
