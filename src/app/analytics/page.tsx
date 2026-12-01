"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Lightbulb } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCRM } from "@/lib/crm-store";
import { LEAD_STAGES } from "@/types/crm";

type DateRangePreset = "today" | "7d" | "30d" | "month" | "last_month" | "custom";

export default function AnalyticsPage() {
  const { leads, activities, documents, followUps } = useCRM();

  const [preset, setPreset] = useState<DateRangePreset>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const dateBounds = useMemo(() => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);

    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    if (preset === "7d") {
      start.setDate(start.getDate() - 6);
    } else if (preset === "30d") {
      start.setDate(start.getDate() - 29);
    } else if (preset === "month") {
      start.setDate(1);
    } else if (preset === "last_month") {
      start.setMonth(start.getMonth() - 1, 1);
      end.setMonth(end.getMonth(), 0);
      end.setHours(23, 59, 59, 999);
    } else if (preset === "custom") {
      return {
        from: customFrom ? new Date(`${customFrom}T00:00:00`) : new Date(0),
        to: customTo ? new Date(`${customTo}T23:59:59`) : end,
      };
    }

    return { from: start, to: end };
  }, [preset, customFrom, customTo]);

  const activeLeads = useMemo(
    () => leads.filter((l) => !l.is_archived),
    [leads]
  );

  const cohortLeads = useMemo(
    () =>
      activeLeads.filter((l) => {
        const d = new Date(l.created_at);
        return d >= dateBounds.from && d <= dateBounds.to;
      }),
    [activeLeads, dateBounds]
  );

  const periodActivities = useMemo(
    () =>
      activities.filter((a) => {
        const d = new Date(a.activity_date);
        return (
          a.activity_type !== "Document Sent" &&
          d >= dateBounds.from &&
          d <= dateBounds.to
        );
      }),
    [activities, dateBounds]
  );

  // 13.1 & 13.2 Conversion Analytics (strict cohort formulas)
  const metrics = useMemo(() => {
    const total = cohortLeads.length;
    const contacted = cohortLeads.filter((l) => Boolean(l.first_contacted_at)).length;
    const interested = cohortLeads.filter(
      (l) =>
        l.lead_status === "Interested" ||
        l.client_response === "Interested" ||
        l.lead_status === "Proposal Sent" ||
        l.lead_status === "Negotiation" ||
        l.lead_status === "Converted"
    ).length;
    const converted = cohortLeads.filter(
      (l) => l.lead_status === "Converted"
    ).length;
    const lost = cohortLeads.filter((l) => l.lead_status === "Lost").length;

    const pct = (num: number, den: number) =>
      den === 0 ? 0 : Math.round((num / den) * 1000) / 10;

    return {
      total,
      newLeads: cohortLeads.filter((l) => l.lead_status === "New Lead").length,
      contacted,
      interested,
      converted,
      lost,
      leadToContactRate: pct(contacted, total),
      contactToInterestRate: pct(interested, contacted),
      leadToConversionRate: pct(converted, total),
      interestedToConversionRate: pct(converted, interested),
      lostPct: pct(lost, total),
    };
  }, [cohortLeads]);

  // 13.3 Outreach Analytics
  const outreach = useMemo(() => {
    const totalCalls = periodActivities.length;
    const uniqueLeads = new Set(periodActivities.map((a) => a.lead_id)).size;
    const avgPerLead =
      uniqueLeads === 0 ? 0 : Math.round((totalCalls / uniqueLeads) * 10) / 10;

    // Daily trend
    const byDay = new Map<string, number>();
    for (const a of periodActivities) {
      const day = a.activity_date.split("T")[0];
      byDay.set(day, (byDay.get(day) ?? 0) + 1);
    }
    const dailyTrend = Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date: date.slice(5), activities: count }));

    return { totalCalls, uniqueLeads, avgPerLead, dailyTrend };
  }, [periodActivities]);

  // Status & Category charts
  const statusDistribution = useMemo(() => {
    return LEAD_STAGES.map((stage) => ({
      name: stage,
      value: cohortLeads.filter((l) => l.lead_status === stage).length,
    })).filter((d) => d.value > 0);
  }, [cohortLeads]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { category: string; leads: number; interested: number; converted: number }
    >();
    for (const l of cohortLeads) {
      const cur = map.get(l.business_category_name) ?? {
        category: l.business_category_name,
        leads: 0,
        interested: 0,
        converted: 0,
      };
      cur.leads += 1;
      if (l.client_response === "Interested" || l.lead_status === "Interested") {
        cur.interested += 1;
      }
      if (l.lead_status === "Converted") cur.converted += 1;
      map.set(l.business_category_name, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.leads - a.leads);
  }, [cohortLeads]);

  const sourceBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { source: string; leads: number; interested: number; converted: number }
    >();
    for (const l of cohortLeads) {
      const cur = map.get(l.lead_source_name) ?? {
        source: l.lead_source_name,
        leads: 0,
        interested: 0,
        converted: 0,
      };
      cur.leads += 1;
      if (l.client_response === "Interested" || l.lead_status === "Interested") {
        cur.interested += 1;
      }
      if (l.lead_status === "Converted") cur.converted += 1;
      map.set(l.lead_source_name, cur);
    }
    return Array.from(map.values())
      .map((s) => ({
        ...s,
        conversionRate:
          s.leads === 0 ? 0 : Math.round((s.converted / s.leads) * 100),
      }))
      .sort((a, b) => b.leads - a.leads);
  }, [cohortLeads]);

  // 13.4 Documents & 13.5 Follow-ups
  const docStats = useMemo(() => {
    return {
      pending: documents.filter((d) => d.document_status === "Pending").length,
      sent: documents.filter((d) => d.document_status === "Sent").length,
      notSent: documents.filter((d) => d.document_status === "Not Sent").length,
      proposalsSent: documents.filter(
        (d) => d.document_type === "Proposal" && d.document_status === "Sent"
      ).length,
    };
  }, [documents]);

  const fuStats = useMemo(() => {
    const completed = followUps.filter((f) => f.status === "Completed").length;
    const pending = followUps.filter((f) => f.status === "Pending").length;
    const rescheduled = followUps.filter(
      (f) => f.status === "Rescheduled"
    ).length;
    const overdue = followUps.filter(
      (f) =>
        f.status === "Pending" &&
        new Date(f.due_date) < new Date(new Date().toDateString())
    ).length;
    const total = followUps.length;
    return {
      completed,
      pending,
      rescheduled,
      overdue,
      completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
    };
  }, [followUps]);

  // 13.6 Rejection Analytics
  const rejectionReasons = useMemo(() => {
    const lostLeads = cohortLeads.filter(
      (l) => l.lead_status === "Lost" || l.client_response === "Rejected"
    );
    const counts = new Map<string, number>();
    for (const l of lostLeads) {
      const reason = l.rejection_reason || "Unspecified";
      counts.set(reason, (counts.get(reason) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([reason, count]) => ({
        reason,
        count,
        pct:
          lostLeads.length === 0
            ? 0
            : Math.round((count / lostLeads.length) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [cohortLeads]);

  // 13.9 Data-backed Insights
  const insights = useMemo(() => {
    const list: string[] = [];
    list.push(
      `You contacted ${outreach.uniqueLeads} unique lead(s) across ${outreach.totalCalls} outreach activity(ies) in this period.`
    );
    list.push(
      `${metrics.interested} prospect(s) showed interest (${metrics.contactToInterestRate}% contact-to-interest rate).`
    );
    if (docStats.pending > 0) {
      list.push(`${docStats.pending} document(s) are pending to be sent.`);
    }
    if (fuStats.overdue > 0) {
      list.push(`${fuStats.overdue} follow-up(s) are currently overdue.`);
    }
    if (rejectionReasons.length > 0) {
      list.push(
        `"${rejectionReasons[0].reason}" is the most common recorded rejection reason (${rejectionReasons[0].pct}%).`
      );
    }
    return list;
  }, [outreach, metrics, docStats, fuStats, rejectionReasons]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header + Date Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#102B63] dark:text-white">
              SALES ANALYTICS
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              Cohort-accurate conversion, outreach, source quality, and
              rejection intelligence.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["today", "Today"],
                ["7d", "Last 7 Days"],
                ["30d", "Last 30 Days"],
                ["month", "This Month"],
                ["last_month", "Last Month"],
                ["custom", "Custom"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPreset(key)}
                className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  preset === key
                    ? "bg-[#1749C8] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-xs">
            <span>From:</span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5"
            />
            <span>To:</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5"
            />
          </div>
        )}

        {/* Data-Backed Sales Performance Insights */}
        <div className="rounded-2xl border border-[#1749C8]/25 bg-[#102B63] p-5 text-white space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C6FF00]">
            <Lightbulb className="h-4 w-4" />
            Sales Performance Insights (Calculated from Records)
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-white/90">
            {insights.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#C6FF00] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Conversion & Overview KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            ["Cohort Leads", metrics.total],
            ["Lead → Contact", `${metrics.leadToContactRate}%`],
            ["Contact → Interest", `${metrics.contactToInterestRate}%`],
            ["Lead → Conversion", `${metrics.leadToConversionRate}%`],
            ["Lost Rate", `${metrics.lostPct}%`],
          ].map(([label, val]) => (
            <div
              key={String(label)}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {label}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">{val}</p>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Lead Distribution by Status
            </h2>
            <div className="h-64">
              {statusDistribution.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                  No data in selected period
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={statusDistribution}
                    layout="vertical"
                    margin={{ left: 16, right: 16 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} horizontal={false} />
                    <XAxis type="number" allowDecimals={false} fontSize={11} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={118}
                      fontSize={11}
                      tickLine={false}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="value"
                      fill="#1749C8"
                      radius={[0, 6, 6, 0]}
                      barSize={18}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Daily Outreach Activity Trend
            </h2>
            <div className="h-64">
              {outreach.dailyTrend.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                  No outreach activities in selected period
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={outreach.dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" fontSize={11} />
                    <YAxis allowDecimals={false} fontSize={11} />
                    <Tooltip />
                    <Bar
                      dataKey="activities"
                      fill="#1749C8"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Source & Category Quality Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Lead Source Performance
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2">Source</th>
                    <th className="py-2 text-right">Leads</th>
                    <th className="py-2 text-right">Interested</th>
                    <th className="py-2 text-right">Converted</th>
                    <th className="py-2 text-right">Conv. Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {sourceBreakdown.map((row) => (
                    <tr key={row.source}>
                      <td className="py-2 font-medium">{row.source}</td>
                      <td className="py-2 text-right tabular-nums">
                        {row.leads}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {row.interested}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {row.converted}
                      </td>
                      <td className="py-2 text-right font-semibold text-[#1749C8] tabular-nums">
                        {row.conversionRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Business Category Breakdown
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2">Category</th>
                    <th className="py-2 text-right">Leads</th>
                    <th className="py-2 text-right">Interested</th>
                    <th className="py-2 text-right">Converted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {categoryBreakdown.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2 font-medium">{row.category}</td>
                      <td className="py-2 text-right tabular-nums">
                        {row.leads}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {row.interested}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {row.converted}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Documents, Follow-ups, Rejection Reasons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Document Analytics
            </h3>
            <div className="space-y-1.5 text-xs pt-1">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Sent</span>
                <strong className="tabular-nums">{docStats.sent}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Pending</span>
                <strong className="tabular-nums">{docStats.pending}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Not Sent</span>
                <strong className="tabular-nums">{docStats.notSent}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Proposals Sent</span>
                <strong className="tabular-nums">
                  {docStats.proposalsSent}
                </strong>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Follow-up Analytics
            </h3>
            <div className="space-y-1.5 text-xs pt-1">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Completed</span>
                <strong className="tabular-nums">{fuStats.completed}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Pending</span>
                <strong className="tabular-nums">{fuStats.pending}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Overdue</span>
                <strong className="text-red-600 tabular-nums">
                  {fuStats.overdue}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Rescheduled</span>
                <strong className="tabular-nums">{fuStats.rescheduled}</strong>
              </div>
              <div className="flex justify-between border-t border-[var(--border-subtle)] pt-1.5">
                <span className="text-[var(--text-muted)]">Completion Rate</span>
                <strong className="text-[#1749C8] tabular-nums">
                  {fuStats.completionRate}%
                </strong>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Rejection Reasons
            </h3>
            {rejectionReasons.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] pt-2">
                No lost/rejected leads in this period.
              </p>
            ) : (
              <div className="space-y-1.5 text-xs pt-1">
                {rejectionReasons.map((r) => (
                  <div key={r.reason} className="flex justify-between">
                    <span className="truncate pr-2">{r.reason}</span>
                    <strong className="tabular-nums shrink-0">
                      {r.count} ({r.pct}%)
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
