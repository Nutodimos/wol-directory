"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type {
  AdminRole,
  ProfileStatus,
  RecommendationStatus,
  ServiceRequestStatus,
} from "@/types/database";
import { createClient } from "@/lib/supabase/server";
import {
  createAdminClient,
  isAdminServiceConfigured,
} from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { sendAdminAuthEmail } from "@/lib/notifications";
import { normalizeNigerianWhatsApp } from "@/lib/phone";

type ActionResult = { ok: true } | { ok: false; error: string };

async function getSiteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (configured) {
    return configured;
  }

  try {
    const headerList = await headers();
    const rawHost =
      headerList.get("x-forwarded-host") ?? headerList.get("host");
    const host = rawHost?.split(",")[0]?.trim();
    if (!host) {
      return "";
    }
    const rawProto = headerList.get("x-forwarded-proto") ?? "https";
    const proto = rawProto.split(",")[0]?.trim() || "https";
    return `${proto}://${host}`;
  } catch {
    return "";
  }
}

async function requireAdmin() {
  if (!isSupabaseConfigured()) {
    return {
      error: "Service configuration is missing." as const,
      supabase: null,
      user: null,
    };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Your session has expired. Please sign in again." as const,
      supabase: null,
      user: null,
    };
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    return {
      error: "You do not have permission to perform this action." as const,
      supabase: null,
      user: null,
    };
  }

  return { error: null, supabase, user };
}

async function requireSuperAdmin() {
  const adminCheck = await requireAdmin();
  if (adminCheck.error || !adminCheck.supabase || !adminCheck.user) {
    return adminCheck;
  }

  const { data: isSuperAdmin } = await adminCheck.supabase.rpc("is_super_admin");
  if (isSuperAdmin !== true) {
    return {
      error: "Only a Super Admin can manage admin access." as const,
      supabase: null,
      user: null,
    };
  }

  return adminCheck;
}

async function updateWithAuditFallback<T>(
  runUpdate: (
    withAudit: boolean,
  ) => PromiseLike<{ data: T[] | null; error: { code?: string; message?: string } | null }>,
) {
  const first = await runUpdate(true);
  if (first.error?.code === "42703") {
    return runUpdate(false);
  }
  return first;
}

export async function signOutAdmin() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

const profileStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected", "paused"]),
  is_verified: z.boolean().optional(),
  slug: z.string().optional(),
});

export async function updateProfileStatus(input: {
  id: string;
  status: ProfileStatus;
  is_verified?: boolean;
  slug?: string;
}): Promise<ActionResult> {
  const parsed = profileStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid profile status request." };
  }

  const { error: authError, supabase, user } = await requireAdmin();
  if (authError || !supabase || !user) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const basePayload: { status: ProfileStatus; is_verified?: boolean } = {
    status: parsed.data.status,
  };
  if (parsed.data.is_verified !== undefined) {
    basePayload.is_verified = parsed.data.is_verified;
  }
  const auditPayload = {
    reviewed_by_email: user.email ?? null,
    reviewed_at: new Date().toISOString(),
  };

  const { data, error } = await updateWithAuditFallback((withAudit) =>
    supabase
      .from("profiles")
      .update(withAudit ? { ...basePayload, ...auditPayload } : basePayload)
      .eq("id", parsed.data.id)
      .select("id, slug"),
  );

  if (error) {
    console.error("Error updating profile status:", error);
    return { ok: false, error: "Could not update profile status." };
  }
  if (!data || data.length === 0) {
    return {
      ok: false,
      error: "Profile not found or permission denied.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/request");
  const slug = parsed.data.slug || data[0].slug;
  if (slug) {
    revalidatePath(`/member/${slug}`);
  }

  return { ok: true };
}

const toggleProfileVerifiedSchema = z.object({
  id: z.string().uuid(),
  is_verified: z.boolean(),
  slug: z.string().optional(),
});

