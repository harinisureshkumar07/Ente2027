import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ChapterSectionKey,
  DiaryBookRow,
  DiaryChapterEntryRow,
  DiaryChapterPhotoRow,
  DiaryFreeformRow,
  DiaryMonthEntryRow,
  DiaryMonthPhotoRow,
  DiaryMusicTrackRow,
  DiarySlotRow,
  FreeformEntryKey,
  MediaAssetRow,
  MediaCategory,
  ProfileRow,
  SlotSectionKey,
} from "@/src/types/database";
import {
  DIARY_MEDIA_BUCKET,
  createAudioSignedUrlMap,
  createSignedUrlMap,
  deletePrivateDiaryAudio,
  deletePrivateDiaryMedia,
  removeStorageObjectWithRetry,
  uploadPrivateDiaryAudio,
  uploadPrivateDiaryImage,
  uploadResizedDiaryImageToStorage,
} from "./storage";
import {
  mapChapterSectionToAnalyticsId,
  recordDiaryAnalyticsEvent,
  type AnalyticsChapterId,
} from "@/src/lib/analytics/track-event";

export interface LoadedMusicTrack {
  slotIndex: number;
  url: string;
  storagePath: string;
  filename: string;
}

export interface LoadedUserDiary {
  profile: ProfileRow;
  avatarUrl: string | null;
  avatarStoragePath: string | null;
  book: DiaryBookRow;
  freeformEntries: DiaryFreeformRow[];
  slotEntries: DiarySlotRow[];
  monthEntries: DiaryMonthEntryRow[];
  monthPhotos: DiaryMonthPhotoRow[];
  chapterEntries: DiaryChapterEntryRow[];
  chapterPhotos: DiaryChapterPhotoRow[];
  musicTracks: Record<number, LoadedMusicTrack>;
  mediaById: Record<string, { asset: MediaAssetRow; signedUrl: string | null }>;
}

/**
 * Ensures the authenticated user's profile, 2027 book, and 26 fixed starter slots
 * exist (idempotently), then fetches all Phase 1 data and batch-signs private URLs.
 */
export async function loadAuthenticatedDiary(
  supabase: SupabaseClient,
  userId: string
): Promise<LoadedUserDiary> {
  // Self-healing idempotent initializer (never overwrites existing user edits)
  const { error: rpcError } = await supabase.rpc("ensure_my_diary_initialized");
  if (rpcError) {
    throw new Error(`Failed to initialize diary: ${rpcError.message}`);
  }

  const [profileRes, bookRes, mediaRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).single<ProfileRow>(),
    supabase
      .from("diary_books")
      .select("*")
      .eq("user_id", userId)
      .eq("year", 2027)
      .single<DiaryBookRow>(),
    supabase
      .from("media_assets")
      .select("*")
      .eq("user_id", userId)
      .returns<MediaAssetRow[]>(),
  ]);

  if (profileRes.error || !profileRes.data) {
    throw new Error(profileRes.error?.message ?? "Profile not found.");
  }
  if (bookRes.error || !bookRes.data) {
    throw new Error(bookRes.error?.message ?? "2027 diary book not found.");
  }

  const book = bookRes.data;
  const [
    freeformRes,
    slotRes,
    monthEntryRes,
    monthPhotoRes,
    chapterEntryRes,
    chapterPhotoRes,
    musicTracksRes,
  ] = await Promise.all([
    supabase
      .from("diary_freeform_entries")
      .select("*")
      .eq("book_id", book.id)
      .returns<DiaryFreeformRow[]>(),
    supabase
      .from("diary_slot_entries")
      .select("*")
      .eq("book_id", book.id)
      .order("slot_index", { ascending: true })
      .returns<DiarySlotRow[]>(),
    supabase
      .from("diary_month_entries")
      .select("*")
      .eq("book_id", book.id)
      .returns<DiaryMonthEntryRow[]>(),
    supabase
      .from("diary_month_photos")
      .select("*")
      .eq("book_id", book.id)
      .order("slot_index", { ascending: true })
      .returns<DiaryMonthPhotoRow[]>(),
    supabase
      .from("diary_chapter_entries")
      .select("*")
      .eq("book_id", book.id)
      .returns<DiaryChapterEntryRow[]>(),
    supabase
      .from("diary_chapter_photos")
      .select("*")
      .eq("book_id", book.id)
      .returns<DiaryChapterPhotoRow[]>(),
    supabase
      .from("diary_music_tracks")
      .select("*")
      .eq("book_id", book.id)
      .order("slot_index", { ascending: true })
      .returns<DiaryMusicTrackRow[]>(),
  ]);

  if (freeformRes.error) {
    throw new Error(freeformRes.error.message);
  }
  if (slotRes.error) {
    throw new Error(slotRes.error.message);
  }

  const assets = mediaRes.data ?? [];
  const signedMap = await createSignedUrlMap(
    supabase,
    assets.map((a) => a.storage_path)
  );

  const mediaById: Record<
    string,
    { asset: MediaAssetRow; signedUrl: string | null }
  > = {};
  for (const asset of assets) {
    mediaById[asset.id] = {
      asset,
      signedUrl: signedMap.get(asset.storage_path) ?? null,
    };
  }

  const avatarEntry = profileRes.data.avatar_media_id
    ? mediaById[profileRes.data.avatar_media_id]
    : undefined;

  const musicTrackRows = musicTracksRes.error ? [] : (musicTracksRes.data ?? []);
  const audioSignedMap = await createAudioSignedUrlMap(
    supabase,
    musicTrackRows.map((t) => t.audio_storage_path)
  );
  const musicTracks: Record<number, LoadedMusicTrack> = {};
  for (const row of musicTrackRows) {
    const signed = audioSignedMap.get(row.audio_storage_path);
    if (signed) {
      musicTracks[row.slot_index] = {
        slotIndex: row.slot_index,
        url: signed,
        storagePath: row.audio_storage_path,
        filename: row.audio_filename,
      };
    }
  }

  return {
    profile: profileRes.data,
    avatarUrl: avatarEntry?.signedUrl ?? null,
    avatarStoragePath: avatarEntry?.asset.storage_path ?? null,
    book,
    freeformEntries: freeformRes.data ?? [],
    slotEntries: slotRes.data ?? [],
    monthEntries: monthEntryRes.error ? [] : (monthEntryRes.data ?? []),
    monthPhotos: monthPhotoRes.error ? [] : (monthPhotoRes.data ?? []),
    chapterEntries: chapterEntryRes.error ? [] : (chapterEntryRes.data ?? []),
    chapterPhotos: chapterPhotoRes.error ? [] : (chapterPhotoRes.data ?? []),
    musicTracks,
    mediaById,
  };
}

