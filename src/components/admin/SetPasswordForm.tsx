"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface SetPasswordFormProps {
  userEmail: string;
}

export function SetPasswordForm({ userEmail }: SetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError(
        "Password updates are temporarily unavailable. Please try again later.",
      );
      return;
    }

    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Check both fields and try again.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        const lowerMessage = updateError.message.toLowerCase();
        if (lowerMessage.includes("different from the old password")) {
          setError("Choose a new password different from your current one.");
        } else {
          setError(
            "Could not save your password right now. Request a fresh link and try again.",
          );
        }
        setSubmitting(false);
        return;
      }

      setSuccess(true);
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Could not save your password right now. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="liquid-glass-card rounded-2xl p-6 sm:p-8">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-brand-primary">
        <KeyRound className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
        Set your password
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Create a password for {userEmail} to access KingdomLink Admin.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="admin-new-password"
            className="block text-sm font-semibold text-slate-900"
          >
            New Password
          </label>
          <div className="relative">
            <input
              id="admin-new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              disabled={submitting || success}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pr-12 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none disabled:opacity-60 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-0 right-0 inline-flex h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-slate-600 transition-[transform,color] duration-150 ease-[var(--ease-out)] hover:text-slate-900 active:scale-[0.97]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-confirm-password"
            className="block text-sm font-semibold text-slate-900"
          >
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="admin-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              disabled={submitting || success}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pr-12 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none disabled:opacity-60 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              aria-pressed={showConfirmPassword}
              className="absolute top-0 right-0 inline-flex h-[44px] min-w-[44px] items-center justify-center rounded-r-xl text-slate-600 transition-[transform,color] duration-150 ease-[var(--ease-out)] hover:text-slate-900 active:scale-[0.97]"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Password saved. Opening admin dashboard...</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting || success}
          className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          <span>{submitting ? "Saving..." : "Save password"}</span>
        </button>
      </form>
    </div>
  );
}
