"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import {
  ClientResponseBadge,
  LeadStageBadge,
  TaskStatusBadge,
} from "@/components/status-badge";
import { LeadDeliveryPanel } from "@/components/lead-delivery-panel";
import { useCRM } from "@/lib/crm-store";
import { formatDate, formatDateTime, todayISO } from "@/lib/utils";
import {
  CLIENT_RESPONSES,
  ClientResponse,
  INTERACTION_OUTCOMES,
  INTERACTION_TYPES,
  InteractionOutcome,
  InteractionType,
  LEAD_STAGES,
  LeadStage,
  MEETING_TYPES,
  MeetingType,
} from "@/types/crm";

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const leadId = params.id;

  const {
    leads,
    contacts,
    activities,
    documents,
    followUps,
    meetings,
    statusHistory,
    settings,
    updateLead,
    changeLeadStatus,
    archiveLead,
    addContact,
    setPrimaryContact,
    addActivity,
    addFollowUp,
    completeFollowUp,
    addMeeting,
  } = useCRM();

  const lead = leads.find((l) => l.id === leadId);

  const leadContacts = useMemo(
    () => contacts.filter((c) => c.lead_id === leadId),
    [contacts, leadId]
  );
  const leadActivities = useMemo(
    () =>
      activities
        .filter((a) => a.lead_id === leadId)
        .sort((a, b) => b.activity_date.localeCompare(a.activity_date)),
    [activities, leadId]
  );
  const leadDocs = useMemo(
    () =>
      documents
        .filter((d) => d.lead_id === leadId)
        .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at)),
    [documents, leadId]
  );
  const leadFollowUps = useMemo(
    () =>
      followUps
        .filter((f) => f.lead_id === leadId)
        .sort((a, b) => a.due_date.localeCompare(b.due_date)),
    [followUps, leadId]
  );
  const leadMeetings = useMemo(
    () =>
      meetings
        .filter((m) => m.lead_id === leadId)
        .sort((a, b) => a.meeting_date.localeCompare(b.meeting_date)),
    [meetings, leadId]
  );
  const leadHistory = useMemo(
    () =>
      statusHistory
        .filter((h) => h.lead_id === leadId)
        .sort((a, b) => b.changed_at.localeCompare(a.changed_at)),
    [statusHistory, leadId]
  );

  // Modals / Inline Forms
  const [activeTab, setActiveTab] = useState<
    "timeline" | "project" | "schedule"
  >("timeline");
  const [editOpen, setEditOpen] = useState(false);
  const [editCompany, setEditCompany] = useState("");
  const [editBrand, setEditBrand] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editSource, setEditSource] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const [addContactOpen, setAddContactOpen] = useState(false);
  const [cPhone, setCPhone] = useState("");
  const [cPerson, setCPerson] = useState("");
  const [cDesig, setCDesig] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cNotes, setCNotes] = useState("");

  const [logCallOpen, setLogCallOpen] = useState(false);
  const [actType, setActType] = useState<InteractionType>("Phone Call");
  const [actContactId, setActContactId] = useState("");
  const [actOutcome, setActOutcome] =
    useState<InteractionOutcome>("Interested");
  const [actNotes, setActNotes] = useState("");
  const [actWrong, setActWrong] = useState("");
  const [actExplain, setActExplain] = useState("");
  const [actLearned, setActLearned] = useState("");
  const [actImprove, setActImprove] = useState("");
  const [actNextAction, setActNextAction] = useState("");
  const [actNextDate, setActNextDate] = useState(todayISO());

  const [fuOpen, setFuOpen] = useState(false);
  const [fuTitle, setFuTitle] = useState("Follow-up Call");
  const [fuDate, setFuDate] = useState(todayISO());
  const [fuTime, setFuTime] = useState("11:00");
  const [fuNotes, setFuNotes] = useState("");

  const [mtgOpen, setMtgOpen] = useState(false);
  const [mtgTitle, setMtgTitle] = useState("");
  const [mtgDate, setMtgDate] = useState(todayISO());
  const [mtgTime, setMtgTime] = useState("15:00");
  const [mtgType, setMtgType] = useState<MeetingType>("Online");
  const [mtgLocLink, setMtgLocLink] = useState("");
  const [mtgAgenda, setMtgAgenda] = useState("");

  if (!lead) {
    return (
      <AppShell>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center">
          <p className="text-base font-semibold">Lead not found</p>
          <Link
            href="/leads"
            className="mt-3 inline-flex items-center gap-1 text-sm text-[#1749C8] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to All Leads
          </Link>
        </div>
        {/* Mobile Sticky Action Bar */}
        {(() => {
          const primaryPhone = (
            leadContacts.find((c) => c.is_primary) ?? leadContacts[0]
          )?.phone_number;
          return (
            <div className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md px-4 py-2.5 flex items-center gap-2">
              {primaryPhone && (
                <>
                  <a
                    href={`tel:${primaryPhone.replace(/\s+/g, "")}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 text-xs font-semibold text-[#1749C8]"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                  <a
                    href={`https://wa.me/${primaryPhone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 text-xs font-semibold text-emerald-600"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => setLogCallOpen(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1749C8] py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Log Call
              </button>
            </div>
          );
        })()}
      </AppShell>
    );
  }

  const openEditModal = () => {
    setEditCompany(lead.company_name);
    setEditBrand(lead.brand_name ?? "");
    setEditCategory(lead.business_category_name);
    setEditLocation(lead.location);
    setEditSource(lead.lead_source_name);
    setEditDesc(lead.description ?? "");
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateLead(lead.id, {
      company_name: editCompany.trim(),
      brand_name: editBrand.trim() || null,
      business_category_name: editCategory,
      location: editLocation.trim(),
      lead_source_name: editSource,
      description: editDesc.trim() || null,
    });
    toast.success("Lead details updated");
    setEditOpen(false);
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cPhone.trim()) return;
    await addContact(lead.id, {
      phone_number: cPhone.trim(),
      contact_person: cPerson.trim() || null,
      designation: cDesig.trim() || null,
      email: cEmail.trim() || null,
      is_primary: leadContacts.length === 0,
      notes: cNotes.trim() || null,
    });
    toast.success("Phone number added (existing numbers preserved)");
    setCPhone("");
    setCPerson("");
    setCDesig("");
    setCEmail("");
    setCNotes("");
    setAddContactOpen(false);
  };

  const handleLogInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenContact =
      leadContacts.find((c) => c.id === actContactId) ??
      leadContacts.find((c) => c.is_primary) ??
      leadContacts[0];

    await addActivity({
      lead_id: lead.id,
      activity_type: actType,
      contact_id: chosenContact?.id ?? null,
      contact_number_used: chosenContact?.phone_number ?? null,
      activity_date: new Date().toISOString(),
      outcome: actOutcome,
      discussion_notes: actNotes.trim() || null,
      what_went_wrong: actWrong.trim() || null,
      what_to_explain_better: actExplain.trim() || null,
      what_learned: actLearned.trim() || null,
      what_to_improve: actImprove.trim() || null,
      next_action: actNextAction || null,
      next_action_date: actNextDate || null,
    });

    toast.success("Interaction recorded in timeline");
    setActNotes("");
    setActWrong("");
    setActExplain("");
    setActLearned("");
    setActImprove("");
    setLogCallOpen(false);
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    await addFollowUp({
      lead_id: lead.id,
      title: fuTitle.trim() || "Follow-up",
      purpose: fuNotes.trim() || null,
      due_date: fuDate,
      due_time: fuTime || null,
      notes: fuNotes.trim() || null,
      status: "Pending",
    });
    await updateLead(lead.id, {
      next_action: fuTitle.trim() || lead.next_action,
      next_action_date: fuDate,
    });
    toast.success("Follow-up scheduled");
    setFuNotes("");
    setFuOpen(false);
  };

  const handleAddMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    await addMeeting({
      lead_id: lead.id,
      title: mtgTitle.trim() || `${lead.brand_name || lead.company_name} Meeting`,
      meeting_date: mtgDate,
      start_time: mtgTime,
      end_time: null,
      meeting_type: mtgType,
      meeting_location: mtgType === "In-person" ? mtgLocLink.trim() || null : null,
      meeting_link: mtgType === "Online" ? mtgLocLink.trim() || null : null,
      agenda: mtgAgenda.trim() || null,
      outcome: null,
      next_action: null,
      status: "Scheduled",
    });
    toast.success("Meeting scheduled");
    setMtgTitle("");
    setMtgLocLink("");
    setMtgAgenda("");
    setMtgOpen(false);
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm focus:border-[#1749C8] focus:outline-none";

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Breadcrumb + Header */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5">
            <Link
              href="/leads"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[#1749C8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to All Leads
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-lg bg-[#102B63] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                {lead.lead_number}
              </span>
              <h1 className="font-display text-2xl font-bold text-[#102B63] dark:text-white">
                {lead.company_name}
              </h1>
              {lead.brand_name && (
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                  Brand: {lead.brand_name}
                </span>
              )}
              <LeadStageBadge stage={lead.lead_status} />
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {lead.business_category_name} · {lead.location} · Source:{" "}
              {lead.lead_source_name} · Added {formatDate(lead.created_at)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={lead.lead_status}
              onChange={(e) => {
                changeLeadStatus(lead.id, e.target.value as LeadStage);
                toast.success(`Stage updated to ${e.target.value}`);
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold focus:border-[#1749C8] focus:outline-none"
            >
              {LEAD_STAGES.map((st) => (
                <option key={st} value={st}>
                  Stage: {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLogCallOpen(true)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#133da8] cursor-pointer"
            >
              <Phone className="h-3.5 w-3.5" /> Log Call / Interaction
            </button>

            <button
              type="button"
              onClick={() => setFuOpen(true)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Clock className="h-3.5 w-3.5" /> Follow-up
            </button>

            <button
              type="button"
              onClick={() => setMtgOpen(true)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" /> Meeting
            </button>

            <button
              type="button"
              onClick={openEditModal}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit
            </button>

            <button
              type="button"
              onClick={() => {
                archiveLead(lead.id, !lead.is_archived);
                toast.success(
                  lead.is_archived ? "Lead restored" : "Lead archived"
                );
              }}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5" />
              {lead.is_archived ? "Restore" : "Archive"}
            </button>
          </div>
        </div>

        {/* Two-column Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Contacts, Response, Next Action, Documents */}
          <div className="space-y-5">
            {/* Overview & Next Action */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Lead Summary & Next Action
              </h2>
              {lead.description && (
                <p className="text-sm text-[var(--text-secondary)]">
                  {lead.description}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div>
                  <span className="text-[var(--text-muted)] block">
                    First Contact
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatDate(lead.first_contacted_at)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--text-muted)] block">
                    Last Contact
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatDate(lead.last_contacted_at)}
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Next Action
                </label>
                <div className="flex gap-2">
                  <select
                    value={lead.next_action ?? ""}
                    onChange={(e) => {
                      updateLead(lead.id, {
                        next_action: e.target.value || null,
                      });
                      toast.success("Next action updated");
                    }}
                    className={inputClass}
                  >
                    <option value="">-- Select Next Action --</option>
                    {settings.nextActionOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Multiple Contacts */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Contacts ({leadContacts.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setAddContactOpen((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1749C8] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Phone
                </button>
              </div>

              {addContactOpen && (
                <form
                  onSubmit={handleAddContact}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 space-y-2"
                >
                  <input
                    required
                    type="tel"
                    placeholder="Phone number *"
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    className={inputClass}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Contact person"
                      value={cPerson}
                      onChange={(e) => setCPerson(e.target.value)}
                      className={inputClass}
                    />
                    <input
                      placeholder="Designation"
                      value={cDesig}
                      onChange={(e) => setCDesig(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    className={inputClass}
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddContactOpen(false)}
                      className="text-xs text-[var(--text-muted)] px-2 py-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1749C8] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Save Number
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2.5">
                {leadContacts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:${c.phone_number.replace(/\s+/g, "")}`}
                          className="text-sm font-semibold text-[#1749C8] hover:underline tabular-nums"
                        >
                          {c.phone_number}
                        </a>
                        {c.is_primary && (
                          <span className="rounded bg-[#1749C8]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#1749C8]">
                            Primary
                          </span>
                        )}
                      </div>
                      {(c.contact_person || c.designation) && (
                        <p className="text-xs text-[var(--text-secondary)]">
                          {c.contact_person ?? "Contact"}
                          {c.designation ? ` · ${c.designation}` : ""}
                        </p>
                      )}
                      {c.email && (
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {c.email}
                        </p>
                      )}
                    </div>
                    {!c.is_primary && (
                      <button
                        type="button"
                        onClick={() => {
                          setPrimaryContact(lead.id, c.id);
                          toast.success("Primary contact updated");
                        }}
                        className="text-[var(--text-muted)] hover:text-amber-500 p-1"
                        title="Set as primary"
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Client Response & Rejection */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Client Response
                </h2>
                <ClientResponseBadge response={lead.client_response} />
              </div>
              <select
                value={lead.client_response ?? ""}
                onChange={(e) => {
                  const val = (e.target.value || null) as ClientResponse | null;
                  updateLead(lead.id, {
                    client_response: val,
                    response_date: val ? new Date().toISOString() : null,
                  });
                  toast.success("Client response updated");
                }}
                className={inputClass}
              >
                <option value="">Not recorded</option>
                {CLIENT_RESPONSES.map((cr) => (
                  <option key={cr} value={cr}>
                    {cr}
                  </option>
                ))}
              </select>

              {(lead.client_response === "Rejected" ||
                lead.client_response === "Not Interested") && (
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Rejection Reason
                    </label>
                    <select
                      value={lead.rejection_reason ?? ""}
                      onChange={(e) =>
                        updateLead(lead.id, {
                          rejection_reason: e.target.value || null,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="">Select reason...</option>
                      {settings.rejectionReasons.map((rr) => (
                        <option key={rr} value={rr}>
                          {rr}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

              <div>
                <label className="block text-xs font-medium mb-1">
                  Client Feedback
                </label>
                <textarea
                  rows={2}
                  value={lead.client_feedback ?? ""}
                  onChange={(e) =>
                    updateLead(lead.id, { client_feedback: e.target.value })
                  }
                  placeholder="Record what the client said..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Right 2 Columns: 3 Clean Tabs */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
              {[
                {
                  key: "timeline" as const,
                  label: `Timeline & Comms (${leadActivities.length})`,
                },
                {
                  key: "project" as const,
                  label: `Project, Quotes & Payments (${leadDocs.length})`,
                },
                {
                  key: "schedule" as const,
                  label: `Follow-ups & Meetings (${leadFollowUps.length + leadMeetings.length
                    })`,
                },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`btn-press rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${activeTab === t.key
                    ? "bg-[#1749C8] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === "project" && <LeadDeliveryPanel lead={lead} />}

            {/* Communication Timeline */}
            {activeTab === "timeline" && (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-[#102B63] dark:text-white">
                      Communication Timeline
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Immutable interaction log — historical records are preserved.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLogCallOpen(true)}
                    className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Interaction
                  </button>
                </div>

                {leadActivities.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center text-xs text-[var(--text-muted)]">
                    No outreach activities logged yet. Click &ldquo;Add
                    Interaction&rdquo; after your first call or message.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {leadActivities.map((act) => (
                      <div
                        key={act.id}
                        className="relative pl-6 border-l-2 border-[#1749C8]/30 space-y-1.5"
                      >
                        <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-[#1749C8] ring-4 ring-[var(--bg-card)]" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#102B63] dark:text-white">
                              {act.activity_type}
                            </span>
                            <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium">
                              {act.outcome}
                            </span>
                            {act.contact_number_used && (
                              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                                {act.contact_number_used}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[var(--text-muted)] tabular-nums">
                            {formatDateTime(act.activity_date)}
                          </span>
                        </div>

                        {act.discussion_notes && (
                          <p className="text-sm leading-relaxed max-w-prose text-[var(--text-secondary)]">
                            {act.discussion_notes}
                          </p>
                        )}

                        {(act.what_went_wrong ||
                          act.what_to_explain_better ||
                          act.what_learned ||
                          act.what_to_improve) && (
                            <div className="mt-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] p-3 text-xs space-y-1">
                              <p className="font-semibold text-[#1749C8] dark:text-blue-400 flex items-center gap-1">
                                <MessageSquare className="h-3.5 w-3.5" />
                                Improvement Notes
                              </p>
                              {act.what_went_wrong && (
                                <p>
                                  <strong className="text-[var(--text-muted)]">
                                    Went wrong:
                                  </strong>{" "}
                                  {act.what_went_wrong}
                                </p>
                              )}
                              {act.what_to_explain_better && (
                                <p>
                                  <strong className="text-[var(--text-muted)]">
                                    Explain better:
                                  </strong>{" "}
                                  {act.what_to_explain_better}
                                </p>
                              )}
                              {act.what_learned && (
                                <p>
                                  <strong className="text-[var(--text-muted)]">
                                    Learned:
                                  </strong>{" "}
                                  {act.what_learned}
                                </p>
                              )}
                              {act.what_to_improve && (
                                <p>
                                  <strong className="text-[var(--text-muted)]">
                                    Improve next time:
                                  </strong>{" "}
                                  {act.what_to_improve}
                                </p>
                              )}
                            </div>
                          )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Follow-ups & Meetings for this lead */}
            {activeTab === "schedule" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Follow-ups ({leadFollowUps.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setFuOpen(true)}
                        className="text-xs font-semibold text-[#1749C8] hover:underline"
                      >
                        + Schedule
                      </button>
                    </div>
                    {leadFollowUps.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        No follow-ups scheduled.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {leadFollowUps.map((f) => (
                          <div
                            key={f.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold">{f.title}</span>
                              <TaskStatusBadge status={f.status} />
                            </div>
                            <p className="text-[var(--text-muted)] tabular-nums">
                              {formatDate(f.due_date)}
                              {f.due_time ? ` at ${f.due_time}` : ""}
                            </p>
                            {f.status === "Pending" && (
                              <button
                                type="button"
                                onClick={() => {
                                  completeFollowUp(f.id);
                                  toast.success("Follow-up completed");
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Mark
                                Completed
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Meetings ({leadMeetings.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setMtgOpen(true)}
                        className="text-xs font-semibold text-[#1749C8] hover:underline"
                      >
                        + Schedule
                      </button>
                    </div>
                    {leadMeetings.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        No meetings scheduled.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {leadMeetings.map((m) => (
                          <div
                            key={m.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold">{m.title}</span>
                              <TaskStatusBadge status={m.status} />
                            </div>
                            <p className="text-[var(--text-muted)] tabular-nums">
                              {formatDate(m.meeting_date)} · {m.start_time} (
                              {m.meeting_type})
                            </p>
                            {m.meeting_link && (
                              <a
                                href={m.meeting_link}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#1749C8] hover:underline block truncate"
                              >
                                {m.meeting_link}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Change History */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5" /> Status Change History
                  </h3>
                  {leadHistory.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      No stage transitions recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {leadHistory.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 last:border-0 last:pb-0"
                        >
                          <span>
                            {h.old_status ? `${h.old_status} → ` : "Created as "}
                            <strong>{h.new_status}</strong>
                          </span>
                          <span className="text-[var(--text-muted)] tabular-nums">
                            {formatDateTime(h.changed_at)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Log Call / Interaction Modal */}
      {logCallOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setLogCallOpen(false)}
          />
          <form
            onSubmit={handleLogInteraction}
            className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">
              LOG CALL / INTERACTION
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Type</label>
                <select
                  value={actType}
                  onChange={(e) =>
                    setActType(e.target.value as InteractionType)
                  }
                  className={inputClass}
                >
                  {INTERACTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Contact Number
                </label>
                <select
                  value={actContactId}
                  onChange={(e) => setActContactId(e.target.value)}
                  className={inputClass}
                >
                  {leadContacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.phone_number}
                      {c.contact_person ? ` (${c.contact_person})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Outcome
                </label>
                <select
                  value={actOutcome}
                  onChange={(e) =>
                    setActOutcome(e.target.value as InteractionOutcome)
                  }
                  className={inputClass}
                >
                  {INTERACTION_OUTCOMES.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Discussion Notes
              </label>
              <textarea
                rows={3}
                required
                value={actNotes}
                onChange={(e) => setActNotes(e.target.value)}
                placeholder="Summarize what happened during this call/message..."
                className={inputClass}
              />
            </div>

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1749C8]">
                Improvement Notes
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  placeholder="What went wrong?"
                  value={actWrong}
                  onChange={(e) => setActWrong(e.target.value)}
                  className={inputClass}
                />
                <input
                  placeholder="What could I explain better?"
                  value={actExplain}
                  onChange={(e) => setActExplain(e.target.value)}
                  className={inputClass}
                />
                <input
                  placeholder="What did I learn?"
                  value={actLearned}
                  onChange={(e) => setActLearned(e.target.value)}
                  className={inputClass}
                />
                <input
                  placeholder="What to improve next time?"
                  value={actImprove}
                  onChange={(e) => setActImprove(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Next Action
                </label>
                <select
                  value={actNextAction}
                  onChange={(e) => setActNextAction(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Keep current</option>
                  {settings.nextActionOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Next Action Date
                </label>
                <input
                  type="date"
                  value={actNextDate}
                  onChange={(e) => setActNextDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLogCallOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Interaction
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Lead Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setEditOpen(false)}
          />
          <form
            onSubmit={handleSaveEdit}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">EDIT LEAD</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Company Name
                </label>
                <input
                  required
                  value={editCompany}
                  onChange={(e) => setEditCompany(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Brand Name
                </label>
                <input
                  value={editBrand}
                  onChange={(e) => setEditBrand(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Business Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className={inputClass}
                >
                  {settings.businessCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Location
                </label>
                <input
                  required
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  Lead Source
                </label>
                <select
                  value={editSource}
                  onChange={(e) => setEditSource(e.target.value)}
                  className={inputClass}
                >
                  {settings.leadSources.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Follow-up Modal */}
      {fuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setFuOpen(false)}
          />
          <form
            onSubmit={handleAddFollowUp}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">
              SCHEDULE FOLLOW-UP
            </h3>
            <input
              required
              placeholder="Follow-up title"
              value={fuTitle}
              onChange={(e) => setFuTitle(e.target.value)}
              className={inputClass}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={fuDate}
                onChange={(e) => setFuDate(e.target.value)}
                className={inputClass}
              />
              <input
                type="time"
                value={fuTime}
                onChange={(e) => setFuTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <textarea
              rows={2}
              placeholder="Purpose / notes"
              value={fuNotes}
              onChange={(e) => setFuNotes(e.target.value)}
              className={inputClass}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFuOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Meeting Modal */}
      {mtgOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMtgOpen(false)}
          />
          <form
            onSubmit={handleAddMeeting}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">
              SCHEDULE MEETING
            </h3>
            <input
              placeholder="Meeting title"
              value={mtgTitle}
              onChange={(e) => setMtgTitle(e.target.value)}
              className={inputClass}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={mtgDate}
                onChange={(e) => setMtgDate(e.target.value)}
                className={inputClass}
              />
              <input
                type="time"
                required
                value={mtgTime}
                onChange={(e) => setMtgTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <select
              value={mtgType}
              onChange={(e) => setMtgType(e.target.value as MeetingType)}
              className={inputClass}
            >
              {MEETING_TYPES.map((mt) => (
                <option key={mt} value={mt}>
                  {mt}
                </option>
              ))}
            </select>
            <input
              placeholder={
                mtgType === "Online" ? "Meeting link" : "Location / address"
              }
              value={mtgLocLink}
              onChange={(e) => setMtgLocLink(e.target.value)}
              className={inputClass}
            />
            <textarea
              rows={2}
              placeholder="Agenda"
              value={mtgAgenda}
              onChange={(e) => setMtgAgenda(e.target.value)}
              className={inputClass}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMtgOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Schedule Meeting
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Mobile Sticky Action Bar */}
      {(() => {
        const primaryPhone = (
          leadContacts.find((c) => c.is_primary) ?? leadContacts[0]
        )?.phone_number;
        return (
          <div className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md px-4 py-2.5 flex items-center gap-2">
            {primaryPhone && (
              <>
                <a
                  href={`tel:${primaryPhone.replace(/\s+/g, "")}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 text-xs font-semibold text-[#1749C8]"
                >
                  <Phone className="h-3.5 w-3.5" /> Call
                </a>
                <a
                  href={`https://wa.me/${primaryPhone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 text-xs font-semibold text-emerald-600"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </>
            )}
            <button
              type="button"
              onClick={() => setLogCallOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1749C8] py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Log Call
            </button>
          </div>
        );
      })()}
    </AppShell>
  );
}