export async function updateProfileText(
  supabase: SupabaseClient,
  userId: string,
  patch: { full_name?: string; bio?: string }
): Promise<ProfileRow> {
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select("*")
    .single<ProfileRow>();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update profile.");
  }
  return data;
}

type MediaSlotTarget =
  | { targetType: "avatar"; bookId: string | null }
  | {
      targetType: "slot";
      bookId: string;
      sectionKey: "moodboard" | "dreams";
      slotIndex: number;
    }
  | {
      targetType: "month";
      bookId: string;
      monthIndex: number;
      slotIndex: number;
    }
  | {
      targetType: "chapter";
      bookId: string;
      sectionKey: ChapterSectionKey;
      slotKey: string;
    };

function isMissingRpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = error.message ?? "";
  return (
    error.code === "PGRST202" ||
    msg.includes("Could not find the function") ||
    msg.includes("does not exist")
  );
}

async function replaceMediaForTarget(params: {
  supabase: SupabaseClient;
  userId: string;
  category: MediaCategory;
  file: File;
  target: MediaSlotTarget;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<{ asset: MediaAssetRow; signedUrl: string }> {
  const {
    supabase,
    userId,
    category,
    file,
    target,
    previousMediaId,
    previousStoragePath,
  } = params;

  const prepared = await uploadResizedDiaryImageToStorage({
    supabase,
    userId,
    category,
    file,
    replacingMediaId: previousMediaId,
  });

  const { data: rpcRows, error: rpcErr } = await supabase.rpc(
    "commit_media_replacement",
    {
      p_target_type: target.targetType,
      p_book_id: target.bookId,
      p_section_key:
        target.targetType === "slot" || target.targetType === "chapter"
          ? target.sectionKey
          : null,
      p_slot_index:
        target.targetType === "slot" || target.targetType === "month"
          ? target.slotIndex
          : null,
      p_slot_key: target.targetType === "chapter" ? target.slotKey : null,
      p_month_index: target.targetType === "month" ? target.monthIndex : null,
      p_new_media_id: prepared.mediaId,
      p_category: category,
      p_storage_path: prepared.storagePath,
      p_mime_type: prepared.mimeType,
      p_width: prepared.width,
      p_height: prepared.height,
      p_byte_size: prepared.byteSize,
    }
  );

  if (!rpcErr && Array.isArray(rpcRows) && rpcRows.length > 0) {
    const row = rpcRows[0] as {
      old_media_id?: string | null;
      old_storage_path?: string | null;
    };
    const pathToDelete = row.old_storage_path ?? null;
    if (pathToDelete && pathToDelete !== prepared.storagePath) {
      await removeStorageObjectWithRetry(
        supabase,
        DIARY_MEDIA_BUCKET,
        pathToDelete
      ).catch(() => {});
    }
    const nowIso = new Date().toISOString();
    return {
      asset: {
        id: prepared.mediaId,
        user_id: userId,
        book_id: target.bookId,
        category,
        storage_path: prepared.storagePath,
        mime_type: prepared.mimeType,
        width: prepared.width,
        height: prepared.height,
        byte_size: prepared.byteSize,
        created_at: nowIso,
        updated_at: nowIso,
      },
      signedUrl: prepared.signedUrl,
    };
  }

  // Always clean up the newly uploaded Storage file on failure
  await removeStorageObjectWithRetry(
    supabase,
    DIARY_MEDIA_BUCKET,
    prepared.storagePath
  ).catch(() => {});

  if (rpcErr && !isMissingRpcError(rpcErr)) {
    throw new Error(rpcErr.message);
  }

  // Fallback when commit_media_replacement RPC is not yet deployed
  const uploaded = await uploadPrivateDiaryImage({
    supabase,
    userId,
    bookId: target.bookId,
    category,
    file,
    replacingMediaId: previousMediaId,
  });

  let linkError: { message: string } | null = null;
  if (target.targetType === "avatar") {
    const res = await supabase
      .from("profiles")
      .update({ avatar_media_id: uploaded.asset.id })
      .eq("id", userId);
    linkError = res.error;
  } else if (target.targetType === "slot") {
    const res = await supabase
      .from("diary_slot_entries")
      .update({ media_id: uploaded.asset.id, preset_theme: null })
      .eq("book_id", target.bookId)
      .eq("section_key", target.sectionKey)
      .eq("slot_index", target.slotIndex);
    linkError = res.error;
  } else if (target.targetType === "month") {
    const res = await supabase.from("diary_month_photos").upsert(
      {
        user_id: userId,
        book_id: target.bookId,
        month_index: target.monthIndex,
        slot_index: target.slotIndex,
        media_id: uploaded.asset.id,
      },
      { onConflict: "book_id,month_index,slot_index" }
    );
    linkError = res.error;
  } else {
    const res = await supabase.from("diary_chapter_photos").upsert(
      {
        user_id: userId,
        book_id: target.bookId,
        section_key: target.sectionKey,
        slot_key: target.slotKey,
        media_id: uploaded.asset.id,
      },
      { onConflict: "book_id,section_key,slot_key" }
    );
    linkError = res.error;
  }

  if (linkError) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: uploaded.asset.id,
      storagePath: uploaded.asset.storage_path,
    }).catch(() => {});
    throw new Error(`Failed to link media: ${linkError.message}`);
  }

  if (previousMediaId && previousMediaId !== uploaded.asset.id) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: previousMediaId,
      storagePath: previousStoragePath,
    }).catch(() => {});
  }

  return uploaded;
}

