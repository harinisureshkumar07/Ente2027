"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { TOTAL_ACTIVE_PAGES } from "@/src/lib/diary-modules";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { createClient } from "@/src/lib/supabase/client";
import { getSupabaseEnv } from "@/src/lib/supabase/env";
import {
  clearChapterPhotoSlot,
  clearMonthPhotoSlot,
  clearMusicTrackAudio,
  clearProfileAvatar,
  clearSlotImage,
  loadAuthenticatedDiary,
  replaceChapterPhotoSlot,
  replaceMonthPhotoSlot,
  replaceMusicTrackAudio,
  replaceProfileAvatar,
  replaceSlotImage,
  saveChapterEntryData,
  saveFreeformEntryText,
  saveMonthEntryText,
  saveSlotText,
  updateProfileText,
  type LoadedMusicTrack,
} from "@/src/lib/supabase/diary-api";
import {
  FREE_STORAGE_QUOTA_BYTES,
  getUserStorageUsage,
  StorageQuotaExceededError,
  type StorageUsageInfo,
} from "@/src/lib/supabase/storage";
import type {
  ChapterSectionKey,
  DiaryChapterEntryRow,
  DiaryChapterPhotoRow,
  DiaryMonthEntryRow,
  DiaryMonthPhotoRow,
  DiarySlotRow,
  FreeformEntryKey,
  SlotSectionKey,
} from "@/src/types/database";

export const TERMS_VERSION = "2027-v1.0";
export const PRIVACY_VERSION = "2027-v1.0";

export interface PolaroidSlot {
  id: string;
  caption: string;
  imageUrl: string | null;
  mediaId?: string | null;
  storagePath?: string | null;
  presetTheme?:
    | "self-care"
    | "coffee"
    | "sunset"
    | "vinyl"
    | "books"
    | "roadtrip"
    | null;
}

export interface MonthMemory {
  selectedDay: number;
  dayNotes: Record<number, string>;
  photoDump: Array<string | null>;
  photoDumpMeta?: Array<{ mediaId: string | null; storagePath: string | null }>;
  mood: string;
  highlightCaption: string;
  highlightImage: string | null;
  bigWin: string;
  littleJoy: string;
  reflection: string;
}

export interface DiaryUser {
  id: string | null;
  fullName: string;
  email: string;
  bio: string;
  avatarUrl: string | null;
  avatarMediaId: string | null;
  avatarStoragePath: string | null;
  authProvider: "email" | "google";
}

export interface DreamItemSlot {
  id: string;
  text: string;
  imageUrl: string | null;
  mediaId?: string | null;
  storagePath?: string | null;
}

export interface DiaryPagesData {
  polaroids: PolaroidSlot[];
  unManasuText: string;
  resolutions: [string, string, string, string, string];
  dreamItems: DreamItemSlot[];
  payanamBubbles: [string, string, string, string, string];
  manifestationWish: string;
  booksAndFilms: string;
  soundtrack2027: string;
  gratitudeAnchors: string;
  predictions: [string, string, string];
  futureLetter: string;
  months: Record<number, MonthMemory>;
  chapterData: Record<ChapterSectionKey, Record<string, string | string[]>>;
  chapterPhotos: Record<
    string,
    { url: string | null; mediaId: string | null; storagePath: string | null }
  >;
  musicTracks: Record<number, LoadedMusicTrack>;
}

export type AuthStatus = "loading" | "authenticated" | "guest" | "logged_out";

const PAGE_PREF_KEY = "ente_2027_current_page";

function createDefaultDreamItems(): DreamItemSlot[] {
  return [
    { id: "d1", text: "Casio Watch", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d2", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d3", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d4", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d5", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d6", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d7", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d8", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d9", text: "", imageUrl: null, mediaId: null, storagePath: null },
    { id: "d10", text: "", imageUrl: null, mediaId: null, storagePath: null },
  ];
}

function createDefaultPolaroids(): PolaroidSlot[] {
  return [
    { id: "p1", caption: "", imageUrl: null, mediaId: null, storagePath: null, presetTheme: null },
    { id: "p2", caption: "", imageUrl: null, mediaId: null, storagePath: null, presetTheme: "self-care" },
    { id: "p3", caption: "", imageUrl: null, mediaId: null, storagePath: null, presetTheme: null },
    { id: "p4", caption: "", imageUrl: null, mediaId: null, storagePath: null, presetTheme: null },
    { id: "p5", caption: "", imageUrl: null, mediaId: null, storagePath: null, presetTheme: null },
    { id: "p6", caption: "", imageUrl: null, mediaId: null, storagePath: null, presetTheme: null },
  ];
}

function createDefaultMonths(): Record<number, MonthMemory> {
  const months: Record<number, MonthMemory> = {};
  for (let i = 0; i < 12; i++) {
    months[i] = {
      selectedDay: i === 0 ? 27 : 1,
      dayNotes:
        i === 0
          ? { 1: "Chapter 2027 begins ✨", 27: "Ente '27 special day" }
          : {},
      photoDump: Array(8).fill(null),
      photoDumpMeta: Array.from({ length: 8 }, () => ({
        mediaId: null,
        storagePath: null,
      })),
      mood: "Hopeful",
      highlightCaption: "A moment worth keeping",
      highlightImage: null,
      bigWin: "",
      littleJoy: "",
      reflection: "",
    };
  }
  return months;
}

function createDefaultPages(): DiaryPagesData {
  return {
    polaroids: createDefaultPolaroids(),
    unManasuText: "",
    resolutions: [
      "I want to explore new places, try different foods, and create unforgettable memories with the people I love. I'll spend more time with my family, capture little moments, and learn to enjoy my own company. 💗",
      "",
      "",
      "",
      "",
    ],
    dreamItems: createDefaultDreamItems(),
    payanamBubbles: [
      "I need to witness the magical Northern Lights dancing across the night sky. ✨",
      "",
      "",
      "",
      "",
    ],
    manifestationWish: "",
    booksAndFilms: "Rewatch cozy classics & read 12 books slowly.",
    soundtrack2027: "Late night lo-fi, Ilaiyaraaja & rainy day acoustic.",
    gratitudeAnchors: "Good tea, loyal friends, and quiet Sundays.",
    predictions: [
      "I will worry less about timelines.",
      "One unexpected trip will become my favorite story.",
      "I'll still love handwritten notes.",
    ],
    futureLetter:
      "Dear December 2027 Me,\nI hope this notebook feels heavier with laughter, small wins, and moments you almost forgot to write down...",
    months: createDefaultMonths(),
    chapterData: {
      unfiltered_mind: {},
      little_universe: {},
      year_lived: {},
    },
    chapterPhotos: {},
    musicTracks: {},
  };
}

const GUEST_USER: DiaryUser = {
  id: null,
  fullName: "Guest Reader",
  email: "",
  bio: "Browsing Ente 2027 in guest preview mode.",
  avatarUrl: null,
  avatarMediaId: null,
  avatarStoragePath: null,
  authProvider: "email",
};

