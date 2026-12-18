import { NextResponse } from "next/server";
import { createClient } from "@/src/lib/supabase/server";
import { attachDeleteReauthCookie } from "@/src/lib/security/delete-reauth";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user || !user.email) {
      return NextResponse.json(
        { ok: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      password?: string;
    };
    const password = typeof body.password === "string" ? body.password : "";
    if (!password) {
      return NextResponse.json(
        { ok: false, error: "Please enter your password." },
        { status: 400 }
      );
    }

    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password,
    });
    if (signInErr) {
      return NextResponse.json(
        { ok: false, error: "Incorrect password. Please try again." },
        { status: 403 }
      );
    }

    const response = NextResponse.json({ ok: true });
    const attached = attachDeleteReauthCookie(response, user.id);
    if (!attached) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Account deletion is not configured on the server yet (missing SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY).",
        },
        { status: 500 }
      );
    }

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to verify identity." },
      { status: 500 }
    );
  }
}
