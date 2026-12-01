"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Archive,
  Download,
  Eye,
  LayoutList,
  MessageCircle,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Table as TableIcon,
  X,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AddLeadModal } from "@/components/add-lead-modal";
import {
  ClientResponseBadge,
  LeadStageBadge,
  STAGE_STYLES,
} from "@/components/status-badge";
import { useCRM } from "@/lib/crm-store";
import { exportLeadsToXlsx } from "@/lib/export-xlsx";
import { formatDate } from "@/lib/utils";
import { CLIENT_RESPONSES, LEAD_STAGES, LeadStage } from "@/types/crm";

function LeadsPageContent() {
  const searchParams = useSearchParams();
  const {
    leads,
    contacts,
    documents,
    followUps,
    meetings,
    payments,
    settings,
    changeLeadStatus,
  } = useCRM();

  const [addOpen, setAddOpen] = useState(
    () => searchParams.get("new") === "1"
  );
  const [viewMode, setViewMode] = useState<"table" | "compact">("table");
  const [quickPill, setQuickPill] = useState<
    "all" | "new" | "active" | "converted" | "missing_next"
  >("all");
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [docStatusFilter, setDocStatusFilter] = useState("");
  const [responseFilter, setResponseFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [dateRangeModal, setDateRangeModal] = useState(false);
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");



  const getPrimaryPhone = (leadId: string) => {
    const list = contacts.filter((c) => c.lead_id === leadId);
    const primary = list.find((c) => c.is_primary) ?? list[0];
    return primary?.phone_number ?? "—";
  };

  const getNextFollowUpDate = (leadId: string, fallback: string | null) => {
    const pending = followUps
      .filter((f) => f.lead_id === leadId && f.status === "Pending")
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
    return pending[0]?.due_date ?? fallback;
  };

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (Boolean(lead.is_archived) !== showArchived) return false;
      if (quickPill === "new" && lead.lead_status !== "New Lead") return false;
      if (
        quickPill === "active" &&
        (lead.lead_status === "Converted" ||
          lead.lead_status === "Lost" ||
          lead.lead_status === "New Lead")
      )
        return false;
      if (quickPill === "converted" && lead.lead_status !== "Converted")
        return false;
      if (
        quickPill === "missing_next" &&
        (lead.lead_status === "Converted" ||
          lead.lead_status === "Lost" ||
          Boolean(lead.next_action))
      )
        return false;
      if (statusFilter && lead.lead_status !== statusFilter) return false;
      if (categoryFilter && lead.business_category_name !== categoryFilter)
        return false;
      if (sourceFilter && lead.lead_source_name !== sourceFilter) return false;
      if (responseFilter && lead.client_response !== responseFilter)
        return false;
      if (docStatusFilter) {
        const docs = documents.filter((d) => d.lead_id === lead.id);
        const docStatus =
          docs.length === 0
            ? "Not Sent"
            : docs.some((d) => d.document_status === "Sent")
            ? "Sent"
            : docs.some((d) => d.document_status === "Pending")
            ? "Pending"
            : "Not Sent";
        if (docStatus !== docStatusFilter) return false;
      }

      if (q) {
        const leadContacts = contacts.filter((c) => c.lead_id === lead.id);
        const matches =
          lead.company_name.toLowerCase().includes(q) ||
          (lead.brand_name && lead.brand_name.toLowerCase().includes(q)) ||
          lead.business_category_name.toLowerCase().includes(q) ||
          lead.location.toLowerCase().includes(q) ||
          lead.lead_number.toLowerCase().includes(q) ||
          leadContacts.some((c) => c.phone_number.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [
    leads,
    contacts,
    documents,
    search,
    quickPill,
    statusFilter,
    categoryFilter,
    sourceFilter,
    docStatusFilter,
    responseFilter,
    showArchived,
  ]);

  const activeFiltersCount = [
    statusFilter,
    categoryFilter,
    sourceFilter,
    docStatusFilter,
    responseFilter,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setCategoryFilter("");
    setSourceFilter("");
    setDocStatusFilter("");
    setResponseFilter("");
  };

  const handleExport = (mode: "all" | "filtered" | "range") => {
    setExportMenuOpen(false);
    if (mode === "range") {
      setDateRangeModal(true);
      return;
    }
    const target =
      mode === "all"
        ? leads.filter((l) => !l.is_archived)
        : filteredLeads;
    if (target.length === 0) {
      toast.error("No leads available to export");
      return;
    }
    exportLeadsToXlsx({
      leads: target,
      contacts,
      documents,
      followUps,
      meetings,
      payments,
    });
    toast.success(`Exported ${target.length} lead(s) to Excel`);
  };

  const handleRangeExport = (e: React.FormEvent) => {
    e.preventDefault();
    const target = leads.filter((l) => {
      if (l.is_archived) return false;
      const created = l.created_at.split("T")[0];
      if (exportFrom && created < exportFrom) return false;
      if (exportTo && created > exportTo) return false;
      return true;
    });
    if (target.length === 0) {
      toast.error("No leads found in that date range");
      return;
    }
    exportLeadsToXlsx({
      leads: target,
      contacts,
      documents,
      followUps,
      meetings,
      payments,
      filename: `hausy-leads-${exportFrom || "start"}-to-${
        exportTo || "today"
      }.xlsx`,
    });
    toast.success(`Exported ${target.length} lead(s)`);
    setDateRangeModal(false);
  };

  return (
    <AppShell onOpenAddLead={() => setAddOpen(true)}>
      <div className="space-y-5">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-2xl font-bold text-[#102B63] dark:text-white">
                ALL LEADS
              </h1>
              <span className="rounded-full bg-[#1749C8]/10 px-2.5 py-0.5 text-xs font-semibold text-[#1749C8] dark:bg-blue-500/20 dark:text-blue-300 tabular-nums">
                {filteredLeads.length}
              </span>
            </div>
            <p className="text-sm text-[var(--text-muted)]">
              Central prospect database with multi-contact & outreach history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Export Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                className="btn-press inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#1749C8]" />
                Export XLSX
              </button>
              {exportMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-xl z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => handleExport("all")}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-muted)]"
                  >
                    Export All Active Leads
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport("filtered")}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-muted)]"
                  >
                    Export Filtered ({filteredLeads.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport("range")}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-muted)]"
                  >
                    Export Date Range...
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#133da8] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add New Lead
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by company, brand, phone, category, or city..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 pl-9 pr-3 text-sm focus:border-[#1749C8] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersExpanded((v) => !v)}
                className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer ${
                  filtersExpanded || activeFiltersCount > 0
                    ? "border-[#1749C8] bg-[#1749C8]/10 text-[#1749C8]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
              </button>

              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className={`btn-press inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer ${
                  showArchived
                    ? "border-[#1749C8] bg-[#1749C8]/10 text-[#1749C8]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)]"
                }`}
              >
                <Archive className="h-3.5 w-3.5" />
                {showArchived ? "Archived" : "Active"}
              </button>

              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`rounded-lg p-1.5 cursor-pointer ${
                    viewMode === "table"
                      ? "bg-[var(--bg-card)] text-[#1749C8] shadow-xs"
                      : "text-[var(--text-muted)]"
                  }`}
                  title="Table View"
                >
                  <TableIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("compact")}
                  className={`rounded-lg p-1.5 cursor-pointer ${
                    viewMode === "compact"
                      ? "bg-[var(--bg-card)] text-[#1749C8] shadow-xs"
                      : "text-[var(--text-muted)]"
                  }`}
                  title="Compact List View"
                >
                  <LayoutList className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 1-click Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", "All"],
                ["new", "New"],
                ["active", "In Progress"],
                ["converted", "Converted"],
                ["missing_next", "Missing Next Action"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setQuickPill(key)}
                className={`btn-press rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  quickPill === key
                    ? "bg-[#1749C8] text-white"
                    : "bg-[var(--bg-app)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filtersExpanded && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-xs focus:border-[#1749C8] focus:outline-none"
            >
              <option value="">All Statuses</option>
              {LEAD_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-xs focus:border-[#1749C8] focus:outline-none"
            >
              <option value="">All Categories</option>
              {settings.businessCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-xs focus:border-[#1749C8] focus:outline-none"
            >
              <option value="">All Sources</option>
              {settings.leadSources.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={docStatusFilter}
              onChange={(e) => setDocStatusFilter(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-xs focus:border-[#1749C8] focus:outline-none"
            >
              <option value="">All Doc Statuses</option>
              <option value="Sent">Sent</option>
              <option value="Pending">Pending</option>
              <option value="Not Sent">Not Sent</option>
            </select>

            <select
              value={responseFilter}
              onChange={(e) => setResponseFilter(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-xs focus:border-[#1749C8] focus:outline-none"
            >
              <option value="">All Responses</option>
              {CLIENT_RESPONSES.map((cr) => (
                <option key={cr} value={cr}>
                  {cr}
                </option>
              ))}
            </select>

            {(activeFiltersCount > 0 || search) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
          )}
        </div>

        {/* Empty State */}
        {filteredLeads.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] p-12 text-center">
            <p className="text-sm font-semibold">No leads match your filters</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Try clearing filters or add a new lead to get started.
            </p>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="btn-press mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Add New Lead
            </button>
          </div>
        ) : viewMode === "table" ? (
          /* Table View (Desktop) + Card fallback on mobile */
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-[var(--bg-muted)]/70 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Brand</th>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last Contact</th>
                    <th className="px-4 py-3">Next Follow-up</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                  {filteredLeads.map((lead) => {
                    const phone = getPrimaryPhone(lead.id);
                    const nextFu = getNextFollowUpDate(
                      lead.id,
                      lead.next_action_date
                    );
                    return (
                      <tr
                        key={lead.id}
                        className="even:bg-[var(--bg-app)]/55 hover:bg-[var(--bg-muted)]/60 transition-colors"
                      >
                        <td className="px-4 py-3.5 text-xs font-mono font-medium text-[var(--text-muted)] whitespace-nowrap">
                          {lead.lead_number}
                        </td>
                        <td className="px-4 py-3.5 font-semibold">
                          <Link
                            href={`/leads/${lead.id}`}
                            className="hover:text-[#1749C8] hover:underline"
                          >
                            {lead.company_name}
                          </Link>
                          {!lead.next_action &&
                            lead.lead_status !== "Converted" &&
                            lead.lead_status !== "Lost" && (
                              <span
                                className="ml-2 inline-block h-2 w-2 rounded-full bg-amber-500"
                                title="Missing next action"
                              />
                            )}
                        </td>
                        <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                          {lead.brand_name || "—"}
                        </td>
                        <td className="px-4 py-3.5">
                          {lead.business_category_name}
                        </td>
                        <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                          {lead.location}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums whitespace-nowrap">
                          {phone !== "—" ? (
                            <div className="inline-flex items-center gap-2">
                              <a
                                href={`tel:${phone.replace(/\s+/g, "")}`}
                                className="inline-flex items-center gap-1 font-medium text-[#1749C8] hover:underline"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                {phone}
                              </a>
                              <a
                                href={`https://wa.me/${phone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                title="Open WhatsApp"
                                className="text-emerald-600 hover:text-emerald-700"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                          {lead.lead_source_name}
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={lead.lead_status}
                            onChange={(e) => {
                              changeLeadStatus(
                                lead.id,
                                e.target.value as LeadStage
                              );
                              toast.success(
                                `${lead.company_name} → ${e.target.value}`
                              );
                            }}
                            aria-label={`Change stage for ${lead.company_name}`}
                            className={`rounded-lg border px-2 py-1 text-xs font-semibold focus:outline-none cursor-pointer ${STAGE_STYLES[lead.lead_status]}`}
                          >
                            {LEAD_STAGES.map((st) => (
                              <option
                                key={st}
                                value={st}
                                className="bg-[var(--bg-card)] text-[var(--text-primary)]"
                              >
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {formatDate(lead.last_contacted_at)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {formatDate(nextFu)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <Link
                            href={`/leads/${lead.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--bg-muted)]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[var(--border-subtle)]">
              {filteredLeads.map((lead) => {
                const phone = getPrimaryPhone(lead.id);
                return (
                  <div key={lead.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          {lead.lead_number}
                        </span>
                        <Link
                          href={`/leads/${lead.id}`}
                          className="block font-semibold text-sm hover:text-[#1749C8]"
                        >
                          {lead.company_name}
                          {lead.brand_name ? ` · ${lead.brand_name}` : ""}
                        </Link>
                        <p className="text-xs text-[var(--text-muted)]">
                          {lead.business_category_name} · {lead.location}
                        </p>
                      </div>
                      <LeadStageBadge stage={lead.lead_status} />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      {phone !== "—" ? (
                        <a
                          href={`tel:${phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1749C8]/10 px-2.5 py-1.5 text-xs font-semibold text-[#1749C8]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {phone}
                        </a>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">
                          No phone
                        </span>
                      )}
                      <Link
                        href={`/leads/${lead.id}`}
                        className="text-xs font-semibold text-[#1749C8]"
                      >
                        View Details →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Compact List View */
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] divide-y divide-[var(--border-subtle)]">
            {filteredLeads.map((lead) => (
              <Link
                key={lead.id}
                href={`/leads/${lead.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-muted)]/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    {lead.lead_number}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {lead.company_name}
                      {lead.brand_name ? (
                        <span className="text-[var(--text-muted)] font-normal">
                          {" "}
                          ({lead.brand_name})
                        </span>
                      ) : null}
                    </p>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {lead.business_category_name} · {lead.location} ·{" "}
                      {lead.lead_source_name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ClientResponseBadge response={lead.client_response} />
                  <LeadStageBadge stage={lead.lead_status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Date Range Export Modal */}
      {dateRangeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDateRangeModal(false)}
          />
          <form
            onSubmit={handleRangeExport}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-bold">
              EXPORT DATE RANGE
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Created From
                </label>
                <input
                  type="date"
                  value={exportFrom}
                  onChange={(e) => setExportFrom(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Created To
                </label>
                <input
                  type="date"
                  value={exportTo}
                  onChange={(e) => setExportTo(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDateRangeModal(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white"
              >
                Download XLSX
              </button>
            </div>
          </form>
        </div>
      )}

      <AddLeadModal open={addOpen} onClose={() => setAddOpen(false)} />
    </AppShell>
  );
}

export default function LeadsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading leads...</div>}>
      <LeadsPageContent />
    </Suspense>
  );
}
