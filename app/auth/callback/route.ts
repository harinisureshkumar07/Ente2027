import { NextResponse } from "next/server";
import { createClient } from "@/src/lib/supabase/server";
import { attachDeleteReauthCookie } from "@/src/lib/security/delete-reauth";

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/";
  }
  return rawNext;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const type = searchParams.get("type");
  const rawNext = getSafeNextPath(searchParams.get("next"));
  const next =
    type === "recovery" || rawNext === "/auth?mode=reset"
      ? "/?resetPassword=1"
      : rawNext;
  const errorDesc =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (errorDesc) {
    const url = new URL("/login", origin);
    url.searchParams.set("error", errorDesc);
    return NextResponse.redirect(url);
  }

  const tokenHash = searchParams.get("token_hash");
  if (tokenHash && type) {
    const supabase = await createClient();
    const { error: otpErr } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "recovery" | "signup" | "invite" | "magiclink" | "email_change",
    });
    if (!otpErr) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    const url = new URL("/login", origin);
    url.searchParams.set("error", otpErr.message);
    return NextResponse.redirect(url);
  }

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);
      if (
        next.startsWith("/profile?deleteVerified=google") &&
        data.user?.id
      ) {
        attachDeleteReauthCookie(response, data.user.id);
      }
      return response;
    }
    const url = new URL("/login", origin);
    url.searchParams.set("error", error.message);
    return NextResponse.redirect(url);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
