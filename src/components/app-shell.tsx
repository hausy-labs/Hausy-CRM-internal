"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarClock,
  LayoutDashboard,
  Menu,
  Moon,
  PhoneCall,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  X,
  AlertTriangle,
  Clock,
  Calendar,
} from "lucide-react";
import { HausyMark } from "./hausy-logo";
import { useTheme } from "./theme-provider";
import { useCRM } from "@/lib/crm-store";
import { cn, isOverdue, isToday } from "@/lib/utils";
import { LeadStageBadge } from "./status-badge";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "All Leads", icon: Users },
  { href: "/follow-ups", label: "Follow-ups & Meetings", icon: CalendarClock },
  { href: "/calls", label: "Call History", icon: PhoneCall },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  children,
  onOpenAddLead,
}: {
  children: React.ReactNode;
  onOpenAddLead?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { leads, contacts, followUps, meetings, isDemoMode, profile } =
    useCRM();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        if (onOpenAddLead) {
          onOpenAddLead();
        } else {
          router.push("/leads?new=1");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpenAddLead, router]);

  // Global search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return leads
      .filter((l) => {
        if (l.is_archived) return false;
        const leadContacts = contacts.filter((c) => c.lead_id === l.id);
        return (
          l.company_name.toLowerCase().includes(q) ||
          (l.brand_name && l.brand_name.toLowerCase().includes(q)) ||
          l.lead_number.toLowerCase().includes(q) ||
          l.business_category_name.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q) ||
          leadContacts.some((c) => c.phone_number.toLowerCase().includes(q))
        );
      })
      .slice(0, 6);
  }, [searchQuery, leads, contacts]);

  // Notifications / Alerts count
  const alerts = useMemo(() => {
    const overdueFus = followUps.filter(
      (f) => f.status === "Pending" && isOverdue(f.due_date)
    );
    const todayFus = followUps.filter(
      (f) => f.status === "Pending" && isToday(f.due_date)
    );
    const todayMtgs = meetings.filter(
      (m) => m.status === "Scheduled" && isToday(m.meeting_date)
    );
    const missingNextAction = leads.filter(
      (l) =>
        !l.is_archived &&
        l.lead_status !== "Converted" &&
        l.lead_status !== "Lost" &&
        !l.next_action
    );
    return {
      overdueFus,
      todayFus,
      todayMtgs,
      missingNextAction,
      total:
        overdueFus.length +
        todayFus.length +
        todayMtgs.length +
        missingNextAction.length,
    };
  }, [followUps, meetings, leads]);

  const handleAddLeadClick = () => {
    if (onOpenAddLead) {
      onOpenAddLead();
    } else {
      router.push("/leads?new=1");
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] text-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <Link
          href="/"
          className="flex items-center gap-3"
          onClick={() => setMobileNavOpen(false)}
        >
          <HausyMark className="h-8 w-8" variant="on-dark" />
          <div className="leading-tight">
            <div className="font-display text-sm font-bold tracking-wider text-white">
              HAUSY
            </div>
            <div className="text-[11px] font-medium text-white/65">
              Lead Tracker
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Add New Lead CTA */}
      <div className="px-4 pt-4 pb-2">
        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            handleAddLeadClick();
          }}
          className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-[#C6FF00] px-3.5 py-2.5 text-sm font-semibold text-[#080D12] shadow-sm hover:bg-[#b8ee00] cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Add New Lead</span>
        </button>
      </div>

      {/* Navigation */}
      <div className="px-3 py-3 flex-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-white/45">
          Workspace
        </div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-[#1749C8] text-white shadow-sm"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#C6FF00]" : "text-white/65"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / Mode indicator */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {profile.full_name}
            </p>
            <p className="truncate text-[11px] text-white/60">
              {isDemoMode ? "Local Mode (No DB)" : "Supabase Connected"}
            </p>
          </div>
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              isDemoMode ? "bg-[#C6FF00]" : "bg-emerald-400"
            )}
            title={isDemoMode ? "Local Demo Mode" : "Connected"}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Fixed Sidebar (240px) */}
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-60 min-w-0">
        {/* Global Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/90 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search company, brand, phone, city... (Ctrl+K)"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#1749C8] focus:outline-none"
              />
              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-lg overflow-hidden z-40">
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-[var(--text-muted)]">
                      No matching leads found.
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--border-subtle)]">
                      {searchResults.map((l) => (
                        <li key={l.id}>
                          <Link
                            href={`/leads/${l.id}`}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[var(--bg-muted)]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {l.company_name}
                                {l.brand_name ? (
                                  <span className="text-[var(--text-muted)] font-normal">
                                    {" "}
                                    · {l.brand_name}
                                  </span>
                                ) : null}
                              </p>
                              <p className="truncate text-xs text-[var(--text-muted)]">
                                {l.lead_number} · {l.business_category_name} ·{" "}
                                {l.location}
                              </p>
                            </div>
                            <LeadStageBadge stage={l.lead_status} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Global Actions */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="btn-press rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
              aria-label="Toggle theme"
              title={
                theme === "light"
                  ? "Switch to Dark Mode"
                  : "Switch to Light Mode"
              }
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="btn-press relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {alerts.total > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1749C8] px-1 text-[10px] font-bold text-white tabular-nums">
                    {alerts.total}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 shadow-xl z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Attention Needed
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 space-y-2 max-h-72 overflow-y-auto text-xs">
                    {alerts.total === 0 ? (
                      <p className="py-4 text-center text-[var(--text-muted)]">
                        All caught up! No pending alerts.
                      </p>
                    ) : (
                      <>
                        {alerts.overdueFus.length > 0 && (
                          <Link
                            href="/follow-ups?tab=overdue"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg bg-red-500/10 p-2.5 text-red-600 dark:text-red-400 hover:bg-red-500/15"
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            <span>
                              <strong>{alerts.overdueFus.length}</strong> overdue
                              follow-up(s)
                            </span>
                          </Link>
                        )}
                        {alerts.todayFus.length > 0 && (
                          <Link
                            href="/follow-ups?tab=today"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg bg-amber-500/10 p-2.5 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15"
                          >
                            <Clock className="h-4 w-4 shrink-0" />
                            <span>
                              <strong>{alerts.todayFus.length}</strong>{" "}
                              follow-up(s) due today
                            </span>
                          </Link>
                        )}
                        {alerts.todayMtgs.length > 0 && (
                          <Link
                            href="/follow-ups?tab=meetings"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg bg-blue-500/10 p-2.5 text-[#1749C8] dark:text-blue-300 hover:bg-blue-500/15"
                          >
                            <Calendar className="h-4 w-4 shrink-0" />
                            <span>
                              <strong>{alerts.todayMtgs.length}</strong>{" "}
                              meeting(s) scheduled today
                            </span>
                          </Link>
                        )}
                        {alerts.missingNextAction.length > 0 && (
                          <Link
                            href="/leads"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg bg-[var(--bg-muted)] p-2.5 text-[var(--text-secondary)] hover:opacity-90"
                          >
                            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                            <span>
                              <strong>{alerts.missingNextAction.length}</strong>{" "}
                              active lead(s) missing next action
                            </span>
                          </Link>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
