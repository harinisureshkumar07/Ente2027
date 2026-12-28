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
  createAudioSignedUrlMap,
  createSignedUrlMap,
  deletePrivateDiaryAudio,
  deletePrivateDiaryMedia,
  uploadPrivateDiaryAudio,
  uploadPrivateDiaryImage,
} from "./storage";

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

export async function replaceProfileAvatar(params: {
  supabase: SupabaseClient;
  userId: string;
  bookId: string | null;
  file: File;
  previousAvatarMediaId: string | null;
  previousAvatarPath: string | null;
}): Promise<{ asset: MediaAssetRow; signedUrl: string }> {
  const {
    supabase,
    userId,
    bookId,
    file,
    previousAvatarMediaId,
    previousAvatarPath,
  } = params;

  const uploaded = await uploadPrivateDiaryImage({
    supabase,
    userId,
    bookId,
    category: "avatar",
    file,
  });

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({ avatar_media_id: uploaded.asset.id })
    .eq("id", userId);

  if (profileErr) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: uploaded.asset.id,
      storagePath: uploaded.asset.storage_path,
    }).catch(() => {});
    throw new Error(`Failed to link avatar: ${profileErr.message}`);
  }

  if (previousAvatarMediaId && previousAvatarMediaId !== uploaded.asset.id) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: previousAvatarMediaId,
      storagePath: previousAvatarPath,
    }).catch(() => {});
  }

  return uploaded;
}

export async function clearProfileAvatar(params: {
  supabase: SupabaseClient;
  userId: string;
  previousAvatarMediaId: string | null;
  previousAvatarPath: string | null;
}): Promise<void> {
  const { supabase, userId, previousAvatarMediaId, previousAvatarPath } = params;

  const { error: profileErr } = await supabase
    .from("profiles")
    .update({ avatar_media_id: null })
    .eq("id", userId);

  if (profileErr) {
    throw new Error(`Failed to clear avatar: ${profileErr.message}`);
  }

  if (previousAvatarMediaId) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: previousAvatarMediaId,
      storagePath: previousAvatarPath,
    });
  }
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
  const {
    supabase,
    userId,
    bookId,
    sectionKey,
    slotIndex,
    file,
    previousMediaId,
    previousStoragePath,
  } = params;

  const category: MediaCategory =
    sectionKey === "moodboard" ? "moodboard" : "dream";

  const uploaded = await uploadPrivateDiaryImage({
    supabase,
    userId,
    bookId,
    category,
    file,
  });

  const { error: slotErr } = await supabase
    .from("diary_slot_entries")
    .update({
      media_id: uploaded.asset.id,
      preset_theme: null,
    })
    .eq("book_id", bookId)
    .eq("section_key", sectionKey)
    .eq("slot_index", slotIndex);

  if (slotErr) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: uploaded.asset.id,
      storagePath: uploaded.asset.storage_path,
    }).catch(() => {});
    throw new Error(`Failed to link slot image: ${slotErr.message}`);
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

export async function clearSlotImage(params: {
  supabase: SupabaseClient;
  bookId: string;
  sectionKey: "moodboard" | "dreams";
  slotIndex: number;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<void> {
  const {
    supabase,
    bookId,
    sectionKey,
    slotIndex,
    previousMediaId,
    previousStoragePath,
  } = params;

  const { error: slotErr } = await supabase
    .from("diary_slot_entries")
    .update({ media_id: null, preset_theme: null })
    .eq("book_id", bookId)
    .eq("section_key", sectionKey)
    .eq("slot_index", slotIndex);

  if (slotErr) {
    throw new Error(`Failed to clear slot image: ${slotErr.message}`);
  }

  if (previousMediaId) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: previousMediaId,
      storagePath: previousStoragePath,
    });
  }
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
  const {
    supabase,
    userId,
    bookId,
    monthIndex,
    slotIndex,
    file,
    previousMediaId,
    previousStoragePath,
  } = params;

  const uploaded = await uploadPrivateDiaryImage({
    supabase,
    userId,
    bookId,
    category: "moodboard",
    file,
  });

  const { error: photoErr } = await supabase.from("diary_month_photos").upsert(
    {
      user_id: userId,
      book_id: bookId,
      month_index: monthIndex,
      slot_index: slotIndex,
      media_id: uploaded.asset.id,
    },
    { onConflict: "book_id,month_index,slot_index" }
  );

  if (photoErr) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: uploaded.asset.id,
      storagePath: uploaded.asset.storage_path,
    }).catch(() => {});
    throw new Error(`Failed to link month photo: ${photoErr.message}`);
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

export async function clearMonthPhotoSlot(params: {
  supabase: SupabaseClient;
  bookId: string;
  monthIndex: number;
  slotIndex: number;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<void> {
  const {
    supabase,
    bookId,
    monthIndex,
    slotIndex,
    previousMediaId,
    previousStoragePath,
  } = params;

  const { error } = await supabase
    .from("diary_month_photos")
    .update({ media_id: null })
    .eq("book_id", bookId)
    .eq("month_index", monthIndex)
    .eq("slot_index", slotIndex);

  if (error) {
    throw new Error(`Failed to clear month photo: ${error.message}`);
  }

  if (previousMediaId) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: previousMediaId,
      storagePath: previousStoragePath,
    });
  }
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
  const {
    supabase,
    userId,
    bookId,
    sectionKey,
    slotKey,
    file,
    previousMediaId,
    previousStoragePath,
  } = params;

  const uploaded = await uploadPrivateDiaryImage({
    supabase,
    userId,
    bookId,
    category: "moodboard",
    file,
  });

  const { error: photoErr } = await supabase.from("diary_chapter_photos").upsert(
    {
      user_id: userId,
      book_id: bookId,
      section_key: sectionKey,
      slot_key: slotKey,
      media_id: uploaded.asset.id,
    },
    { onConflict: "book_id,section_key,slot_key" }
  );

  if (photoErr) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: uploaded.asset.id,
      storagePath: uploaded.asset.storage_path,
    }).catch(() => {});
    throw new Error(`Failed to link chapter photo: ${photoErr.message}`);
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

export async function clearChapterPhotoSlot(params: {
  supabase: SupabaseClient;
  bookId: string;
  sectionKey: ChapterSectionKey;
  slotKey: string;
  previousMediaId: string | null;
  previousStoragePath: string | null;
}): Promise<void> {
  const {
    supabase,
    bookId,
    sectionKey,
    slotKey,
    previousMediaId,
    previousStoragePath,
  } = params;

  const { error } = await supabase
    .from("diary_chapter_photos")
    .update({ media_id: null })
    .eq("book_id", bookId)
    .eq("section_key", sectionKey)
    .eq("slot_key", slotKey);

  if (error) {
    if (isMissingMonthTableError(error)) {
      return;
    }
    throw new Error(`Failed to clear chapter photo: ${error.message}`);
  }

  if (previousMediaId) {
    await deletePrivateDiaryMedia({
      supabase,
      mediaId: previousMediaId,
      storagePath: previousStoragePath,
    });
  }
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

  const uploaded = await uploadPrivateDiaryAudio({
    supabase,
    userId,
    file,
  });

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
    });
    throw new Error(`Failed to save audio track: ${upsertErr.message}`);
  }

  if (
    previousStoragePath &&
    previousStoragePath !== uploaded.storagePath
  ) {
    await deletePrivateDiaryAudio({
      supabase,
      storagePath: previousStoragePath,
    });
  }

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