async function clearMediaForTarget(params: {
  supabase: SupabaseClient;
  userId?: string;
  target: MediaSlotTarget;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<void> {
  const { supabase, userId, target, previousMediaId, previousStoragePath } =
    params;

  const { data: rpcRows, error: rpcErr } = await supabase.rpc(
    "clear_media_slot",
    {
      p_target_type: target.targetType,
      p_book_id: target.bookId,
      p_section_key:
        target.targetType === "slot" || target.targetType === "chapter"
          ? target.sectionKey
          : null,
      p_slot_index:
        target.targetType === "slot" || target.targetType === "month"
          ? target.slotIndex
          : null,
      p_slot_key: target.targetType === "chapter" ? target.slotKey : null,
      p_month_index: target.targetType === "month" ? target.monthIndex : null,
    }
  );

  if (!rpcErr && Array.isArray(rpcRows)) {
    const row = rpcRows[0] as { old_storage_path?: string | null } | undefined;
    const pathToDelete = row?.old_storage_path ?? null;
    if (pathToDelete) {
      await removeStorageObjectWithRetry(
        supabase,
        DIARY_MEDIA_BUCKET,
        pathToDelete
      );
    }
    return;
  }

  if (rpcErr && !isMissingRpcError(rpcErr)) {
    throw new Error(rpcErr.message);
  }

  let clearErr: { message: string; code?: string } | null = null;
  if (target.targetType === "avatar") {
    const res = await supabase
      .from("profiles")
      .update({ avatar_media_id: null })
      .eq("id", userId ?? "");
    clearErr = res.error;
  } else if (target.targetType === "slot") {
    const res = await supabase
      .from("diary_slot_entries")
      .update({ media_id: null, preset_theme: null })
      .eq("book_id", target.bookId)
      .eq("section_key", target.sectionKey)
      .eq("slot_index", target.slotIndex);
    clearErr = res.error;
  } else if (target.targetType === "month") {
    const res = await supabase
      .from("diary_month_photos")
      .update({ media_id: null })
      .eq("book_id", target.bookId)
      .eq("month_index", target.monthIndex)
      .eq("slot_index", target.slotIndex);
    clearErr = res.error;
  } else {
    const res = await supabase
      .from("diary_chapter_photos")
      .update({ media_id: null })
      .eq("book_id", target.bookId)
      .eq("section_key", target.sectionKey)
      .eq("slot_key", target.slotKey);
    clearErr = res.error;
  }

  if (clearErr) {
    throw new Error(`Failed to clear media: ${clearErr.message}`);
  }

  if (previousMediaId) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: previousMediaId,
      storagePath: previousStoragePath,
    });
  }
}

