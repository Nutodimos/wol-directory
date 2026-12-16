"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Loader2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { requestAdminPasswordReset } from "@/app/admin/actions";

interface AdminLoginFormProps {
  nextPath: string;
  initialError?: string | null;
}

export function AdminLoginForm({
  nextPath,
  initialError = null,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode: "signin" | "reset") {
    setMode(nextMode);
    setError(null);
    setResetMessage(null);
  }

  async function handleSignInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError(
        "Sign-in is temporarily unavailable. Contact the technical team.",
      );
      return;
    }

    if (!email.trim() || !password) {
      setError("Enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError("Invalid email or password. Please try again.");
        setSubmitting(false);
        return;
      }

      const { data: isAdmin } = await supabase.rpc("is_admin");
      if (isAdmin !== true) {
        await supabase.auth.signOut();
        setError("This account does not have admin access.");
        setSubmitting(false);
        return;
      }

      const safeTarget =
        nextPath.startsWith("/admin") && !nextPath.startsWith("//")
          ? nextPath
          : "/admin";

      router.push(safeTarget);
      router.refresh();
    } catch {
      setError("Could not sign in right now. Please try again.");
      setSubmitting(false);
    }
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResetMessage(null);

    if (!isSupabaseConfigured()) {
      setError(
        "Password reset is temporarily unavailable. Contact the technical team.",
      );
      return;
    }

    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await requestAdminPasswordReset({ email: email.trim() });
      if (!result.ok) {
        setError(result.error);
      } else {
        setResetMessage(result.message);
      }
    } catch {
      setError("Could not send a reset link right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (mode === "reset") {
    return (
      <div className="liquid-glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-brand-primary">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
          Reset your password
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your admin email address and we will send you a link to set a
          new password.
        </p>

        <form
          onSubmit={handleResetSubmit}
          noValidate
          className="mt-6 space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="admin-reset-email"
              className="block text-sm font-semibold text-slate-900"
            >
              Email Address
            </label>
            <input
              id="admin-reset-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          ) : null}

          {resetMessage ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{resetMessage}</span>
            </div>
          ) : null}

          <div className="space-y-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{submitting ? "Sending link..." : "Send reset link"}</span>
            </button>

            <button
              type="button"
              onClick={() => switchMode("signin")}
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 hover:text-slate-900 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Back to sign in
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="liquid-glass-card rounded-2xl p-6 sm:p-8">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-brand-primary">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
        KingdomLink Admin Sign In
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Sign in to review profiles, verify recommendations, and manage service
        requests.
      </p>

      <form
        onSubmit={handleSignInSubmit}
        noValidate
        className="mt-6 space-y-4"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="admin-email"
            className="block text-sm font-semibold text-slate-900"
          >
            Email Address
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="admin-password"
              className="block text-sm font-semibold text-slate-900"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => switchMode("reset")}
              className="-my-2 inline-flex min-h-[44px] items-center px-1 text-sm font-medium text-brand-primary transition-[transform,color] duration-150 ease-[var(--ease-out)] hover:text-brand-primary-hover active:scale-[0.97]"
            >
              Forgot password?
            </button>
          </div>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
          />
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          <span>{submitting ? "Signing in..." : "Sign In"}</span>
        </button>
      </form>
    </div>
  );
}