export async function toggleProfileVerified(input: {
  id: string;
  is_verified: boolean;
  slug?: string;
}): Promise<ActionResult> {
  const parsed = toggleProfileVerifiedSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid verification update request." };
  }

  const { error: authError, supabase, user } = await requireAdmin();
  if (authError || !supabase || !user) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const basePayload = { is_verified: parsed.data.is_verified };
  const auditPayload = {
    reviewed_by_email: user.email ?? null,
    reviewed_at: new Date().toISOString(),
  };

  const { data, error } = await updateWithAuditFallback((withAudit) =>
    supabase
      .from("profiles")
      .update(withAudit ? { ...basePayload, ...auditPayload } : basePayload)
      .eq("id", parsed.data.id)
      .select("id, slug"),
  );

  if (error) {
    console.error("Error updating profile verification:", error);
    return { ok: false, error: "Could not update verification status." };
  }
  if (!data || data.length === 0) {
    return {
      ok: false,
      error: "Profile not found or permission denied.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/request");
  const slug = parsed.data.slug || data[0].slug;
  if (slug) {
    revalidatePath(`/member/${slug}`);
  }

  return { ok: true };
}

function normalizePortfolioUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

const quickEditSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().trim().min(2, "Enter full name.").max(100),
  headline: z.string().trim().min(3, "Enter headline.").max(120),
  category: z.string().trim().min(2, "Select category.").max(80),
  phone_whatsapp: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = normalizeNigerianWhatsApp(val);
        return digits.length >= 10 && digits.length <= 15;
      },
      { message: "Enter a valid Nigerian WhatsApp number." },
    ),
  years_experience: z.coerce.number().int().min(0).max(60),
  service_areas: z
    .array(z.string().trim().min(2).max(60))
    .min(1, "Enter at least one service area.")
    .max(12),
  bio: z.string().trim().max(1000),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      { message: "Enter a valid email address." },
    )
    .optional()
    .default(""),
  portfolio_url: z
    .string()
    .trim()
    .transform((val) => normalizePortfolioUrl(val))
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      { message: "Enter a valid portfolio or website URL." },
    )
    .optional()
    .default(""),
  skills: z
    .array(z.string().trim().min(1).max(40))
    .max(15, "Add up to 15 skills.")
    .optional()
    .default([]),
  education: z
    .string()
    .trim()
    .max(300, "Keep education under 300 characters.")
    .optional()
    .default(""),
});

export async function quickEditProfile(input: {
  id: string;
  full_name: string;
  headline: string;
  category: string;
  phone_whatsapp: string;
  years_experience: number;
  service_areas: string[];
  bio: string;
  email?: string;
  portfolio_url?: string;
  skills?: string[];
  education?: string;
}): Promise<ActionResult> {
  const parsed = quickEditSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the profile fields.",
    };
  }

  const { error: authError, supabase, user } = await requireAdmin();
  if (authError || !supabase || !user) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const basePayload = {
    full_name: parsed.data.full_name,
    headline: parsed.data.headline,
    category: parsed.data.category,
    phone_whatsapp: normalizeNigerianWhatsApp(parsed.data.phone_whatsapp),
    years_experience: parsed.data.years_experience,
    service_areas: parsed.data.service_areas,
    bio: parsed.data.bio,
    email: parsed.data.email || null,
    portfolio_url: parsed.data.portfolio_url || null,
    skills: parsed.data.skills,
    education: parsed.data.education || null,
  };
  const auditPayload = {
    reviewed_by_email: user.email ?? null,
    reviewed_at: new Date().toISOString(),
  };

  const { data, error } = await updateWithAuditFallback((withAudit) =>
    supabase
      .from("profiles")
      .update(withAudit ? { ...basePayload, ...auditPayload } : basePayload)
      .eq("id", parsed.data.id)
      .select("id, slug"),
  );

  if (error) {
    console.error("Error editing profile:", error);
    return { ok: false, error: "Could not save profile changes." };
  }
  if (!data || data.length === 0) {
    return {
      ok: false,
      error: "Profile not found or permission denied.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  if (data[0].slug) {
    revalidatePath(`/member/${data[0].slug}`);
  }

  return { ok: true };
}

const recommendationStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected"]),
  profileSlug: z.string().optional(),
});

export async function updateRecommendationStatus(input: {
  id: string;
  status: RecommendationStatus;
  profileSlug?: string;
}): Promise<ActionResult> {
  const parsed = recommendationStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid recommendation request." };
  }

  const { error: authError, supabase, user } = await requireAdmin();
  if (authError || !supabase || !user) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const basePayload = { status: parsed.data.status };
  const auditPayload = {
    reviewed_by_email: user.email ?? null,
    reviewed_at: new Date().toISOString(),
  };

  const { data, error } = await updateWithAuditFallback((withAudit) =>
    supabase
      .from("recommendations")
      .update(withAudit ? { ...basePayload, ...auditPayload } : basePayload)
      .eq("id", parsed.data.id)
      .select("id"),
  );

  if (error) {
    console.error("Error updating recommendation status:", error);
    return { ok: false, error: "Could not update recommendation." };
  }
  if (!data || data.length === 0) {
    return {
      ok: false,
      error: "Recommendation not found or permission denied.",
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  if (parsed.data.profileSlug) {
    revalidatePath(`/member/${parsed.data.profileSlug}`);
  }

  return { ok: true };
}

const serviceRequestStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["open", "matched", "closed"]),
});

