import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Youth Executive Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  if (!isSupabaseConfigured()) {
    redirect("/admin/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    redirect("/admin/login");
  }

  const [profilesRes, recsRes, requestsRes, tokensRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("recommendations")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("service_requests")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("profile_edit_tokens").select("profile_id, token"),
  ]);

  const editTokens: Record<string, string> = {};
  for (const row of tokensRes.data ?? []) {
    if (row.profile_id && row.token) {
      editTokens[row.profile_id] = row.token;
    }
  }

  return (
    <AdminDashboard
      userEmail={user.email ?? "Executive"}
      profiles={profilesRes.data ?? []}
      recommendations={recsRes.data ?? []}
      serviceRequests={requestsRes.data ?? []}
      editTokens={editTokens}
    />
  );
}