export async function replaceProfileAvatar(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string | null;
  file: File;
  previousAvatarMediaId: string | null;
  previousAvatarPath: string | null;
}): Promise<{ asset: MediaAssetRow; signedUrl: string }> {
  return replaceMediaForTarget({
    supabase: params.supabase,
    userId: params.userId,
    category: "avatar",
    file: params.file,
    target: { targetType: "avatar", bookId: params.bookId },
    previousMediaId: params.previousAvatarMediaId,
    previousStoragePath: params.previousAvatarPath,
  });
}

export async function clearProfileAvatar(params: {
  supabase: SupabaseClient;
  userId: string;
  previousAvatarMediaId: string | null;
  previousAvatarPath: string | null;
}): Promise<void> {
  return clearMediaForTarget({
    supabase: params.supabase,
    userId: params.userId,
    target: { targetType: "avatar", bookId: null },
    previousMediaId: params.previousAvatarMediaId,
    previousStoragePath: params.previousAvatarPath,
  });
}

export async function saveFreeformEntryText(params: {
  supabase: SupabaseClient;
  bookId: string;
  entryKey: FreeformEntryKey;
  content: string;
}): Promise<void> {
  const { supabase, bookId, entryKey, content } = params;
  const { error } = await supabase
    .from("diary_freeform_entries")
    .update({ content })
    .eq("book_id", bookId)
    .eq("entry_key", entryKey);

  if (error) {
    throw new Error(`Failed to save ${entryKey}: ${error.message}`);
  }
  recordDiaryAnalyticsEvent(supabase, "text_save", "before-year-begins");
}

export async function saveSlotText(params: {
  supabase: SupabaseClient;
  bookId: string;
  sectionKey: SlotSectionKey;
  slotIndex: number;
  textValue: string;
}): Promise<void> {
  const { supabase, bookId, sectionKey, slotIndex, textValue } = params;
  const { error } = await supabase
    .from("diary_slot_entries")
    .update({ text_value: textValue })
    .eq("book_id", bookId)
    .eq("section_key", sectionKey)
    .eq("slot_index", slotIndex);

  if (error) {
    throw new Error(
      `Failed to save ${sectionKey}[${slotIndex}]: ${error.message}`
    );
  }
  recordDiaryAnalyticsEvent(supabase, "text_save", "before-year-begins");
}

