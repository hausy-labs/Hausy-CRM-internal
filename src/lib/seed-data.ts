import {
  CRMSettings,
  DEFAULT_BUSINESS_CATEGORIES,
  DEFAULT_LEAD_SOURCES,
  FollowUp,
  Lead,
  LeadActivity,
  LeadContact,
  LeadDocument,
  LeadPayment,
  LeadStatusHistory,
  Meeting,
  NEXT_ACTION_OPTIONS,
  REJECTION_REASONS,
} from "@/types/crm";

export const DEFAULT_SETTINGS: CRMSettings = {
  appName: "Lead Tracker",
  dailyOutreachTarget: 10,
  workingDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  dateFormat: "MMM d, yyyy",
  timezone: "Asia/Kolkata",
  defaultDashboardRange: "30d",
  businessCategories: [...DEFAULT_BUSINESS_CATEGORIES],
  leadSources: [...DEFAULT_LEAD_SOURCES],
  rejectionReasons: [...REJECTION_REASONS],
  nextActionOptions: [...NEXT_ACTION_OPTIONS],
};

export const SEED_LEADS: Lead[] = [];
export const SEED_CONTACTS: LeadContact[] = [];
export const SEED_ACTIVITIES: LeadActivity[] = [];
export const SEED_DOCUMENTS: LeadDocument[] = [];
export const SEED_FOLLOW_UPS: FollowUp[] = [];
export const SEED_MEETINGS: Meeting[] = [];
export const SEED_STATUS_HISTORY: LeadStatusHistory[] = [];
export const SEED_PAYMENTS: LeadPayment[] = [];
