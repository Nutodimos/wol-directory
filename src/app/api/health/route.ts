import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
};

function isAuthorizedCronRequest(
  authHeader: string | null,
  expectedSecret: string,
): boolean {
  if (!authHeader) return false;
  const expected = `Bearer ${expectedSecret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret && process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { ok: false },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (!isAuthorizedCronRequest(authHeader, cronSecret)) {
      return NextResponse.json(
        { ok: false },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }
  }

  const timestamp = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: true, configured: false, timestamp },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = createPublicClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, timestamp },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const { count, error } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("status", "approved");

  if (error) {
    console.error("Health check query failed:", error);
    return NextResponse.json(
      { ok: false, timestamp },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { ok: true, approvedProfiles: count ?? 0, timestamp },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