export async function updateServiceRequestStatus(input: {
  id: string;
  status: ServiceRequestStatus;
}): Promise<ActionResult> {
  const parsed = serviceRequestStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid service request update." };
  }

  const { error: authError, supabase, user } = await requireAdmin();
  if (authError || !supabase || !user) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const basePayload = { status: parsed.data.status };
  const auditPayload = {
    reviewed_by_email: user.email ?? null,
    reviewed_at: new Date().toISOString(),
  };

  const { data, error } = await updateWithAuditFallback((withAudit) =>
    supabase
      .from("service_requests")
      .update(withAudit ? { ...basePayload, ...auditPayload } : basePayload)
      .eq("id", parsed.data.id)
      .select("id"),
  );

  if (error) {
    console.error("Error updating service request status:", error);
    return { ok: false, error: "Could not update service request." };
  }
  if (!data || data.length === 0) {
    return {
      ok: false,
      error: "Service request not found or permission denied.",
    };
  }

  revalidatePath("/request");
  revalidatePath("/admin");
  return { ok: true };
}

const rotateEditTokenSchema = z.object({
  profileId: z.string().uuid(),
});

export async function rotateProfileEditToken(input: {
  profileId: string;
}): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const parsed = rotateEditTokenSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid profile request." };
  }

  const { error: authError, supabase } = await requireAdmin();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const { data, error } = await supabase.rpc("rotate_profile_edit_token", {
    p_profile_id: parsed.data.profileId,
  });

  if (error || !data) {
    if (error) {
      console.error("Error rotating profile edit token:", error);
    }
    return { ok: false, error: "Could not reset edit link right now." };
  }

  revalidatePath("/admin");
  return { ok: true, token: data };
}

const adminEmailSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(200),
});

