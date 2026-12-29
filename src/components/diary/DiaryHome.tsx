"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  DIARY_MODULES,
  DiaryModuleMeta,
  MONTHS_2027,
  TOTAL_ACTIVE_PAGES,
  TOTAL_ROADMAP_PAGES,
  getPageMeta,
} from "@/src/lib/diary-modules";
import { useDiary } from "@/src/lib/diary-store";
import { HeroCoupleArtwork, QuillFeatherArtwork } from "@/src/components/ui/Artwork";
import { EnteFooter, TopNav } from "@/src/components/ui/Chrome";
import { EnteButton } from "@/src/components/ui/EnteButton";
import { EnteInput } from "@/src/components/ui/EnteInput";
import { SingleSpiralNotebook } from "@/src/components/ui/SpiralNotebook";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
} from "@/src/components/ui/Icons";
import { BookFlipStage, FlipTransition } from "./BookFlipStage";
import { UpcomingModulePreview } from "./DiaryPages";
import {
  DiaryPdfExporter,
  type PdfExportProgress,
  type PdfExportRequest,
} from "./DiaryPdfExporter";
import { SECTION_DOWNLOAD_BUTTON_LABELS } from "@/src/lib/pdf-export";
import { createClient } from "@/src/lib/supabase/client";
import {
  recordDiaryAnalyticsEvent,
  type AnalyticsChapterId,
} from "@/src/lib/analytics/track-event";
import { trackChapterExploration } from "@/src/lib/analytics/visitor-client";

