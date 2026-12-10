"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type {
  ProfileStatus,
  RecommendationStatus,
  ServiceRequestStatus,
} from "@/types/database";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeNigerianWhatsApp } from "@/lib/phone";

type ActionResult = { ok: true } | { ok: false; error: string };

async function requireAdmin() {
  if (!isSupabaseConfigured()) {
    return { error: "Service configuration is missing." as const, supabase: null };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Your session has expired. Please sign in again." as const, supabase: null };
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    return { error: "You do not have permission to perform this action." as const, supabase: null };
  }

  return { error: null, supabase };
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

  const { error: authError, supabase } = await requireAdmin();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const updatePayload: { status: ProfileStatus; is_verified?: boolean } = {
    status: parsed.data.status,
  };
  if (parsed.data.is_verified !== undefined) {
    updatePayload.is_verified = parsed.data.is_verified;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", parsed.data.id)
    .select("id, slug");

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

  const { error: authError, supabase } = await requireAdmin();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ is_verified: parsed.data.is_verified })
    .eq("id", parsed.data.id)
    .select("id, slug");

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

  const { error: authError, supabase } = await requireAdmin();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({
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
    })
    .eq("id", parsed.data.id)
    .select("id, slug");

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

  const { error: authError, supabase } = await requireAdmin();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const { data, error } = await supabase
    .from("recommendations")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id");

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

  const { error: authError, supabase } = await requireAdmin();
  if (authError || !supabase) {
    return { ok: false, error: authError ?? "Unauthorized." };
  }

  const { data, error } = await supabase
    .from("service_requests")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id");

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
