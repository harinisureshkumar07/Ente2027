function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Returns public Supabase URL and publishable key when configured with a valid HTTP(S) URL.
 */
export function getOptionalSupabaseEnv(): {
  supabaseUrl: string;
  supabasePublishableKey: string;
} | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!isValidHttpUrl(supabaseUrl) || !supabasePublishableKey) {
    return null;
  }

  return { supabaseUrl, supabasePublishableKey };
}

/**
 * Reads and validates public Supabase environment variables from Next.js runtime env (`.env.local`).
 * Uses static `process.env.NEXT_PUBLIC_*` property access so Next.js can inline them for client bundles.
 */
export function getSupabaseEnv() {
  const env = getOptionalSupabaseEnv();

  if (!env) {
    throw new Error(
      "Missing or invalid NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local."
    );
  }

  return env;
}
