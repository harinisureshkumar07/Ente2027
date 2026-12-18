import type { SupabaseClient } from "@supabase/supabase-js";
import { resizeImageFileToJpegBlob } from "@/src/lib/image-resize";
import type { MediaAssetRow, MediaCategory } from "@/src/types/database";

export const DIARY_MEDIA_BUCKET = "diary-media";
const SIGNED_URL_TTL_SECONDS = 3600;

export function buildDiaryMediaPath(
  userId: string,
  category: MediaCategory,
  mediaId: string
): string {
  if (category === "avatar") {
    return `${userId}/avatar/${mediaId}.jpg`;
  }
  if (category === "moodboard") {
    return `${userId}/2027/moodboard/${mediaId}.jpg`;
  }
  return `${userId}/2027/dreams/${mediaId}.jpg`;
}

export async function uploadPrivateDiaryImage(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string | null;
  category: MediaCategory;
  file: File;
}): Promise<{
  asset: MediaAssetRow;
  signedUrl: string;
}> {
  const { supabase, userId, bookId, category, file } = params;
  const resized = await resizeImageFileToJpegBlob(file);
  const mediaId = crypto.randomUUID();
  const storagePath = buildDiaryMediaPath(userId, category, mediaId);

  const { error: uploadError } = await supabase.storage
    .from(DIARY_MEDIA_BUCKET)
    .upload(storagePath, resized.blob, {
      contentType: resized.mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { data: asset, error: insertError } = await supabase
    .from("media_assets")
    .insert({
      id: mediaId,
      user_id: userId,
      book_id: bookId,
      category,
      storage_path: storagePath,
      mime_type: resized.mimeType,
      width: resized.width,
      height: resized.height,
      byte_size: resized.byteSize,
    })
    .select("*")
    .single<MediaAssetRow>();

  if (insertError || !asset) {
    // Clean up orphaned Storage file if metadata insert fails
    await supabase.storage.from(DIARY_MEDIA_BUCKET).remove([storagePath]);
    throw new Error(
      `Failed to save media record: ${insertError?.message ?? "unknown error"}`
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(DIARY_MEDIA_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);

  if (signError || !signed?.signedUrl) {
    throw new Error(
      `Failed to create signed URL: ${signError?.message ?? "unknown error"}`
    );
  }

  return { asset, signedUrl: signed.signedUrl };
}

export async function deletePrivateDiaryMedia(params: {
  supabase: SupabaseClient;
  mediaId: string;
  storagePath?: string | null;
}): Promise<void> {
  const { supabase, mediaId, storagePath } = params;

  let pathToRemove = storagePath ?? null;
  if (!pathToRemove) {
    const { data } = await supabase
      .from("media_assets")
      .select("storage_path")
      .eq("id", mediaId)
      .maybeSingle<{ storage_path: string }>();
    pathToRemove = data?.storage_path ?? null;
  }

  if (pathToRemove) {
    const { error: storageErr } = await supabase.storage
      .from(DIARY_MEDIA_BUCKET)
      .remove([pathToRemove]);
    if (storageErr) {
      throw new Error(`Failed to delete old image: ${storageErr.message}`);
    }
  }

  const { error: dbErr } = await supabase
    .from("media_assets")
    .delete()
    .eq("id", mediaId);
  if (dbErr) {
    throw new Error(`Failed to delete media metadata: ${dbErr.message}`);
  }
}

export async function createSignedUrlMap(
  supabase: SupabaseClient,
  storagePaths: string[]
): Promise<Map<string, string>> {
  const uniquePaths = Array.from(new Set(storagePaths.filter(Boolean)));
  const urlMap = new Map<string, string>();
  if (uniquePaths.length === 0) return urlMap;

  const { data, error } = await supabase.storage
    .from(DIARY_MEDIA_BUCKET)
    .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);

  if (error || !data) {
    return urlMap;
  }

  data.forEach((item) => {
    if (item.path && item.signedUrl) {
      urlMap.set(item.path, item.signedUrl);
    }
  });
  return urlMap;
}
