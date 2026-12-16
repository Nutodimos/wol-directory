import { revalidatePath } from "next/cache";
import { after, NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeNigerianWhatsApp } from "@/lib/phone";
import { checkRateLimit } from "@/lib/rateLimit";
import { notifyAdmins } from "@/lib/notifications";
import { serviceRequestSchema } from "@/lib/validation/serviceRequest";

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(request, "service-requests:create", 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests submitted. Please wait a few minutes and try again." },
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

  const parsed = serviceRequestSchema.safeParse(body);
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
          "Service requests are temporarily unavailable. Please try again shortly.",
      },
      { status: 503 },
    );
  }

  const data = parsed.data;

  try {
    const supabase = await createClient();

    const normalizedPhone = normalizeNigerianWhatsApp(data.requester_whatsapp);

    // Do NOT chain .select() after insert because anon cannot SELECT service_requests.
    const { error } = await supabase.from("service_requests").insert({
      requester_name: data.requester_name,
      requester_whatsapp: normalizedPhone,
      need_description: data.need_description,
      location: data.location,
      budget_or_urgency: data.budget_or_urgency ? data.budget_or_urgency : null,
      is_public: data.is_public,
      status: "open",
    });

    if (error) {
      console.error("Failed to insert service request:", error);
      return NextResponse.json(
        { error: "Could not submit your request. Please try again." },
        { status: 500 },
      );
    }

    revalidatePath("/request");
    revalidatePath("/admin");

    const details: Array<{ label: string; value: string }> = [
      { label: "Requester", value: data.requester_name },
      { label: "Location", value: data.location },
      { label: "Visibility", value: data.is_public ? "Public" : "Private" },
    ];
    if (data.budget_or_urgency) {
      details.push({ label: "Budget/Urgency", value: data.budget_or_urgency });
    }
    details.push({ label: "WhatsApp", value: normalizedPhone });

    after(() =>
      notifyAdmins({
        kind: "service_request",
        title: `New service request from ${data.requester_name}`,
        summary: data.need_description.slice(0, 140),
        details,
      }),
    );

    return NextResponse.json(
      { ok: true, is_public: data.is_public },
      { status: 201 },
    );
  } catch (err) {
    console.error("Unexpected error submitting service request:", err);
    return NextResponse.json(
      { error: "Could not submit your request. Please try again." },
      { status: 500 },
    );
  }
}
