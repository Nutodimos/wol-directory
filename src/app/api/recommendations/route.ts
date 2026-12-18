import { after, NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeNigerianWhatsApp } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";
import { notifyAdmins } from "@/lib/notifications";
import { recommendationSchema } from "@/lib/validation/recommendation";

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(request, "recommendations:create", 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many ratings submitted. Please try again shortly." },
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
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const parsed = recommendationSchema.safeParse(body);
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
          "Ratings are temporarily unavailable. Please try again shortly.",
      },
      { status: 503 },
    );
  }

  const data = parsed.data;

  try {
    const supabase = await createClient();

    const { data: targetProfile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("id", data.profile_id)
      .eq("status", "approved")
      .maybeSingle();

    if (profileError) {
      console.error("Error verifying target profile:", profileError);
      return NextResponse.json(
        { error: "Could not submit your rating. Please try again." },
        { status: 500 },
      );
    }

    if (!targetProfile) {
      return NextResponse.json(
        { error: "Member profile not found." },
        { status: 404 },
      );
    }

    const normalizedPhone = normalizeNigerianWhatsApp(data.recommender_phone);

    // Do NOT chain .select() after insert because anon cannot SELECT recommendations.
    const { error } = await supabase.from("recommendations").insert({
      profile_id: data.profile_id,
      recommender_name: data.recommender_name,
      recommender_phone: normalizedPhone,
      note: data.note ? data.note : null,
      rating: data.rating,
      status: "pending",
    });

    if (error) {
      console.error("Failed to insert rating:", error);
      return NextResponse.json(
        { error: "Could not submit your rating. Please try again." },
        { status: 500 },
      );
    }

    const details: Array<{ label: string; value: string }> = [
      { label: "Member", value: targetProfile.full_name },
      { label: "Rating", value: `${data.rating} / 5` },
      { label: "Reviewer", value: data.recommender_name },
      { label: "Phone", value: normalizedPhone },
    ];
    if (data.note) {
      details.push({ label: "Review", value: data.note });
    }

    after(() =>
      notifyAdmins({
        kind: "recommendation",
        title: `New ${data.rating}-star rating for ${targetProfile.full_name}`,
        summary: `Submitted by ${data.recommender_name}`,
        details,
      }),
    );

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("Unexpected error submitting rating:", err);
    return NextResponse.json(
      { error: "Could not submit your rating. Please try again." },
      { status: 500 },
    );
  }
}