export function DiaryHome() {
  const {
    authStatus,
    currentPage,
    setCurrentPage,
    isSyncing,
    saveStatus,
    retryFailedSaves,
    guestAuthPromptPage,
    requestGuestAuth,
    dismissGuestAuth,
    storageLimitPrompt,
    dismissStorageLimitPrompt,
    passwordRecoveryOpen,
    dismissPasswordRecovery,
    resetPassword,
    saveError,
    clearSaveError,
  } = useDiary();
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [isUpdatingPw, setIsUpdatingPw] = useState(false);
  const [previewUpcoming, setPreviewUpcoming] =
    useState<DiaryModuleMeta | null>(null);
  const [showPageDrawer, setShowPageDrawer] = useState(false);
  const [transition, setTransition] = useState<FlipTransition>(null);
  const flipTimerRef = useRef<number | null>(null);
  const [pdfRequest, setPdfRequest] = useState<PdfExportRequest | null>(null);
  const [pdfProgress, setPdfProgress] = useState<PdfExportProgress | null>(
    null
  );
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [showStickyNav, setShowStickyNav] = useState(true);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleScroll = () => {
      const y = window.scrollY;
      if (y < 420) {
        setShowStickyNav(true);
      } else if (y < lastScrollYRef.current - 6) {
        setShowStickyNav(true);
      } else if (y > lastScrollYRef.current + 6) {
        setShowStickyNav(false);
      }
      lastScrollYRef.current = y;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const pageParam = Number(params.get("page"));
    if (
      Number.isInteger(pageParam) &&
      pageParam >= 1 &&
      pageParam <= TOTAL_ACTIVE_PAGES
    ) {
      setCurrentPage(pageParam);
      window.history.replaceState({}, "", "/");
    }
  }, [setCurrentPage]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  const triggerBookFlip = useCallback(
    (targetPage: number) => {
      const clamped = Math.max(1, Math.min(TOTAL_ACTIVE_PAGES, targetPage));
      if (clamped === currentPage || transition) return;

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        setCurrentPage(clamped);
        return;
      }

      let kind: NonNullable<FlipTransition>["kind"];
      let duration = 720;

      if (currentPage === 1 && clamped > 1) {
        kind = "open-cover";
        duration = 860;
      } else if (currentPage > 1 && clamped === 1) {
        kind = "close-cover";
        duration = 860;
      } else if (
        currentPage < TOTAL_ACTIVE_PAGES &&
        clamped === TOTAL_ACTIVE_PAGES
      ) {
        kind = "close-back-cover";
        duration = 860;
      } else if (
        currentPage === TOTAL_ACTIVE_PAGES &&
        clamped < TOTAL_ACTIVE_PAGES
      ) {
        kind = "open-back-cover";
        duration = 860;
      } else if (clamped > currentPage) {
        kind = "flip-next";
        duration = 720;
      } else {
        kind = "flip-prev";
        duration = 720;
      }

      setTransition({ kind, fromPage: currentPage, toPage: clamped });
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = window.setTimeout(() => {
        setCurrentPage(clamped);
        setTransition(null);
      }, duration);
    },
    [currentPage, setCurrentPage, transition]
  );

  const displayPage = transition ? transition.toPage : currentPage;
  const pageMeta = getPageMeta(displayPage);
  const activeNavId = previewUpcoming ? previewUpcoming.id : pageMeta.module.id;
  const displayModule = previewUpcoming ?? pageMeta.module;

  const progressPct = Math.round((displayPage / TOTAL_ACTIVE_PAGES) * 100);

  const handleSelectModule = (mod: DiaryModuleMeta) => {
    trackChapterExploration(mod.id, authStatus !== "authenticated");
    if (mod.status === "upcoming") {
      setPreviewUpcoming(mod);
      return;
    }
    setPreviewUpcoming(null);
    if (currentPage < mod.pageStart || currentPage > mod.pageEnd) {
      triggerBookFlip(mod.pageStart);
    }
  };

  const handlePrevPage = () => {
    if (previewUpcoming) {
      setPreviewUpcoming(null);
      return;
    }
    if (currentPage > 1) {
      triggerBookFlip(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (previewUpcoming) {
      setPreviewUpcoming(null);
      return;
    }
    if (currentPage < TOTAL_ACTIVE_PAGES) {
      triggerBookFlip(currentPage + 1);
    }
  };

  const handleDownloadDiary = () => {
    if (pdfRequest) return;
    if (authStatus !== "authenticated") {
      requestGuestAuth(currentPage);
      return;
    }
    setPdfError(null);
    recordDiaryAnalyticsEvent(
      createClient(),
      "section_download",
      activeNavId as AnalyticsChapterId
    );
    setPdfRequest({
      mode: "section",
      moduleId: activeNavId,
      id: Date.now(),
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF5E2]">
      {/* Mustard Hero Banner (matches header-hero-reference.png) */}
      <section className="relative bg-[#E1A336] rounded-b-[56px] sm:rounded-b-[88px] lg:rounded-b-[116px] overflow-hidden min-h-[430px] sm:min-h-[540px] lg:h-[630px] flex flex-col justify-between no-print">
        <TopNav activeTab="home" variant="mustard" />

        {/* Right-side Character Artwork anchored flush to bottom-right */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[56%] lg:w-[52%] z-10">
          <HeroCoupleArtwork />
        </div>

        {/* Center-left ENTE 2027 Title + Quill Feather */}
        <div className="relative z-20 w-full max-w-[1320px] mx-auto px-6 sm:px-10 lg:px-14 flex-1 flex items-center pb-14 sm:pb-16">
          <div className="relative flex flex-col items-center md:ml-[14%] lg:ml-[18%] mt-2">
            <QuillFeatherArtwork className="pointer-events-none absolute -left-16 sm:-left-24 lg:-left-28 -top-4 sm:-top-6 w-28 sm:w-40 lg:w-44 h-auto select-none" />

            <span className="relative z-10 font-aladin text-[42px] sm:text-[56px] lg:text-[68px] leading-none tracking-[0.06em] text-[#682412]">
              ENTE
            </span>
            <h1 className="relative z-10 font-year text-[78px] sm:text-[124px] lg:text-[162px] leading-[0.84] tracking-[-0.02em] text-[#682412] select-none">
              2027
            </h1>
          </div>
        </div>
      </section>

      {/* Scroll-Up Sticky Olive 5-Module Navigation Pill Bar */}
      <div
        className={`sticky top-3 z-30 -mt-7 px-4 flex justify-center transition-all duration-300 no-print ${
          showStickyNav
            ? "translate-y-0 opacity-100"
            : "-translate-y-20 opacity-0 pointer-events-none"
        }`}
      >
        <nav
          aria-label="Diary chapters"
          className="inline-flex flex-wrap items-center justify-center gap-1 sm:gap-2 rounded-[22px] bg-[#5A5B2A] px-2.5 py-2 shadow-[0_8px_22px_rgba(60,70,46,0.2)] max-w-[1120px]"
        >
          {DIARY_MODULES.map((mod) => {
            const isActive = activeNavId === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleSelectModule(mod)}
                className={`px-4 sm:px-5 py-1.5 rounded-[14px] text-[13px] sm:text-[15px] transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#FDF5E2] text-[#682412] font-semibold"
                    : "text-[#FDF5E2] font-normal hover:bg-white/10"
                }`}
              >
                {mod.navLabel}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Month-by-Month 12-Month Quick Selection Card */}
      {activeNavId === "month-by-month" && !previewUpcoming && (
        <div className="px-4 mt-4 flex justify-center no-print">
          <div
            role="region"
            aria-label="Select month"
            className="w-full max-w-[920px] rounded-[22px] bg-[#FDF5E2] border border-[#3B462E]/15 border-t-[3px] border-t-[#3B462E] px-5 sm:px-7 py-4 sm:py-5 shadow-[0_14px_34px_rgba(104,36,18,0.16)]"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-x-3.5 gap-y-3">
              {MONTHS_2027.map((month, idx) => {
                const targetCalendarPage = 5 + idx * 2;
                const isSelected = pageMeta.monthIndex === idx;
                return (
                  <button
                    key={month.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => triggerBookFlip(targetCalendarPage)}
                    className={`w-full rounded-full px-3 py-1.5 text-[13px] sm:text-[14px] leading-snug transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#B95023] border border-[#B95023] text-[#FDF5E2] font-semibold shadow-[0_4px_10px_rgba(185,80,35,0.28)]"
                        : "bg-[#FDF5E2] border border-[#B95023] text-[#682412] font-medium hover:bg-[#B95023]/10"
                    }`}
                  >
                    {month.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Diary Canvas */}
      <main className="flex-1 w-full max-w-[1230px] mx-auto px-5 sm:px-8 pt-8 pb-14">
        {/* Chapter Eyebrow & Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[12px] leading-[18px] font-bold tracking-[2.16px] text-[#682412] uppercase">
              {displayModule.chapterCode}
            </p>
            <div className="flex flex-wrap items-baseline gap-2 mt-1">
              <h2 className="font-boldonse text-[18px] sm:text-[22px] leading-snug tracking-[0.02em] text-[#682412]">
                {displayModule.title} -
              </h2>
              <p className="text-[15px] text-[#3B462E]">
                {displayModule.subtitle}
              </p>
            </div>
          </div>

          {/* Pages 1-30 Quick Timeline Switcher */}
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => setShowPageDrawer((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full border border-[#682412]/40 bg-white/80 hover:bg-white px-4 py-1.5 text-[13px] font-semibold text-[#682412] transition-colors cursor-pointer"
            >
              <span>Timeline (Pages 1–{TOTAL_ACTIVE_PAGES})</span>
              <span className="text-[11px] rounded-full bg-[#E1A336]/40 px-2 py-0.5">
                {String(displayPage).padStart(2, "0")}
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible 1-28 Page Strip */}
        {showPageDrawer && !previewUpcoming && (
          <div className="mb-6 rounded-[20px] border border-[#682412]/25 bg-white/85 p-4 shadow-sm no-print">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#682412]">
                Jump to Page (01 – {TOTAL_ACTIVE_PAGES})
              </p>
              <button
                type="button"
                onClick={() => setShowPageDrawer(false)}
                className="text-[12px] font-semibold text-[#6B665C] hover:text-[#682412] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-15 gap-1.5">
              {Array.from(
                { length: TOTAL_ACTIVE_PAGES },
                (_, idx) => idx + 1
              ).map((p) => {
                const meta = getPageMeta(p);
                const active = p === displayPage;
                return (
                  <button
                    key={p}
                    type="button"
                    title={meta.label}
                    onClick={() => {
                      setShowPageDrawer(false);
                      triggerBookFlip(p);
                    }}
                    className={`h-8 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-[#682412] text-white shadow-sm"
                        : "bg-[#FDF5E2] text-[#682412] border border-[#682412]/20 hover:border-[#B95023]"
                    }`}
                  >
                    {String(p).padStart(2, "0")}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active 3D Book Stage */}
        <section aria-label={pageMeta.label} className="my-2">
          {previewUpcoming ? (
            <UpcomingModulePreview
              moduleMeta={previewUpcoming}
              onReturnToActive={() => setPreviewUpcoming(null)}
            />
          ) : (
            <BookFlipStage
              currentPage={currentPage}
              transition={transition}
              onFlipTo={triggerBookFlip}
            />
          )}
        </section>

        {/* Bottom Pagination & Progress Bar */}
        <div className="mt-10 flex flex-col items-center gap-6 no-print">
          <div className="w-full max-w-[960px] flex flex-col sm:flex-row items-center justify-between gap-4">
            <EnteButton
              type="button"
              variant="outline"
              size="md"
              disabled={Boolean(transition) || (!previewUpcoming && currentPage <= 1)}
              onClick={handlePrevPage}
              className="min-w-[165px]"
            >
              <ChevronLeftIcon className="w-4 h-4" />
              <span>Previous Page</span>
            </EnteButton>

            <div className="flex flex-col items-center min-w-[220px]">
              <span className="text-[11px] font-bold tracking-[0.16em] text-[#6B665C] uppercase">
                {displayModule.title}
              </span>
              <span className="text-[17px] font-semibold text-[#682412] mt-0.5 tabular-nums">
                {previewUpcoming
                  ? `Module Preview · Pages ${previewUpcoming.pageStart}–${previewUpcoming.pageEnd}`
                  : `Page ${String(displayPage).padStart(2, "0")} / ${TOTAL_ROADMAP_PAGES}`}
              </span>
              <div className="w-48 h-[3px] rounded-full bg-[#E5D9C3] mt-2 overflow-hidden">
                <div
                  className="h-full bg-[#B95023] rounded-full transition-all duration-300"
                  style={{ width: `${previewUpcoming ? 100 : progressPct}%` }}
                />
              </div>
            </div>

            <EnteButton
              type="button"
              variant="primary"
              size="md"
              disabled={
                Boolean(transition) ||
                (!previewUpcoming && currentPage >= TOTAL_ACTIVE_PAGES)
              }
              onClick={handleNextPage}
              className="min-w-[165px]"
            >
              <span>Next Page</span>
              <ChevronRightIcon className="w-4 h-4" />
            </EnteButton>
          </div>

          <EnteButton
            type="button"
            variant="primary"
            disabled={Boolean(pdfRequest)}
            onClick={handleDownloadDiary}
            className="px-7"
          >
            <DownloadIcon className="w-4 h-4" />
            <span>
              {pdfProgress
                ? pdfProgress.label
                : SECTION_DOWNLOAD_BUTTON_LABELS[activeNavId]}
            </span>
          </EnteButton>
          {pdfError && (
            <p className="text-[13px] font-medium text-[#B42318] text-center max-w-[420px]">
              {pdfError}
            </p>
          )}
        </div>
      </main>

      <DiaryPdfExporter
        request={pdfRequest}
        onProgress={setPdfProgress}
        onComplete={() => {
          setPdfRequest(null);
          setPdfProgress(null);
        }}
        onError={(msg) => {
          setPdfRequest(null);
          setPdfProgress(null);
          setPdfError(msg);
        }}
      />

      <EnteFooter />

      {authStatus === "authenticated" &&
        (isSyncing || saveStatus === "saving" || saveStatus === "saved") &&
        !saveError && (
          <div
            role="status"
            className="fixed bottom-6 left-6 z-40 rounded-full bg-[#3B462E] text-[#FDF5E2] px-4 py-1.5 text-[12px] font-medium shadow-md no-print"
          >
            {isSyncing
              ? "Loading diary..."
              : saveStatus === "saving"
                ? "Saving changes..."
                : "Saved to your diary"}
          </div>
        )}

      {saveError && (
        <div
          role="alert"
          className="fixed bottom-6 right-6 z-50 max-w-[360px] rounded-2xl bg-[#FBE9E7] border border-[#B42318] px-4 py-3 text-[13px] font-medium text-[#B42318] shadow-lg flex items-center justify-between gap-3 no-print"
        >
          <span className="flex-1">{saveError}</span>
          <button
            type="button"
            onClick={() => void retryFailedSaves()}
            className="underline font-semibold text-[12px] shrink-0 cursor-pointer"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={clearSaveError}
            aria-label="Dismiss save error"
            className="font-bold text-[15px] leading-none cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {guestAuthPromptPage !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 sm:p-6 no-print"
          onClick={dismissGuestAuth}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-[420px] pl-5"
            onClick={(e) => e.stopPropagation()}
          >
            <SingleSpiralNotebook compact ringsCount={11}>
              <button
                type="button"
                onClick={dismissGuestAuth}
                aria-label="Close dialog"
                className="absolute right-5 top-4 w-8 h-8 rounded-full text-[#682412] hover:bg-[#682412]/10 flex items-center justify-center text-[20px] font-semibold cursor-pointer"
              >
                ×
              </button>

              <div className="flex flex-col items-center text-center py-4">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#B95023] uppercase">
                  Guest Preview Mode
                </p>
                <h2 className="font-aladin text-[32px] leading-tight text-[#682412] mt-1">
                  Save Your 2027 Story
                </h2>
                <p className="text-[13px] text-[#3B462E] mt-2 max-w-[310px] leading-5">
                  Sign in or create your own Ente &rsquo;27 account to write
                  entries, upload photos, and keep your memories private.
                </p>

                <div className="grid grid-cols-2 gap-3 w-full mt-6">
                  <Link
                    href={`/login?next=${encodeURIComponent(
                      `/?page=${guestAuthPromptPage}`
                    )}`}
                    className="block"
                  >
                    <EnteButton type="button" variant="primary" fullWidth>
                      Login
                    </EnteButton>
                  </Link>
                  <Link
                    href={`/signup?next=${encodeURIComponent(
                      `/?page=${guestAuthPromptPage}`
                    )}`}
                    className="block"
                  >
                    <EnteButton type="button" variant="outline" fullWidth>
                      Sign Up
                    </EnteButton>
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={dismissGuestAuth}
                  className="mt-4 text-[13px] font-semibold text-[#682412] underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                >
                  Keep browsing as guest
                </button>
              </div>
            </SingleSpiralNotebook>
          </div>
        </div>
      )}

      {passwordRecoveryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 sm:p-6 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-[430px] pl-5"
            onClick={(e) => e.stopPropagation()}
          >
            <SingleSpiralNotebook compact ringsCount={11}>
              <button
                type="button"
                onClick={dismissPasswordRecovery}
                aria-label="Close password reset dialog"
                className="absolute right-5 top-4 w-8 h-8 rounded-full text-[#682412] hover:bg-[#682412]/10 flex items-center justify-center text-[20px] font-semibold cursor-pointer"
              >
                ×
              </button>

              <div className="py-3">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#B95023] uppercase text-center">
                  Account Recovery
                </p>
                <h2 className="font-aladin text-[30px] leading-tight text-[#682412] mt-1 text-center">
                  Change Password
                </h2>
                <p className="text-[13px] text-[#3B462E] mt-1.5 text-center leading-5">
                  Enter a new password for your Ente &rsquo;27 account.
                </p>

                {pwSuccess ? (
                  <div className="mt-5 text-center">
                    <div className="rounded-xl bg-[#EDF7ED] border border-[#2E7D32]/30 px-4 py-3 text-[13px] font-medium text-[#1B5E20]">
                      Password updated successfully!
                    </div>
                    <EnteButton
                      type="button"
                      variant="primary"
                      fullWidth
                      className="mt-4"
                      onClick={() => {
                        setPwSuccess(false);
                        setNewPassword("");
                        setConfirmNewPassword("");
                        dismissPasswordRecovery();
                      }}
                    >
                      Continue to Diary
                    </EnteButton>
                  </div>
                ) : (
                  <form
                    className="mt-5 flex flex-col gap-3.5"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setPwError(null);
                      if (newPassword.length < 12) {
                        setPwError("Use at least 12 characters.");
                        return;
                      }
                      if (newPassword !== confirmNewPassword) {
                        setPwError("Passwords do not match.");
                        return;
                      }
                      setIsUpdatingPw(true);
                      try {
                        const res = await resetPassword(newPassword);
                        if (!res.ok) {
                          setPwError(
                            res.error ?? "Unable to update password."
                          );
                          return;
                        }
                        setPwSuccess(true);
                      } finally {
                        setIsUpdatingPw(false);
                      }
                    }}
                  >
                    <EnteInput
                      label="New Password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 12 characters"
                      required
                    />
                    <EnteInput
                      label="Confirm New Password"
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      required
                    />

                    {pwError && (
                      <p className="text-[12.5px] font-medium text-[#B42318]">
                        {pwError}
                      </p>
                    )}

                    <EnteButton
                      type="submit"
                      variant="primary"
                      fullWidth
                      disabled={isUpdatingPw}
                      className="mt-1"
                    >
                      {isUpdatingPw ? "Updating Password..." : "Update Password"}
                    </EnteButton>
                  </form>
                )}
              </div>
            </SingleSpiralNotebook>
          </div>
        </div>
      )}

      {storageLimitPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 sm:p-6 no-print"
          onClick={dismissStorageLimitPrompt}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-[430px] pl-5"
            onClick={(e) => e.stopPropagation()}
          >
            <SingleSpiralNotebook compact ringsCount={11}>
              <button
                type="button"
                onClick={dismissStorageLimitPrompt}
                aria-label="Close dialog"
                className="absolute right-5 top-4 w-8 h-8 rounded-full text-[#682412] hover:bg-[#682412]/10 flex items-center justify-center text-[20px] font-semibold cursor-pointer"
              >
                ×
              </button>

              <div className="flex flex-col items-center text-center py-4">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#B95023] uppercase">
                  100 MB Storage Limit Reached
                </p>
                <h2 className="font-aladin text-[32px] leading-tight text-[#682412] mt-1">
                  Upgrade Your Storage
                </h2>
                <p className="text-[13px] text-[#3B462E] mt-2 max-w-[320px] leading-5">
                  You have used{" "}
                  <strong>
                    {(storageLimitPrompt.usedBytes / (1024 * 1024)).toFixed(2)} MB
                  </strong>{" "}
                  of your{" "}
                  <strong>
                    {Math.round(storageLimitPrompt.quotaBytes / (1024 * 1024))} MB
                  </strong>{" "}
                  free storage. Upgrade your subscription or remove existing
                  photos to upload more memories.
                </p>

                <div className="flex flex-col gap-2.5 w-full mt-6">
                  <Link href="/subscription" className="block">
                    <EnteButton type="button" variant="primary" fullWidth>
                      View Subscription Plans
                    </EnteButton>
                  </Link>
                  <button
                    type="button"
                    onClick={dismissStorageLimitPrompt}
                    className="mt-1 text-[13px] font-semibold text-[#682412] underline underline-offset-2 hover:text-[#B95023] cursor-pointer"
                  >
                    Maybe later
                  </button>
                </div>
              </div>
            </SingleSpiralNotebook>
          </div>
        </div>
      )}
    </div>
  );
}
