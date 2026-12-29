const SESSION_STORAGE_KEY = "ente_anon_sid";
const GUEST_SEEN_KEY = "ente_guest_seen";

export function getOrCreateVisitorSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    let sid = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!sid) {
      sid =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, sid);
    }
    return sid;
  } catch {
    return null;
  }
}

export function markGuestSessionSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(GUEST_SEEN_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

function sendVisitPayload(payload: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    const json = JSON.stringify(payload);
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
    ) {
      const blob = new Blob([json], { type: "application/json" });
      if (navigator.sendBeacon("/api/analytics/visit", blob)) {
        return;
      }
    }
    void fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: json,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking
  }
}

export function trackPublicPageView(params: {
  path: string;
  isGuest: boolean;
  referrer: string;
  utmSource: string;
}): void {
  if (params.path.startsWith("/admin")) return;
  const sessionId = getOrCreateVisitorSessionId();
  if (!sessionId) return;
  if (params.isGuest) {
    markGuestSessionSeen();
  }
  sendVisitPayload({
    sessionId,
    eventType: "pageview",
    path: params.path,
    isGuest: params.isGuest,
    referrer: params.referrer,
    utmSource: params.utmSource,
  });
}

export function trackChapterExploration(
  chapterId: string,
  isGuest: boolean
): void {
  const sessionId = getOrCreateVisitorSessionId();
  if (!sessionId) return;
  sendVisitPayload({
    sessionId,
    eventType: "chapter_explore",
    path: "/",
    chapterId,
    isGuest,
  });
}

export function trackGuestSignupConversion(): void {
  if (typeof window === "undefined") return;
  const sessionId = getOrCreateVisitorSessionId();
  if (!sessionId) return;
  let wasGuest = false;
  try {
    wasGuest = window.sessionStorage.getItem(GUEST_SEEN_KEY) === "1";
  } catch {
    wasGuest = false;
  }
  if (!wasGuest) return;
  sendVisitPayload({
    sessionId,
    eventType: "signup_conversion",
    path: "/signup",
    isGuest: true,
  });
}
