import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createClient as createSupabaseAdminClient,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { createClient } from "@/src/lib/supabase/server";
import { getSupabaseEnv } from "@/src/lib/supabase/env";
import {
  DELETE_REAUTH_COOKIE,
  verifyDeleteReauthToken,
} from "@/src/lib/security/delete-reauth";

const FRESH_AUTH_WINDOW_MS = 10 * 60 * 1000;
const DIARY_MEDIA_BUCKET = "diary-media";
const DIARY_AUDIO_BUCKET = "diary-audio";

async function listBucketPaths(
  admin: SupabaseClient,
  bucket: string,
  userId: string
): Promise<string[]> {
  const paths = new Set<string>();

  async function walk(prefix: string) {
    const { data: entries, error: listErr } = await admin.storage
      .from(bucket)
      .list(prefix, { limit: 1000 });

    if (listErr) {
      // Bucket may not exist yet in older environments
      if (listErr.message.toLowerCase().includes("not found")) return;
      throw new Error(`Failed to list storage objects: ${listErr.message}`);
    }

    for (const item of entries ?? []) {
      const fullPath = `${prefix}/${item.name}`;
      if (item.id) {
        paths.add(fullPath);
      } else {
        await walk(fullPath);
      }
    }
  }

  await walk(userId);
  return Array.from(paths);
}

async function listAllUserStoragePaths(
  admin: SupabaseClient,
  userId: string
): Promise<string[]> {
  const paths = new Set<string>();

  // 1. Collect paths tracked in media_assets
  const { data: assets, error: assetsErr } = await admin
    .from("media_assets")
    .select("storage_path")
    .eq("user_id", userId)
    .returns<Array<{ storage_path: string }>>();

  if (assetsErr) {
    throw new Error(`Failed to query user media records: ${assetsErr.message}`);
  }

  for (const row of assets ?? []) {
    if (typeof row.storage_path === "string" && row.storage_path.length > 0) {
      paths.add(row.storage_path);
    }
  }

  // 2. Recursively list any objects under `<userId>/` in Storage
  async function walk(prefix: string) {
    const { data: entries, error: listErr } = await admin.storage
      .from(DIARY_MEDIA_BUCKET)
      .list(prefix, { limit: 1000 });

    if (listErr) {
      throw new Error(`Failed to list storage objects: ${listErr.message}`);
    }

    for (const item of entries ?? []) {
      const fullPath = `${prefix}/${item.name}`;
      if (item.id) {
        paths.add(fullPath);
      } else {
        await walk(fullPath);
      }
    }
  }

  await walk(userId);
  return Array.from(paths);
}

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return NextResponse.json(
        { ok: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    // Enforce fresh re-authentication (signed HttpOnly cookie + recent sign-in)
    const cookieStore = await cookies();
    const reauthToken = cookieStore.get(DELETE_REAUTH_COOKIE)?.value;
    const lastSignInMs = user.last_sign_in_at
      ? Date.parse(user.last_sign_in_at)
      : 0;
    if (
      !verifyDeleteReauthToken(reauthToken, user.id) ||
      !lastSignInMs ||
      Date.now() - lastSignInMs > FRESH_AUTH_WINDOW_MS
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Please re-verify your identity before permanently deleting your account.",
        },
        { status: 403 }
      );
    }

    const serviceKey =
      process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (serviceKey) {
      const { supabaseUrl } = getSupabaseEnv();
      const admin = createSupabaseAdminClient(supabaseUrl, serviceKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });

      // 1. Delete all private Storage objects for this user first
      const storagePaths = await listAllUserStoragePaths(admin, user.id);
      if (storagePaths.length > 0) {
        const { error: removeErr } = await admin.storage
          .from(DIARY_MEDIA_BUCKET)
          .remove(storagePaths);

        if (removeErr) {
          return NextResponse.json(
            {
              ok: false,
              error: `Failed to delete stored media files: ${removeErr.message}`,
            },
            { status: 500 }
          );
        }
      }

      const audioPaths = await listBucketPaths(admin, DIARY_AUDIO_BUCKET, user.id);
      if (audioPaths.length > 0) {
        const { error: removeAudioErr } = await admin.storage
          .from(DIARY_AUDIO_BUCKET)
          .remove(audioPaths);

        if (removeAudioErr) {
          return NextResponse.json(
            {
              ok: false,
              error: `Failed to delete stored audio files: ${removeAudioErr.message}`,
            },
            { status: 500 }
          );
        }
      }

      // 2. Delete the authenticated user (cascades profiles, diary_books, entries, and media_assets)
      const { error: deleteUserErr } = await admin.auth.admin.deleteUser(user.id);
      if (deleteUserErr) {
        return NextResponse.json(
          {
            ok: false,
            error: `Failed to delete account: ${deleteUserErr.message}`,
          },
          { status: 500 }
        );
      }
    } else {
      // Fallback: use authenticated user client + SECURITY DEFINER delete_my_account() RPC
      const mediaPaths = await listAllUserStoragePaths(supabase, user.id);
      if (mediaPaths.length > 0) {
        const { error: removeErr } = await supabase.storage
          .from(DIARY_MEDIA_BUCKET)
          .remove(mediaPaths);
        if (removeErr) {
          return NextResponse.json(
            {
              ok: false,
              error: `Failed to delete stored media files: ${removeErr.message}`,
            },
            { status: 500 }
          );
        }
      }

      const audioPaths = await listBucketPaths(supabase, DIARY_AUDIO_BUCKET, user.id);
      if (audioPaths.length > 0) {
        const { error: removeAudioErr } = await supabase.storage
          .from(DIARY_AUDIO_BUCKET)
          .remove(audioPaths);
        if (removeAudioErr) {
          return NextResponse.json(
            {
              ok: false,
              error: `Failed to delete stored audio files: ${removeAudioErr.message}`,
            },
            { status: 500 }
          );
        }
      }

      const { error: rpcErr } = await supabase.rpc("delete_my_account");
      if (rpcErr) {
        const isMissingRpc =
          rpcErr.message.includes("Could not find the function") ||
          rpcErr.code === "PGRST202";
        if (!isMissingRpc) {
          return NextResponse.json(
            {
              ok: false,
              error: `Failed to delete account: ${rpcErr.message}`,
            },
            { status: 500 }
          );
        }

        // Fallback if delete_my_account() SQL migration has not been run yet:
        // delete all user-owned diary & profile records directly via RLS.
        await supabase.from("diary_music_tracks").delete().eq("user_id", user.id);
        await supabase.from("diary_chapter_photos").delete().eq("user_id", user.id);
        await supabase.from("diary_chapter_entries").delete().eq("user_id", user.id);
        await supabase.from("diary_month_photos").delete().eq("user_id", user.id);
        await supabase.from("diary_month_entries").delete().eq("user_id", user.id);
        await supabase.from("diary_slot_entries").delete().eq("user_id", user.id);
        await supabase.from("diary_freeform_entries").delete().eq("user_id", user.id);
        await supabase.from("diary_books").delete().eq("user_id", user.id);
        await supabase.from("media_assets").delete().eq("user_id", user.id);
        await supabase.from("profiles").delete().eq("id", user.id);
      }

      await supabase.auth.signOut();
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.delete(DELETE_REAUTH_COOKIE);
    return response;
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error during account deletion.",
      },
      { status: 500 }
    );
  }
}
