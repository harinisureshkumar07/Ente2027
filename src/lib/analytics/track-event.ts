import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChapterSectionKey } from "@/src/types/database";

export type AnalyticsEventType =
  | "text_save"
  | "photo_upload"
  | "mp3_upload"
  | "section_download"
  | "complete_download";

export type AnalyticsChapterId =
  | "before-year-begins"
  | "month-by-month"
  | "my-unfiltered-mind"
  | "my-little-universe"
  | "the-year-i-lived";

export function mapChapterSectionToAnalyticsId(
  sectionKey: ChapterSectionKey
): AnalyticsChapterId {
  if (sectionKey === "unfiltered_mind") return "my-unfiltered-mind";
  if (sectionKey === "little_universe") return "my-little-universe";
  return "the-year-i-lived";
}

export function recordDiaryAnalyticsEvent(
  supabase: SupabaseClient,
  eventType: AnalyticsEventType,
  chapterId: AnalyticsChapterId | null = null
): void {
  void Promise.resolve(
    supabase.rpc("record_diary_analytics_event", {
      p_event_type: eventType,
      p_chapter_id: chapterId,
    })
  ).catch(() => {
    // Non-blocking: analytics must never interrupt diary saving or media operations
  });
}
