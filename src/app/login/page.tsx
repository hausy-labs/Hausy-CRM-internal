"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { HausyMark } from "@/components/hausy-logo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Lock, Mail, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  const supabaseReady = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseReady) {
      toast.info("Supabase keys not set yet — opening in Demo Mode.");
      router.push("/");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        toast.success("Signed in successfully");
        router.push("/");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName || email.split("@")[0] },
          },
        });
        if (error) throw error;
        toast.success("Account created! Check your email or sign in.");
        setMode("signin");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--bg-app)]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#102B63] p-12 text-white relative overflow-hidden">
        <div className="flex items-center gap-3.5">
          <HausyMark className="h-10 w-10" variant="on-dark" />
          <div>
            <div className="font-display text-lg font-bold tracking-wider">
              HAUSY SYSTEM TECHNOLOGIES
            </div>
            <div className="text-xs text-white/65">HOUSE OF AI SYSTEMS</div>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#C6FF00]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C6FF00]" />
            Internal Sales & Lead Management
          </div>
          <h1 className="font-display text-4xl leading-tight">
            LEAD TRACKER.
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Centralize every prospect, record every call and improvement note,
            never miss a follow-up, and turn real outreach data into conversions.
          </p>
        </div>

        <div className="text-xs text-white/50">
          Hausy Lead Tracker · v1.0
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 shadow-sm">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <HausyMark className="h-8 w-8" variant="on-light" />
            <span className="font-display text-base font-bold text-[#102B63] dark:text-white">
              HAUSY LEAD TRACKER
            </span>
          </div>

          <h2 className="text-xl font-semibold">
            {mode === "signin" ? "Sign in to workspace" : "Create owner account"}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {supabaseReady
              ? "Enter your credentials to access your CRM."
              : "Supabase .env.local not configured yet. You can preview in Demo Mode."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Salahudheen"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3.5 py-2.5 text-sm focus:border-[#1749C8] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1.5">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="email"
                  required={supabaseReady}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@hausy.ai"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2.5 pl-9 pr-3 text-sm focus:border-[#1749C8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="password"
                  required={supabaseReady}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] py-2.5 pl-9 pr-3 text-sm focus:border-[#1749C8] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-[#1749C8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#133da8] disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? "Please wait..."
                : mode === "signin"
                ? "Sign In"
                : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {!supabaseReady && (
            <button
              type="button"
              onClick={() => router.push("/")}
              className="btn-press mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--bg-muted)] cursor-pointer"
            >
              Continue in Demo Mode
            </button>
          )}

          {supabaseReady && (
            <div className="mt-5 text-center text-xs text-[var(--text-muted)]">
              {mode === "signin" ? (
                <>
                  Need an account?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className="font-semibold text-[#1749C8] hover:underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="font-semibold text-[#1749C8] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
