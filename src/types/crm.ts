export const LEAD_STAGES = [
  "New Lead",
  "Contacted",
  "Interested",
  "Follow-up Required",
  "Meeting Scheduled",
  "Proposal Sent",
  "Negotiation",
  "Converted",
  "Lost",
  "On Hold",
] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];

export const CLIENT_RESPONSES = [
  "Interested",
  "Not Interested",
  "Rejected",
  "No Response",
  "Awaiting Decision",
] as const;

export type ClientResponse = (typeof CLIENT_RESPONSES)[number];

export const REJECTION_REASONS = [
  "Price too high",
  "No current requirement",
  "Already has a solution",
  "No budget",
  "Not interested in the service",
  "Timing not suitable",
  "Other",
] as const;

export type RejectionReason = (typeof REJECTION_REASONS)[number];

export const INTERACTION_TYPES = [
  "Phone Call",
  "WhatsApp",
  "Email",
  "In-person Visit",
  "Online Meeting",
  "Document Sent",
  "Other",
] as const;

export type InteractionType = (typeof INTERACTION_TYPES)[number];

export const INTERACTION_OUTCOMES = [
  "Interested",
  "No Answer",
  "Rejected",
  "Awaiting Decision",
  "Callback Requested",
  "Completed",
  "Other",
] as const;

export type InteractionOutcome = (typeof INTERACTION_OUTCOMES)[number];

export const DOCUMENT_TYPES = [
  "Project Scope",
  "Quotation",
  "Proposal",
  "Brochure",
  "Portfolio",
  "Other",
] as const;

export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const PAYMENT_STAGES = [
  "Advance",
  "Milestone",
  "Final Payment",
] as const;

export type PaymentStage = (typeof PAYMENT_STAGES)[number];

export const PAYMENT_MODES = [
  "UPI",
  "Bank Transfer",
  "Card",
  "Cash",
  "Other",
] as const;

export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const DOCUMENT_STATUSES = ["Pending", "Sent", "Not Sent"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const FOLLOW_UP_STATUSES = [
  "Pending",
  "Completed",
  "Rescheduled",
  "Cancelled",
  "Missed",
] as const;
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];

export const MEETING_TYPES = ["Online", "In-person", "Phone"] as const;
export type MeetingType = (typeof MEETING_TYPES)[number];

export const MEETING_STATUSES = [
  "Scheduled",
  "Completed",
  "Cancelled",
  "Rescheduled",
  "Missed",
] as const;
export type MeetingStatus = (typeof MEETING_STATUSES)[number];

export const NEXT_ACTION_OPTIONS = [
  "Make Initial Call",
  "Call Again",
  "Send Proposal",
  "Send Brochure",
  "Send Portfolio",
  "WhatsApp Follow-up",
  "Email Follow-up",
  "Schedule Meeting",
  "Attend Meeting",
  "Share Quotation",
  "Wait for Response",
  "Other",
] as const;

export const DEFAULT_BUSINESS_CATEGORIES = [
  "Furniture",
  "Restaurants",
  "Real Estate",
  "Retail",
  "Healthcare",
  "Technology",
  "Manufacturing",
  "Hospitality",
  "Education",
  "Other",
] as const;

export const DEFAULT_LEAD_SOURCES = [
  "Google Search",
  "Instagram",
  "Facebook",
  "LinkedIn",
  "Website Enquiry",
  "Referral",
  "Walk-in",
  "Cold Outreach",
  "Existing Network",
  "Other",
] as const;

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: "owner" | "admin" | "sales";
  daily_outreach_target: number;
  working_days: string[];
  date_format: string;
  timezone: string;
  default_dashboard_range: string;
}

export interface LeadContact {
  id: string;
  lead_id: string;
  contact_person: string | null;
  designation: string | null;
  phone_number: string;
  email: string | null;
  is_primary: boolean;
  notes: string | null;
  created_at: string;
}

export interface LeadActivity {
  id: string;
  lead_id: string;
  activity_type: InteractionType;
  contact_id: string | null;
  contact_number_used: string | null;
  activity_date: string;
  outcome: InteractionOutcome;
  discussion_notes: string | null;
  what_went_wrong: string | null;
  what_to_explain_better: string | null;
  what_learned: string | null;
  what_to_improve: string | null;
  next_action: string | null;
  next_action_date: string | null;
  created_at: string;
}

export interface LeadDocument {
  id: string;
  lead_id: string;
  document_name: string;
  document_type: DocumentType;
  version_label?: string | null;
  quote_amount?: number | null;
  file_path: string | null;
  file_size: number | null;
  mime_type: string | null;
  document_status: DocumentStatus;
  sent_at: string | null;
  notes: string | null;
  uploaded_at: string;
}

export interface LeadPayment {
  id: string;
  lead_id: string;
  payment_stage: PaymentStage;
  amount: number;
  payment_date: string;
  payment_mode: PaymentMode;
  receipt_name: string | null;
  receipt_path: string | null;
  notes: string | null;
  created_at: string;
}

export interface FollowUp {
  id: string;
  lead_id: string;
  title: string;
  purpose: string | null;
  due_date: string;
  due_time: string | null;
  notes: string | null;
  status: FollowUpStatus;
  completed_at: string | null;
  rescheduled_from_id: string | null;
  created_at: string;
}

export interface Meeting {
  id: string;
  lead_id: string;
  title: string;
  meeting_date: string;
  start_time: string;
  end_time: string | null;
  meeting_type: MeetingType;
  meeting_location: string | null;
  meeting_link: string | null;
  agenda: string | null;
  outcome: string | null;
  next_action: string | null;
  status: MeetingStatus;
  created_at: string;
}

export interface LeadStatusHistory {
  id: string;
  lead_id: string;
  old_status: string | null;
  new_status: string;
  changed_at: string;
}

export interface Lead {
  id: string;
  lead_number: string;
  company_name: string;
  brand_name: string | null;
  business_category_name: string;
  location: string;
  lead_source_name: string;
  description: string | null;
  lead_status: LeadStage;
  client_response: ClientResponse | null;
  rejection_reason: string | null;
  client_feedback: string | null;
  response_date: string | null;
  next_action: string | null;
  next_action_date: string | null;
  first_contacted_at: string | null;
  last_contacted_at: string | null;
  converted_at: string | null;
  quote_uploaded_at?: string | null;
  advance_received_at?: string | null;
  project_completed_at?: string | null;
  project_handover_at?: string | null;
  full_payment_received_at?: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface CRMSettings {
  appName: string;
  dailyOutreachTarget: number;
  workingDays: string[];
  dateFormat: string;
  timezone: string;
  defaultDashboardRange: "today" | "7d" | "30d" | "month";
  businessCategories: string[];
  leadSources: string[];
  rejectionReasons: string[];
  nextActionOptions: string[];
}