export async function requestAdminPasswordReset(input: {
  email: string;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const parsed = adminEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const genericMessage =
    "If an admin account matches that email, a password reset link has been sent.";
  const email = parsed.data.email;
  const siteUrl = await getSiteOrigin();

  if (isAdminServiceConfigured()) {
    try {
      const adminClient = createAdminClient();
      const { data: found } = await adminClient
        .from("admin_users")
        .select("email")
        .ilike("email", email)
        .maybeSingle();

      if (found?.email) {
        const { data: linkData, error: linkError } =
          await adminClient.auth.admin.generateLink({
            type: "recovery",
            email: found.email,
          });

        if (linkError) {
          console.error("Error generating admin recovery link:", linkError);
        }

        const hashedToken = linkData?.properties?.hashed_token;
        let sent = false;

        if (!linkError && hashedToken && siteUrl) {
          const resetUrl = `${siteUrl}/admin/auth/confirm?token_hash=${encodeURIComponent(hashedToken)}&type=recovery&next=/admin/set-password`;
          sent = await sendAdminAuthEmail({
            to: found.email,
            subject: "Reset your KingdomLink Admin password",
            heading: "Reset your password",
            body: "Use the button below to choose a new password for your KingdomLink Admin account.",
            ctaLabel: "Set new password",
            ctaUrl: resetUrl,
          });
        }

        if (!sent && isSupabaseConfigured()) {
          const supabase = await createClient();
          await supabase.auth.resetPasswordForEmail(found.email, {
            redirectTo: `${siteUrl}/admin/auth/confirm?next=/admin/set-password`,
          });
        }
      }
    } catch (err) {
      console.error("Unexpected error during admin password reset:", err);
    }
  } else if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${siteUrl}/admin/auth/confirm?next=/admin/set-password`,
      });
    } catch (err) {
      console.error("Error requesting password reset email:", err);
    }
  }

  return { ok: true, message: genericMessage };
}

const changePasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Keep password under 128 characters."),
});

export async function changeAdminPassword(input: {
  newPassword: string;
}): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Password must be at least 8 characters.",
    };
  }

  const { error: authError, supabase } = await requireAdmin();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });

  if (error) {
    console.error("Error changing admin password:", error);
    return {
      ok: false,
      error: "Could not update password. Please try again.",
    };
  }

  return { ok: true };
}

export async function inviteAdminUser(input: {
  email: string;
}): Promise<
  | { ok: true; email: string; setupLink: string | null; emailSent: boolean }
  | { ok: false; error: string }
> {
  const parsed = adminEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const { error: authError } = await requireSuperAdmin();
  if (authError) {
    return { ok: false, error: authError };
  }

  if (!isAdminServiceConfigured()) {
    return { ok: false, error: "In-app team management is not enabled yet." };
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const adminClient = createAdminClient();

  let linkType: "invite" | "recovery" = "invite";
  let linkRes = await adminClient.auth.admin.generateLink({
    type: "invite",
    email: normalizedEmail,
  });

  if (linkRes.error) {
    linkType = "recovery";
    linkRes = await adminClient.auth.admin.generateLink({
      type: "recovery",
      email: normalizedEmail,
    });
  }

  if (linkRes.error || !linkRes.data?.user?.id) {
    console.error("Error creating admin invite:", linkRes.error);
    return {
      ok: false,
      error: "Could not create invite for this email address.",
    };
  }

  const invitedUserId = linkRes.data.user.id;
  const { data: existingAdmin, error: existingAdminError } = await adminClient
    .from("admin_users")
    .select("user_id, role")
    .eq("user_id", invitedUserId)
    .maybeSingle();

  if (existingAdminError) {
    console.error("Error checking existing admin entry:", existingAdminError);
    return {
      ok: false,
      error: "Could not grant admin access for this email address.",
    };
  }

  const { data: savedRows, error: saveError } = existingAdmin
    ? await adminClient
        .from("admin_users")
        .update({ email: normalizedEmail })
        .eq("user_id", invitedUserId)
        .select("user_id")
    : await adminClient
        .from("admin_users")
        .insert({
          user_id: invitedUserId,
          email: normalizedEmail,
          role: "admin",
        })
        .select("user_id");

  if (saveError || !savedRows || savedRows.length === 0) {
    console.error("Error saving admin user allowlist entry:", saveError);
    return {
      ok: false,
      error: "Could not grant admin access for this email address.",
    };
  }

  const siteUrl = await getSiteOrigin();
  const hashedToken = linkRes.data.properties?.hashed_token;
  const setupLink =
    hashedToken && siteUrl
      ? `${siteUrl}/admin/auth/confirm?token_hash=${encodeURIComponent(hashedToken)}&type=${linkType}&next=/admin/set-password`
      : null;

  let emailSent = false;
  if (setupLink) {
    emailSent = await sendAdminAuthEmail({
      to: normalizedEmail,
      subject: "You've been invited to KingdomLink Admin",
      heading: "Welcome to KingdomLink Admin",
      body: "You have been added as a KingdomLink administrator. Use the button below to set your password and sign in.",
      ctaLabel: "Accept invite & set password",
      ctaUrl: setupLink,
    });
  }

  revalidatePath("/admin");
  return {
    ok: true,
    email: normalizedEmail,
    setupLink,
    emailSent,
  };
}

export async function generateAdminResetLink(input: {
  email: string;
}): Promise<
  { ok: true; setupLink: string; emailSent: boolean } | { ok: false; error: string }
> {
  const parsed = adminEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const { error: authError } = await requireSuperAdmin();
  if (authError) {
    return { ok: false, error: authError };
  }

  if (!isAdminServiceConfigured()) {
    return { ok: false, error: "In-app team management is not enabled yet." };
  }

  const adminClient = createAdminClient();
  const { data: existing, error: lookupError } = await adminClient
    .from("admin_users")
    .select("email")
    .ilike("email", parsed.data.email.trim())
    .maybeSingle();

  if (lookupError || !existing?.email) {
    return { ok: false, error: "Admin account not found." };
  }

  const { data: linkData, error: linkError } =
    await adminClient.auth.admin.generateLink({
      type: "recovery",
      email: existing.email,
    });

  const siteUrl = await getSiteOrigin();
  const hashedToken = linkData?.properties?.hashed_token;
  if (linkError || !hashedToken || !siteUrl) {
    if (linkError) {
      console.error("Error generating admin reset link:", linkError);
    }
    return { ok: false, error: "Could not generate a reset link right now." };
  }

  const setupLink = `${siteUrl}/admin/auth/confirm?token_hash=${encodeURIComponent(hashedToken)}&type=recovery&next=/admin/set-password`;
  const emailSent = await sendAdminAuthEmail({
    to: existing.email,
    subject: "Reset your KingdomLink Admin password",
    heading: "Reset your password",
    body: "Use the button below to choose a new password for your KingdomLink Admin account.",
    ctaLabel: "Set new password",
    ctaUrl: setupLink,
  });

  return { ok: true, setupLink, emailSent };
}

const removeAdminSchema = z.object({
  userId: z.string().uuid(),
});

export async function removeAdminUser(input: {
  userId: string;
}): Promise<ActionResult> {
  const parsed = removeAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid admin account request." };
  }

  const { error: authError, user } = await requireSuperAdmin();
  if (authError || !user) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  if (!isAdminServiceConfigured()) {
    return { ok: false, error: "In-app team management is not enabled yet." };
  }

  if (parsed.data.userId === user.id) {
    return { ok: false, error: "You cannot remove your own admin access." };
  }

  const adminClient = createAdminClient();
  const { data: targetAdmin, error: targetError } = await adminClient
    .from("admin_users")
    .select("user_id, role")
    .eq("user_id", parsed.data.userId)
    .maybeSingle();

  if (targetError) {
    console.error("Error checking target admin:", targetError);
    return { ok: false, error: "Could not verify admin account." };
  }

  if (!targetAdmin) {
    return { ok: false, error: "Admin account not found." };
  }

  if (targetAdmin.role === "super_admin") {
    return {
      ok: false,
      error: "Demote this Super Admin before removing their access.",
    };
  }

  const { data: currentAdmins, error: countError } = await adminClient
    .from("admin_users")
    .select("user_id");

  if (countError) {
    console.error("Error checking admin count:", countError);
    return { ok: false, error: "Could not verify admin team members." };
  }

  if ((currentAdmins?.length ?? 0) <= 1) {
    return { ok: false, error: "At least one admin must remain." };
  }

  const { data: deletedRows, error: deleteError } = await adminClient
    .from("admin_users")
    .delete()
    .eq("user_id", parsed.data.userId)
    .select("user_id");

  if (deleteError) {
    console.error("Error removing admin user:", deleteError);
    return { ok: false, error: "Could not remove admin access." };
  }

  if (!deletedRows || deletedRows.length === 0) {
    return { ok: false, error: "Admin account not found." };
  }

  try {
    await adminClient.auth.admin.deleteUser(parsed.data.userId);
  } catch (err) {
    console.error("Non-fatal error deleting auth user:", err);
  }

  revalidatePath("/admin");
  return { ok: true };
}

const updateAdminRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["super_admin", "admin"]),
});

export async function updateAdminRole(input: {
  userId: string;
  role: AdminRole;
}): Promise<ActionResult> {
  const parsed = updateAdminRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid admin role request." };
  }

  const { error: authError, user } = await requireSuperAdmin();
  if (authError || !user) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  if (!isAdminServiceConfigured()) {
    return { ok: false, error: "In-app team management is not enabled yet." };
  }

  if (parsed.data.userId === user.id) {
    return { ok: false, error: "You cannot change your own role." };
  }

  const adminClient = createAdminClient();

  if (parsed.data.role === "admin") {
    const { data: otherSuperAdmins, error: countError } = await adminClient
      .from("admin_users")
      .select("user_id")
      .eq("role", "super_admin")
      .neq("user_id", parsed.data.userId);

    if (countError) {
      console.error("Error checking remaining super admins:", countError);
      return { ok: false, error: "Could not verify super admin accounts." };
    }

    if (!otherSuperAdmins || otherSuperAdmins.length === 0) {
      return { ok: false, error: "At least one Super Admin must remain." };
    }
  }

  const { data: updatedRows, error: updateError } = await adminClient
    .from("admin_users")
    .update({ role: parsed.data.role })
    .eq("user_id", parsed.data.userId)
    .select("user_id");

  if (updateError) {
    console.error("Error updating admin role:", updateError);
    return { ok: false, error: "Could not update admin role." };
  }

  if (!updatedRows || updatedRows.length === 0) {
    return { ok: false, error: "Admin account not found." };
  }

  revalidatePath("/admin");
  return { ok: true };
}
