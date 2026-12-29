"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useDiary } from "@/src/lib/diary-store";
import { trackPublicPageView } from "@/src/lib/analytics/visitor-client";

export function VisitorTracker() {
  const pathname = usePathname();
  const { authStatus } = useDiary();
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (authStatus === "loading") return;

    const dedupeKey = `${pathname}:${authStatus}`;
    if (lastTrackedRef.current === dedupeKey) return;
    lastTrackedRef.current = dedupeKey;

    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;

    trackPublicPageView({
      path: pathname,
      isGuest: authStatus !== "authenticated",
      referrer: typeof document !== "undefined" ? document.referrer : "",
      utmSource: params?.get("utm_source") ?? "",
    });
  }, [pathname, authStatus]);

  return null;
}
