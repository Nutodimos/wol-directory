import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const ALLOWED_OTP_TYPES = [
  "invite",
  "recovery",
  "magiclink",
  "email",
] as const;

type AllowedOtpType = (typeof ALLOWED_OTP_TYPES)[number];

function isAllowedOtpType(value: string | null): value is AllowedOtpType {
  return (
    value !== null &&
    (ALLOWED_OTP_TYPES as readonly string[]).includes(value)
  );
}

function getSafeNext(next: string | null, type: string | null): string {
  if (next && next.startsWith("/admin") && !next.startsWith("//")) {
    return next;
  }
  if (type === "invite" || type === "recovery") {
    return "/admin/set-password";
  }
  return "/admin";
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  const safeNext = getSafeNext(next, type);

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(
      new URL("/admin/login?error=invalid_link", request.url),
    );
  }

  try {
    const supabase = await createClient();

    if (tokenHash && isAllowedOtpType(type)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });

      if (error) {
        return NextResponse.redirect(
          new URL("/admin/login?error=invalid_link", request.url),
        );
      }

      const { data: isAdmin } = await supabase.rpc("is_admin");
      if (isAdmin !== true) {
        await supabase.auth.signOut();
        return NextResponse.redirect(
          new URL("/admin/login?error=not_admin", request.url),
        );
      }

      return NextResponse.redirect(new URL(safeNext, request.url));
    }

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        return NextResponse.redirect(
          new URL("/admin/login?error=invalid_link", request.url),
        );
      }

      const { data: isAdmin } = await supabase.rpc("is_admin");
      if (isAdmin !== true) {
        await supabase.auth.signOut();
        return NextResponse.redirect(
          new URL("/admin/login?error=not_admin", request.url),
        );
      }

      return NextResponse.redirect(new URL(safeNext, request.url));
    }
  } catch {
    return NextResponse.redirect(
      new URL("/admin/login?error=invalid_link", request.url),
    );
  }

  return NextResponse.redirect(
    new URL("/admin/login?error=invalid_link", request.url),
  );
}
