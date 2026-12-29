"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { TOTAL_ROADMAP_PAGES } from "@/src/lib/diary-modules";
import { useDiary } from "@/src/lib/diary-store";
import { createClient } from "@/src/lib/supabase/client";
import {
  EdaMoneSticker,
  ProfileHeroSticker,
  SparkleIcon,
} from "@/src/components/ui/Artwork";
import { EnteFooter, TopNav } from "@/src/components/ui/Chrome";
import { EnteButton } from "@/src/components/ui/EnteButton";
import {
  AlertTriangleIcon,
  BookOpenIcon,
  DownloadIcon,
  EditIcon,
  LockIcon,
  LogoutIcon,
  UserOutlineIcon,
} from "@/src/components/ui/Icons";
import {
  DeletionActionResult,
  ProfileModals,
  ProfileModalType,
} from "./ProfileModals";
import {
  DiaryPdfExporter,
  type PdfExportProgress,
  type PdfExportRequest,
} from "@/src/components/diary/DiaryPdfExporter";
import { recordDiaryAnalyticsEvent } from "@/src/lib/analytics/track-event";

export function ProfileScreen() {
  const {
    authStatus,
    user,
    uploadAvatar,
    clearAvatar,
    logout,
    completedPagesCount,
    storageUsage,
  } = useDiary();
  const supabase = useMemo(() => createClient(), []);
  const [activeModal, setActiveModal] = useState<ProfileModalType>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    return params.get("deleteVerified") === "google" ? "delete-confirm" : null;
  });
  const [toast, setToast] = useState<string | null>(null);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [pdfRequest, setPdfRequest] = useState<PdfExportRequest | null>(null);
  const [pdfProgress, setPdfProgress] = useState<PdfExportProgress | null>(
    null
  );
  const [pdfError, setPdfError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (authStatus !== "authenticated" || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("deleteVerified") === "google") {
      window.history.replaceState({}, "", "/profile");
    }
  }, [authStatus]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsAvatarUploading(true);
    try {
      const res = await uploadAvatar(file);
      if (res.ok) {
        showToast("Profile photo updated!");
      } else {
        showToast(res.error ?? "Unable to upload selected image.");
      }
    } finally {
      setIsAvatarUploading(false);
      e.target.value = "";
    }
  };

  const handleVerifyPasswordForDelete = async (
    password: string
  ): Promise<DeletionActionResult> => {
    try {
      const res = await fetch("/api/account/verify-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !body.ok) {
        return {
          ok: false,
          error: body.error ?? "Incorrect password. Please try again.",
        };
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: "Network error while verifying your identity.",
      };
    }
  };

  const handleVerifyGoogleForDelete =
    async (): Promise<DeletionActionResult> => {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        "/profile?deleteVerified=google"
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    };

  const handleConfirmAccountDelete =
    async (): Promise<DeletionActionResult> => {
      try {
        const res = await fetch("/api/account/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });
        const body = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };
        if (!res.ok || !body.ok) {
          return {
            ok: false,
            error: body.error ?? "Unable to delete your account.",
          };
        }
        await logout();
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: "Network error while deleting your account. Please try again.",
        };
      }
    };

  if (authStatus === "loading") {
    return (
      <div className="min-h-screen flex flex-col bg-[#FDF5E2]">
        <TopNav activeTab="profile" variant="cream" />
        <main className="flex-1 flex items-center justify-center px-6">
          <p className="text-[16px] font-medium text-[#682412]">
            Loading your profile...
          </p>
        </main>
        <EnteFooter />
      </div>
    );
  }

  if (authStatus !== "authenticated") {
    return (
      <div className="min-h-screen flex flex-col bg-[#FDF5E2]">
        <TopNav activeTab="profile" variant="cream" />
        <main className="flex-1 flex items-center justify-center px-5 py-12">
          <div className="w-full max-w-[460px] rounded-[24px] bg-white border-2 border-[#682412] shadow-[0_6px_0_#682412] p-7 text-center">
            <p className="text-[12px] font-bold tracking-[0.14em] text-[#B95023] uppercase">
              Personal Memory Vault
            </p>
            <h1 className="font-aladin text-[36px] text-[#682412] mt-1">
              Sign in to view your Profile
            </h1>
            <p className="text-[14px] text-[#3B462E] mt-2 leading-6">
              Guest mode lets you browse the 2027 diary pages, while profile
              settings, photo uploads, and account controls require your own
              account.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link href="/login?next=/profile" className="flex-1">
                <EnteButton type="button" variant="primary" fullWidth>
                  Login
                </EnteButton>
              </Link>
              <Link href="/signup?next=/profile" className="flex-1">
                <EnteButton type="button" variant="outline" fullWidth>
                  Sign Up
                </EnteButton>
              </Link>
            </div>
          </div>
        </main>
        <EnteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF5E2]">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 rounded-full bg-[#3B462E] text-white px-5 py-2.5 text-[14px] font-semibold shadow-lg no-print"
        >
          {toast}
        </div>
      )}

      {/* Burnt-Orange Profile Hero (matches profile-screen-reference.webp) */}
      <section className="relative bg-[#B95023] border-b-2 border-[#682412] rounded-b-[56px] sm:rounded-b-[96px] lg:rounded-b-[150px] overflow-hidden no-print">
        <TopNav activeTab="profile" variant="burnt-orange" />

        <div className="relative max-w-[1440px] mx-auto px-5 sm:px-8 md:h-[310px] lg:h-[365px] xl:h-[396px] flex flex-col md:flex-row md:items-start justify-between">
          <div className="w-full max-w-[1056px] mx-auto pt-6 sm:pt-8 md:pt-12 pb-4 md:pb-0 flex flex-col items-start md:pl-12 lg:pl-14">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#682412] bg-[#FDF5E2] px-4 py-1 text-[11px] font-bold tracking-[0.12em] text-[#682412] uppercase shadow-xs">
              ✦ YOUR PERSONAL MEMORY VAULT ✦
            </span>

            <div className="relative mt-4 inline-block">
              <SparkleIcon
                className="w-8 h-8 absolute top-2 -right-6 z-20"
                fill="#E1A336"
                stroke="#682412"
              />
              <h1 className="font-aladin text-[#FDF5E2] uppercase tracking-[0.02em]">
                <span className="block text-[32px] sm:text-[38px] leading-none">
                  MY PROFILE
                </span>
                <span className="block text-[54px] sm:text-[72px] leading-[0.88] mt-1">
                  JOURNAL
                </span>
              </h1>
              <SparkleIcon
                className="w-4 h-4 absolute bottom-7 left-[30%] z-20"
                fill="#E1A336"
                stroke="#682412"
              />
              <SparkleIcon
                className="w-7 h-7 absolute -bottom-2 -left-4 z-20"
                fill="#E1A336"
                stroke="#682412"
              />
            </div>
          </div>

          <div className="flex justify-end items-end self-end md:absolute md:bottom-0 md:right-4 lg:right-7 xl:right-[33px] z-0">
            <ProfileHeroSticker />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-5 sm:px-8 -mt-6 sm:-mt-10 md:-mt-16 lg:-mt-20 xl:-mt-24 relative z-10 pb-14">
        {/* Profile Overview Card */}
        <section className="relative rounded-[26px] bg-white border-2 border-[#682412] shadow-[0_6px_0_#682412] p-6 sm:p-8">
          <div className="flex justify-end mb-2 sm:mb-0 sm:absolute sm:right-6 sm:top-6">
            <EnteButton
              type="button"
              size="md"
              onClick={() => setActiveModal("personal-info")}
            >
              <EditIcon className="w-4 h-4" />
              <span>Edit</span>
            </EnteButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Left Polaroid / Clipboard Avatar */}
            <div className="md:col-span-3 flex justify-center md:justify-start">
              <div className="relative w-36 rounded-[18px] bg-[#FDF5E2] border-2 border-[#682412] p-3 pb-4 shadow-sm -rotate-2">
                {/* Clipboard Clip */}
                <div
                  aria-hidden="true"
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-10 h-3.5 rounded-full bg-[#B95023] border border-[#682412]"
                />
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                <div className="w-full aspect-square rounded-[14px] bg-[#F5BA4B] border border-[#682412]/30 flex items-center justify-center overflow-hidden">
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserOutlineIcon className="w-14 h-14 text-[#682412]" />
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between px-1">
                  <span className="font-aladin text-[14px] text-[#682412]">
                    Ente&rsquo;27 ★
                  </span>
                  <div className="flex items-center gap-1">
                    {user.avatarUrl && (
                      <button
                        type="button"
                        aria-label="Remove avatar"
                        disabled={isAvatarUploading}
                        onClick={async () => {
                          setIsAvatarUploading(true);
                          try {
                            const res = await clearAvatar();
                            showToast(
                              res.ok
                                ? "Profile photo removed."
                                : (res.error ?? "Unable to remove photo.")
                            );
                          } finally {
                            setIsAvatarUploading(false);
                          }
                        }}
                        className="w-6 h-6 rounded-full bg-white border border-[#682412]/40 flex items-center justify-center text-[#B42318] text-[13px] font-bold hover:bg-[#FBE9E7] cursor-pointer disabled:opacity-50"
                      >
                        ×
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Change avatar"
                      disabled={isAvatarUploading}
                      onClick={() => avatarInputRef.current?.click()}
                      className="w-6 h-6 rounded-full bg-white border border-[#682412]/40 flex items-center justify-center text-[#682412] hover:bg-[#E1A336] cursor-pointer disabled:opacity-50"
                    >
                      <EditIcon className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Center User Info */}
            <div className="md:col-span-5 text-center md:text-left">
              <p className="text-[12px] font-semibold tracking-wider text-[#B95023] uppercase">
                2027 Diary Keeper
              </p>
              <h2 className="text-[32px] leading-[40px] font-semibold text-[#682412] mt-0.5">
                {user.fullName}
              </h2>
              <p className="text-[15px] text-[#6B665C]">{user.email}</p>
              <p className="text-[15px] italic text-[#3B462E] mt-2">
                &ldquo;{user.bio}&rdquo;
              </p>
            </div>

            {/* Right Chapter Progress Badge */}
            <div className="md:col-span-4 flex justify-center md:justify-end">
              <div className="w-full max-w-[260px] rounded-[22px] bg-[#E1A336] border-2 border-[#682412] shadow-[0_4px_0_#682412] px-4 py-3.5 -rotate-2 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#682412] text-[#FDF5E2] flex items-center justify-center shrink-0">
                  <BookOpenIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#682412] uppercase">
                    CHAPTER 2027
                  </p>
                  <p className="text-[14px] font-semibold text-[#682412] leading-snug">
                    &ldquo;Page {completedPagesCount} of {TOTAL_ROADMAP_PAGES} in
                    progress...&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Strip */}
          <div className="mt-6 pt-4 border-t border-[#682412]/15 flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full bg-[#E1A336] border border-[#682412] px-3.5 py-0.5 text-[11px] font-extrabold tracking-wider text-[#682412]">
              SOLLLLUUU!!
            </span>
            <div className="flex items-center gap-4 text-[12px] font-medium text-[#6B665C]">
              <span>✦ Vintage Era</span>
              <span>✦ Private Vault</span>
            </div>
          </div>
        </section>

        {/* Cloud Storage Quota Card */}
        <section className="mt-8">
          <div className="rounded-[20px] bg-white border border-[#682412] shadow-[0_4px_0_#682412] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[12px] font-bold tracking-[2.16px] text-[#B95023] uppercase">
                  CLOUD STORAGE
                </p>
                <span className="rounded-full bg-[#DF9E34]/25 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#682412]">
                  {storageUsage.subscriptionTier}
                </span>
              </div>
              <p className="text-[18px] font-semibold text-[#2B251F] mt-1">
                {(storageUsage.usedBytes / (1024 * 1024)).toFixed(2)} MB{" "}
                <span className="text-[14px] font-normal text-[#6B665C]">
                  / {Math.round(storageUsage.quotaBytes / (1024 * 1024))} MB used
                </span>
              </p>
              <div className="mt-2 h-2 w-full max-w-[340px] rounded-full bg-[#EFE5D2] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    storageUsage.usedBytes / Math.max(1, storageUsage.quotaBytes) >= 0.9
                      ? "bg-[#B93822]"
                      : "bg-[#3B462E]"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (storageUsage.usedBytes /
                          Math.max(1, storageUsage.quotaBytes)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>

            <Link href="/subscription" className="shrink-0">
              <EnteButton type="button" variant="primary">
                Upgrade Storage
              </EnteButton>
            </Link>
          </div>
        </section>

        {/* 01 · SECURITY PREFERENCES */}
        <section className="mt-10">
          <p className="text-[12px] font-bold tracking-[2.16px] text-[#B95023] uppercase">
            01 · SECURITY PREFERENCES
          </p>
          <h3 className="text-[24px] leading-[32px] font-semibold text-[#682412] mt-0.5 mb-4">
            Account &amp; Privacy
          </h3>

          <div className="flex flex-col gap-4">
            {/* Change Password Row */}
            <div className="rounded-[20px] bg-white border border-[#682412] shadow-[0_4px_0_#682412] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-11 h-11 rounded-[14px] bg-[#FDF5E2] border border-[#682412]/25 flex items-center justify-center text-[#682412] shrink-0">
                  <LockIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-[17px] font-semibold text-[#682412]">
                    Change Password
                  </h4>
                  <p className="text-[14px] text-[#6B665C]">
                    Update your diary to keep your unfiltered thoughts and
                    entries safe.
                  </p>
                </div>
              </div>
              <EnteButton
                type="button"
                variant="outline"
                size="md"
                onClick={() => setActiveModal("change-password")}
                className="shrink-0 bg-white"
              >
                Change Password
              </EnteButton>
            </div>

            {/* Delete Account Row */}
            <div className="rounded-[20px] bg-white border border-[#682412] shadow-[0_4px_0_#682412] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-11 h-11 rounded-[14px] bg-[#FBE9E7] border border-[#682412]/25 flex items-center justify-center text-[#682412] shrink-0">
                  <AlertTriangleIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-[17px] font-semibold text-[#682412]">
                    Delete Account
                  </h4>
                  <p className="text-[14px] text-[#6B665C]">
                    Permanently remove your account, memories, and photos. This
                    action cannot be reversed.
                  </p>
                </div>
              </div>
              <EnteButton
                type="button"
                variant="outline"
                size="md"
                onClick={() => setActiveModal("delete-verify")}
                className="shrink-0 bg-white"
              >
                Delete Account
              </EnteButton>
            </div>
          </div>
        </section>

        {/* Personal Keepsake Archive Card (matches Download my 2027 Diary.svg) */}
        <section className="mt-8 rounded-[24px] bg-white border-2 border-[#682412] shadow-[0_6px_0_#682412] px-6 pt-6 pb-0 sm:px-8 md:py-0 md:min-h-[218px] flex flex-col md:flex-row items-center justify-between gap-4 md:gap-5 overflow-hidden">
          <div className="md:py-7 flex flex-col sm:flex-row items-center gap-6 sm:gap-7">
            {/* Spiral Diary Notebook Illustration */}
            <Image
              src="/assets/ente/diary-book-illustration.svg"
              alt="Ente 2027 diary book illustration"
              width={116}
              height={134}
              unoptimized
              className="w-[100px] sm:w-[116px] h-auto object-contain shrink-0 select-none drop-shadow-sm"
            />

            <div className="text-center sm:text-left">
              <span className="inline-flex items-center rounded-full bg-[#FDF5E2] px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-[#5C5C2A] uppercase">
                PERSONAL KEEPSAKE ARCHIVE
              </span>
              <h3 className="text-[24px] sm:text-[26px] leading-tight font-semibold text-[#682412] mt-2">
                Take Your Memories With You!
              </h3>
              <p className="text-[14px] text-[#3B462E] mt-1">
                Your little universe, your memories, your 2027. Keep them close,
                wherever you go.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                <EnteButton
                  type="button"
                  size="md"
                  disabled={Boolean(pdfRequest)}
                  onClick={() => {
                    if (pdfRequest) return;
                    if (authStatus !== "authenticated") {
                      showToast("Please sign in to download your 2027 diary.");
                      return;
                    }
                    setPdfError(null);
                    recordDiaryAnalyticsEvent(
                      supabase,
                      "complete_download",
                      null
                    );
                    setPdfRequest({ mode: "full", id: Date.now() });
                  }}
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>
                    {pdfProgress
                      ? pdfProgress.label
                      : "Download My Complete 2027 Diary"}
                  </span>
                </EnteButton>
                <span className="text-[12px] text-[#7A7A7A]">
                  {pdfError ? (
                    <span className="text-[#B42318] font-medium">{pdfError}</span>
                  ) : (
                    "Download your complete 2027 diary as a PDF."
                  )}
                </span>
              </div>
              <DiaryPdfExporter
                request={pdfRequest}
                onProgress={setPdfProgress}
                onComplete={() => {
                  setPdfRequest(null);
                  setPdfProgress(null);
                  showToast("Complete 2027 diary PDF downloaded!");
                }}
                onError={(msg) => {
                  setPdfRequest(null);
                  setPdfProgress(null);
                  setPdfError(msg);
                }}
              />
            </div>
          </div>

          <div className="shrink-0 self-center md:self-end pt-1">
            <EdaMoneSticker />
          </div>
        </section>

        {/* Logout Button */}
        <div className="mt-7">
          <EnteButton
            type="button"
            variant="burnt"
            size="md"
            onClick={() => setActiveModal("logout")}
            className="px-6"
          >
            <LogoutIcon className="w-4 h-4" />
            <span>Logout</span>
          </EnteButton>
        </div>
      </main>

      <EnteFooter />

      <ProfileModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        onOpenModal={(m) => setActiveModal(m)}
        onToast={showToast}
        onVerifyPasswordForDelete={handleVerifyPasswordForDelete}
        onVerifyGoogleForDelete={handleVerifyGoogleForDelete}
        onConfirmAccountDelete={handleConfirmAccountDelete}
      />
    </div>
  );
}
