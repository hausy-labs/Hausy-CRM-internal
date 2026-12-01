"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Plus, Trash2, X } from "lucide-react";
import { useCRM } from "@/lib/crm-store";
import {
  CLIENT_RESPONSES,
  ClientResponse,
  DOCUMENT_STATUSES,
  DOCUMENT_TYPES,
  DocumentStatus,
  DocumentType,
  LEAD_STAGES,
  LeadStage,
  MEETING_TYPES,
  MeetingType,
} from "@/types/crm";
import { todayISO } from "@/lib/utils";

interface AdditionalContactRow {
  phone_number: string;
  contact_person: string;
  designation: string;
  email: string;
  notes: string;
}

type ModalTab = "basic" | "outreach" | "docs";

export function AddLeadModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (leadId: string) => void;
}) {
  const { settings, addLead, findDuplicates } = useCRM();

  const [tab, setTab] = useState<ModalTab>("basic");

  // Tab 1: Basic & Contact Information
  const [companyName, setCompanyName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [businessCategory, setBusinessCategory] = useState(
    settings.businessCategories[0] ?? "Other"
  );
  const [location, setLocation] = useState("");
  const [leadSource, setLeadSource] = useState(
    settings.leadSources[0] ?? "Other"
  );
  const [leadStatus, setLeadStatus] = useState<LeadStage>("New Lead");
  const [description, setDescription] = useState("");

  const [primaryPhone, setPrimaryPhone] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [designation, setDesignation] = useState("");
  const [email, setEmail] = useState("");
  const [extraContacts, setExtraContacts] = useState<AdditionalContactRow[]>(
    []
  );
  const [nextAction, setNextAction] = useState<string>(
    settings.nextActionOptions[0] ?? "Make Initial Call"
  );

  // Tab 2: First Call, Client Response & Improvement Notes
  const [initialContacted, setInitialContacted] = useState<
    "Not Contacted" | "Contacted"
  >("Not Contacted");
  const [firstCallDate, setFirstCallDate] = useState(todayISO());
  const [initialCallNotes, setInitialCallNotes] = useState("");
  const [clientResponse, setClientResponse] = useState<ClientResponse | "">("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [clientFeedback, setClientFeedback] = useState("");
  const [whatWentWrong, setWhatWentWrong] = useState("");
  const [whatToExplainBetter, setWhatToExplainBetter] = useState("");
  const [whatLearned, setWhatLearned] = useState("");
  const [whatToImprove, setWhatToImprove] = useState("");

  // Tab 3: Documents, Follow-up & Meeting
  const [addDoc, setAddDoc] = useState(false);
  const [docName, setDocName] = useState("");
  const [docType, setDocType] = useState<DocumentType>("Proposal");
  const [docStatus, setDocStatus] = useState<DocumentStatus>("Pending");
  const [docNotes, setDocNotes] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);

  const [followUpRequired, setFollowUpRequired] = useState(false);
  const [followUpDate, setFollowUpDate] = useState(todayISO());
  const [followUpTime, setFollowUpTime] = useState("");
  const [followUpNotes, setFollowUpNotes] = useState("");

  const [meetingRequired, setMeetingRequired] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState(todayISO());
  const [meetingTime, setMeetingTime] = useState("11:00");
  const [meetingType, setMeetingType] = useState<MeetingType>("Online");
  const [meetingLocationOrLink, setMeetingLocationOrLink] = useState("");
  const [meetingNotes, setMeetingNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const duplicates = useMemo(() => {
    if (!open) return [];
    const phones = [primaryPhone, ...extraContacts.map((c) => c.phone_number)];
    return findDuplicates(companyName, brandName, phones);
  }, [open, companyName, brandName, primaryPhone, extraContacts, findDuplicates]);

  if (!open) return null;

  const resetForm = () => {
    setTab("basic");
    setCompanyName("");
    setBrandName("");
    setLocation("");
    setDescription("");
    setPrimaryPhone("");
    setContactPerson("");
    setDesignation("");
    setEmail("");
    setExtraContacts([]);
    setInitialContacted("Not Contacted");
    setInitialCallNotes("");
    setAddDoc(false);
    setDocName("");
    setDocNotes("");
    setDocFile(null);
    setClientResponse("");
    setRejectionReason("");
    setClientFeedback("");
    setWhatWentWrong("");
    setWhatToExplainBetter("");
    setWhatLearned("");
    setWhatToImprove("");
    setFollowUpRequired(false);
    setMeetingRequired(false);
    setMeetingTitle("");
    setMeetingLocationOrLink("");
    setMeetingNotes("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !location.trim() || !primaryPhone.trim()) {
      setTab("basic");
      toast.error("Company name, location, and primary phone are required.");
      return;
    }

    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const firstContactIso =
        initialContacted === "Contacted"
          ? new Date(`${firstCallDate}T10:00:00`).toISOString()
          : null;

      const resolvedStatus: LeadStage =
        initialContacted === "Contacted" && leadStatus === "New Lead"
          ? "Contacted"
          : leadStatus;

      const resolvedDocName = docName.trim() || docFile?.name || "";

      const created = await addLead({
        lead: {
          company_name: companyName.trim(),
          brand_name: brandName.trim() || null,
          business_category_name: businessCategory,
          location: location.trim(),
          lead_source_name: leadSource,
          description: description.trim() || null,
          lead_status: resolvedStatus,
          client_response: clientResponse || null,
          rejection_reason:
            clientResponse === "Rejected" || clientResponse === "Not Interested"
              ? rejectionReason || null
              : null,
          client_feedback: clientFeedback.trim() || null,
          response_date: clientResponse ? nowIso : null,
          next_action: nextAction || null,
          next_action_date: followUpRequired ? followUpDate : null,
          first_contacted_at: firstContactIso,
          last_contacted_at: firstContactIso,
        },
        contacts: [
          {
            phone_number: primaryPhone.trim(),
            contact_person: contactPerson.trim() || null,
            designation: designation.trim() || null,
            email: email.trim() || null,
            is_primary: true,
            notes: null,
          },
          ...extraContacts
            .filter((c) => c.phone_number.trim())
            .map((c) => ({
              phone_number: c.phone_number.trim(),
              contact_person: c.contact_person.trim() || null,
              designation: c.designation.trim() || null,
              email: c.email.trim() || null,
              is_primary: false,
              notes: c.notes.trim() || null,
            })),
        ],
        initialActivity:
          initialContacted === "Contacted"
            ? {
                activity_type: "Phone Call",
                contact_id: null,
                contact_number_used: primaryPhone.trim(),
                activity_date: firstContactIso ?? nowIso,
                outcome:
                  clientResponse === "Interested"
                    ? "Interested"
                    : clientResponse === "Rejected"
                    ? "Rejected"
                    : clientResponse === "Awaiting Decision"
                    ? "Awaiting Decision"
                    : "Completed",
                discussion_notes: initialCallNotes.trim() || null,
                what_went_wrong: whatWentWrong.trim() || null,
                what_to_explain_better: whatToExplainBetter.trim() || null,
                what_learned: whatLearned.trim() || null,
                what_to_improve: whatToImprove.trim() || null,
                next_action: nextAction || null,
                next_action_date: followUpRequired ? followUpDate : null,
              }
            : null,
        initialDocument:
          addDoc && resolvedDocName
            ? {
                document_name: resolvedDocName,
                document_type: docType,
                file_path: null,
                file_size: docFile?.size ?? null,
                mime_type: docFile?.type ?? null,
                document_status: docStatus,
                sent_at: docStatus === "Sent" ? nowIso : null,
                notes: docNotes.trim() || null,
              }
            : null,
        initialFollowUp: followUpRequired
          ? {
              title: nextAction || "Follow-up",
              purpose: followUpNotes.trim() || null,
              due_date: followUpDate,
              due_time: followUpTime || null,
              notes: followUpNotes.trim() || null,
              status: "Pending",
            }
          : null,
        initialMeeting: meetingRequired
          ? {
              title:
                meetingTitle.trim() ||
                `${brandName || companyName} Discovery Meeting`,
              meeting_date: meetingDate,
              start_time: meetingTime || "11:00",
              end_time: null,
              meeting_type: meetingType,
              meeting_location:
                meetingType === "In-person"
                  ? meetingLocationOrLink.trim() || null
                  : null,
              meeting_link:
                meetingType === "Online"
                  ? meetingLocationOrLink.trim() || null
                  : null,
              agenda: meetingNotes.trim() || null,
              outcome: null,
              next_action: nextAction || null,
              status: "Scheduled",
            }
          : null,
      });

      toast.success(`Lead ${created.lead_number} (${created.company_name}) added`);
      resetForm();
      onClose();
      onCreated?.(created.id);
    } catch {
      toast.error("Failed to create lead");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#1749C8] focus:outline-none";
  const selectClass = `${inputClass} pr-8`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl overflow-hidden"
      >
        {/* Sticky Header + Tabs */}
        <div className="border-b border-[var(--border-subtle)] px-6 pt-4 pb-3 space-y-3 bg-[var(--bg-card)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102B63] dark:text-white">
                ADD NEW LEAD
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Lead ID and Date Added are generated automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["basic", "1. Basic & Contact"],
                ["outreach", "2. First Call & Notes"],
                ["docs", "3. Docs & Schedule"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === key
                    ? "bg-[#1749C8] text-white"
                    : "bg-[var(--bg-app)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {duplicates.length > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-semibold">Possible duplicate lead detected</p>
                <p className="mt-0.5">
                  Matches:{" "}
                  {duplicates
                    .map((d) => `${d.lead_number} (${d.company_name})`)
                    .join(", ")}
                  . You can still save if this is a distinct record.
                </p>
              </div>
            </div>
          )}

          {tab === "basic" && (
            <>
              {/* Basic Information */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1749C8] dark:text-blue-400">
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Company Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. ABC Enterprises"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Brand / Trading Name
                    </label>
                    <input
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="e.g. Woodberry"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Business Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={businessCategory}
                      onChange={(e) => setBusinessCategory(e.target.value)}
                      className={selectClass}
                    >
                      {settings.businessCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Location <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Kochi, Kerala"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Lead Source <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={leadSource}
                      onChange={(e) => setLeadSource(e.target.value)}
                      className={selectClass}
                    >
                      {settings.leadSources.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Initial Lead Stage
                    </label>
                    <select
                      value={leadStatus}
                      onChange={(e) =>
                        setLeadStatus(e.target.value as LeadStage)
                      }
                      className={selectClass}
                    >
                      {LEAD_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Additional Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief context about the business or requirement..."
                    className={inputClass}
                  />
                </div>
              </section>

              {/* Contact Information */}
              <section className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1749C8] dark:text-blue-400">
                    Contact Information
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setExtraContacts((prev) => [
                        ...prev,
                        {
                          phone_number: "",
                          contact_person: "",
                          designation: "",
                          email: "",
                          notes: "",
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1749C8] hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Another Phone
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Primary Phone <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      type="tel"
                      value={primaryPhone}
                      onChange={(e) => setPrimaryPhone(e.target.value)}
                      placeholder="+91 98470 00000"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Contact Person
                    </label>
                    <input
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="e.g. Rahul Menon"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Designation
                    </label>
                    <input
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Managing Partner"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className={inputClass}
                    />
                  </div>
                </div>

                {extraContacts.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
                      <span>Additional Contact #{idx + 2}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setExtraContacts((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-red-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="tel"
                        placeholder="Phone Number"
                        value={row.phone_number}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExtraContacts((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, phone_number: val } : r
                            )
                          );
                        }}
                        className={inputClass}
                      />
                      <input
                        placeholder="Contact Person"
                        value={row.contact_person}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExtraContacts((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, contact_person: val } : r
                            )
                          );
                        }}
                        className={inputClass}
                      />
                      <input
                        placeholder="Designation / Notes"
                        value={row.designation}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExtraContacts((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, designation: val } : r
                            )
                          );
                        }}
                        className={inputClass}
                      />
                    </div>
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-medium mb-1">
                    Next Action
                  </label>
                  <select
                    value={nextAction}
                    onChange={(e) => setNextAction(e.target.value)}
                    className={selectClass}
                  >
                    {settings.nextActionOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </section>
            </>
          )}

          {tab === "outreach" && (
            <div className="space-y-5">
              {/* 2-Button Toggle for Initial Contact Status */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1749C8] dark:text-blue-400">
                  Initial Outreach
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-1">
                    {(["Not Contacted", "Contacted"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setInitialContacted(opt)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                          initialContacted === opt
                            ? "bg-[#1749C8] text-white"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {initialContacted === "Contacted" && (
                    <input
                      type="date"
                      value={firstCallDate}
                      onChange={(e) => setFirstCallDate(e.target.value)}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-sm"
                    />
                  )}
                </div>

                {initialContacted === "Contacted" && (
                  <textarea
                    rows={3}
                    value={initialCallNotes}
                    onChange={(e) => setInitialCallNotes(e.target.value)}
                    placeholder="What was discussed during the first outreach?"
                    className={inputClass}
                  />
                )}
              </section>

              {/* Client Response */}
              <section className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1749C8] dark:text-blue-400">
                  Client Response
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={clientResponse}
                    onChange={(e) =>
                      setClientResponse(e.target.value as ClientResponse | "")
                    }
                    className={selectClass}
                  >
                    <option value="">Select client response...</option>
                    {CLIENT_RESPONSES.map((cr) => (
                      <option key={cr} value={cr}>
                        {cr}
                      </option>
                    ))}
                  </select>
                  {(clientResponse === "Rejected" ||
                    clientResponse === "Not Interested") && (
                    <select
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className={selectClass}
                    >
                      <option value="">Select rejection reason...</option>
                      {settings.rejectionReasons.map((rr) => (
                        <option key={rr} value={rr}>
                          {rr}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <input
                  value={clientFeedback}
                  onChange={(e) => setClientFeedback(e.target.value)}
                  placeholder="Specific feedback from the client..."
                  className={inputClass}
                />
              </section>

              {/* Improvement Notes */}
              <section className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1749C8] dark:text-blue-400">
                  Improvement Notes (Saved to Interaction History)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    placeholder="What went wrong?"
                    value={whatWentWrong}
                    onChange={(e) => setWhatWentWrong(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    placeholder="What could I have explained better?"
                    value={whatToExplainBetter}
                    onChange={(e) => setWhatToExplainBetter(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    placeholder="What did I learn from this call?"
                    value={whatLearned}
                    onChange={(e) => setWhatLearned(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    placeholder="What should I improve next time?"
                    value={whatToImprove}
                    onChange={(e) => setWhatToImprove(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </section>
            </div>
          )}

          {tab === "docs" && (
            <div className="space-y-5">
              {/* Document Tracking */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1749C8] dark:text-blue-400">
                    Initial Document / Quote
                  </h3>
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addDoc}
                      onChange={(e) => setAddDoc(e.target.checked)}
                      className="rounded accent-[#1749C8]"
                    />
                    Attach document
                  </label>
                </div>
                {addDoc && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        placeholder="Document Name"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        className={inputClass}
                      />
                      <select
                        value={docType}
                        onChange={(e) =>
                          setDocType(e.target.value as DocumentType)
                        }
                        className={selectClass}
                      >
                        {DOCUMENT_TYPES.map((dt) => (
                          <option key={dt} value={dt}>
                            {dt}
                          </option>
                        ))}
                      </select>
                      <select
                        value={docStatus}
                        onChange={(e) =>
                          setDocStatus(e.target.value as DocumentStatus)
                        }
                        className={selectClass}
                      >
                        {DOCUMENT_STATUSES.map((ds) => (
                          <option key={ds} value={ds}>
                            {ds}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="file"
                        onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                        className="text-xs text-[var(--text-muted)]"
                      />
                      <input
                        placeholder="Document notes (optional)"
                        value={docNotes}
                        onChange={(e) => setDocNotes(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* Follow-up & Meeting */}
              <section className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1749C8] dark:text-blue-400">
                  Follow-up & Meeting
                </h3>
                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={followUpRequired}
                      onChange={(e) => setFollowUpRequired(e.target.checked)}
                      className="rounded accent-[#1749C8]"
                    />
                    Schedule Follow-up
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={meetingRequired}
                      onChange={(e) => setMeetingRequired(e.target.checked)}
                      className="rounded accent-[#1749C8]"
                    />
                    Schedule Meeting
                  </label>
                </div>

                {followUpRequired && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className={inputClass}
                    />
                    <input
                      type="time"
                      value={followUpTime}
                      onChange={(e) => setFollowUpTime(e.target.value)}
                      className={inputClass}
                    />
                    <input
                      placeholder="Follow-up notes"
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}

                {meetingRequired && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      placeholder="Meeting title"
                      value={meetingTitle}
                      onChange={(e) => setMeetingTitle(e.target.value)}
                      className={inputClass}
                    />
                    <select
                      value={meetingType}
                      onChange={(e) =>
                        setMeetingType(e.target.value as MeetingType)
                      }
                      className={selectClass}
                    >
                      {MEETING_TYPES.map((mt) => (
                        <option key={mt} value={mt}>
                          {mt}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={meetingDate}
                      onChange={(e) => setMeetingDate(e.target.value)}
                      className={inputClass}
                    />
                    <input
                      type="time"
                      value={meetingTime}
                      onChange={(e) => setMeetingTime(e.target.value)}
                      className={inputClass}
                    />
                    <input
                      placeholder="Meeting link or physical location"
                      value={meetingLocationOrLink}
                      onChange={(e) => setMeetingLocationOrLink(e.target.value)}
                      className={inputClass}
                    />
                    <input
                      placeholder="Agenda / notes"
                      value={meetingNotes}
                      onChange={(e) => setMeetingNotes(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* Sticky Footer Always Visible */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-3.5">
          <span className="text-[11px] text-[var(--text-muted)]">
            {tab === "basic"
              ? "Tip: You can save right here, or add call & docs in Tabs 2–3."
              : "Required fields are on Tab 1."}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-press rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-press rounded-xl bg-[#1749C8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#133da8] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Saving..." : "Save Lead"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
