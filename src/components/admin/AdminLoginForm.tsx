"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface AdminLoginFormProps {
  nextPath: string;
}

export function AdminLoginForm({ nextPath }: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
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

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-brand-primary">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
        Youth Executive Sign In
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Sign in to review profiles, verify recommendations, and manage service
        requests.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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
            placeholder="executive@example.com"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-password"
            className="block text-sm font-semibold text-slate-900"
          >
            Password
          </label>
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
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-semibold text-white transition-transform duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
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
