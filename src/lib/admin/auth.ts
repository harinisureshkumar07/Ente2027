import type { SupabaseClient, User } from "@supabase/supabase-js";

export interface AdminAuthResult {
  authorized: boolean;
  reason: "unauthenticated" | "forbidden" | "ok";
  user: User | null;
}

function getEnvAdminUserIds(): Set<string> {
  const raw = [process.env.ADMIN_USER_IDS, process.env.ADMIN_USER_ID]
    .filter(Boolean)
    .join(",");
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function verifyAdminAccess(
  supabase: SupabaseClient
): Promise<AdminAuthResult> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { authorized: false, reason: "unauthenticated", user: null };
  }

  const envAllowlist = getEnvAdminUserIds();
  if (envAllowlist.has(user.id.toLowerCase())) {
    return { authorized: true, reason: "ok", user };
  }

  const { data: isDbAdmin, error: rpcError } = await supabase.rpc(
    "is_admin_user"
  );

  if (!rpcError && isDbAdmin === true) {
    return { authorized: true, reason: "ok", user };
  }

  return { authorized: false, reason: "forbidden", user };
}
