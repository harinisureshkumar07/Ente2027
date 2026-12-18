import type { NextRequest } from "next/server";
import { updateSession } from "@/src/lib/supabase/proxy";

/**
 * Next.js 16 Proxy entrypoint: refreshes Supabase SSR session cookies
 * before route rendering without altering existing route behavior.
 */
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static files, image optimization routes,
     * favicon, and common static image assets.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