export async function replaceSlotImage(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string;
  sectionKey: "moodboard" | "dreams";
  slotIndex: number;
  file: File;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<{ asset: MediaAssetRow; signedUrl: string }> {
  const category: MediaCategory =
    params.sectionKey === "moodboard" ? "moodboard" : "dream";
  const result = await replaceMediaForTarget({
    supabase: params.supabase,
    userId: params.userId,
    category,
    file: params.file,
    target: {
      targetType: "slot",
      bookId: params.bookId,
      sectionKey: params.sectionKey,
      slotIndex: params.slotIndex,
    },
    previousMediaId: params.previousMediaId,
    previousStoragePath: params.previousStoragePath,
  });
  recordDiaryAnalyticsEvent(params.supabase, "photo_upload", "before-year-begins");
  return result;
}

export async function clearSlotImage(params: {
  supabase: SupabaseClient;
  bookId: string;
  sectionKey: "moodboard" | "dreams";
  slotIndex: number;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<void> {
  return clearMediaForTarget({
    supabase: params.supabase,
    target: {
      targetType: "slot",
      bookId: params.bookId,
      sectionKey: params.sectionKey,
      slotIndex: params.slotIndex,
    },
    previousMediaId: params.previousMediaId,
    previousStoragePath: params.previousStoragePath,
  });
}


export function isMissingMonthTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = error.message ?? "";
  return (
    error.code === "PGRST205" ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
}

export async function saveMonthEntryText(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string;
  monthIndex: number;
  dayNotes: Record<number, string>;
  reflection: string;
}): Promise<void> {
  const { supabase, userId, bookId, monthIndex, dayNotes, reflection } = params;
  const { error } = await supabase.from("diary_month_entries").upsert(
    {
      user_id: userId,
      book_id: bookId,
      month_index: monthIndex,
      day_notes: dayNotes,
      reflection,
    },
    { onConflict: "book_id,month_index" }
  );

  if (error) {
    if (isMissingMonthTableError(error)) {
      return;
    }
    throw new Error(`Failed to save month ${monthIndex}: ${error.message}`);
  }
  recordDiaryAnalyticsEvent(supabase, "text_save", "month-by-month");
}

export async function replaceMonthPhotoSlot(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string;
  monthIndex: number;
  slotIndex: number;
  file: File;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<{ asset: MediaAssetRow; signedUrl: string }> {
  const result = await replaceMediaForTarget({
    supabase: params.supabase,
    userId: params.userId,
    category: "moodboard",
    file: params.file,
    target: {
      targetType: "month",
      bookId: params.bookId,
      monthIndex: params.monthIndex,
      slotIndex: params.slotIndex,
    },
    previousMediaId: params.previousMediaId,
    previousStoragePath: params.previousStoragePath,
  });
  recordDiaryAnalyticsEvent(params.supabase, "photo_upload", "month-by-month");
  return result;
}

export async function clearMonthPhotoSlot(params: {
  supabase: SupabaseClient;
  bookId: string;
  monthIndex: number;
  slotIndex: number;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<void> {
  return clearMediaForTarget({
    supabase: params.supabase,
    target: {
      targetType: "month",
      bookId: params.bookId,
      monthIndex: params.monthIndex,
      slotIndex: params.slotIndex,
    },
    previousMediaId: params.previousMediaId,
    previousStoragePath: params.previousStoragePath,
  });
}


export async function saveChapterEntryData(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string;
  sectionKey: ChapterSectionKey;
  data: Record<string, unknown>;
}): Promise<void> {
  const { supabase, userId, bookId, sectionKey, data } = params;
  const { error } = await supabase.from("diary_chapter_entries").upsert(
    {
      user_id: userId,
      book_id: bookId,
      section_key: sectionKey,
      data,
    },
    { onConflict: "book_id,section_key" }
  );

  if (error) {
    if (isMissingMonthTableError(error)) {
      return;
    }
    throw new Error(`Failed to save ${sectionKey}: ${error.message}`);
  }
  recordDiaryAnalyticsEvent(
    supabase,
    "text_save",
    mapChapterSectionToAnalyticsId(sectionKey)
  );
}

export async function replaceChapterPhotoSlot(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string;
  sectionKey: ChapterSectionKey;
  slotKey: string;
  file: File;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<{ asset: MediaAssetRow; signedUrl: string }> {
  const result = await replaceMediaForTarget({
    supabase: params.supabase,
    userId: params.userId,
    category: "moodboard",
    file: params.file,
    target: {
      targetType: "chapter",
      bookId: params.bookId,
      sectionKey: params.sectionKey,
      slotKey: params.slotKey,
    },
    previousMediaId: params.previousMediaId,
    previousStoragePath: params.previousStoragePath,
  });
  const chapterId: AnalyticsChapterId = mapChapterSectionToAnalyticsId(
    params.sectionKey
  );
  recordDiaryAnalyticsEvent(params.supabase, "photo_upload", chapterId);
  return result;
}

export async function clearChapterPhotoSlot(params: {
  supabase: SupabaseClient;
  bookId: string;
  sectionKey: ChapterSectionKey;
  slotKey: string;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<void> {
  return clearMediaForTarget({
    supabase: params.supabase,
    target: {
      targetType: "chapter",
      bookId: params.bookId,
      sectionKey: params.sectionKey,
      slotKey: params.slotKey,
    },
    previousMediaId: params.previousMediaId,
    previousStoragePath: params.previousStoragePath,
  });
}

export async function replaceMusicTrackAudio(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string;
  slotIndex: number;
  file: File;
  previousStoragePath: string | null;
}): Promise<LoadedMusicTrack> {
  const { supabase, userId, bookId, slotIndex, file, previousStoragePath } =
    params;

  const { data: existingTrack } = await supabase
    .from("diary_music_tracks")
    .select("audio_byte_size")
    .eq("book_id", bookId)
    .eq("slot_index", slotIndex)
    .maybeSingle<{ audio_byte_size: number }>();

  const uploaded = await uploadPrivateDiaryAudio({
    supabase,
    userId,
    file,
    replacingBytes: existingTrack?.audio_byte_size ?? 0,
  });

  const { data: rpcRows, error: rpcErr } = await supabase.rpc(
    "commit_music_track_replacement",
    {
      p_book_id: bookId,
      p_slot_index: slotIndex,
      p_storage_path: uploaded.storagePath,
      p_filename: uploaded.filename,
      p_mime_type: uploaded.mimeType,
      p_byte_size: uploaded.byteSize,
    }
  );

  if (!rpcErr && Array.isArray(rpcRows) && rpcRows.length > 0) {
    const row = rpcRows[0] as { old_storage_path?: string | null };
    const oldPath = row.old_storage_path ?? null;
    if (oldPath && oldPath !== uploaded.storagePath) {
      await deletePrivateDiaryAudio({
        supabase,
        storagePath: oldPath,
      }).catch(() => {});
    }
    recordDiaryAnalyticsEvent(supabase, "mp3_upload", "my-little-universe");
    return {
      slotIndex,
      url: uploaded.signedUrl,
      storagePath: uploaded.storagePath,
      filename: uploaded.filename,
    };
  }

  if (rpcErr && !isMissingRpcError(rpcErr)) {
    await deletePrivateDiaryAudio({
      supabase,
      storagePath: uploaded.storagePath,
    }).catch(() => {});
    throw new Error(rpcErr.message);
  }

  const { error: upsertErr } = await supabase
    .from("diary_music_tracks")
    .upsert(
      {
        user_id: userId,
        book_id: bookId,
        slot_index: slotIndex,
        audio_storage_path: uploaded.storagePath,
        audio_filename: uploaded.filename,
        audio_mime_type: uploaded.mimeType,
        audio_byte_size: uploaded.byteSize,
      },
      { onConflict: "book_id,slot_index" }
    );

  if (upsertErr) {
    await deletePrivateDiaryAudio({
      supabase,
      storagePath: uploaded.storagePath,
    }).catch(() => {});
    throw new Error(`Failed to save audio track: ${upsertErr.message}`);
  }

  if (
    previousStoragePath &&
    previousStoragePath !== uploaded.storagePath
  ) {
    await deletePrivateDiaryAudio({
      supabase,
      storagePath: previousStoragePath,
    }).catch(() => {});
  }

  recordDiaryAnalyticsEvent(supabase, "mp3_upload", "my-little-universe");
  return {
    slotIndex,
    url: uploaded.signedUrl,
    storagePath: uploaded.storagePath,
    filename: uploaded.filename,
  };
}

export async function clearMusicTrackAudio(params: {
  supabase: SupabaseClient;
  bookId: string;
  slotIndex: number;
  previousStoragePath: string | null;
}): Promise<void> {
  const { supabase, bookId, slotIndex, previousStoragePath } = params;

  const { error } = await supabase
    .from("diary_music_tracks")
    .delete()
    .eq("book_id", bookId)
    .eq("slot_index", slotIndex);

  if (error) {
    if (isMissingMonthTableError(error)) {
      return;
    }
    throw new Error(`Failed to remove audio track: ${error.message}`);
  }

  if (previousStoragePath) {
    await deletePrivateDiaryAudio({
      supabase,
      storagePath: previousStoragePath,
    });
  }
}
