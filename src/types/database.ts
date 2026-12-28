export type MediaCategory = "avatar" | "moodboard" | "dream";

export type FreeformEntryKey = "un_manasu" | "manifestation_wish";

export type SlotSectionKey = "moodboard" | "resolutions" | "dreams" | "travel";

export type PresetTheme =
  | "self-care"
  | "coffee"
  | "sunset"
  | "vinyl"
  | "books"
  | "roadtrip";

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  bio: string;
  avatar_media_id: string | null;
  terms_version: string | null;
  terms_accepted_at: string | null;
  privacy_version: string | null;
  privacy_accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiaryBookRow {
  id: string;
  user_id: string;
  year: number;
  title: string;
  starter_initialized_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiaryFreeformRow {
  id: string;
  user_id: string;
  book_id: string;
  page_number: number;
  entry_key: FreeformEntryKey;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface DiarySlotRow {
  id: string;
  user_id: string;
  book_id: string;
  page_number: number;
  section_key: SlotSectionKey;
  slot_index: number;
  text_value: string;
  media_id: string | null;
  preset_theme: PresetTheme | null;
  created_at: string;
  updated_at: string;
}

export interface MediaAssetRow {
  id: string;
  user_id: string;
  book_id: string | null;
  category: MediaCategory;
  storage_path: string;
  mime_type: "image/jpeg";
  width: number;
  height: number;
  byte_size: number;
  created_at: string;
  updated_at: string;
}

export interface DiaryMonthEntryRow {
  id: string;
  user_id: string;
  book_id: string;
  month_index: number;
  day_notes: Record<string, string>;
  reflection: string;
  created_at: string;
  updated_at: string;
}

export interface DiaryMonthPhotoRow {
  id: string;
  user_id: string;
  book_id: string;
  month_index: number;
  slot_index: number;
  media_id: string | null;
  created_at: string;
  updated_at: string;
}

export type ChapterSectionKey =
  | "unfiltered_mind"
  | "little_universe"
  | "year_lived";

export interface DiaryChapterEntryRow {
  id: string;
  user_id: string;
  book_id: string;
  section_key: ChapterSectionKey;
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DiaryChapterPhotoRow {
  id: string;
  user_id: string;
  book_id: string;
  section_key: ChapterSectionKey;
  slot_key: string;
  media_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiaryMusicTrackRow {
  id: string;
  user_id: string;
  book_id: string;
  slot_index: number;
  audio_storage_path: string;
  audio_filename: string;
  audio_mime_type: string;
  audio_byte_size: number;
  created_at: string;
  updated_at: string;
}
