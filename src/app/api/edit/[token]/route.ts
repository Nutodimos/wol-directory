import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeNigerianWhatsApp } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";
import { profileSubmissionSchema } from "@/lib/validation/profile";

const selfEditSchema = profileSubmissionSchema.extend({
  pause_action: z.enum(["pause", "unpause"]).nullable().optional().default(null),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const rate = checkRateLimit(request, "profiles:edit", 20, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many edit attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { token } = await context.params;
  if (!token || token.trim().length < 24) {
    return NextResponse.json({ error: "Invalid edit link." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const parsed = selfEditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please review the highlighted fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Editing is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }

  const data = parsed.data;

  try {
    const supabase = await createClient();
    const { data: updated, error } = await supabase.rpc(
      "update_profile_by_edit_token",
      {
        p_token: token.trim(),
        p_full_name: data.full_name,
        p_phone_whatsapp: normalizeNigerianWhatsApp(data.phone_whatsapp),
        p_category: data.category,
        p_headline: data.headline,
        p_years_experience: data.years_experience,
        p_service_areas: data.service_areas,
        p_bio: data.bio,
        p_past_jobs: data.past_jobs,
        p_avatar_url: data.avatar_url,
        p_work_photos: data.work_photos,
        p_cv_url: data.cv_url,
        p_email: data.email || null,
        p_portfolio_url: data.portfolio_url || null,
        p_skills: data.skills,
        p_education: data.education || null,
        p_availability: data.availability,
        p_pause_action: data.pause_action,
      },
    );

    if (error) {
      console.error("Failed to update profile via edit token:", error);
      return NextResponse.json(
        { error: "Could not save changes. Please try again." },
        { status: 500 },
      );
    }

    const row = Array.isArray(updated) ? updated[0] : null;
    if (!row) {
      return NextResponse.json(
        { error: "This edit link is invalid or expired." },
        { status: 404 },
      );
    }

    revalidatePath("/");
    revalidatePath("/request");
    revalidatePath("/admin");
    if (row.slug) {
      revalidatePath(`/member/${row.slug}`);
    }

    return NextResponse.json(
      { ok: true, slug: row.slug, status: row.status },
      { status: 200 },
    );
  } catch (err) {
    console.error("Unexpected self-edit error:", err);
    return NextResponse.json(
      { error: "Could not save changes. Please try again." },
      { status: 500 },
    );
  }
}
