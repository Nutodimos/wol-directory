import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { buildWhatsAppUrl } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";
import { pitchRequestSchema } from "@/lib/validation/serviceRequest";

const uuidSchema = z.string().uuid();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const rate = checkRateLimit(request, "service-requests:pitch", 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many pitch requests. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid request ID." },
      { status: 400 },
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
    return NextResponse.json({ ok: true, whatsappUrl: "" }, { status: 200 });
  }

  const parsed = pitchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Please select your listed business.",
      },
      { status: 400 },
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Pitching is temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc(
      "resolve_service_request_pitch",
      {
        p_request_id: id,
        p_profile_id: parsed.data.profile_id,
      },
    );

    if (error) {
      console.error("Failed to resolve pitch RPC:", error);
      return NextResponse.json(
        { error: "Could not prepare WhatsApp pitch. Please try again." },
        { status: 500 },
      );
    }

    const row = Array.isArray(data) ? data[0] : null;
    if (!row) {
      return NextResponse.json(
        {
          error:
            "This request is no longer open, or the selected business is not active.",
        },
        { status: 404 },
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
      request.nextUrl.origin;
    const profileUrl = `${origin}/member/${row.profile_slug}`;
    const posterFirst = row.requester_name.trim().split(/\s+/)[0] || "there";

    const introLine = row.profile_is_verified
      ? `I'm ${row.profile_full_name} (${row.profile_headline}), an active member of RCCG Well of Life.`
      : `I'm ${row.profile_full_name} (${row.profile_headline}).`;

    const lines = [
      `Hi ${posterFirst}, I saw your request in ${row.location} on the Well of Life Business Directory.`,
      introLine,
    ];
    if (parsed.data.pitch_note) {
      lines.push(parsed.data.pitch_note);
    }
    lines.push(`Here is my Well of Life profile: ${profileUrl}`);

    const whatsappUrl = buildWhatsAppUrl(
      row.requester_whatsapp,
      lines.join("\n\n"),
    );

    return NextResponse.json(
      {
        ok: true,
        whatsappUrl,
        posterName: row.requester_name,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Unexpected pitch error:", err);
    return NextResponse.json(
      { error: "Could not prepare WhatsApp pitch. Please try again." },
      { status: 500 },
    );
  }
}
