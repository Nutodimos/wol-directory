import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminServiceConfigured } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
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

  const [profilesRes, recsRes, requestsRes, tokensRes, adminsRes, isSuperAdminRes] =
    await Promise.all([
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
      (async () => {
        const res = await supabase
          .from("admin_users")
          .select("user_id, email, role, created_at")
          .order("created_at", { ascending: true });
        if (res.error?.code === "42703") {
          return supabase
            .from("admin_users")
            .select("user_id, email, created_at")
            .order("created_at", { ascending: true });
        }
        return res;
      })(),
      supabase.rpc("is_super_admin"),
    ]);

  const isSuperAdmin = !isSuperAdminRes.error && isSuperAdminRes.data === true;

  const editTokens: Record<string, string> = {};
  for (const row of tokensRes.data ?? []) {
    if (row.profile_id && row.token) {
      editTokens[row.profile_id] = row.token;
    }
  }

  const admins =
    adminsRes.data && adminsRes.data.length > 0
      ? adminsRes.data
      : [
          {
            user_id: user.id,
            email: user.email ?? "Admin",
            role: isSuperAdmin ? ("super_admin" as const) : ("admin" as const),
            created_at: user.created_at ?? new Date().toISOString(),
          },
        ];

  return (
    <AdminDashboard
      userEmail={user.email ?? "Admin"}
      currentUserId={user.id}
      isSuperAdmin={isSuperAdmin}
      profiles={profilesRes.data ?? []}
      recommendations={recsRes.data ?? []}
      serviceRequests={requestsRes.data ?? []}
      editTokens={editTokens}
      admins={admins}
      teamManagementEnabled={isAdminServiceConfigured()}
    />
  );
}
