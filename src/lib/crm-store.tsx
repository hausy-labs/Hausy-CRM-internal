"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  CRMSettings,
  FollowUp,
  FollowUpStatus,
  Lead,
  LeadActivity,
  LeadContact,
  LeadDocument,
  LeadPayment,
  LeadStage,
  LeadStatusHistory,
  Meeting,
  MeetingStatus,
  UserProfile,
} from "@/types/crm";
import {
  DEFAULT_SETTINGS,
  SEED_ACTIVITIES,
  SEED_CONTACTS,
  SEED_DOCUMENTS,
  SEED_FOLLOW_UPS,
  SEED_LEADS,
  SEED_MEETINGS,
  SEED_PAYMENTS,
  SEED_STATUS_HISTORY,
} from "./seed-data";
import { createClient, isSupabaseConfigured } from "./supabase/client";

const STORAGE_KEY = "hausy_crm_state_v2";

interface StoredState {
  leads: Lead[];
  contacts: LeadContact[];
  activities: LeadActivity[];
  documents: LeadDocument[];
  followUps: FollowUp[];
  meetings: Meeting[];
  payments: LeadPayment[];
  statusHistory: LeadStatusHistory[];
  settings: CRMSettings;
  profile: UserProfile;
}

const DEFAULT_PROFILE: UserProfile = {
  id: "demo-owner",
  full_name: "Hausy Owner",
  email: "owner@hausy.ai",
  role: "owner",
  daily_outreach_target: 10,
  working_days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  date_format: "MMM d, yyyy",
  timezone: "Asia/Kolkata",
  default_dashboard_range: "30d",
};

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function nextLeadNumber(leads: Lead[]): string {
  let maxNum = 0;
  for (const l of leads) {
    const match = l.lead_number.match(/(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `LD-${String(maxNum + 1).padStart(4, "0")}`;
}

export interface AddLeadPayload {
  lead: Omit<
    Lead,
    | "id"
    | "lead_number"
    | "is_archived"
    | "created_at"
    | "updated_at"
    | "converted_at"
  >;
  contacts: Array<Omit<LeadContact, "id" | "lead_id" | "created_at">>;
  initialActivity?: Omit<LeadActivity, "id" | "lead_id" | "created_at"> | null;
  initialDocument?: Omit<LeadDocument, "id" | "lead_id" | "uploaded_at"> | null;
  initialFollowUp?: Omit<
    FollowUp,
    "id" | "lead_id" | "created_at" | "completed_at" | "rescheduled_from_id"
  > | null;
  initialMeeting?: Omit<Meeting, "id" | "lead_id" | "created_at"> | null;
}

interface CRMContextValue {
  isLoading: boolean;
  isDemoMode: boolean;
  leads: Lead[];
  contacts: LeadContact[];
  activities: LeadActivity[];
  documents: LeadDocument[];
  followUps: FollowUp[];
  meetings: Meeting[];
  payments: LeadPayment[];
  statusHistory: LeadStatusHistory[];
  settings: CRMSettings;
  profile: UserProfile;

  // Actions
  addLead: (payload: AddLeadPayload) => Promise<Lead>;
  updateLead: (id: string, patch: Partial<Lead>) => Promise<void>;
  changeLeadStatus: (id: string, newStatus: LeadStage) => Promise<void>;
  archiveLead: (id: string, archived: boolean) => Promise<void>;

  addContact: (
    leadId: string,
    contact: Omit<LeadContact, "id" | "lead_id" | "created_at">
  ) => Promise<LeadContact>;
  setPrimaryContact: (leadId: string, contactId: string) => Promise<void>;

  addActivity: (
    activity: Omit<LeadActivity, "id" | "created_at">
  ) => Promise<LeadActivity>;

  addDocument: (
    doc: Omit<LeadDocument, "id" | "uploaded_at">,
    file?: File | null
  ) => Promise<LeadDocument>;
  updateDocumentStatus: (
    docId: string,
    status: LeadDocument["document_status"]
  ) => Promise<void>;

  addPayment: (
    payment: Omit<LeadPayment, "id" | "created_at">,
    file?: File | null
  ) => Promise<LeadPayment>;
  toggleDeliveryMilestone: (
    leadId: string,
    field:
      | "quote_uploaded_at"
      | "advance_received_at"
      | "project_completed_at"
      | "project_handover_at"
      | "full_payment_received_at"
  ) => Promise<void>;

  addFollowUp: (
    fu: Omit<
      FollowUp,
      "id" | "created_at" | "completed_at" | "rescheduled_from_id"
    >
  ) => Promise<FollowUp>;
  completeFollowUp: (id: string) => Promise<void>;
  rescheduleFollowUp: (
    id: string,
    newDate: string,
    newTime?: string | null,
    notes?: string | null
  ) => Promise<void>;
  updateFollowUpStatus: (id: string, status: FollowUpStatus) => Promise<void>;

  addMeeting: (mtg: Omit<Meeting, "id" | "created_at">) => Promise<Meeting>;
  updateMeeting: (id: string, patch: Partial<Meeting>) => Promise<void>;
  updateMeetingStatus: (id: string, status: MeetingStatus) => Promise<void>;

  updateSettings: (patch: Partial<CRMSettings>) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  resetDemoData: () => void;
  findDuplicates: (
    companyName: string,
    brandName: string,
    phones: string[]
  ) => Lead[];
}

const CRMContext = createContext<CRMContextValue | null>(null);

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [state, setState] = useState<StoredState>({
    leads: SEED_LEADS,
    contacts: SEED_CONTACTS,
    activities: SEED_ACTIVITIES,
    documents: SEED_DOCUMENTS,
    followUps: SEED_FOLLOW_UPS,
    meetings: SEED_MEETINGS,
    payments: SEED_PAYMENTS,
    statusHistory: SEED_STATUS_HISTORY,
    settings: DEFAULT_SETTINGS,
    profile: DEFAULT_PROFILE,
  });

  // Load initial state (Supabase if configured & authenticated, otherwise localStorage)
  useEffect(() => {
    let active = true;
    async function init() {
      const supabaseReady = isSupabaseConfigured();
      if (supabaseReady) {
        try {
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user && active) {
            setIsDemoMode(false);
            const [
              leadsRes,
              contactsRes,
              actRes,
              docRes,
              fuRes,
              mtgRes,
              histRes,
              profRes,
              catRes,
              srcRes,
              payRes,
            ] = await Promise.all([
              supabase
                .from("leads")
                .select("*")
                .order("created_at", { ascending: false }),
              supabase.from("lead_contacts").select("*"),
              supabase
                .from("lead_activities")
                .select("*")
                .order("activity_date", { ascending: false }),
              supabase
                .from("lead_documents")
                .select("*")
                .order("uploaded_at", { ascending: false }),
              supabase
                .from("follow_ups")
                .select("*")
                .order("due_date", { ascending: true }),
              supabase
                .from("meetings")
                .select("*")
                .order("meeting_date", { ascending: true }),
              supabase
                .from("lead_status_history")
                .select("*")
                .order("changed_at", { ascending: false }),
              supabase
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .maybeSingle(),
              supabase
                .from("business_categories")
                .select("name")
                .eq("is_active", true)
                .order("sort_order"),
              supabase
                .from("lead_sources")
                .select("name")
                .eq("is_active", true)
                .order("sort_order"),
              supabase
                .from("lead_payments")
                .select("*")
                .order("payment_date", { ascending: false }),
            ]);

            if (!active) return;
            const prof = profRes.data;
            setState((prev) => ({
              leads: (leadsRes.data as Lead[]) ?? [],
              contacts: (contactsRes.data as LeadContact[]) ?? [],
              activities: (actRes.data as LeadActivity[]) ?? [],
              documents: (docRes.data as LeadDocument[]) ?? [],
              followUps: (fuRes.data as FollowUp[]) ?? [],
              meetings: (mtgRes.data as Meeting[]) ?? [],
              payments: (payRes.data as LeadPayment[]) ?? [],
              statusHistory: (histRes.data as LeadStatusHistory[]) ?? [],
              profile: prof
                ? {
                    id: prof.id,
                    full_name: prof.full_name,
                    email: prof.email,
                    role: prof.role,
                    daily_outreach_target: prof.daily_outreach_target,
                    working_days: prof.working_days,
                    date_format: prof.date_format,
                    timezone: prof.timezone,
                    default_dashboard_range: prof.default_dashboard_range,
                  }
                : { ...DEFAULT_PROFILE, id: user.id, email: user.email ?? "" },
              settings: {
                ...prev.settings,
                dailyOutreachTarget: prof?.daily_outreach_target ?? 10,
                workingDays: prof?.working_days ?? prev.settings.workingDays,
                businessCategories:
                  catRes.data && catRes.data.length > 0
                    ? catRes.data.map((c: { name: string }) => c.name)
                    : prev.settings.businessCategories,
                leadSources:
                  srcRes.data && srcRes.data.length > 0
                    ? srcRes.data.map((s: { name: string }) => s.name)
                    : prev.settings.leadSources,
              },
            }));
            setIsLoading(false);
            return;
          }
        } catch {
          // Fall back to local demo mode if Supabase query fails
        }
      }

      // Local mode fallback when Supabase is not configured
      try {
        window.localStorage.removeItem("hausy_crm_state_v1");
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<StoredState>;
          setState((prev) => ({
            ...prev,
            ...parsed,
            settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
            profile: { ...DEFAULT_PROFILE, ...(parsed.profile ?? {}) },
          }));
        }
      } catch {
        // Ignore parse error
      }
      if (active) setIsLoading(false);
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  // Persist demo state to localStorage
  useEffect(() => {
    if (!isLoading && isDemoMode) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors
      }
    }
  }, [state, isLoading, isDemoMode]);

  const findDuplicates = useCallback(
    (companyName: string, brandName: string, phones: string[]): Lead[] => {
      const normCompany = companyName.trim().toLowerCase();
      const normBrand = brandName.trim().toLowerCase();
      const normPhones = phones
        .map((p) => p.replace(/\D/g, ""))
        .filter((p) => p.length >= 6);

      return state.leads.filter((lead) => {
        if (lead.is_archived) return false;
        const cMatch =
          normCompany.length >= 3 &&
          lead.company_name.toLowerCase().includes(normCompany);
        const bMatch =
          normBrand.length >= 3 &&
          lead.brand_name &&
          lead.brand_name.toLowerCase().includes(normBrand);
        const pMatch =
          normPhones.length > 0 &&
          state.contacts.some(
            (c) =>
              c.lead_id === lead.id &&
              normPhones.some((np) => c.phone_number.replace(/\D/g, "").includes(np))
          );
        return Boolean(cMatch || bMatch || pMatch);
      });
    },
    [state.leads, state.contacts]
  );

  const addLead = useCallback(
    async (payload: AddLeadPayload): Promise<Lead> => {
      const now = new Date().toISOString();
      const newLead: Lead = {
        ...payload.lead,
        id: makeId("lead"),
        lead_number: nextLeadNumber(state.leads),
        converted_at: payload.lead.lead_status === "Converted" ? now : null,
        is_archived: false,
        created_at: now,
        updated_at: now,
      };

      const newContacts: LeadContact[] = payload.contacts.map((c, idx) => ({
        ...c,
        id: makeId("contact"),
        lead_id: newLead.id,
        is_primary: idx === 0 ? true : c.is_primary,
        created_at: now,
      }));

      const newActivities: LeadActivity[] = payload.initialActivity
        ? [
            {
              ...payload.initialActivity,
              id: makeId("act"),
              lead_id: newLead.id,
              created_at: now,
            },
          ]
        : [];

      const newDocuments: LeadDocument[] = payload.initialDocument
        ? [
            {
              ...payload.initialDocument,
              id: makeId("doc"),
              lead_id: newLead.id,
              uploaded_at: now,
            },
          ]
        : [];

      const newFollowUps: FollowUp[] = payload.initialFollowUp
        ? [
            {
              ...payload.initialFollowUp,
              id: makeId("fu"),
              lead_id: newLead.id,
              completed_at: null,
              rescheduled_from_id: null,
              created_at: now,
            },
          ]
        : [];

      const newMeetings: Meeting[] = payload.initialMeeting
        ? [
            {
              ...payload.initialMeeting,
              id: makeId("mtg"),
              lead_id: newLead.id,
              created_at: now,
            },
          ]
        : [];

      const newHistory: LeadStatusHistory = {
        id: makeId("sh"),
        lead_id: newLead.id,
        old_status: null,
        new_status: newLead.lead_status,
        changed_at: now,
      };

      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: insertedLead } = await supabase
            .from("leads")
            .insert({
              company_name: newLead.company_name,
              brand_name: newLead.brand_name,
              business_category_name: newLead.business_category_name,
              location: newLead.location,
              lead_source_name: newLead.lead_source_name,
              description: newLead.description,
              lead_status: newLead.lead_status,
              client_response: newLead.client_response,
              rejection_reason: newLead.rejection_reason,
              client_feedback: newLead.client_feedback,
              response_date: newLead.response_date,
              next_action: newLead.next_action,
              next_action_date: newLead.next_action_date,
              first_contacted_at: newLead.first_contacted_at,
              last_contacted_at: newLead.last_contacted_at,
              converted_at: newLead.converted_at,
              created_by: user.id,
            })
            .select("*")
            .single();

          if (insertedLead) {
            newLead.id = insertedLead.id;
            newLead.lead_number = insertedLead.lead_number;
            if (newContacts.length > 0) {
              await supabase.from("lead_contacts").insert(
                newContacts.map((c) => ({
                  lead_id: insertedLead.id,
                  contact_person: c.contact_person,
                  designation: c.designation,
                  phone_number: c.phone_number,
                  email: c.email,
                  is_primary: c.is_primary,
                  notes: c.notes,
                  created_by: user.id,
                }))
              );
            }
            if (newActivities.length > 0) {
              await supabase.from("lead_activities").insert(
                newActivities.map((a) => ({
                  lead_id: insertedLead.id,
                  activity_type: a.activity_type,
                  contact_number_used: a.contact_number_used,
                  activity_date: a.activity_date,
                  outcome: a.outcome,
                  discussion_notes: a.discussion_notes,
                  what_went_wrong: a.what_went_wrong,
                  what_to_explain_better: a.what_to_explain_better,
                  what_learned: a.what_learned,
                  what_to_improve: a.what_to_improve,
                  next_action: a.next_action,
                  next_action_date: a.next_action_date,
                  created_by: user.id,
                }))
              );
            }
            if (newFollowUps.length > 0) {
              await supabase.from("follow_ups").insert(
                newFollowUps.map((f) => ({
                  lead_id: insertedLead.id,
                  title: f.title,
                  purpose: f.purpose,
                  due_date: f.due_date,
                  due_time: f.due_time,
                  notes: f.notes,
                  status: f.status,
                  created_by: user.id,
                }))
              );
            }
            if (newMeetings.length > 0) {
              await supabase.from("meetings").insert(
                newMeetings.map((m) => ({
                  lead_id: insertedLead.id,
                  title: m.title,
                  meeting_date: m.meeting_date,
                  start_time: m.start_time,
                  end_time: m.end_time,
                  meeting_type: m.meeting_type,
                  meeting_location: m.meeting_location,
                  meeting_link: m.meeting_link,
                  agenda: m.agenda,
                  status: m.status,
                  created_by: user.id,
                }))
              );
            }
            if (newDocuments.length > 0) {
              await supabase.from("lead_documents").insert(
                newDocuments.map((d) => ({
                  lead_id: insertedLead.id,
                  document_name: d.document_name,
                  document_type: d.document_type,
                  version_label: d.version_label ?? "v1",
                  quote_amount: d.quote_amount ?? null,
                  file_path: d.file_path,
                  file_size: d.file_size,
                  mime_type: d.mime_type,
                  document_status: d.document_status,
                  sent_at: d.sent_at,
                  notes: d.notes,
                  uploaded_by: user.id,
                }))
              );
            }
            await supabase.from("lead_status_history").insert({
              lead_id: insertedLead.id,
              old_status: null,
              new_status: newLead.lead_status,
              changed_by: user.id,
            });
          }
        }
      }

      setState((prev) => ({
        ...prev,
        leads: [newLead, ...prev.leads],
        contacts: [...newContacts, ...prev.contacts],
        activities: [...newActivities, ...prev.activities],
        documents: [...newDocuments, ...prev.documents],
        followUps: [...newFollowUps, ...prev.followUps],
        meetings: [...newMeetings, ...prev.meetings],
        statusHistory: [newHistory, ...prev.statusHistory],
      }));

      return newLead;
    },
    [state.leads, isDemoMode]
  );

  const updateLead = useCallback(
    async (id: string, patch: Partial<Lead>) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) =>
          l.id === id ? { ...l, ...patch, updated_at: now } : l
        ),
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        await supabase.from("leads").update(patch).eq("id", id);
      }
    },
    [isDemoMode]
  );

  const changeLeadStatus = useCallback(
    async (id: string, newStatus: LeadStage) => {
      const now = new Date().toISOString();
      const existing = state.leads.find((l) => l.id === id);
      if (!existing || existing.lead_status === newStatus) return;

      const historyEntry: LeadStatusHistory = {
        id: makeId("sh"),
        lead_id: id,
        old_status: existing.lead_status,
        new_status: newStatus,
        changed_at: now,
      };

      const patch: Partial<Lead> = {
        lead_status: newStatus,
        converted_at:
          newStatus === "Converted"
            ? existing.converted_at ?? now
            : existing.converted_at,
        updated_at: now,
      };

      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        statusHistory: [historyEntry, ...prev.statusHistory],
      }));

      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        await supabase.from("leads").update(patch).eq("id", id);
        if (user) {
          await supabase.from("lead_status_history").insert({
            lead_id: id,
            old_status: existing.lead_status,
            new_status: newStatus,
            changed_by: user.id,
          });
        }
      }
    },
    [state.leads, isDemoMode]
  );

  const archiveLead = useCallback(
    async (id: string, archived: boolean) => {
      await updateLead(id, { is_archived: archived });
    },
    [updateLead]
  );

  const addContact = useCallback(
    async (
      leadId: string,
      contact: Omit<LeadContact, "id" | "lead_id" | "created_at">
    ): Promise<LeadContact> => {
      const now = new Date().toISOString();
      const newContact: LeadContact = {
        ...contact,
        id: makeId("contact"),
        lead_id: leadId,
        created_at: now,
      };

      setState((prev) => ({
        ...prev,
        contacts: [
          ...prev.contacts.map((c) =>
            c.lead_id === leadId && contact.is_primary
              ? { ...c, is_primary: false }
              : c
          ),
          newContact,
        ],
      }));

      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          if (contact.is_primary) {
            await supabase
              .from("lead_contacts")
              .update({ is_primary: false })
              .eq("lead_id", leadId);
          }
          await supabase.from("lead_contacts").insert({
            lead_id: leadId,
            contact_person: contact.contact_person,
            designation: contact.designation,
            phone_number: contact.phone_number,
            email: contact.email,
            is_primary: contact.is_primary,
            notes: contact.notes,
            created_by: user.id,
          });
        }
      }

      return newContact;
    },
    [isDemoMode]
  );

  const setPrimaryContact = useCallback(
    async (leadId: string, contactId: string) => {
      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.lead_id === leadId ? { ...c, is_primary: c.id === contactId } : c
        ),
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        await supabase
          .from("lead_contacts")
          .update({ is_primary: false })
          .eq("lead_id", leadId);
        await supabase
          .from("lead_contacts")
          .update({ is_primary: true })
          .eq("id", contactId);
      }
    },
    [isDemoMode]
  );

  const addActivity = useCallback(
    async (
      activity: Omit<LeadActivity, "id" | "created_at">
    ): Promise<LeadActivity> => {
      const now = new Date().toISOString();
      const newAct: LeadActivity = {
        ...activity,
        id: makeId("act"),
        created_at: now,
      };

      const targetLead = state.leads.find((l) => l.id === activity.lead_id);
      const isOutreach = activity.activity_type !== "Document Sent";
      const leadPatch: Partial<Lead> = {
        updated_at: now,
      };

      if (isOutreach) {
        leadPatch.last_contacted_at = activity.activity_date;
        if (!targetLead?.first_contacted_at) {
          leadPatch.first_contacted_at = activity.activity_date;
        }
        if (targetLead?.lead_status === "New Lead") {
          leadPatch.lead_status = "Contacted";
        }
      }

      if (activity.next_action) {
        leadPatch.next_action = activity.next_action;
      }
      if (activity.next_action_date) {
        leadPatch.next_action_date = activity.next_action_date;
      }

      setState((prev) => ({
        ...prev,
        activities: [newAct, ...prev.activities],
        leads: prev.leads.map((l) =>
          l.id === activity.lead_id ? { ...l, ...leadPatch } : l
        ),
      }));

      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("lead_activities").insert({
            ...activity,
            created_by: user.id,
          });
          await supabase
            .from("leads")
            .update(leadPatch)
            .eq("id", activity.lead_id);
        }
      }

      return newAct;
    },
    [state.leads, isDemoMode]
  );

  const addDocument = useCallback(
    async (
      doc: Omit<LeadDocument, "id" | "uploaded_at">,
      file?: File | null
    ): Promise<LeadDocument> => {
      const now = new Date().toISOString();
      let filePath = doc.file_path;

      if (!isDemoMode && file) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const storagePath = `${user.id}/${doc.lead_id}/${Date.now()}-${file.name}`;
          const { data: uploadData } = await supabase.storage
            .from("lead-documents")
            .upload(storagePath, file);
          if (uploadData) {
            filePath = uploadData.path;
          }
        }
      }

      const newDoc: LeadDocument = {
        ...doc,
        id: makeId("doc"),
        file_path: filePath,
        uploaded_at: now,
      };

      setState((prev) => ({
        ...prev,
        documents: [newDoc, ...prev.documents],
        leads:
          doc.document_type === "Quotation"
            ? prev.leads.map((l) =>
                l.id === doc.lead_id && !l.quote_uploaded_at
                  ? { ...l, quote_uploaded_at: now, updated_at: now }
                  : l
              )
            : prev.leads,
      }));

      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("lead_documents").insert({
            lead_id: doc.lead_id,
            document_name: doc.document_name,
            document_type: doc.document_type,
            version_label: doc.version_label ?? "v1",
            quote_amount: doc.quote_amount ?? null,
            file_path: filePath,
            file_size: doc.file_size,
            mime_type: doc.mime_type,
            document_status: doc.document_status,
            sent_at: doc.sent_at,
            notes: doc.notes,
            uploaded_by: user.id,
          });
          if (doc.document_type === "Quotation") {
            await supabase
              .from("leads")
              .update({ quote_uploaded_at: now })
              .eq("id", doc.lead_id)
              .is("quote_uploaded_at", null);
          }
        }
      }

      return newDoc;
    },
    [isDemoMode]
  );

  const addPayment = useCallback(
    async (
      payment: Omit<LeadPayment, "id" | "created_at">,
      file?: File | null
    ): Promise<LeadPayment> => {
      const now = new Date().toISOString();
      let receiptPath = payment.receipt_path;

      if (!isDemoMode && file) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const storagePath = `${user.id}/${payment.lead_id}/receipts/${Date.now()}-${file.name}`;
          const { data: uploadData } = await supabase.storage
            .from("lead-documents")
            .upload(storagePath, file);
          if (uploadData) {
            receiptPath = uploadData.path;
          }
        }
      }

      const newPay: LeadPayment = {
        ...payment,
        id: makeId("pay"),
        receipt_path: receiptPath,
        created_at: now,
      };

      const milestonePatch: Partial<Lead> = {};
      if (payment.payment_stage === "Advance") {
        milestonePatch.advance_received_at = now;
      } else if (payment.payment_stage === "Final Payment") {
        milestonePatch.full_payment_received_at = now;
      }

      setState((prev) => ({
        ...prev,
        payments: [newPay, ...prev.payments],
        leads:
          Object.keys(milestonePatch).length > 0
            ? prev.leads.map((l) =>
                l.id === payment.lead_id
                  ? { ...l, ...milestonePatch, updated_at: now }
                  : l
              )
            : prev.leads,
      }));

      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("lead_payments").insert({
            lead_id: payment.lead_id,
            payment_stage: payment.payment_stage,
            amount: payment.amount,
            payment_date: payment.payment_date,
            payment_mode: payment.payment_mode,
            receipt_name: payment.receipt_name,
            receipt_path: receiptPath,
            notes: payment.notes,
            created_by: user.id,
          });
          if (Object.keys(milestonePatch).length > 0) {
            await supabase
              .from("leads")
              .update(milestonePatch)
              .eq("id", payment.lead_id);
          }
        }
      }

      return newPay;
    },
    [isDemoMode]
  );

  const toggleDeliveryMilestone = useCallback(
    async (
      leadId: string,
      field:
        | "quote_uploaded_at"
        | "advance_received_at"
        | "project_completed_at"
        | "project_handover_at"
        | "full_payment_received_at"
    ) => {
      const target = state.leads.find((l) => l.id === leadId);
      if (!target) return;
      const nextVal = target[field] ? null : new Date().toISOString();
      await updateLead(leadId, { [field]: nextVal });
    },
    [state.leads, updateLead]
  );

  const updateDocumentStatus = useCallback(
    async (docId: string, status: LeadDocument["document_status"]) => {
      const sentAt = status === "Sent" ? new Date().toISOString() : null;
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId
            ? { ...d, document_status: status, sent_at: sentAt ?? d.sent_at }
            : d
        ),
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        await supabase
          .from("lead_documents")
          .update({
            document_status: status,
            ...(sentAt ? { sent_at: sentAt } : {}),
          })
          .eq("id", docId);
      }
    },
    [isDemoMode]
  );

  const addFollowUp = useCallback(
    async (
      fu: Omit<
        FollowUp,
        "id" | "created_at" | "completed_at" | "rescheduled_from_id"
      >
    ): Promise<FollowUp> => {
      const now = new Date().toISOString();
      const newFu: FollowUp = {
        ...fu,
        id: makeId("fu"),
        completed_at: null,
        rescheduled_from_id: null,
        created_at: now,
      };
      setState((prev) => ({
        ...prev,
        followUps: [newFu, ...prev.followUps],
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("follow_ups").insert({
            ...fu,
            created_by: user.id,
          });
        }
      }
      return newFu;
    },
    [isDemoMode]
  );

  const completeFollowUp = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        followUps: prev.followUps.map((f) =>
          f.id === id ? { ...f, status: "Completed", completed_at: now } : f
        ),
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        await supabase
          .from("follow_ups")
          .update({ status: "Completed", completed_at: now })
          .eq("id", id);
      }
    },
    [isDemoMode]
  );

  const rescheduleFollowUp = useCallback(
    async (
      id: string,
      newDate: string,
      newTime?: string | null,
      notes?: string | null
    ) => {
      const existing = state.followUps.find((f) => f.id === id);
      if (!existing) return;
      const now = new Date().toISOString();

      const replacement: FollowUp = {
        id: makeId("fu"),
        lead_id: existing.lead_id,
        title: existing.title,
        purpose: existing.purpose,
        due_date: newDate,
        due_time: newTime ?? existing.due_time,
        notes: notes ?? existing.notes,
        status: "Pending",
        completed_at: null,
        rescheduled_from_id: existing.id,
        created_at: now,
      };

      setState((prev) => ({
        ...prev,
        followUps: [
          replacement,
          ...prev.followUps.map((f) =>
            f.id === id ? { ...f, status: "Rescheduled" as const } : f
          ),
        ],
        leads: prev.leads.map((l) =>
          l.id === existing.lead_id
            ? { ...l, next_action_date: newDate, updated_at: now }
            : l
        ),
      }));

      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        await supabase
          .from("follow_ups")
          .update({ status: "Rescheduled" })
          .eq("id", id);
        if (user) {
          await supabase.from("follow_ups").insert({
            lead_id: replacement.lead_id,
            title: replacement.title,
            purpose: replacement.purpose,
            due_date: replacement.due_date,
            due_time: replacement.due_time,
            notes: replacement.notes,
            status: "Pending",
            rescheduled_from_id: id,
            created_by: user.id,
          });
        }
      }
    },
    [state.followUps, isDemoMode]
  );

  const updateFollowUpStatus = useCallback(
    async (id: string, status: FollowUpStatus) => {
      const completedAt =
        status === "Completed" ? new Date().toISOString() : null;
      setState((prev) => ({
        ...prev,
        followUps: prev.followUps.map((f) =>
          f.id === id
            ? { ...f, status, completed_at: completedAt ?? f.completed_at }
            : f
        ),
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        await supabase
          .from("follow_ups")
          .update({
            status,
            ...(completedAt ? { completed_at: completedAt } : {}),
          })
          .eq("id", id);
      }
    },
    [isDemoMode]
  );

  const addMeeting = useCallback(
    async (mtg: Omit<Meeting, "id" | "created_at">): Promise<Meeting> => {
      const now = new Date().toISOString();
      const newMtg: Meeting = {
        ...mtg,
        id: makeId("mtg"),
        created_at: now,
      };
      setState((prev) => ({
        ...prev,
        meetings: [newMtg, ...prev.meetings],
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("meetings").insert({
            ...mtg,
            created_by: user.id,
          });
        }
      }
      return newMtg;
    },
    [isDemoMode]
  );

  const updateMeeting = useCallback(
    async (id: string, patch: Partial<Meeting>) => {
      setState((prev) => ({
        ...prev,
        meetings: prev.meetings.map((m) =>
          m.id === id ? { ...m, ...patch } : m
        ),
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        await supabase.from("meetings").update(patch).eq("id", id);
      }
    },
    [isDemoMode]
  );

  const updateMeetingStatus = useCallback(
    async (id: string, status: MeetingStatus) => {
      await updateMeeting(id, { status });
    },
    [updateMeeting]
  );

  const updateSettings = useCallback(
    async (patch: Partial<CRMSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from("profiles")
            .update({
              daily_outreach_target: patch.dailyOutreachTarget,
              working_days: patch.workingDays,
              date_format: patch.dateFormat,
              timezone: patch.timezone,
              default_dashboard_range: patch.defaultDashboardRange,
            })
            .eq("id", user.id);
        }
      }
    },
    [isDemoMode]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
      if (!isDemoMode) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("profiles").update(patch).eq("id", user.id);
        }
      }
    },
    [isDemoMode]
  );

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState({
      leads: SEED_LEADS,
      contacts: SEED_CONTACTS,
      activities: SEED_ACTIVITIES,
      documents: SEED_DOCUMENTS,
      followUps: SEED_FOLLOW_UPS,
      meetings: SEED_MEETINGS,
      payments: SEED_PAYMENTS,
      statusHistory: SEED_STATUS_HISTORY,
      settings: DEFAULT_SETTINGS,
      profile: DEFAULT_PROFILE,
    });
  }, []);

  return (
    <CRMContext.Provider
      value={{
        isLoading,
        isDemoMode,
        leads: state.leads,
        contacts: state.contacts,
        activities: state.activities,
        documents: state.documents,
        followUps: state.followUps,
        meetings: state.meetings,
        payments: state.payments,
        statusHistory: state.statusHistory,
        settings: state.settings,
        profile: state.profile,
        addLead,
        updateLead,
        changeLeadStatus,
        archiveLead,
        addContact,
        setPrimaryContact,
        addActivity,
        addDocument,
        updateDocumentStatus,
        addPayment,
        toggleDeliveryMilestone,
        addFollowUp,
        completeFollowUp,
        rescheduleFollowUp,
        updateFollowUpStatus,
        addMeeting,
        updateMeeting,
        updateMeetingStatus,
        updateSettings,
        updateProfile,
        resetDemoData,
        findDuplicates,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) {
    throw new Error("useCRM must be used within a CRMProvider");
  }
  return ctx;
}
