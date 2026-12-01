"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Phone,
  Plus,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TaskStatusBadge } from "@/components/status-badge";
import { useCRM } from "@/lib/crm-store";
import { formatDate, isOverdue, isToday, todayISO } from "@/lib/utils";
import {
  MEETING_STATUSES,
  MEETING_TYPES,
  MeetingStatus,
  MeetingType,
} from "@/types/crm";

type TabType = "today" | "upcoming" | "overdue" | "completed" | "all" | "meetings";

function FollowUpsContent() {
  const searchParams = useSearchParams();
  const {
    leads,
    contacts,
    followUps,
    meetings,
    addFollowUp,
    completeFollowUp,
    rescheduleFollowUp,
    addMeeting,
    updateMeetingStatus,
  } = useCRM();

  const initialTab = searchParams.get("tab") as TabType | null;
  const [tab, setTab] = useState<TabType>(
    initialTab &&
      ["today", "upcoming", "overdue", "completed", "all", "meetings"].includes(
        initialTab
      )
      ? initialTab
      : "today"
  );
  const [rescheduleTarget, setRescheduleTarget] = useState<string | null>(null);
  const [resDate, setResDate] = useState(todayISO());
  const [resTime, setResTime] = useState("11:00");
  const [resNotes, setResNotes] = useState("");

  const activeLeads = useMemo(
    () => leads.filter((l) => !l.is_archived),
    [leads]
  );

  const [newFuOpen, setNewFuOpen] = useState(false);
  const [fuLeadId, setFuLeadId] = useState(activeLeads[0]?.id ?? "");
  const [fuTitle, setFuTitle] = useState("Follow-up Call");
  const [fuDate, setFuDate] = useState(todayISO());
  const [fuTime, setFuTime] = useState("11:00");
  const [fuNotes, setFuNotes] = useState("");

  const [newMtgOpen, setNewMtgOpen] = useState(false);
  const [mtgLeadId, setMtgLeadId] = useState(activeLeads[0]?.id ?? "");
  const [mtgTitle, setMtgTitle] = useState("");
  const [mtgDate, setMtgDate] = useState(todayISO());
  const [mtgTime, setMtgTime] = useState("15:00");
  const [mtgType, setMtgType] = useState<MeetingType>("Online");
  const [mtgLocLink, setMtgLocLink] = useState("");
  const [mtgAgenda, setMtgAgenda] = useState("");



  const counts = useMemo(() => {
    const todayCount = followUps.filter(
      (f) => f.status === "Pending" && isToday(f.due_date)
    ).length;
    const overdueCount = followUps.filter(
      (f) => f.status === "Pending" && isOverdue(f.due_date)
    ).length;
    const upcomingCount = followUps.filter(
      (f) =>
        f.status === "Pending" &&
        !isToday(f.due_date) &&
        !isOverdue(f.due_date)
    ).length;
    const completedCount = followUps.filter(
      (f) => f.status === "Completed"
    ).length;
    const meetingsCount = meetings.filter(
      (m) => m.status === "Scheduled"
    ).length;
    return {
      todayCount,
      overdueCount,
      upcomingCount,
      completedCount,
      meetingsCount,
    };
  }, [followUps, meetings]);

  const filteredFollowUps = useMemo(() => {
    return followUps
      .filter((f) => {
        if (tab === "today")
          return f.status === "Pending" && isToday(f.due_date);
        if (tab === "overdue")
          return f.status === "Pending" && isOverdue(f.due_date);
        if (tab === "upcoming")
          return (
            f.status === "Pending" &&
            !isToday(f.due_date) &&
            !isOverdue(f.due_date)
          );
        if (tab === "completed") return f.status === "Completed";
        return true;
      })
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [followUps, tab]);

  const sortedMeetings = useMemo(
    () =>
      [...meetings].sort((a, b) =>
        a.meeting_date.localeCompare(b.meeting_date)
      ),
    [meetings]
  );

  const getLeadPhone = (leadId: string) => {
    const list = contacts.filter((c) => c.lead_id === leadId);
    return (list.find((c) => c.is_primary) ?? list[0])?.phone_number ?? null;
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    await rescheduleFollowUp(rescheduleTarget, resDate, resTime, resNotes);
    toast.success("Follow-up rescheduled (original record preserved)");
    setRescheduleTarget(null);
    setResNotes("");
  };

  const handleCreateFu = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = fuLeadId || activeLeads[0]?.id;
    if (!targetId) return;
    await addFollowUp({
      lead_id: targetId,
      title: fuTitle.trim() || "Follow-up",
      purpose: fuNotes.trim() || null,
      due_date: fuDate,
      due_time: fuTime || null,
      notes: fuNotes.trim() || null,
      status: "Pending",
    });
    toast.success("Follow-up scheduled");
    setFuNotes("");
    setNewFuOpen(false);
  };

  const handleCreateMtg = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = mtgLeadId || activeLeads[0]?.id;
    if (!targetId) return;
    const lead = leads.find((l) => l.id === targetId);
    await addMeeting({
      lead_id: targetId,
      title: mtgTitle.trim() || `${lead?.brand_name || lead?.company_name} Meeting`,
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
    setNewMtgOpen(false);
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm focus:border-[#1749C8] focus:outline-none";

  const tabs: Array<{ key: TabType; label: string; count?: number }> = [
    { key: "today", label: "Today", count: counts.todayCount },
    { key: "overdue", label: "Overdue", count: counts.overdueCount },
    { key: "upcoming", label: "Upcoming", count: counts.upcomingCount },
    { key: "completed", label: "Completed", count: counts.completedCount },
    { key: "all", label: "All Follow-ups" },
    { key: "meetings", label: "Meetings", count: counts.meetingsCount },
  ];

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#102B63] dark:text-white">
              FOLLOW-UPS & MEETINGS
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Stay on top of every scheduled callback and client meeting.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!fuLeadId && activeLeads[0]) setFuLeadId(activeLeads[0].id);
                setNewFuOpen(true);
              }}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#1749C8]" />
              Add Follow-up
            </button>
            <button
              type="button"
              onClick={() => {
                if (!mtgLeadId && activeLeads[0])
                  setMtgLeadId(activeLeads[0].id);
                setNewMtgOpen(true);
              }}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#133da8] cursor-pointer"
            >
              <Calendar className="h-4 w-4" />
              Schedule Meeting
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                tab === t.key
                  ? "bg-[#1749C8] text-white"
                  : "bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              }`}
            >
              <span>{t.label}</span>
              {typeof t.count === "number" && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    tab === t.key
                      ? "bg-white/20 text-white"
                      : t.key === "overdue" && t.count > 0
                      ? "bg-red-500/15 text-red-600"
                      : "bg-[var(--bg-muted)] text-[var(--text-muted)]"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === "meetings" ? (
          sortedMeetings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] p-12 text-center text-xs text-[var(--text-muted)]">
              No meetings scheduled yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedMeetings.map((m) => {
                const lead = leads.find((l) => l.id === m.lead_id);
                return (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">{m.title}</p>
                        <Link
                          href={`/leads/${m.lead_id}`}
                          className="text-xs font-medium text-[#1749C8] hover:underline"
                        >
                          {lead?.company_name ?? "Lead"}
                          {lead?.brand_name ? ` · ${lead.brand_name}` : ""}
                        </Link>
                      </div>
                      <TaskStatusBadge status={m.status} />
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] space-y-1">
                      <p className="tabular-nums">
                        <Clock className="inline h-3.5 w-3.5 mr-1 text-[var(--text-muted)]" />
                        {formatDate(m.meeting_date)} at {m.start_time} ·{" "}
                        {m.meeting_type}
                      </p>
                      {m.meeting_link && (
                        <a
                          href={m.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[#1749C8] hover:underline truncate"
                        >
                          {m.meeting_link}
                        </a>
                      )}
                      {m.meeting_location && <p>{m.meeting_location}</p>}
                      {m.agenda && (
                        <p className="text-[var(--text-muted)]">{m.agenda}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                      <select
                        value={m.status}
                        onChange={(e) => {
                          updateMeetingStatus(
                            m.id,
                            e.target.value as MeetingStatus
                          );
                          toast.success(`Meeting marked ${e.target.value}`);
                        }}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1 text-xs"
                      >
                        {MEETING_STATUSES.map((ms) => (
                          <option key={ms} value={ms}>
                            {ms}
                          </option>
                        ))}
                      </select>
                      <Link
                        href={`/leads/${m.lead_id}`}
                        className="text-xs font-semibold text-[#1749C8] hover:underline"
                      >
                        View Lead →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredFollowUps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] p-12 text-center">
            <CalendarClock className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-2 text-sm font-semibold">
              No follow-ups in this view
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFollowUps.map((f) => {
              const lead = leads.find((l) => l.id === f.lead_id);
              const phone = getLeadPhone(f.lead_id);
              const overdue =
                f.status === "Pending" && isOverdue(f.due_date);

              return (
                <div
                  key={f.id}
                  className={`rounded-2xl border bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                    overdue
                      ? "border-red-300 dark:border-red-900"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/leads/${f.lead_id}`}
                        className="text-sm font-bold text-[#102B63] dark:text-white hover:text-[#1749C8] hover:underline"
                      >
                        {lead?.company_name ?? "Lead"}
                        {lead?.brand_name ? ` (${lead.brand_name})` : ""}
                      </Link>
                      <TaskStatusBadge status={f.status} />
                      {overdue && (
                        <span className="rounded-md bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-600">
                          Overdue
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {f.title}
                      {f.notes ? ` — ${f.notes}` : ""}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      Due: {formatDate(f.due_date)}
                      {f.due_time ? ` at ${f.due_time}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {phone && (
                      <a
                        href={`tel:${phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#1749C8]" /> Call
                      </a>
                    )}
                    {f.status === "Pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            completeFollowUp(f.id);
                            toast.success("Follow-up completed", {
                              action: {
                                label: "Schedule Next",
                                onClick: () => {
                                  setFuLeadId(f.lead_id);
                                  setNewFuOpen(true);
                                },
                              },
                            });
                          }}
                          className="btn-press inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleTarget(f.id);
                            setResDate(todayISO());
                          }}
                          className="btn-press inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                        </button>
                      </>
                    )}
                    <Link
                      href={`/leads/${f.lead_id}`}
                      className="text-xs font-semibold text-[#1749C8] hover:underline px-2"
                    >
                      View Lead
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setRescheduleTarget(null)}
          />
          <form
            onSubmit={handleRescheduleSubmit}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">
              RESCHEDULE FOLLOW-UP
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              The original follow-up is preserved as &ldquo;Rescheduled&rdquo;
              and a new pending task is created.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={resDate}
                onChange={(e) => setResDate(e.target.value)}
                className={inputClass}
              />
              <input
                type="time"
                value={resTime}
                onChange={(e) => setResTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <input
              placeholder="Reason / notes (optional)"
              value={resNotes}
              onChange={(e) => setResNotes(e.target.value)}
              className={inputClass}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Confirm Reschedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Follow-up Modal */}
      {newFuOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setNewFuOpen(false)}
          />
          <form
            onSubmit={handleCreateFu}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">
              SCHEDULE FOLLOW-UP
            </h3>
            <select
              required
              value={fuLeadId}
              onChange={(e) => setFuLeadId(e.target.value)}
              className={inputClass}
            >
              {activeLeads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lead_number} — {l.company_name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Title"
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
              placeholder="Notes"
              value={fuNotes}
              onChange={(e) => setFuNotes(e.target.value)}
              className={inputClass}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewFuOpen(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Follow-up
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Meeting Modal */}
      {newMtgOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setNewMtgOpen(false)}
          />
          <form
            onSubmit={handleCreateMtg}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold">
              SCHEDULE MEETING
            </h3>
            <select
              required
              value={mtgLeadId}
              onChange={(e) => setMtgLeadId(e.target.value)}
              className={inputClass}
            >
              {activeLeads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lead_number} — {l.company_name}
                </option>
              ))}
            </select>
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
                mtgType === "Online" ? "Meeting link" : "Location"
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
                onClick={() => setNewMtgOpen(false)}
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
    </AppShell>
  );
}

export default function FollowUpsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading...</div>}>
      <FollowUpsContent />
    </Suspense>
  );
}
