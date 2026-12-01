"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Circle,
  FileText,
  IndianRupee,
  Plus,
  Receipt,
  Upload,
} from "lucide-react";
import { useCRM } from "@/lib/crm-store";
import { formatDate, todayISO } from "@/lib/utils";
import {
  DOCUMENT_STATUSES,
  DocumentStatus,
  DocumentType,
  Lead,
  PAYMENT_MODES,
  PAYMENT_STAGES,
  PaymentMode,
  PaymentStage,
} from "@/types/crm";
import { DocumentStatusBadge } from "./status-badge";

const MILESTONES = [
  { key: "quote_uploaded_at", label: "Quote Uploaded" },
  { key: "advance_received_at", label: "Advance Received" },
  { key: "project_completed_at", label: "Project Completed" },
  { key: "project_handover_at", label: "Project Handover" },
  { key: "full_payment_received_at", label: "Full Payment Received" },
] as const;

export function LeadDeliveryPanel({ lead }: { lead: Lead }) {
  const {
    documents,
    payments,
    addDocument,
    updateDocumentStatus,
    addPayment,
    toggleDeliveryMilestone,
  } = useCRM();

  const scopeAndQuotes = useMemo(
    () =>
      documents
        .filter((d) => d.lead_id === lead.id)
        .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at)),
    [documents, lead.id]
  );

  const leadPayments = useMemo(
    () =>
      payments
        .filter((p) => p.lead_id === lead.id)
        .sort((a, b) => b.payment_date.localeCompare(a.payment_date)),
    [payments, lead.id]
  );

  const totalQuoted = useMemo(
    () =>
      scopeAndQuotes
        .filter((d) => d.document_type === "Quotation" && d.quote_amount)
        .reduce((sum, d) => sum + Number(d.quote_amount ?? 0), 0),
    [scopeAndQuotes]
  );

  const totalPaid = useMemo(
    () => leadPayments.reduce((sum, p) => sum + Number(p.amount), 0),
    [leadPayments]
  );

  const balance = Math.max(0, totalQuoted - totalPaid);

  // Scope / Quote Upload Form
  const [uploadMode, setUploadMode] = useState<
    null | "Project Scope" | "Quotation"
  >(null);
  const [docName, setDocName] = useState("");
  const [versionLabel, setVersionLabel] = useState("v1");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [docStatus, setDocStatus] = useState<DocumentStatus>("Sent");
  const [docNotes, setDocNotes] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);

  // Payment Form
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payStage, setPayStage] = useState<PaymentStage>("Advance");
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayISO());
  const [payMode, setPayMode] = useState<PaymentMode>("Bank Transfer");
  const [payNotes, setPayNotes] = useState("");
  const [payFile, setPayFile] = useState<File | null>(null);

  const openScopeOrQuoteForm = (type: "Project Scope" | "Quotation") => {
    const existingCount = scopeAndQuotes.filter(
      (d) => d.document_type === type
    ).length;
    setVersionLabel(`v${existingCount + 1}`);
    setDocName("");
    setQuoteAmount("");
    setDocNotes("");
    setDocFile(null);
    setDocStatus("Sent");
    setUploadMode(type);
  };

  const handleSaveScopeOrQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadMode) return;
    const finalName =
      docName.trim() ||
      docFile?.name ||
      `${uploadMode === "Quotation" ? "Quote" : "Scope"}_${versionLabel}`;

    const parsedAmount =
      uploadMode === "Quotation" && quoteAmount.trim()
        ? Number.parseFloat(quoteAmount)
        : null;

    await addDocument(
      {
        lead_id: lead.id,
        document_name: finalName,
        document_type: uploadMode as DocumentType,
        version_label: versionLabel.trim() || "v1",
        quote_amount:
          parsedAmount !== null && !Number.isNaN(parsedAmount)
            ? parsedAmount
            : null,
        file_path: null,
        file_size: docFile?.size ?? null,
        mime_type: docFile?.type ?? null,
        document_status: docStatus,
        sent_at: docStatus === "Sent" ? new Date().toISOString() : null,
        notes: docNotes.trim() || null,
      },
      docFile
    );

    toast.success(`${uploadMode} (${versionLabel}) saved`);
    setUploadMode(null);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number.parseFloat(payAmount);
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }

    await addPayment(
      {
        lead_id: lead.id,
        payment_stage: payStage,
        amount: amountNum,
        payment_date: payDate,
        payment_mode: payMode,
        receipt_name: payFile?.name ?? null,
        receipt_path: null,
        notes: payNotes.trim() || null,
      },
      payFile
    );

    toast.success(`${payStage} payment recorded`);
    setPayAmount("");
    setPayNotes("");
    setPayFile(null);
    setPaymentOpen(false);
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm focus:border-[#1749C8] focus:outline-none";

  const completedCount = MILESTONES.filter((m) => Boolean(lead[m.key])).length;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5">
      {/* Header + Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#102B63] dark:text-white">
            Project Scope, Quotes & Payments
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Track scope revisions, quote add-ons, delivery ticks, and payments.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-[#1749C8]/10 px-3 py-1 text-xs font-semibold text-[#1749C8] dark:bg-blue-500/20 dark:text-blue-300 tabular-nums self-start sm:self-auto">
          {completedCount} / {MILESTONES.length} Milestones
        </span>
      </div>

      {/* 5 Milestone Ticks */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {MILESTONES.map((m) => {
          const ts = lead[m.key];
          const done = Boolean(ts);
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => {
                toggleDeliveryMilestone(lead.id, m.key);
                toast.success(
                  done
                    ? `Unchecked "${m.label}"`
                    : `Completed "${m.label}"`
                );
              }}
              className={`btn-press flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                done
                  ? "border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                  : "border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:border-[#1749C8]/50"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                {done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                )}
                <span className="leading-tight">{m.label}</span>
              </div>
              <span className="text-[10px] text-[var(--text-muted)] tabular-nums pl-5">
                {done ? formatDate(ts) : "Tap to tick"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-3 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5 text-xs">
        <div>
          <span className="text-[var(--text-muted)] block">Total Quoted</span>
          <strong className="text-sm font-bold tabular-nums">
            ₹{totalQuoted.toLocaleString()}
          </strong>
        </div>
        <div>
          <span className="text-[var(--text-muted)] block">Total Paid</span>
          <strong className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            ₹{totalPaid.toLocaleString()}
          </strong>
        </div>
        <div>
          <span className="text-[var(--text-muted)] block">Balance Due</span>
          <strong className="text-sm font-bold text-[#1749C8] dark:text-blue-400 tabular-nums">
            ₹{balance.toLocaleString()}
          </strong>
        </div>
      </div>

      {/* Scope, Quotes & Documents */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Scope, Quotes & Documents ({scopeAndQuotes.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openScopeOrQuoteForm("Project Scope")}
              className="btn-press inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#1749C8]" /> Upload Scope
            </button>
            <button
              type="button"
              onClick={() => openScopeOrQuoteForm("Quotation")}
              className="btn-press inline-flex items-center gap-1 rounded-lg bg-[#1749C8] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#133da8] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Quote / Revision
            </button>
          </div>
        </div>

        {uploadMode && (
          <form
            onSubmit={handleSaveScopeOrQuote}
            className="rounded-xl border border-[#1749C8]/30 bg-[var(--bg-app)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1749C8]">
                {uploadMode === "Quotation"
                  ? "Upload Quotation / Scope-Change Quote"
                  : "Upload Project Module / Scope"}
              </span>
              <button
                type="button"
                onClick={() => setUploadMode(null)}
                className="text-xs text-[var(--text-muted)] hover:underline"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                placeholder={`${uploadMode} title / file name`}
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                className={inputClass}
              />
              <input
                placeholder="Version (e.g. v1, v2 - Add-on)"
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                className={inputClass}
              />
              {uploadMode === "Quotation" ? (
                <input
                  type="number"
                  min={0}
                  step="any"
                  placeholder="Quote amount (₹)"
                  value={quoteAmount}
                  onChange={(e) => setQuoteAmount(e.target.value)}
                  className={inputClass}
                />
              ) : (
                <select
                  value={docStatus}
                  onChange={(e) =>
                    setDocStatus(e.target.value as DocumentStatus)
                  }
                  className={inputClass}
                >
                  {DOCUMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="file"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                className="text-xs text-[var(--text-muted)]"
              />
              <input
                placeholder="Scope change notes (optional)"
                value={docNotes}
                onChange={(e) => setDocNotes(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="btn-press rounded-lg bg-[#1749C8] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Save {uploadMode}
              </button>
            </div>
          </form>
        )}

        {scopeAndQuotes.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No project scope or quotation uploaded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {scopeAndQuotes.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <FileText className="h-3.5 w-3.5 text-[#1749C8] shrink-0" />
                    <span className="font-semibold truncate">
                      {doc.document_name}
                    </span>
                    <span className="rounded bg-[#102B63]/10 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">
                      {doc.version_label || "v1"}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {doc.document_type}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] pl-5">
                    {doc.quote_amount
                      ? `₹${Number(doc.quote_amount).toLocaleString()} · `
                      : ""}
                    {formatDate(doc.uploaded_at)}
                    {doc.notes ? ` · ${doc.notes}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <DocumentStatusBadge status={doc.document_status} />
                  {doc.document_status !== "Sent" && (
                    <button
                      type="button"
                      onClick={() => {
                        updateDocumentStatus(doc.id, "Sent");
                        toast.success("Marked as Sent");
                      }}
                      className="text-[11px] font-semibold text-[#1749C8] hover:underline"
                    >
                      Mark Sent
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Ledger */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Payments & Receipts ({leadPayments.length})
          </h3>
          <button
            type="button"
            onClick={() => setPaymentOpen((v) => !v)}
            className="btn-press inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <IndianRupee className="h-3.5 w-3.5" /> Record Payment
          </button>
        </div>

        {paymentOpen && (
          <form
            onSubmit={handleSavePayment}
            className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-[var(--bg-app)] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select
                value={payStage}
                onChange={(e) => setPayStage(e.target.value as PaymentStage)}
                className={inputClass}
              >
                {PAYMENT_STAGES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                min={1}
                step="any"
                placeholder="Amount (₹)"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className={inputClass}
              />
              <input
                required
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className={inputClass}
              />
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                className={inputClass}
              >
                {PAYMENT_MODES.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="file"
                onChange={(e) => setPayFile(e.target.files?.[0] ?? null)}
                className="text-xs text-[var(--text-muted)]"
              />
              <input
                placeholder="Payment reference / notes"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentOpen(false)}
                className="text-xs text-[var(--text-muted)] px-3 py-1.5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-press rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Save Payment
              </button>
            </div>
          </form>
        )}

        {leadPayments.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">
            No advance or final payments recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {leadPayments.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span className="font-bold tabular-nums">
                      ₹{Number(p.amount).toLocaleString()}
                    </span>
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      {p.payment_stage}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {p.payment_mode}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] pl-5">
                    {formatDate(p.payment_date)}
                    {p.receipt_name ? ` · Receipt: ${p.receipt_name}` : ""}
                    {p.notes ? ` · ${p.notes}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
