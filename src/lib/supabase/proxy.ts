import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getOptionalSupabaseEnv } from "./env";

/**
 * Refreshes the Supabase auth session cookies on incoming requests so
 * Server Components and Client Components stay in sync without altering routes.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const env = getOptionalSupabaseEnv();
  if (!env) {
    return supabaseResponse;
  }

  const { supabaseUrl, supabasePublishableKey } = env;

  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );

        supabaseResponse = NextResponse.next({
          request,
        });

        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );

        Object.entries(headers).forEach(([key, value]) =>
          supabaseResponse.headers.set(key, value)
        );
      },
    },
  });

  // Validates JWT / refreshes expired tokens and writes updated cookies via `setAll`.
  await supabase.auth.getClaims();

  return supabaseResponse;
}