interface AuthResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface DiaryContextValue {
  authStatus: AuthStatus;
  user: DiaryUser;
  bookId: string | null;
  currentPage: number;
  pages: DiaryPagesData;
  isSyncing: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  clearSaveError: () => void;
  retryFailedSaves: () => Promise<void>;
  flushPendingSaves: () => Promise<void>;
  guestAuthPromptPage: number | null;
  requestGuestAuth: (page: number) => void;
  dismissGuestAuth: () => void;
  storageUsage: StorageUsageInfo;
  storageLimitPrompt: { usedBytes: number; quotaBytes: number } | null;
  dismissStorageLimitPrompt: () => void;
  refreshStorageUsage: () => Promise<void>;
  passwordRecoveryOpen: boolean;
  dismissPasswordRecovery: () => void;
  setCurrentPage: (page: number) => void;
  updatePages: (updater: (prev: DiaryPagesData) => DiaryPagesData) => void;
  updateMonth: (monthIndex: number, patch: Partial<MonthMemory>) => void;
  uploadMonthPhoto: (
    monthIndex: number,
    slotIndex: number,
    file: File
  ) => Promise<AuthResult>;
  clearMonthPhoto: (monthIndex: number, slotIndex: number) => Promise<AuthResult>;
  updateChapterField: (
    sectionKey: ChapterSectionKey,
    fieldKey: string,
    value: string | string[]
  ) => void;
  uploadChapterPhoto: (
    sectionKey: ChapterSectionKey,
    slotKey: string,
    file: File
  ) => Promise<AuthResult>;
  clearChapterPhoto: (
    sectionKey: ChapterSectionKey,
    slotKey: string
  ) => Promise<AuthResult>;
  uploadMusicTrack: (slotIndex: number, file: File) => Promise<AuthResult>;
  clearMusicTrack: (slotIndex: number) => Promise<AuthResult>;
  updateUserProfile: (patch: { fullName?: string; bio?: string }) => Promise<AuthResult>;
  uploadAvatar: (file: File) => Promise<AuthResult>;
  clearAvatar: () => Promise<AuthResult>;
  savePolaroidCaption: (slotIndex: number, caption: string) => void;
  uploadPolaroidImage: (slotIndex: number, file: File) => Promise<AuthResult>;
  clearPolaroidImage: (slotIndex: number) => Promise<AuthResult>;
  saveUnManasuText: (content: string) => void;
  saveResolutionText: (slotIndex: number, text: string) => void;
  saveDreamText: (slotIndex: number, text: string) => void;
  uploadDreamImage: (slotIndex: number, file: File) => Promise<AuthResult>;
  clearDreamImage: (slotIndex: number) => Promise<AuthResult>;
  saveTravelText: (slotIndex: number, text: string) => void;
  saveManifestationWish: (content: string) => void;
  login: (email: string, password: string) => Promise<AuthResult>;
  loginWithGoogle: (nextPath?: string) => Promise<AuthResult>;
  signup: (fullName: string, email: string, password: string) => Promise<AuthResult>;
  sendPasswordResetEmail: (email: string) => Promise<AuthResult>;
  continueAsGuest: () => void;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
  resetPassword: (newPassword: string) => Promise<AuthResult>;
  refreshDiary: () => Promise<void>;
  completedPagesCount: number;
}

const DiaryContext = createContext<DiaryContextValue | null>(null);

function detectAuthProvider(supabaseUser: {
  app_metadata?: Record<string, unknown>;
  identities?: Array<{ provider?: string }>;
}): "email" | "google" {
  const providers = (supabaseUser.identities ?? []).map((i) => i.provider);
  if (providers.includes("email")) return "email";
  if (
    providers.includes("google") ||
    supabaseUser.app_metadata?.provider === "google"
  ) {
    return "google";
  }
  return "email";
}

function getLocalMonthsKey(userId: string) {
  return `ente_2027_months_${userId}`;
}

function readLocalMonths(userId: string): Record<number, Partial<MonthMemory>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(getLocalMonthsKey(userId));
    return raw ? (JSON.parse(raw) as Record<number, Partial<MonthMemory>>) : {};
  } catch {
    return {};
  }
}

function writeLocalMonth(userId: string, monthIndex: number, memory: MonthMemory) {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalMonths(userId);
    current[monthIndex] = {
      dayNotes: memory.dayNotes,
      reflection: memory.reflection,
      photoDump: memory.photoDump,
    };
    window.localStorage.setItem(getLocalMonthsKey(userId), JSON.stringify(current));
  } catch {
    // ignore storage quota errors
  }
}

function getLocalChaptersKey(userId: string) {
  return `ente_2027_chapters_${userId}`;
}

function readLocalChapters(
  userId: string
): Partial<Record<ChapterSectionKey, Record<string, string | string[]>>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(getLocalChaptersKey(userId));
    return raw
      ? (JSON.parse(raw) as Partial<
          Record<ChapterSectionKey, Record<string, string | string[]>>
        >)
      : {};
  } catch {
    return {};
  }
}

function writeLocalChapter(
  userId: string,
  sectionKey: ChapterSectionKey,
  data: Record<string, string | string[]>
) {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalChapters(userId);
    current[sectionKey] = data;
    window.localStorage.setItem(
      getLocalChaptersKey(userId),
      JSON.stringify(current)
    );
  } catch {
    // ignore storage quota errors
  }
}

function mapSlotsToPages(
  slotEntries: DiarySlotRow[],
  freeformEntries: Array<{ entry_key: FreeformEntryKey; content: string }>,
  mediaById: Record<string, { asset: { storage_path: string }; signedUrl: string | null }>,
  monthEntries: DiaryMonthEntryRow[] = [],
  monthPhotos: DiaryMonthPhotoRow[] = [],
  chapterEntries: DiaryChapterEntryRow[] = [],
  chapterPhotos: DiaryChapterPhotoRow[] = []
): DiaryPagesData {
  const next = createDefaultPages();

  for (const entry of freeformEntries) {
    if (entry.entry_key === "un_manasu") {
      next.unManasuText = entry.content ?? "";
    } else if (entry.entry_key === "manifestation_wish") {
      next.manifestationWish = entry.content ?? "";
    }
  }

  for (const row of slotEntries) {
    const media = row.media_id ? mediaById[row.media_id] : undefined;
    if (row.section_key === "moodboard" && row.slot_index >= 0 && row.slot_index < 6) {
      next.polaroids[row.slot_index] = {
        id: `p${row.slot_index + 1}`,
        caption: row.text_value ?? "",
        imageUrl: media?.signedUrl ?? null,
        mediaId: row.media_id,
        storagePath: media?.asset.storage_path ?? null,
        presetTheme: row.preset_theme,
      };
    } else if (row.section_key === "resolutions" && row.slot_index >= 0 && row.slot_index < 5) {
      next.resolutions[row.slot_index] = row.text_value ?? "";
    } else if (row.section_key === "dreams" && row.slot_index >= 0 && row.slot_index < 10) {
      next.dreamItems[row.slot_index] = {
        id: `d${row.slot_index + 1}`,
        text: row.text_value ?? "",
        imageUrl: media?.signedUrl ?? null,
        mediaId: row.media_id,
        storagePath: media?.asset.storage_path ?? null,
      };
    } else if (row.section_key === "travel" && row.slot_index >= 0 && row.slot_index < 5) {
      next.payanamBubbles[row.slot_index] = row.text_value ?? "";
    }
  }

  for (const mEntry of monthEntries) {
    const idx = mEntry.month_index;
    if (idx < 0 || idx > 11) continue;
    const current = next.months[idx];
    const parsedNotes: Record<number, string> = {};
    if (mEntry.day_notes && typeof mEntry.day_notes === "object") {
      for (const [k, v] of Object.entries(mEntry.day_notes)) {
        const dayNum = Number(k);
        if (!Number.isNaN(dayNum) && typeof v === "string") {
          parsedNotes[dayNum] = v;
        }
      }
    }
    next.months[idx] = {
      ...current,
      dayNotes: parsedNotes,
      reflection: mEntry.reflection ?? "",
    };
  }

  for (const mPhoto of monthPhotos) {
    const idx = mPhoto.month_index;
    const slot = mPhoto.slot_index;
    if (idx < 0 || idx > 11 || slot < 0 || slot > 7) continue;
    const media = mPhoto.media_id ? mediaById[mPhoto.media_id] : undefined;
    next.months[idx].photoDump[slot] = media?.signedUrl ?? null;
    if (next.months[idx].photoDumpMeta) {
      next.months[idx].photoDumpMeta![slot] = {
        mediaId: mPhoto.media_id,
        storagePath: media?.asset.storage_path ?? null,
      };
    }
  }

  for (const cEntry of chapterEntries) {
    if (cEntry.data && typeof cEntry.data === "object") {
      next.chapterData[cEntry.section_key] = cEntry.data as Record<
        string,
        string | string[]
      >;
    }
  }

  for (const cPhoto of chapterPhotos) {
    const media = cPhoto.media_id ? mediaById[cPhoto.media_id] : undefined;
    next.chapterPhotos[`${cPhoto.section_key}:${cPhoto.slot_key}`] = {
      url: media?.signedUrl ?? null,
      mediaId: cPhoto.media_id,
      storagePath: media?.asset.storage_path ?? null,
    };
  }

  return next;
}

