"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Download,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCRM } from "@/lib/crm-store";
import { exportLeadsToXlsx } from "@/lib/export-xlsx";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function SettingsPage() {
  const router = useRouter();
  const {
    leads,
    contacts,
    documents,
    followUps,
    meetings,
    settings,
    profile,
    isDemoMode,
    updateSettings,
    updateProfile,
    resetDemoData,
  } = useCRM();

  const [fullName, setFullName] = useState(profile.full_name);
  const [dailyTarget, setDailyTarget] = useState(
    String(settings.dailyOutreachTarget)
  );
  const [workingDays, setWorkingDays] = useState<string[]>(
    settings.workingDays
  );
  const [timezone, setTimezone] = useState(settings.timezone);
  const [dateFormat, setDateFormat] = useState(settings.dateFormat);

  const [newCategory, setNewCategory] = useState("");
  const [newSource, setNewSource] = useState("");
  const [newReason, setNewReason] = useState("");
  const [newAction, setNewAction] = useState("");

  const toggleDay = (day: string) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Math.max(1, Number.parseInt(dailyTarget, 10) || 10);
    await Promise.all([
      updateProfile({
        full_name: fullName.trim() || "Owner",
        daily_outreach_target: targetNum,
        working_days: workingDays,
        timezone,
        date_format: dateFormat,
      }),
      updateSettings({
        dailyOutreachTarget: targetNum,
        workingDays,
        timezone,
        dateFormat,
      }),
    ]);
    toast.success("Settings saved");
  };

  const addListItem = (
    key:
      | "businessCategories"
      | "leadSources"
      | "rejectionReasons"
      | "nextActionOptions",
    value: string,
    clear: () => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (settings[key].includes(trimmed)) {
      toast.error("Already exists");
      return;
    }
    updateSettings({ [key]: [...settings[key], trimmed] });
    clear();
    toast.success(`Added "${trimmed}"`);
  };

  const removeListItem = (
    key:
      | "businessCategories"
      | "leadSources"
      | "rejectionReasons"
      | "nextActionOptions",
    value: string
  ) => {
    updateSettings({
      [key]: settings[key].filter((item) => item !== value),
    });
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    toast.success("Signed out");
    router.push("/login");
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-sm focus:border-[#1749C8] focus:outline-none";

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#102B63] dark:text-white">
            SETTINGS
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Configure outreach targets, categories, lead sources, and account
            preferences.
          </p>
        </div>

        {/* General, Outreach & Account */}
        <form
          onSubmit={handleSaveGeneral}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-5"
        >
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Outreach Target & General Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Owner / Display Name
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Daily Outreach Target (Unique Leads)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={dailyTarget}
                onChange={(e) => setDailyTarget(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Timezone
              </label>
              <input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Date Format
              </label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value)}
                className={inputClass}
              >
                <option value="MMM d, yyyy">Dec 1, 2026</option>
                <option value="dd/MM/yyyy">01/12/2026</option>
                <option value="yyyy-MM-dd">2026-12-01</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2">
              Working Days
            </label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const active = workingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`btn-press rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      active
                        ? "bg-[#1749C8] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1749C8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#133da8] cursor-pointer"
            >
              <Save className="h-4 w-4" /> Save Preferences
            </button>
          </div>
        </form>

        {/* Configurable Lists */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(
            [
              {
                title: "Business Categories",
                key: "businessCategories" as const,
                val: newCategory,
                setVal: setNewCategory,
                placeholder: "Add category...",
              },
              {
                title: "Lead Sources",
                key: "leadSources" as const,
                val: newSource,
                setVal: setNewSource,
                placeholder: "Add source...",
              },
              {
                title: "Rejection Reasons",
                key: "rejectionReasons" as const,
                val: newReason,
                setVal: setNewReason,
                placeholder: "Add rejection reason...",
              },
              {
                title: "Next Action Options",
                key: "nextActionOptions" as const,
                val: newAction,
                setVal: setNewAction,
                placeholder: "Add next action...",
              },
            ] as const
          ).map((cfg) => (
            <div
              key={cfg.key}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3"
            >
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">{cfg.title}</h3>
              <div className="flex gap-2">
                <input
                  value={cfg.val}
                  onChange={(e) => cfg.setVal(e.target.value)}
                  placeholder={cfg.placeholder}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() =>
                    addListItem(cfg.key, cfg.val, () => cfg.setVal(""))
                  }
                  className="btn-press rounded-xl bg-[#1749C8] px-3 py-2 text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {settings[cfg.key].map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-1 text-xs"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeListItem(cfg.key, item)}
                      className="text-[var(--text-muted)] hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Data Management & Connection */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Data Management & Account
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Status:{" "}
                <strong>
                  {isDemoMode
                    ? "Local Mode (add .env.local for Supabase)"
                    : "Connected to Supabase PostgreSQL"}
                </strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  exportLeadsToXlsx({
                    leads,
                    contacts,
                    documents,
                    followUps,
                    meetings,
                  });
                  toast.success("Full backup exported to XLSX");
                }}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#1749C8]" />
                Export All Data (XLSX)
              </button>

              {isDemoMode && (
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    toast.success("Local data cleared");
                  }}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" /> Clear Local Data
                </button>
              )}

              {isSupabaseConfigured() ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              ) : (
                <Link
                  href="/login"
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#102B63] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Login / Connect
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
