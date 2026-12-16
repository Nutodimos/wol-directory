import { after, NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeNigerianWhatsApp } from "@/lib/phone";
import { generateProfileSlug } from "@/lib/slug";
import { checkRateLimit } from "@/lib/rateLimit";
import { notifyAdmins } from "@/lib/notifications";
import { profileSubmissionSchema } from "@/lib/validation/profile";

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(request, "profiles:create", 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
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

  // Honeypot spam protection
  if (
    typeof body === "object" &&
    body !== null &&
    "website" in body &&
    typeof (body as { website?: unknown }).website === "string" &&
    (body as { website: string }).website.trim().length > 0
  ) {
    return NextResponse.json({ ok: true, slug: "submitted" }, { status: 200 });
  }

  const parsed = profileSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check the highlighted fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Submissions are temporarily unavailable. Please try again shortly.",
      },
      { status: 503 },
    );
  }

  const data = parsed.data;
  const normalizedPhone = normalizeNigerianWhatsApp(data.phone_whatsapp);
  const slug = generateProfileSlug(data.full_name);

  try {
    const supabase = await createClient();

    const { data: created, error } = await supabase.rpc(
      "create_profile_with_token",
      {
        p_slug: slug,
        p_full_name: data.full_name,
        p_phone_whatsapp: normalizedPhone,
        p_track: data.track,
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
        p_claims_church_member: data.claims_church_member,
      },
    );

    if (error) {
      console.error("Failed to create profile:", error);
      return NextResponse.json(
        { error: "Could not submit your profile right now. Please try again." },
        { status: 500 },
      );
    }

    const row = Array.isArray(created) ? created[0] : null;
    if (!row) {
      return NextResponse.json(
        { error: "Could not submit your profile right now. Please try again." },
        { status: 500 },
      );
    }

    after(async () => {
      await notifyAdmins({
        kind: "profile",
        title: `New business listing: ${data.full_name}`,
        summary: `${data.headline} (${data.category})`,
        details: [
          { label: "Name", value: data.full_name },
          { label: "Category", value: data.category },
          { label: "Track", value: data.track },
          { label: "WhatsApp", value: normalizedPhone },
          { label: "Requested Verification", value: data.claims_church_member ? "Yes" : "No" },
        ],
      });
    });

    return NextResponse.json(
      { ok: true, slug: row.slug, editToken: row.edit_token },
      { status: 201 },
    );
  } catch (err) {
    console.error("Unexpected error submitting profile:", err);
    return NextResponse.json(
      { error: "Could not submit your profile right now. Please try again." },
      { status: 500 },
    );
  }
}
