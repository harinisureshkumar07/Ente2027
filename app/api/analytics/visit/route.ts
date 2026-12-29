import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/src/lib/supabase/server";

function parseDeviceType(ua: string): string {
  const lower = ua.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(lower)) {
    return "Tablet";
  }
  if (/mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(lower)) {
    return "Mobile";
  }
  return "Desktop";
}

function parseBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return "Opera";
  if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) return "Chrome";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) return "Safari";
  return "Other";
}

function parseOs(ua: string): string {
  if (/windows/i.test(ua)) return "Windows";
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/mac os x|macintosh/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Other";
}

function classifySource(referrer: string, utmSource: string): string {
  const combined = `${utmSource} ${referrer}`.toLowerCase();
  if (!combined.trim()) return "Direct";
  if (combined.includes("instagram") || combined.includes("l.instagram.com")) {
    return "Instagram";
  }
  if (combined.includes("linkedin") || combined.includes("lnkd.in")) {
    return "LinkedIn";
  }
  if (combined.includes("behance")) {
    return "Behance";
  }
  if (
    combined.includes("whatsapp") ||
    combined.includes("wa.me") ||
    combined.includes("api.whatsapp")
  ) {
    return "WhatsApp";
  }
  if (combined.includes("google.") || combined.includes("android-app://com.google")) {
    return "Google";
  }
  if (combined.includes("ente2027.vercel.app") || combined.includes("localhost")) {
    return "Direct";
  }
  return "Other";
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      sessionId?: string;
      eventType?: string;
      path?: string;
      chapterId?: string | null;
      isGuest?: boolean;
      referrer?: string;
      utmSource?: string;
    };

    const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
    const eventType = typeof body.eventType === "string" ? body.eventType : "pageview";
    const path = typeof body.path === "string" ? body.path : "/";

    if (!sessionId || sessionId.length < 8 || path.startsWith("/admin")) {
      return NextResponse.json({ ok: true });
    }

    const ua = request.headers.get("user-agent") ?? "";
    const country = request.headers.get("x-vercel-ip-country") ?? "Unknown";
    const region = request.headers.get("x-vercel-ip-country-region") ?? "Unknown";

    const deviceType = parseDeviceType(ua);
    const browser = parseBrowser(ua);
    const os = parseOs(ua);
    const source = classifySource(
      typeof body.referrer === "string" ? body.referrer : "",
      typeof body.utmSource === "string" ? body.utmSource : ""
    );

    const supabase = await createClient();
    await supabase.rpc("record_public_visit_event", {
      p_session_id: sessionId,
      p_event_type: eventType,
      p_path: path,
      p_chapter_id: body.chapterId ?? null,
      p_is_guest: body.isGuest !== false,
      p_country: country,
      p_region: region,
      p_device_type: deviceType,
      p_browser: browser,
      p_os: os,
      p_source: source,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
