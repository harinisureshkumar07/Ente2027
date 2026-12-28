import type { SupabaseClient } from "@supabase/supabase-js";
import { resizeImageFileToJpegBlob } from "@/src/lib/image-resize";
import type { MediaAssetRow, MediaCategory } from "@/src/types/database";

export const DIARY_MEDIA_BUCKET = "diary-media";
export const DIARY_AUDIO_BUCKET = "diary-audio";
export const MAX_AUDIO_FILE_BYTES = 20 * 1024 * 1024; // 20 MB per MP3
export const FREE_STORAGE_QUOTA_BYTES = 100 * 1024 * 1024; // 100 MB
const SIGNED_URL_TTL_SECONDS = 3600;

export interface StorageUsageInfo {
  usedBytes: number;
  quotaBytes: number;
  subscriptionTier: string;
}

export class StorageQuotaExceededError extends Error {
  usedBytes: number;
  quotaBytes: number;
  incomingBytes: number;

  constructor(usedBytes: number, quotaBytes: number, incomingBytes: number) {
    const quotaMb = Math.round(quotaBytes / (1024 * 1024));
    super(
      `You have reached your ${quotaMb} MB storage limit. Upgrade your subscription to upload more photos.`
    );
    this.name = "StorageQuotaExceededError";
    this.usedBytes = usedBytes;
    this.quotaBytes = quotaBytes;
    this.incomingBytes = incomingBytes;
  }
}

export async function getUserStorageUsage(
  supabase: SupabaseClient,
  userId: string
): Promise<StorageUsageInfo> {
  let quotaBytes = FREE_STORAGE_QUOTA_BYTES;
  let subscriptionTier = "free";

  const { data: profileData, error: profileError } = await supabase
    .from("profiles")
    .select("storage_quota_bytes, subscription_tier")
    .eq("id", userId)
    .maybeSingle<{
      storage_quota_bytes?: number | null;
      subscription_tier?: string | null;
    }>();

  if (!profileError && profileData) {
    if (
      typeof profileData.storage_quota_bytes === "number" &&
      profileData.storage_quota_bytes > 0
    ) {
      quotaBytes = profileData.storage_quota_bytes;
    }
    if (profileData.subscription_tier) {
      subscriptionTier = profileData.subscription_tier;
    }
  }

  const { data: assetRows, error: assetsError } = await supabase
    .from("media_assets")
    .select("byte_size")
    .eq("user_id", userId);

  if (assetsError) {
    throw new Error(`Failed to check storage usage: ${assetsError.message}`);
  }

  const usedBytes = (assetRows ?? []).reduce(
    (sum, row) => sum + (typeof row.byte_size === "number" ? row.byte_size : 0),
    0
  );

  return { usedBytes, quotaBytes, subscriptionTier };
}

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

  const usage = await getUserStorageUsage(supabase, userId);
  if (usage.usedBytes + resized.byteSize > usage.quotaBytes) {
    throw new StorageQuotaExceededError(
      usage.usedBytes,
      usage.quotaBytes,
      resized.byteSize
    );
  }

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

export async function uploadPrivateDiaryAudio(params: {
  supabase: SupabaseClient;
  userId: string;
  file: File;
}): Promise<{
  storagePath: string;
  filename: string;
  mimeType: string;
  byteSize: number;
  signedUrl: string;
}> {
  const { supabase, userId, file } = params;
  const lowerName = file.name.toLowerCase();
  const isMp3Mime =
    file.type === "audio/mpeg" ||
    file.type === "audio/mp3" ||
    (file.type === "" && lowerName.endsWith(".mp3"));

  if (!isMp3Mime && !lowerName.endsWith(".mp3")) {
    throw new Error("Only MP3 audio files (.mp3) are supported.");
  }

  if (file.size <= 0) {
    throw new Error("Selected audio file is empty.");
  }

  if (file.size > MAX_AUDIO_FILE_BYTES) {
    throw new Error("MP3 file size must be 20 MB or less.");
  }

  const usage = await getUserStorageUsage(supabase, userId);
  if (usage.usedBytes + file.size > usage.quotaBytes) {
    throw new StorageQuotaExceededError(
      usage.usedBytes,
      usage.quotaBytes,
      file.size
    );
  }

  const trackId = crypto.randomUUID();
  const storagePath = `${userId}/2027/music/${trackId}.mp3`;
  const mimeType = "audio/mpeg";

  const { error: uploadError } = await supabase.storage
    .from(DIARY_AUDIO_BUCKET)
    .upload(storagePath, file, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Audio upload failed: ${uploadError.message}`);
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(DIARY_AUDIO_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);

  if (signError || !signed?.signedUrl) {
    await supabase.storage.from(DIARY_AUDIO_BUCKET).remove([storagePath]);
    throw new Error(
      `Failed to create audio playback URL: ${signError?.message ?? "unknown error"}`
    );
  }

  return {
    storagePath,
    filename: file.name || "track.mp3",
    mimeType,
    byteSize: file.size,
    signedUrl: signed.signedUrl,
  };
}

export async function deletePrivateDiaryAudio(params: {
  supabase: SupabaseClient;
  storagePath: string;
}): Promise<void> {
  const { supabase, storagePath } = params;
  if (!storagePath) return;
  const { error } = await supabase.storage
    .from(DIARY_AUDIO_BUCKET)
    .remove([storagePath]);
  if (error && !error.message.toLowerCase().includes("not found")) {
    throw new Error(`Failed to delete old audio: ${error.message}`);
  }
}

export async function createAudioSignedUrlMap(
  supabase: SupabaseClient,
  storagePaths: string[]
): Promise<Map<string, string>> {
  const uniquePaths = Array.from(new Set(storagePaths.filter(Boolean)));
  const urlMap = new Map<string, string>();
  if (uniquePaths.length === 0) return urlMap;

  const { data, error } = await supabase.storage
    .from(DIARY_AUDIO_BUCKET)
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
