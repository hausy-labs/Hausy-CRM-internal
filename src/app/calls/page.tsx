"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  MessageSquare,
  PhoneCall,
  Plus,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCRM } from "@/lib/crm-store";
import { formatDateTime, todayISO } from "@/lib/utils";
import {
  INTERACTION_OUTCOMES,
  INTERACTION_TYPES,
  InteractionOutcome,
  InteractionType,
} from "@/types/crm";

export default function CallHistoryPage() {
  const { leads, contacts, activities, settings, addActivity } = useCRM();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("");
  const [logOpen, setLogOpen] = useState(false);

  const activeLeads = useMemo(
    () => leads.filter((l) => !l.is_archived),
    [leads]
  );

  const [selectedLeadId, setSelectedLeadId] = useState(
    activeLeads[0]?.id ?? ""
  );
  const [actType, setActType] = useState<InteractionType>("Phone Call");
  const [actOutcome, setActOutcome] =
    useState<InteractionOutcome>("Interested");
  const [actNotes, setActNotes] = useState("");
  const [actWrong, setActWrong] = useState("");
  const [actExplain, setActExplain] = useState("");
  const [actLearned, setActLearned] = useState("");
  const [actImprove, setActImprove] = useState("");
  const [actNextAction, setActNextAction] = useState("");
  const [actNextDate, setActNextDate] = useState(todayISO());

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities
      .filter((a) => {
        if (typeFilter && a.activity_type !== typeFilter) return false;
        if (outcomeFilter && a.outcome !== outcomeFilter) return false;
        if (q) {
          const lead = leads.find((l) => l.id === a.lead_id);
          const matchLead =
            lead?.company_name.toLowerCase().includes(q) ||
            (lead?.brand_name && lead.brand_name.toLowerCase().includes(q));
          const matchNotes =
            a.discussion_notes?.toLowerCase().includes(q) ||
            a.what_to_improve?.toLowerCase().includes(q);
          if (!matchLead && !matchNotes) return false;
        }
        return true;
      })
      .sort((a, b) => b.activity_date.localeCompare(a.activity_date));
  }, [activities, leads, search, typeFilter, outcomeFilter]);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedLeadId || activeLeads[0]?.id;
    if (!targetId) {
      toast.error("Create a lead first before logging an interaction");
      return;
    }
    const leadContacts = contacts.filter((c) => c.lead_id === targetId);
    const primary =
      leadContacts.find((c) => c.is_primary) ?? leadContacts[0];

    await addActivity({
      lead_id: targetId,
      activity_type: actType,
      contact_id: primary?.id ?? null,
      contact_number_used: primary?.phone_number ?? null,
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

    toast.success("Interaction logged");
    setActNotes("");
    setActWrong("");
    setActExplain("");
    setActLearned("");
    setActImprove("");
    setLogOpen(false);
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm focus:border-[#1749C8] focus:outline-none";

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#102B63] dark:text-white">
              CALL HISTORY & COMMS
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Every outreach attempt, conversation, and self-improvement note.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!selectedLeadId && activeLeads[0]) {
                setSelectedLeadId(activeLeads[0].id);
              }
              setLogOpen(true);
            }}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#133da8] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Record Call / Interaction
          </button>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, notes, learnings..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 pl-9 pr-3 text-sm focus:border-[#1749C8] focus:outline-none"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All Interaction Types</option>
            {INTERACTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All Outcomes</option>
            {INTERACTION_OUTCOMES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        {/* Activity List */}
        {filteredActivities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] p-12 text-center">
            <PhoneCall className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-2 text-sm font-semibold">
              No communication records found
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Record a call or WhatsApp outreach to start tracking history.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActivities.map((act) => {
              const lead = leads.find((l) => l.id === act.lead_id);
              return (
                <div
                  key={act.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/leads/${act.lead_id}`}
                        className="text-sm font-bold text-[#102B63] dark:text-white hover:text-[#1749C8] hover:underline"
                      >
                        {lead?.company_name ?? "Unknown Lead"}
                        {lead?.brand_name ? ` (${lead.brand_name})` : ""}
                      </Link>
                      <span className="rounded-md bg-[#1749C8]/10 px-2 py-0.5 text-xs font-semibold text-[#1749C8] dark:bg-blue-500/20 dark:text-blue-300">
                        {act.activity_type}
                      </span>
                      <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium">
                        {act.outcome}
                      </span>
                      {act.contact_number_used && (
                        <a
                          href={`tel:${act.contact_number_used.replace(/\s+/g, "")}`}
                          className="text-xs text-[var(--text-muted)] hover:text-[#1749C8] tabular-nums"
                        >
                          {act.contact_number_used}
                        </a>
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
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {act.what_went_wrong && (
                        <div>
                          <span className="font-semibold text-[var(--text-muted)]">
                            Went wrong:{" "}
                          </span>
                          {act.what_went_wrong}
                        </div>
                      )}
                      {act.what_to_explain_better && (
                        <div>
                          <span className="font-semibold text-[var(--text-muted)]">
                            Explain better:{" "}
                          </span>
                          {act.what_to_explain_better}
                        </div>
                      )}
                      {act.what_learned && (
                        <div>
                          <span className="font-semibold text-[var(--text-muted)]">
                            Learned:{" "}
                          </span>
                          {act.what_learned}
                        </div>
                      )}
                      {act.what_to_improve && (
                        <div className="flex items-start gap-1">
                          <MessageSquare className="h-3.5 w-3.5 text-[#1749C8] shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-[var(--text-muted)]">
                              Improve:{" "}
                            </strong>
                            {act.what_to_improve}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {act.next_action && (
                    <div className="text-xs text-[var(--text-muted)]">
                      Next Action: <strong>{act.next_action}</strong>
                      {act.next_action_date ? ` (${act.next_action_date})` : ""}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Log Interaction Modal */}
      {logOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setLogOpen(false)}
          />
          <form
            onSubmit={handleLog}
            className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">
              RECORD CALL / INTERACTION
            </h3>
            <div>
              <label className="block text-xs font-medium mb-1">Lead</label>
              <select
                required
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className={inputClass}
              >
                {activeLeads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lead_number} — {l.company_name}
                    {l.brand_name ? ` (${l.brand_name})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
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
                placeholder="What happened in this conversation?"
                className={inputClass}
              />
            </div>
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
            <div className="grid grid-cols-2 gap-3">
              <select
                value={actNextAction}
                onChange={(e) => setActNextAction(e.target.value)}
                className={inputClass}
              >
                <option value="">Next Action (optional)</option>
                {settings.nextActionOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={actNextDate}
                onChange={(e) => setActNextDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLogOpen(false)}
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
    </AppShell>
  );
}
