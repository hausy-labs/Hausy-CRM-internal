"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileWarning,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AddLeadModal } from "@/components/add-lead-modal";
import { LeadStageBadge, TaskStatusBadge } from "@/components/status-badge";
import { useCRM } from "@/lib/crm-store";
import { formatDate, isOverdue, isToday, todayISO } from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const {
    leads,
    contacts,
    activities,
    documents,
    followUps,
    meetings,
    settings,
    completeFollowUp,
    rescheduleFollowUp,
  } = useCRM();

  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [resDate, setResDate] = useState(todayISO());
  const [resTime, setResTime] = useState("11:00");
  const [resNotes, setResNotes] = useState("");

  const activeLeads = useMemo(
    () => leads.filter((l) => !l.is_archived),
    [leads]
  );

  // KPI 1: Total Leads + Month comparison
  const leadStats = useMemo(() => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();
    const prevMonth = thisMonth === 0 ? 11 : thisMonth - 1;
    const prevYear = thisMonth === 0 ? thisYear - 1 : thisYear;

    const newThisMonth = activeLeads.filter((l) => {
      const d = new Date(l.created_at);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    }).length;

    const newPrevMonth = activeLeads.filter((l) => {
      const d = new Date(l.created_at);
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    }).length;

    const diff = newThisMonth - newPrevMonth;
    return {
      total: activeLeads.length,
      newThisMonth,
      newPrevMonth,
      diff,
    };
  }, [activeLeads]);

  // KPI 2: Outreach Completed (unique leads vs total activities + today's target)
  const outreachStats = useMemo(() => {
    const outreachActs = activities.filter(
      (a) => a.activity_type !== "Document Sent"
    );
    const totalUniqueContacted = new Set(outreachActs.map((a) => a.lead_id))
      .size;
    const todayUnique = new Set(
      outreachActs
        .filter((a) => isToday(a.activity_date))
        .map((a) => a.lead_id)
    ).size;

    const target = settings.dailyOutreachTarget || 10;
    const remaining = Math.max(0, target - todayUnique);
    const pct = Math.min(100, Math.round((todayUnique / target) * 100));

    return {
      totalUniqueContacted,
      totalActivities: outreachActs.length,
      todayUnique,
      target,
      remaining,
      pct,
    };
  }, [activities, settings.dailyOutreachTarget]);

  // KPI 3: Interested Leads
  const interestedStats = useMemo(() => {
    const interested = activeLeads.filter(
      (l) =>
        l.lead_status === "Interested" || l.client_response === "Interested"
    ).length;
    const awaiting = activeLeads.filter(
      (l) => l.client_response === "Awaiting Decision"
    ).length;
    const pipelineOpps = activeLeads.filter(
      (l) =>
        l.lead_status === "Proposal Sent" || l.lead_status === "Negotiation"
    ).length;
    return { interested, awaiting, pipelineOpps };
  }, [activeLeads]);

  // KPI 4: Pending Follow-ups
  const followUpStats = useMemo(() => {
    const pending = followUps.filter((f) => f.status === "Pending");
    const dueToday = pending.filter((f) => isToday(f.due_date));
    const overdue = pending.filter((f) => isOverdue(f.due_date));
    const upcoming = pending.filter(
      (f) => !isToday(f.due_date) && !isOverdue(f.due_date)
    );
    return { dueToday, overdue, upcoming, totalPending: pending.length };
  }, [followUps]);

  const todaysMeetings = useMemo(
    () =>
      meetings.filter(
        (m) => m.status === "Scheduled" && isToday(m.meeting_date)
      ),
    [meetings]
  );

  const missingNextActionLeads = useMemo(
    () =>
      activeLeads.filter(
        (l) =>
          l.lead_status !== "Converted" &&
          l.lead_status !== "Lost" &&
          !l.next_action
      ),
    [activeLeads]
  );

  const pendingDocs = useMemo(
    () => documents.filter((d) => d.document_status === "Pending"),
    [documents]
  );

  const handoverPaymentPending = useMemo(
    () =>
      activeLeads.filter(
        (l) => Boolean(l.project_handover_at) && !l.full_payment_received_at
      ),
    [activeLeads]
  );

  const recentLeads = useMemo(
    () =>
      [...activeLeads]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 8),
    [activeLeads]
  );

  const getPrimaryPhone = (leadId: string) => {
    const list = contacts.filter((c) => c.lead_id === leadId);
    return (list.find((c) => c.is_primary) ?? list[0])?.phone_number ?? null;
  };

  const getLatestNote = (leadId: string) => {
    const act = activities
      .filter((a) => a.lead_id === leadId)
      .sort((a, b) => b.activity_date.localeCompare(a.activity_date))[0];
    return act?.discussion_notes ?? "No conversation notes yet.";
  };

  const today = todayISO();

  return (
    <AppShell onOpenAddLead={() => setAddLeadOpen(true)}>
      <div className="space-y-6">
        {/* Welcome & Quick Actions */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#102B63] dark:text-white">
              SALES DASHBOARD
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Today&apos;s priorities, outreach target, and active pipeline ({today}).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAddLeadOpen(true)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#133da8] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Lead
            </button>
            <button
              type="button"
              onClick={() => router.push("/calls")}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#1749C8]" /> Record Call
            </button>
            <button
              type="button"
              onClick={() => router.push("/follow-ups?tab=meetings")}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-[#1749C8]" /> Schedule Meeting
            </button>
            <button
              type="button"
              onClick={() => router.push("/follow-ups")}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Clock className="h-3.5 w-3.5 text-[#1749C8]" /> Add Follow-up
            </button>
          </div>
        </div>

        {/* Priority Alerts Strip */}
        {(followUpStats.overdue.length > 0 ||
          missingNextActionLeads.length > 0 ||
          pendingDocs.length > 0 ||
          handoverPaymentPending.length > 0) && (
          <div className="flex flex-wrap gap-2.5">
            {followUpStats.overdue.length > 0 && (
              <Link
                href="/follow-ups?tab=overdue"
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
              >
                <AlertTriangle className="h-4 w-4" />
                {followUpStats.overdue.length} Overdue Follow-up(s)
              </Link>
            )}
            {missingNextActionLeads.length > 0 && (
              <Link
                href="/leads"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
              >
                <AlertTriangle className="h-4 w-4" />
                {missingNextActionLeads.length} Lead(s) Missing Next Action
              </Link>
            )}
            {pendingDocs.length > 0 && (
              <Link
                href="/leads"
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#1749C8] dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
              >
                <FileWarning className="h-4 w-4" />
                {pendingDocs.length} Document(s) Pending to Send
              </Link>
            )}
            {handoverPaymentPending.length > 0 && (
              <Link
                href={`/leads/${handoverPaymentPending[0].id}`}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                <AlertTriangle className="h-4 w-4" />
                {handoverPaymentPending.length} Handover Done — Payment Pending
              </Link>
            )}
          </div>
        )}

        {/* 4 Main KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Card 1: Total Leads */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Leads
              </span>
              <Users className="h-4 w-4 text-[#1749C8]" />
            </div>
            <div className="mt-3">
              <div className="text-3xl font-bold tabular-nums">
                {leadStats.total}
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                <strong className="text-[var(--text-primary)]">
                  {leadStats.newThisMonth}
                </strong>{" "}
                new this month (
                {leadStats.diff >= 0
                  ? `+${leadStats.diff}`
                  : leadStats.diff}{" "}
                vs last month)
              </p>
            </div>
          </div>

          {/* Card 2: Outreach Completed */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Outreach Completed
              </span>
              <PhoneCall className="h-4 w-4 text-[#1749C8]" />
            </div>
            <div className="mt-3">
              <div className="text-3xl font-bold tabular-nums">
                {outreachStats.totalUniqueContacted}{" "}
                <span className="text-sm font-normal text-[var(--text-muted)]">
                  unique leads
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                <strong className="text-[var(--text-primary)]">
                  {outreachStats.totalActivities}
                </strong>{" "}
                total activities · Today:{" "}
                <strong>
                  {outreachStats.todayUnique}/{outreachStats.target}
                </strong>
              </p>
            </div>
          </div>

          {/* Card 3: Interested Leads */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Interested Leads
              </span>
              <Sparkles className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-3">
              <div className="text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {interestedStats.interested}
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                <strong>{interestedStats.awaiting}</strong> awaiting decision ·{" "}
                <strong>{interestedStats.pipelineOpps}</strong> in proposal/neg.
              </p>
            </div>
          </div>

          {/* Card 4: Pending Follow-ups */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Pending Follow-ups
              </span>
              <CalendarClock className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-3">
              <div className="text-3xl font-bold tabular-nums">
                {followUpStats.dueToday.length}{" "}
                <span className="text-sm font-normal text-[var(--text-muted)]">
                  due today
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                <span
                  className={
                    followUpStats.overdue.length > 0
                      ? "font-semibold text-red-600"
                      : ""
                  }
                >
                  {followUpStats.overdue.length} overdue
                </span>{" "}
                · {followUpStats.upcoming.length} upcoming
              </p>
            </div>
          </div>
        </div>

        {/* Today's Activity Section (Follow-ups, Meetings, Daily Outreach Target) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* A. Today's Follow-ups */}
          <div className="lg:col-span-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Today&apos;s Follow-ups
              </h2>
              <Link
                href="/follow-ups?tab=today"
                className="text-xs font-semibold text-[#1749C8] hover:underline"
              >
                View All →
              </Link>
            </div>

            {followUpStats.dueToday.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center text-xs text-[var(--text-muted)]">
                No follow-ups due today. Check overdue or upcoming tasks.
              </div>
            ) : (
              <div className="space-y-3">
                {followUpStats.dueToday.map((f) => {
                  const lead = leads.find((l) => l.id === f.lead_id);
                  const phone = getPrimaryPhone(f.lead_id);
                  return (
                    <div
                      key={f.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/leads/${f.lead_id}`}
                            className="text-sm font-bold hover:text-[#1749C8] hover:underline truncate"
                          >
                            {lead?.company_name ?? "Lead"}
                            {lead?.brand_name ? ` (${lead.brand_name})` : ""}
                          </Link>
                          <span className="text-xs text-[var(--text-muted)] tabular-nums">
                            {f.due_time || "Today"}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                          {getLatestNote(f.lead_id)}
                        </p>
                        <p className="text-[11px] font-medium text-[#1749C8]">
                          Next: {f.title}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {phone && (
                          <a
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#1749C8]" />{" "}
                            Call
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            completeFollowUp(f.id);
                            toast.success("Follow-up completed", {
                              action: {
                                label: "Schedule Next",
                                onClick: () =>
                                  router.push(`/leads/${f.lead_id}`),
                              },
                            });
                          }}
                          className="btn-press inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Done
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleId(f.id);
                            setResDate(todayISO());
                          }}
                          className="btn-press inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                        </button>
                        <Link
                          href={`/leads/${f.lead_id}`}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Today's Meetings + Daily Outreach Target */}
          <div className="space-y-5">
            {/* C. Daily Outreach Target */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[#102B63] p-5 text-white space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#C6FF00]">
                  Daily Outreach Target
                </h2>
                <Target className="h-4 w-4 text-[#C6FF00]" />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-3xl font-bold tabular-nums">
                  {outreachStats.todayUnique}
                  <span className="text-base font-normal text-white/65">
                    {" "}
                    / {outreachStats.target} leads
                  </span>
                </div>
                <span className="rounded-full bg-[#C6FF00] px-2.5 py-0.5 text-xs font-bold text-[#080D12] tabular-nums">
                  {outreachStats.pct}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#C6FF00] transition-all duration-300"
                  style={{ width: `${outreachStats.pct}%` }}
                />
              </div>
              <p className="text-xs text-white/75 tabular-nums">
                {outreachStats.remaining === 0
                  ? "Daily target achieved! Great discipline."
                  : `${outreachStats.remaining} unique lead(s) remaining today.`}
              </p>
            </div>

            {/* B. Today's Meetings */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Today&apos;s Meetings
                </h2>
                <Link
                  href="/follow-ups?tab=meetings"
                  className="text-xs font-semibold text-[#1749C8] hover:underline"
                >
                  All →
                </Link>
              </div>
              {todaysMeetings.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">
                  No meetings scheduled for today.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {todaysMeetings.map((m) => {
                    const lead = leads.find((l) => l.id === m.lead_id);
                    return (
                      <div
                        key={m.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/leads/${m.lead_id}`}
                            className="font-bold hover:text-[#1749C8] truncate"
                          >
                            {lead?.company_name ?? m.title}
                          </Link>
                          <TaskStatusBadge status={m.status} />
                        </div>
                        <p className="text-[var(--text-muted)] tabular-nums">
                          {m.start_time} · {m.meeting_type}
                        </p>
                        {m.agenda && (
                          <p className="text-[var(--text-secondary)] line-clamp-1">
                            {m.agenda}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Leads */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Recent Leads
            </h2>
            <Link
              href="/leads"
              className="text-xs font-semibold text-[#1749C8] hover:underline"
            >
              View All Leads →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-muted)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5">Lead ID</th>
                  <th className="px-4 py-2.5">Company</th>
                  <th className="px-4 py-2.5">Business</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Last Contact</th>
                  <th className="px-4 py-2.5">Next Follow-up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                {recentLeads.map((l) => (
                  <tr
                    key={l.id}
                    className="even:bg-[var(--bg-app)]/55 hover:bg-[var(--bg-muted)]/60 transition-colors"
                  >
                    <td className="px-4 py-3 text-xs font-mono font-medium text-[var(--text-muted)]">
                      {l.lead_number}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      <Link
                        href={`/leads/${l.id}`}
                        className="hover:text-[#1749C8] hover:underline"
                      >
                        {l.company_name}
                        {l.brand_name ? (
                          <span className="text-xs text-[var(--text-muted)] font-normal">
                            {" "}
                            · {l.brand_name}
                          </span>
                        ) : null}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {l.business_category_name}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)]">
                      {l.location}
                    </td>
                    <td className="px-4 py-2.5">
                      <LeadStageBadge stage={l.lead_status} />
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)] tabular-nums">
                      {formatDate(l.last_contacted_at)}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--text-secondary)] tabular-nums">
                      {formatDate(l.next_action_date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <AddLeadModal open={addLeadOpen} onClose={() => setAddLeadOpen(false)} />

      {rescheduleId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setRescheduleId(null)}
          />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await rescheduleFollowUp(rescheduleId, resDate, resTime, resNotes);
              toast.success("Follow-up rescheduled");
              setRescheduleId(null);
              setResNotes("");
            }}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-[#102B63] dark:text-white">
              Reschedule Follow-up
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={resDate}
                onChange={(e) => setResDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
              <input
                type="time"
                value={resTime}
                onChange={(e) => setResTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm"
              />
            </div>
            <input
              placeholder="Reason / notes (optional)"
              value={resNotes}
              onChange={(e) => setResNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleId(null)}
                className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
