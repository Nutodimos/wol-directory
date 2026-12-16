import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

interface AdminLoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  not_admin: "This account does not have admin access.",
  invalid_link:
    "This link has expired or is invalid. Request a new password reset link below.",
};

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const { next, error } = await searchParams;
  const safeNext =
    next && next.startsWith("/admin") && !next.startsWith("//")
      ? next
      : "/admin";
  const initialError = error ? (LOGIN_ERROR_MESSAGES[error] ?? null) : null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: isAdmin } = await supabase.rpc("is_admin");
      if (isAdmin === true) {
        redirect("/admin");
      }
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 transition-[transform,color] duration-150 ease-[var(--ease-out)] hover:text-slate-900 active:scale-[0.97]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to directory</span>
      </Link>

      <AdminLoginForm nextPath={safeNext} initialError={initialError} />
    </div>
  );
}