export function DiaryProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);

  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<DiaryUser>(GUEST_USER);
  const [bookId, setBookId] = useState<string | null>(null);
  const [pages, setPages] = useState<DiaryPagesData>(() => createDefaultPages());
  const [currentPage, setCurrentPageState] = useState<number>(1);
  const [isSyncing, setIsSyncing] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [guestAuthPromptPage, setGuestAuthPromptPage] = useState<number | null>(null);
  const [storageUsage, setStorageUsage] = useState<StorageUsageInfo>({
    usedBytes: 0,
    quotaBytes: FREE_STORAGE_QUOTA_BYTES,
    subscriptionTier: "free",
  });
  const [storageLimitPrompt, setStorageLimitPrompt] = useState<{
    usedBytes: number;
    quotaBytes: number;
  } | null>(null);
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(false);

  const dismissPasswordRecovery = useCallback(() => {
    setPasswordRecoveryOpen(false);
  }, []);

  const dismissStorageLimitPrompt = useCallback(() => {
    setStorageLimitPrompt(null);
  }, []);

  const mediaOpQueueRef = useRef<Map<string, Promise<unknown>>>(new Map());

  const runSerializedMediaOp = useCallback(
    <T,>(opKey: string, task: () => Promise<T>): Promise<T> => {
      const prev = mediaOpQueueRef.current.get(opKey) ?? Promise.resolve();
      const next = prev.catch(() => {}).then(task);
      mediaOpQueueRef.current.set(opKey, next);
      void next.finally(() => {
        if (mediaOpQueueRef.current.get(opKey) === next) {
          mediaOpQueueRef.current.delete(opKey);
        }
      });
      return next;
    },
    []
  );

  const refreshStorageUsageForUser = useCallback(
    async (targetUserId: string | null) => {
      if (!targetUserId) {
        setStorageUsage({
          usedBytes: 0,
          quotaBytes: FREE_STORAGE_QUOTA_BYTES,
          subscriptionTier: "free",
        });
        return;
      }
      try {
        const usage = await getUserStorageUsage(supabase, targetUserId);
        setStorageUsage(usage);
      } catch {
        // non-blocking
      }
    },
    [supabase]
  );

  const refreshStorageUsage = useCallback(async () => {
    await refreshStorageUsageForUser(user.id);
  }, [refreshStorageUsageForUser, user.id]);

  const handleUploadError = useCallback(
    (err: unknown, fallbackMsg: string): string => {
      if (err instanceof StorageQuotaExceededError) {
        setStorageUsage((prev) => ({
          ...prev,
          usedBytes: err.usedBytes,
          quotaBytes: err.quotaBytes,
        }));
        setStorageLimitPrompt({
          usedBytes: err.usedBytes,
          quotaBytes: err.quotaBytes,
        });
        return err.message;
      }
      const msg = err instanceof Error ? err.message : fallbackMsg;
      if (msg.includes("STORAGE_QUOTA_EXCEEDED")) {
        setStorageLimitPrompt({
          usedBytes: storageUsage.usedBytes,
          quotaBytes: storageUsage.quotaBytes,
        });
        return "You have reached your 100 MB free storage limit. Upgrade your subscription to upload more photos.";
      }
      return msg;
    },
    [storageUsage.quotaBytes, storageUsage.usedBytes]
  );

  const pagesRef = useRef(pages);
  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  // Debounce timers, pending/failed tasks, & monotonic sequence counters
  const debounceTimersRef = useRef<Record<string, number>>({});
  const saveSeqRef = useRef<Record<string, number>>({});
  const pendingTasksRef = useRef<Record<string, () => Promise<void>>>({});
  const failedTasksRef = useRef<Record<string, () => Promise<void>>>({});

  const hydrateFromSession = useCallback(async () => {
    setIsSyncing(true);
    try {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) {
        setAuthStatus((prev) => (prev === "guest" ? "guest" : "logged_out"));
        setUser(GUEST_USER);
        setBookId(null);
        setPages(createDefaultPages());
        return;
      }

      const loaded = await loadAuthenticatedDiary(supabase, authUser.id);
      setAuthStatus("authenticated");
      setGuestAuthPromptPage(null);
      setBookId(loaded.book.id);
      setUser({
        id: authUser.id,
        fullName: loaded.profile.full_name,
        email: loaded.profile.email || authUser.email || "",
        bio: loaded.profile.bio,
        avatarUrl: loaded.avatarUrl,
        avatarMediaId: loaded.profile.avatar_media_id,
        avatarStoragePath: loaded.avatarStoragePath,
        authProvider: detectAuthProvider(authUser),
      });
      const mapped = mapSlotsToPages(
        loaded.slotEntries,
        loaded.freeformEntries,
        loaded.mediaById,
        loaded.monthEntries,
        loaded.monthPhotos,
        loaded.chapterEntries,
        loaded.chapterPhotos
      );
      mapped.musicTracks = loaded.musicTracks;
      if (loaded.chapterEntries.length === 0) {
        const localChapters = readLocalChapters(authUser.id);
        (["unfiltered_mind", "little_universe", "year_lived"] as const).forEach(
          (sk) => {
            if (localChapters[sk]) {
              mapped.chapterData[sk] = localChapters[sk]!;
            }
          }
        );
      }
      if (loaded.monthEntries.length === 0) {
        const localMonths = readLocalMonths(authUser.id);
        for (const [k, v] of Object.entries(localMonths)) {
          const idx = Number(k);
          if (idx >= 0 && idx <= 11 && mapped.months[idx]) {
            mapped.months[idx] = {
              ...mapped.months[idx],
              dayNotes: v.dayNotes ?? mapped.months[idx].dayNotes,
              reflection: v.reflection ?? mapped.months[idx].reflection,
              photoDump: v.photoDump ?? mapped.months[idx].photoDump,
            };
          }
        }
      }
      setPages(mapped);
      setSaveError(null);
      void refreshStorageUsageForUser(authUser.id);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Unable to load your diary."
      );
    } finally {
      setIsSyncing(false);
    }
  }, [supabase, refreshStorageUsageForUser]);

  useEffect(() => {
    // Restore harmless UI page preference asynchronously (never user/diary data)
    const prefTimer = window.setTimeout(() => {
      void (async () => {
        try {
          const params = new URLSearchParams(window.location.search);
          const codeParam = params.get("code");
          if (codeParam && window.location.pathname === "/") {
            const nextSuffix = params.has("next")
              ? ""
              : `&next=${encodeURIComponent("/?resetPassword=1")}`;
            window.location.replace(
              `/auth/callback${window.location.search}${nextSuffix}`
            );
            return;
          }

          if (window.location.hash && window.location.hash.includes("type=recovery")) {
            const hashParams = new URLSearchParams(
              window.location.hash.replace(/^#/, "")
            );
            const accessToken = hashParams.get("access_token");
            const refreshToken = hashParams.get("refresh_token");
            if (accessToken && refreshToken) {
              await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
              });
            }
            setPasswordRecoveryOpen(true);
            params.delete("resetPassword");
            const qs = params.toString();
            window.history.replaceState(
              {},
              "",
              qs ? `${window.location.pathname}?${qs}` : window.location.pathname
            );
          } else if (params.get("resetPassword") === "1") {
            setPasswordRecoveryOpen(true);
            params.delete("resetPassword");
            const qs = params.toString();
            window.history.replaceState(
              {},
              "",
              qs ? `${window.location.pathname}?${qs}` : window.location.pathname
            );
          }

          const saved = window.localStorage.getItem(PAGE_PREF_KEY);
          if (saved) {
            const parsed = Number(saved);
            if (
              Number.isInteger(parsed) &&
              parsed >= 1 &&
              parsed <= TOTAL_ACTIVE_PAGES
            ) {
              setCurrentPageState(parsed);
            }
          }
        } catch {
          // ignore storage/hash errors
        }
        await hydrateFromSession();
      })();
    }, 0);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setPasswordRecoveryOpen(true);
        void hydrateFromSession();
      } else if (
        event === "SIGNED_IN" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        void hydrateFromSession();
      } else if (event === "SIGNED_OUT") {
        Object.values(debounceTimersRef.current).forEach((id) =>
          window.clearTimeout(id)
        );
        debounceTimersRef.current = {};
        setAuthStatus("logged_out");
        setUser(GUEST_USER);
        setBookId(null);
        setPages(createDefaultPages());
        setSaveError(null);
      }
    });

    return () => {
      window.clearTimeout(prefTimer);
      subscription.unsubscribe();
      Object.values(debounceTimersRef.current).forEach((id) =>
        window.clearTimeout(id)
      );
    };
  }, [supabase, hydrateFromSession]);

  const executeSaveTask = useCallback(
    async (key: string, seq: number, task: () => Promise<void>) => {
      try {
        await task();
        if (saveSeqRef.current[key] === seq) {
          delete pendingTasksRef.current[key];
          delete failedTasksRef.current[key];
          const hasPending = Object.keys(pendingTasksRef.current).length > 0;
          const hasFailed = Object.keys(failedTasksRef.current).length > 0;
          if (!hasFailed) {
            setSaveError(null);
            setSaveStatus(hasPending ? "saving" : "saved");
          }
        }
      } catch (err) {
        if (saveSeqRef.current[key] === seq) {
          delete pendingTasksRef.current[key];
          failedTasksRef.current[key] = task;
          setSaveStatus("error");
          setSaveError(
            err instanceof Error ? err.message : "Failed to save diary entry."
          );
        }
      }
    },
    []
  );

  const flushPendingSaves = useCallback(async () => {
    const entries = Object.entries(pendingTasksRef.current);
    if (entries.length === 0) return;

    await Promise.all(
      entries.map(async ([key, task]) => {
        if (debounceTimersRef.current[key]) {
          window.clearTimeout(debounceTimersRef.current[key]);
          delete debounceTimersRef.current[key];
        }
        const seq = saveSeqRef.current[key] ?? 0;
        await executeSaveTask(key, seq, task);
      })
    );
  }, [executeSaveTask]);

  const retryFailedSaves = useCallback(async () => {
    const entries = Object.entries(failedTasksRef.current);
    if (entries.length === 0) {
      setSaveError(null);
      return;
    }
    setSaveStatus("saving");
    setSaveError(null);
    await Promise.all(
      entries.map(async ([key, task]) => {
        const seq = (saveSeqRef.current[key] ?? 0) + 1;
        saveSeqRef.current[key] = seq;
        await executeSaveTask(key, seq, task);
      })
    );
  }, [executeSaveTask]);

  useEffect(() => {
    const handleVisibilityOrHide = () => {
      if (document.visibilityState === "hidden") {
        void flushPendingSaves();
      }
    };
    window.addEventListener("pagehide", handleVisibilityOrHide);
    document.addEventListener("visibilitychange", handleVisibilityOrHide);
    return () => {
      window.removeEventListener("pagehide", handleVisibilityOrHide);
      document.removeEventListener("visibilitychange", handleVisibilityOrHide);
    };
  }, [flushPendingSaves]);

  const setCurrentPage = useCallback(
    (page: number) => {
      void flushPendingSaves();
      const clamped = Math.max(1, Math.min(TOTAL_ACTIVE_PAGES, page));
      setCurrentPageState(clamped);
      try {
        window.localStorage.setItem(PAGE_PREF_KEY, String(clamped));
      } catch {
        // ignore
      }
    },
    [flushPendingSaves]
  );

  const clearSaveError = useCallback(() => {
    setSaveError(null);
    if (Object.keys(failedTasksRef.current).length === 0) {
      setSaveStatus("idle");
    }
  }, []);
  const requestGuestAuth = useCallback((page: number) => {
    setGuestAuthPromptPage(page);
  }, []);
  const dismissGuestAuth = useCallback(() => {
    setGuestAuthPromptPage(null);
  }, []);

  const scheduleSlotSave = useCallback(
    (sectionKey: SlotSectionKey, slotIndex: number, textValue: string) => {
      if (authStatus !== "authenticated" || !bookId) return;
      const key = `slot:${sectionKey}:${slotIndex}`;
      const seq = (saveSeqRef.current[key] ?? 0) + 1;
      saveSeqRef.current[key] = seq;

      const task = () =>
        saveSlotText({
          supabase,
          bookId,
          sectionKey,
          slotIndex,
          textValue,
        });

      pendingTasksRef.current[key] = task;
      delete failedTasksRef.current[key];
      setSaveStatus("saving");

      if (debounceTimersRef.current[key]) {
        window.clearTimeout(debounceTimersRef.current[key]);
      }

      debounceTimersRef.current[key] = window.setTimeout(() => {
        delete debounceTimersRef.current[key];
        void executeSaveTask(key, seq, task);
      }, 450);
    },
    [authStatus, bookId, supabase, executeSaveTask]
  );

  const scheduleFreeformSave = useCallback(
    (entryKey: FreeformEntryKey, content: string) => {
      if (authStatus !== "authenticated" || !bookId) return;
      const key = `freeform:${entryKey}`;
      const seq = (saveSeqRef.current[key] ?? 0) + 1;
      saveSeqRef.current[key] = seq;

      const task = () =>
        saveFreeformEntryText({
          supabase,
          bookId,
          entryKey,
          content,
        });

      pendingTasksRef.current[key] = task;
      delete failedTasksRef.current[key];
      setSaveStatus("saving");

      if (debounceTimersRef.current[key]) {
        window.clearTimeout(debounceTimersRef.current[key]);
      }

      debounceTimersRef.current[key] = window.setTimeout(() => {
        delete debounceTimersRef.current[key];
        void executeSaveTask(key, seq, task);
      }, 450);
    },
    [authStatus, bookId, supabase, executeSaveTask]
  );

  const savePolaroidCaption = useCallback(
    (slotIndex: number, caption: string) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(2);
        return;
      }
      setPages((prev) => ({
        ...prev,
        polaroids: prev.polaroids.map((p, idx) =>
          idx === slotIndex ? { ...p, caption } : p
        ),
      }));
      scheduleSlotSave("moodboard", slotIndex, caption);
    },
    [authStatus, requestGuestAuth, scheduleSlotSave]
  );

  const uploadPolaroidImage = useCallback(
    (slotIndex: number, file: File): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id || !bookId) {
        requestGuestAuth(2);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to upload photos.",
        });
      }
      const userId = user.id;
      return runSerializedMediaOp(`slot:moodboard:${slotIndex}`, async () => {
        const prevSlot = pagesRef.current.polaroids[slotIndex];
        try {
          const uploaded = await replaceSlotImage({
            supabase,
            userId,
            bookId,
            sectionKey: "moodboard",
            slotIndex,
            file,
            previousMediaId: prevSlot?.mediaId ?? null,
            previousStoragePath: prevSlot?.storagePath ?? null,
          });
          setPages((prev) => ({
            ...prev,
            polaroids: prev.polaroids.map((p, idx) =>
              idx === slotIndex
                ? {
                    ...p,
                    imageUrl: uploaded.signedUrl,
                    mediaId: uploaded.asset.id,
                    storagePath: uploaded.asset.storage_path,
                    presetTheme: null,
                  }
                : p
            ),
          }));
          setSaveError(null);
          void refreshStorageUsageForUser(userId);
          return { ok: true };
        } catch (err) {
          const msg = handleUploadError(err, "Failed to upload photo.");
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, supabase, requestGuestAuth, handleUploadError, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const clearPolaroidImage = useCallback(
    (slotIndex: number): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !bookId) {
        requestGuestAuth(2);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to edit photos.",
        });
      }
      return runSerializedMediaOp(`slot:moodboard:${slotIndex}`, async () => {
        const prevSlot = pagesRef.current.polaroids[slotIndex];
        try {
          await clearSlotImage({
            supabase,
            bookId,
            sectionKey: "moodboard",
            slotIndex,
            previousMediaId: prevSlot?.mediaId ?? null,
            previousStoragePath: prevSlot?.storagePath ?? null,
          });
          setPages((prev) => ({
            ...prev,
            polaroids: prev.polaroids.map((p, idx) =>
              idx === slotIndex
                ? {
                    ...p,
                    imageUrl: null,
                    mediaId: null,
                    storagePath: null,
                    presetTheme: null,
                  }
                : p
            ),
          }));
          setSaveError(null);
          void refreshStorageUsageForUser(user.id);
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to remove photo.";
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, supabase, requestGuestAuth, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const saveUnManasuText = useCallback(
    (content: string) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(2);
        return;
      }
      setPages((prev) => ({ ...prev, unManasuText: content }));
      scheduleFreeformSave("un_manasu", content);
    },
    [authStatus, requestGuestAuth, scheduleFreeformSave]
  );

  const saveResolutionText = useCallback(
    (slotIndex: number, text: string) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(3);
        return;
      }
      setPages((prev) => {
        const next = [...prev.resolutions] as [
          string,
          string,
          string,
          string,
          string,
        ];
        next[slotIndex] = text;
        return { ...prev, resolutions: next };
      });
      scheduleSlotSave("resolutions", slotIndex, text);
    },
    [authStatus, requestGuestAuth, scheduleSlotSave]
  );

  const saveDreamText = useCallback(
    (slotIndex: number, text: string) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(3);
        return;
      }
      setPages((prev) => ({
        ...prev,
        dreamItems: prev.dreamItems.map((d, idx) =>
          idx === slotIndex ? { ...d, text } : d
        ),
      }));
      scheduleSlotSave("dreams", slotIndex, text);
    },
    [authStatus, requestGuestAuth, scheduleSlotSave]
  );

  const uploadDreamImage = useCallback(
    (slotIndex: number, file: File): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id || !bookId) {
        requestGuestAuth(3);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to upload photos.",
        });
      }
      const userId = user.id;
      return runSerializedMediaOp(`slot:dreams:${slotIndex}`, async () => {
        const prevSlot = pagesRef.current.dreamItems[slotIndex];
        try {
          const uploaded = await replaceSlotImage({
            supabase,
            userId,
            bookId,
            sectionKey: "dreams",
            slotIndex,
            file,
            previousMediaId: prevSlot?.mediaId ?? null,
            previousStoragePath: prevSlot?.storagePath ?? null,
          });
          setPages((prev) => ({
            ...prev,
            dreamItems: prev.dreamItems.map((d, idx) =>
              idx === slotIndex
                ? {
                    ...d,
                    imageUrl: uploaded.signedUrl,
                    mediaId: uploaded.asset.id,
                    storagePath: uploaded.asset.storage_path,
                  }
                : d
            ),
          }));
          setSaveError(null);
          void refreshStorageUsageForUser(userId);
          return { ok: true };
        } catch (err) {
          const msg = handleUploadError(err, "Failed to upload photo.");
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, supabase, requestGuestAuth, handleUploadError, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const clearDreamImage = useCallback(
    (slotIndex: number): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !bookId) {
        requestGuestAuth(3);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to edit photos.",
        });
      }
      return runSerializedMediaOp(`slot:dreams:${slotIndex}`, async () => {
        const prevSlot = pagesRef.current.dreamItems[slotIndex];
        try {
          await clearSlotImage({
            supabase,
            bookId,
            sectionKey: "dreams",
            slotIndex,
            previousMediaId: prevSlot?.mediaId ?? null,
            previousStoragePath: prevSlot?.storagePath ?? null,
          });
          setPages((prev) => ({
            ...prev,
            dreamItems: prev.dreamItems.map((d, idx) =>
              idx === slotIndex
                ? { ...d, imageUrl: null, mediaId: null, storagePath: null }
                : d
            ),
          }));
          setSaveError(null);
          void refreshStorageUsageForUser(user.id);
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to remove photo.";
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, supabase, requestGuestAuth, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const saveTravelText = useCallback(
    (slotIndex: number, text: string) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(4);
        return;
      }
      setPages((prev) => {
        const next = [...prev.payanamBubbles] as [
          string,
          string,
          string,
          string,
          string,
        ];
        next[slotIndex] = text;
        return { ...prev, payanamBubbles: next };
      });
      scheduleSlotSave("travel", slotIndex, text);
    },
    [authStatus, requestGuestAuth, scheduleSlotSave]
  );

  const saveManifestationWish = useCallback(
    (content: string) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(4);
        return;
      }
      setPages((prev) => ({ ...prev, manifestationWish: content }));
      scheduleFreeformSave("manifestation_wish", content);
    },
    [authStatus, requestGuestAuth, scheduleFreeformSave]
  );

  const updatePages = useCallback(
    (updater: (prev: DiaryPagesData) => DiaryPagesData) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(currentPage);
        return;
      }
      setPages(updater);
    },
    [authStatus, currentPage, requestGuestAuth]
  );

  const scheduleMonthSave = useCallback(
    (monthIndex: number, dayNotes: Record<number, string>, reflection: string) => {
      if (authStatus !== "authenticated" || !bookId || !user.id) return;
      const key = `month:${monthIndex}`;
      const seq = (saveSeqRef.current[key] ?? 0) + 1;
      saveSeqRef.current[key] = seq;

      const userId = user.id;
      const task = () =>
        saveMonthEntryText({
          supabase,
          userId,
          bookId,
          monthIndex,
          dayNotes,
          reflection,
        });

      pendingTasksRef.current[key] = task;
      delete failedTasksRef.current[key];
      setSaveStatus("saving");

      if (debounceTimersRef.current[key]) {
        window.clearTimeout(debounceTimersRef.current[key]);
      }

      debounceTimersRef.current[key] = window.setTimeout(() => {
        delete debounceTimersRef.current[key];
        void executeSaveTask(key, seq, task);
      }, 450);
    },
    [authStatus, bookId, user.id, supabase, executeSaveTask]
  );

  const updateMonth = useCallback(
    (monthIndex: number, patch: Partial<MonthMemory>) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(currentPage);
        return;
      }
      const current =
        pagesRef.current.months[monthIndex] ??
        createDefaultMonths()[monthIndex];
      const merged = { ...current, ...patch };
      setPages((prev) => ({
        ...prev,
        months: {
          ...prev.months,
          [monthIndex]: merged,
        },
      }));
      if (user.id) {
        writeLocalMonth(user.id, monthIndex, merged);
      }
      if ("dayNotes" in patch || "reflection" in patch) {
        scheduleMonthSave(monthIndex, merged.dayNotes, merged.reflection);
      }
    },
    [authStatus, currentPage, requestGuestAuth, scheduleMonthSave, user.id]
  );

  const uploadMonthPhoto = useCallback(
    (
      monthIndex: number,
      slotIndex: number,
      file: File
    ): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id || !bookId) {
        requestGuestAuth(currentPage);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to upload photos.",
        });
      }
      const userId = user.id;
      return runSerializedMediaOp(`month:${monthIndex}:${slotIndex}`, async () => {
        const current =
          pagesRef.current.months[monthIndex] ??
          createDefaultMonths()[monthIndex];
        const prevMeta = current.photoDumpMeta?.[slotIndex];
        try {
          const uploaded = await replaceMonthPhotoSlot({
            supabase,
            userId,
            bookId,
            monthIndex,
            slotIndex,
            file,
            previousMediaId: prevMeta?.mediaId ?? null,
            previousStoragePath: prevMeta?.storagePath ?? null,
          });
          setPages((prev) => {
            const m = prev.months[monthIndex] ?? createDefaultMonths()[monthIndex];
            const nextDump = [...(m.photoDump ?? Array(8).fill(null))];
            nextDump[slotIndex] = uploaded.signedUrl;
            const nextMeta = [
              ...(m.photoDumpMeta ??
                Array.from({ length: 8 }, () => ({
                  mediaId: null,
                  storagePath: null,
                }))),
            ];
            nextMeta[slotIndex] = {
              mediaId: uploaded.asset.id,
              storagePath: uploaded.asset.storage_path,
            };
            return {
              ...prev,
              months: {
                ...prev.months,
                [monthIndex]: {
                  ...m,
                  photoDump: nextDump,
                  photoDumpMeta: nextMeta,
                },
              },
            };
          });
          setSaveError(null);
          void refreshStorageUsageForUser(userId);
          return { ok: true };
        } catch (err) {
          const msg = handleUploadError(err, "Failed to upload photo.");
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, currentPage, supabase, requestGuestAuth, handleUploadError, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const clearMonthPhoto = useCallback(
    (monthIndex: number, slotIndex: number): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !bookId) {
        requestGuestAuth(currentPage);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to edit photos.",
        });
      }
      return runSerializedMediaOp(`month:${monthIndex}:${slotIndex}`, async () => {
        const current =
          pagesRef.current.months[monthIndex] ??
          createDefaultMonths()[monthIndex];
        const prevMeta = current.photoDumpMeta?.[slotIndex];
        try {
          await clearMonthPhotoSlot({
            supabase,
            bookId,
            monthIndex,
            slotIndex,
            previousMediaId: prevMeta?.mediaId ?? null,
            previousStoragePath: prevMeta?.storagePath ?? null,
          });
          setPages((prev) => {
            const m = prev.months[monthIndex] ?? createDefaultMonths()[monthIndex];
            const nextDump = [...(m.photoDump ?? Array(8).fill(null))];
            nextDump[slotIndex] = null;
            const nextMeta = [
              ...(m.photoDumpMeta ??
                Array.from({ length: 8 }, () => ({
                  mediaId: null,
                  storagePath: null,
                }))),
            ];
            nextMeta[slotIndex] = { mediaId: null, storagePath: null };
            return {
              ...prev,
              months: {
                ...prev.months,
                [monthIndex]: {
                  ...m,
                  photoDump: nextDump,
                  photoDumpMeta: nextMeta,
                },
              },
            };
          });
          setSaveError(null);
          void refreshStorageUsageForUser(user.id);
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to remove photo.";
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, currentPage, supabase, requestGuestAuth, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const scheduleChapterSave = useCallback(
    (
      sectionKey: ChapterSectionKey,
      data: Record<string, string | string[]>
    ) => {
      if (authStatus !== "authenticated" || !bookId || !user.id) return;
      const key = `chapter:${sectionKey}`;
      const seq = (saveSeqRef.current[key] ?? 0) + 1;
      saveSeqRef.current[key] = seq;

      const userId = user.id;
      const task = () =>
        saveChapterEntryData({
          supabase,
          userId,
          bookId,
          sectionKey,
          data,
        });

      pendingTasksRef.current[key] = task;
      delete failedTasksRef.current[key];
      setSaveStatus("saving");

      if (debounceTimersRef.current[key]) {
        window.clearTimeout(debounceTimersRef.current[key]);
      }

      debounceTimersRef.current[key] = window.setTimeout(() => {
        delete debounceTimersRef.current[key];
        void executeSaveTask(key, seq, task);
      }, 450);
    },
    [authStatus, bookId, user.id, supabase, executeSaveTask]
  );

  const updateChapterField = useCallback(
    (
      sectionKey: ChapterSectionKey,
      fieldKey: string,
      value: string | string[]
    ) => {
      if (authStatus !== "authenticated") {
        requestGuestAuth(currentPage);
        return;
      }
      const currentSection = pagesRef.current.chapterData[sectionKey] ?? {};
      const nextSection = { ...currentSection, [fieldKey]: value };
      setPages((prev) => ({
        ...prev,
        chapterData: {
          ...prev.chapterData,
          [sectionKey]: nextSection,
        },
      }));
      if (user.id) {
        writeLocalChapter(user.id, sectionKey, nextSection);
      }
      scheduleChapterSave(sectionKey, nextSection);
    },
    [authStatus, currentPage, requestGuestAuth, scheduleChapterSave, user.id]
  );

  const uploadChapterPhoto = useCallback(
    (
      sectionKey: ChapterSectionKey,
      slotKey: string,
      file: File
    ): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id || !bookId) {
        requestGuestAuth(currentPage);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to upload photos.",
        });
      }
      const userId = user.id;
      const mapKey = `${sectionKey}:${slotKey}`;
      return runSerializedMediaOp(`chapter:${mapKey}`, async () => {
        const prevPhoto = pagesRef.current.chapterPhotos[mapKey];
        try {
          const uploaded = await replaceChapterPhotoSlot({
            supabase,
            userId,
            bookId,
            sectionKey,
            slotKey,
            file,
            previousMediaId: prevPhoto?.mediaId ?? null,
            previousStoragePath: prevPhoto?.storagePath ?? null,
          });
          setPages((prev) => ({
            ...prev,
            chapterPhotos: {
              ...prev.chapterPhotos,
              [mapKey]: {
                url: uploaded.signedUrl,
                mediaId: uploaded.asset.id,
                storagePath: uploaded.asset.storage_path,
              },
            },
          }));
          setSaveError(null);
          void refreshStorageUsageForUser(userId);
          return { ok: true };
        } catch (err) {
          const msg = handleUploadError(err, "Failed to upload photo.");
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, currentPage, supabase, requestGuestAuth, handleUploadError, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const clearChapterPhoto = useCallback(
    (
      sectionKey: ChapterSectionKey,
      slotKey: string
    ): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !bookId) {
        requestGuestAuth(currentPage);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to edit photos.",
        });
      }
      const mapKey = `${sectionKey}:${slotKey}`;
      return runSerializedMediaOp(`chapter:${mapKey}`, async () => {
        const prevPhoto = pagesRef.current.chapterPhotos[mapKey];
        try {
          await clearChapterPhotoSlot({
            supabase,
            bookId,
            sectionKey,
            slotKey,
            previousMediaId: prevPhoto?.mediaId ?? null,
            previousStoragePath: prevPhoto?.storagePath ?? null,
          });
          setPages((prev) => ({
            ...prev,
            chapterPhotos: {
              ...prev.chapterPhotos,
              [mapKey]: { url: null, mediaId: null, storagePath: null },
            },
          }));
          setSaveError(null);
          void refreshStorageUsageForUser(user.id);
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to remove photo.";
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [authStatus, user.id, bookId, currentPage, supabase, requestGuestAuth, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const uploadMusicTrack = useCallback(
    (slotIndex: number, file: File): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id || !bookId) {
        requestGuestAuth(currentPage);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to upload music tracks.",
        });
      }
      const userId = user.id;
      return runSerializedMediaOp(`music:${slotIndex}`, async () => {
        const prevTrack = pagesRef.current.musicTracks[slotIndex];
        try {
          const uploaded = await replaceMusicTrackAudio({
            supabase,
            userId,
            bookId,
            slotIndex,
            file,
            previousStoragePath: prevTrack?.storagePath ?? null,
          });
          setPages((prev) => ({
            ...prev,
            musicTracks: {
              ...prev.musicTracks,
              [slotIndex]: uploaded,
            },
          }));
          setSaveError(null);
          void refreshStorageUsageForUser(userId);
          return { ok: true };
        } catch (err) {
          const msg = handleUploadError(err, "Failed to upload MP3 track.");
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [
      authStatus,
      user.id,
      bookId,
      currentPage,
      supabase,
      requestGuestAuth,
      handleUploadError,
      refreshStorageUsageForUser,
      runSerializedMediaOp,
    ]
  );

  const clearMusicTrack = useCallback(
    (slotIndex: number): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id || !bookId) {
        requestGuestAuth(currentPage);
        return Promise.resolve({
          ok: false,
          error: "Please sign in to remove music tracks.",
        });
      }
      const userId = user.id;
      return runSerializedMediaOp(`music:${slotIndex}`, async () => {
        const prevTrack = pagesRef.current.musicTracks[slotIndex];
        try {
          await clearMusicTrackAudio({
            supabase,
            bookId,
            slotIndex,
            previousStoragePath: prevTrack?.storagePath ?? null,
          });
          setPages((prev) => {
            const nextTracks = { ...prev.musicTracks };
            delete nextTracks[slotIndex];
            return { ...prev, musicTracks: nextTracks };
          });
          setSaveError(null);
          void refreshStorageUsageForUser(userId);
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Failed to remove audio track.";
          setSaveError(msg);
          return { ok: false, error: msg };
        }
      });
    },
    [
      authStatus,
      user.id,
      bookId,
      currentPage,
      supabase,
      requestGuestAuth,
      refreshStorageUsageForUser,
      runSerializedMediaOp,
    ]
  );

  const updateUserProfile = useCallback(
    async (patch: {
      fullName?: string;
      bio?: string;
    }): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id) {
        return { ok: false, error: "Please sign in to update your profile." };
      }
      try {
        const updated = await updateProfileText(supabase, user.id, {
          full_name: patch.fullName,
          bio: patch.bio,
        });
        setUser((prev) => ({
          ...prev,
          fullName: updated.full_name,
          bio: updated.bio,
        }));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error ? err.message : "Failed to update profile.",
        };
      }
    },
    [authStatus, user.id, supabase]
  );

  const uploadAvatar = useCallback(
    (file: File): Promise<AuthResult> => {
      if (authStatus !== "authenticated" || !user.id) {
        return Promise.resolve({
          ok: false,
          error: "Please sign in to update your avatar.",
        });
      }
      const userId = user.id;
      return runSerializedMediaOp(`avatar:${userId}`, async () => {
        try {
          const uploaded = await replaceProfileAvatar({
            supabase,
            userId,
            bookId,
            file,
            previousAvatarMediaId: user.avatarMediaId,
            previousAvatarPath: user.avatarStoragePath,
          });
          setUser((prev) => ({
            ...prev,
            avatarUrl: uploaded.signedUrl,
            avatarMediaId: uploaded.asset.id,
            avatarStoragePath: uploaded.asset.storage_path,
          }));
          void refreshStorageUsageForUser(userId);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: handleUploadError(err, "Failed to upload avatar."),
          };
        }
      });
    },
    [authStatus, user.id, user.avatarMediaId, user.avatarStoragePath, bookId, supabase, handleUploadError, refreshStorageUsageForUser, runSerializedMediaOp]
  );

  const clearAvatar = useCallback((): Promise<AuthResult> => {
    if (authStatus !== "authenticated" || !user.id) {
      return Promise.resolve({
        ok: false,
        error: "Please sign in to clear your avatar.",
      });
    }
    const userId = user.id;
    return runSerializedMediaOp(`avatar:${userId}`, async () => {
      try {
        await clearProfileAvatar({
          supabase,
          userId,
          previousAvatarMediaId: user.avatarMediaId,
          previousAvatarPath: user.avatarStoragePath,
        });
        setUser((prev) => ({
          ...prev,
          avatarUrl: null,
          avatarMediaId: null,
          avatarStoragePath: null,
        }));
        void refreshStorageUsageForUser(userId);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to clear avatar.",
        };
      }
    });
  }, [authStatus, user.id, user.avatarMediaId, user.avatarStoragePath, supabase, refreshStorageUsageForUser, runSerializedMediaOp]);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, error: "Please enter a valid email address." };
      }
      if (!password) {
        return { ok: false, error: "Please enter your password." };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      await hydrateFromSession();
      return { ok: true };
    },
    [supabase, hydrateFromSession]
  );

  const loginWithGoogle = useCallback(
    async (nextPath = "/"): Promise<AuthResult> => {
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        safeNext
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    [supabase]
  );

  const signup = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<AuthResult> => {
      const cleanName = fullName.trim();
      const cleanEmail = email.trim();
      if (cleanName.length < 2) {
        return { ok: false, error: "Enter your full name." };
      }
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, error: "Enter a valid email address." };
      }
      if (password.length < 12) {
        return { ok: false, error: "Use at least 12 characters." };
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
          data: {
            full_name: cleanName,
            terms_version: TERMS_VERSION,
            privacy_version: PRIVACY_VERSION,
          },
        },
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      const { trackGuestSignupConversion } = await import(
        "@/src/lib/analytics/visitor-client"
      );
      trackGuestSignupConversion();

      if (!data.session) {
        return { ok: true, needsEmailConfirmation: true };
      }

      await hydrateFromSession();
      return { ok: true };
    },
    [supabase, hydrateFromSession]
  );

  const sendPasswordResetEmail = useCallback(
    async (email: string): Promise<AuthResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, error: "Enter your registered email address." };
      }
      // Use implicit flow for recovery emails so the reset link works across
      // different browsers and devices without requiring a PKCE code_verifier cookie.
      const { supabaseUrl, supabasePublishableKey } = getSupabaseEnv();
      const recoveryClient = createSupabaseJsClient(
        supabaseUrl,
        supabasePublishableKey,
        {
          auth: {
            flowType: "implicit",
            persistSession: false,
            detectSessionInUrl: false,
            autoRefreshToken: false,
          },
        }
      );
      const redirectTo = `${window.location.origin}/?resetPassword=1`;
      const { error } = await recoveryClient.auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo,
        }
      );
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    []
  );

  const continueAsGuest = useCallback(() => {
    setAuthStatus("guest");
    setGuestAuthPromptPage(null);
  }, []);

  const logout = useCallback(async () => {
    await flushPendingSaves();
    await supabase.auth.signOut();
    pendingTasksRef.current = {};
    failedTasksRef.current = {};
    setAuthStatus("logged_out");
    setUser(GUEST_USER);
    setBookId(null);
    setPages(createDefaultPages());
    setSaveStatus("idle");
    setSaveError(null);
    setStorageLimitPrompt(null);
    setStorageUsage({
      usedBytes: 0,
      quotaBytes: FREE_STORAGE_QUOTA_BYTES,
      subscriptionTier: "free",
    });
  }, [supabase, flushPendingSaves]);

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<AuthResult> => {
      if (!currentPassword) {
        return { ok: false, error: "Enter your current password." };
      }
      if (newPassword.length < 12) {
        return { ok: false, error: "Use at least 12 characters." };
      }
      if (!user.email) {
        return { ok: false, error: "Authenticated email not found." };
      }

      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (verifyErr) {
        return { ok: false, error: "Current password doesn't match." };
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) {
        return { ok: false, error: updateErr.message };
      }
      return { ok: true };
    },
    [supabase, user.email]
  );

  const resetPassword = useCallback(
    async (newPassword: string): Promise<AuthResult> => {
      if (newPassword.length < 12) {
        return { ok: false, error: "Use at least 12 characters." };
      }
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    [supabase]
  );

  const completedPagesCount = (() => {
    let count = 1;
    const hasPage02Content =
      pages.unManasuText.trim().length > 0 ||
      pages.polaroids.some(
        (p) =>
          Boolean(p.imageUrl) ||
          (p.caption.trim().length > 0 && p.caption !== "Fill me in...")
      );
    if (hasPage02Content) count++;

    const hasPage03Content =
      pages.resolutions.some((r) => r.trim().length > 0) ||
      pages.dreamItems.some(
        (d) => d.text.trim().length > 0 || Boolean(d.imageUrl)
      );
    if (hasPage03Content) count++;

    const hasPage04Content =
      pages.payanamBubbles.some((b) => b.trim().length > 0) ||
      pages.manifestationWish.trim().length > 0;
    if (hasPage04Content) count++;

    Object.values(pages.months).forEach((m) => {
      if (Object.keys(m.dayNotes).length > 0) count++;
      if (
        m.reflection.trim().length > 0 ||
        (m.photoDump ?? []).some(Boolean)
      ) {
        count++;
      }
    });
    return Math.min(TOTAL_ACTIVE_PAGES, count);
  })();

  return (
    <DiaryContext.Provider
      value={{
        authStatus,
        user,
        bookId,
        currentPage,
        pages,
        isSyncing,
        saveStatus,
        saveError,
        clearSaveError,
        retryFailedSaves,
        flushPendingSaves,
        guestAuthPromptPage,
        requestGuestAuth,
        dismissGuestAuth,
        storageUsage,
        storageLimitPrompt,
        dismissStorageLimitPrompt,
        refreshStorageUsage,
        passwordRecoveryOpen,
        dismissPasswordRecovery,
        setCurrentPage,
        updatePages,
        updateMonth,
        uploadMonthPhoto,
        clearMonthPhoto,
        updateChapterField,
        uploadChapterPhoto,
        clearChapterPhoto,
        uploadMusicTrack,
        clearMusicTrack,
        updateUserProfile,
        uploadAvatar,
        clearAvatar,
        savePolaroidCaption,
        uploadPolaroidImage,
        clearPolaroidImage,
        saveUnManasuText,
        saveResolutionText,
        saveDreamText,
        uploadDreamImage,
        clearDreamImage,
        saveTravelText,
        saveManifestationWish,
        login,
        loginWithGoogle,
        signup,
        sendPasswordResetEmail,
        continueAsGuest,
        logout,
        changePassword,
        resetPassword,
        refreshDiary: hydrateFromSession,
        completedPagesCount,
      }}
    >
      {children}
    </DiaryContext.Provider>
  );
}

export function useDiary() {
  const ctx = useContext(DiaryContext);
  if (!ctx) {
    throw new Error("useDiary must be used within DiaryProvider");
  }
  return ctx;
}
