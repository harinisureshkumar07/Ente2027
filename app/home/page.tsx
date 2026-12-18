"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";

const CHAPTERS = [
  {
    id: "before",
    code: "01 · CHAPTER",
    label: "Before the year begins",
    title: "Before the Year Begins",
    subtitle: "My expectations, dreams and little promises.",
    totalPages: 50,
  },
  {
    id: "month",
    code: "02 · CHAPTER",
    label: "Month by Month",
    title: "Month by Month",
    subtitle: "Moments, highlights, and reflections across 2027.",
    totalPages: 12,
  },
  {
    id: "mind",
    code: "03 · CHAPTER",
    label: "My Unfiltered Mind",
    title: "My Unfiltered Mind",
    subtitle: "Late night thoughts, notes, and honest pages.",
    totalPages: 30,
  },
  {
    id: "universe",
    code: "04 · CHAPTER",
    label: "My Little Universe",
    title: "My Little Universe",
    subtitle: "People, places, and things that made 2027 special.",
    totalPages: 24,
  },
  {
    id: "lived",
    code: "05 · CHAPTER",
    label: "The Year I Lived",
    title: "The Year I Lived",
    subtitle: "Looking back at everything 2027 taught me.",
    totalPages: 10,
  },
] as const;

export default function HomePage() {
  const router = useRouter();
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const chapter = CHAPTERS[activeChapterIdx];

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, []);

  async function handleSignOut() {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserEmail(null);
    router.push("/");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FDF5E2] text-[#682412]">
      {/* Hero Header */}
      <header className="relative">
        <div className="relative overflow-hidden rounded-b-[48px] bg-[#E1A336] shadow-sm">
          {/* Top Navigation */}
          <nav
            aria-label="Primary navigation"
            className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-12"
          >
            <Link
              href="/home"
              className="text-xl font-bold tracking-wide text-[#682412] sm:text-2xl"
              style={{ fontFamily: "var(--font-shrikhand)" }}
            >
              ENTE &apos;27
            </Link>

            <div className="flex items-center gap-4">
              <Link
                href="/home"
                className="rounded-full bg-[#682412] px-5 py-1.5 text-sm font-medium text-white shadow-sm"
              >
                Home
              </Link>
              {userEmail ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  title={`Signed in as ${userEmail} — Click to sign out`}
                  className="rounded-full bg-[#FDF5E2]/90 px-4 py-1.5 text-sm font-medium text-[#682412] transition hover:bg-white"
                >
                  Profile (Sign out)
                </button>
              ) : (
                <Link
                  href="/"
                  className="rounded-full px-3 py-1.5 text-sm font-medium text-[#682412] transition hover:bg-[#FDF5E2]/50"
                >
                  Profile
                </Link>
              )}
            </div>
          </nav>

          {/* Hero Artwork Composition */}
          <div className="relative mx-auto flex min-h-[280px] max-w-7xl items-end justify-between px-6 pt-4 pb-12 sm:min-h-[360px] sm:px-12 lg:min-h-[420px]">
            {/* Left Feather + ENTE 2027 Title */}
            <div className="relative z-10 my-auto w-full max-w-[340px] sm:max-w-[440px] lg:ml-12 lg:max-w-[500px]">
              <Image
                src="/images/home-ente-2027-feather-title.webp"
                alt="Ente 2027"
                width={540}
                height={340}
                priority
                className="h-auto w-full object-contain"
              />
            </div>

            {/* Right Characters */}
            <div className="pointer-events-none hidden items-end justify-end sm:flex">
              <div className="relative -mr-10 w-[260px] lg:w-[340px]">
                <Image
                  src="/images/home-hero-man-headphones.webp"
                  alt=""
                  width={420}
                  height={460}
                  priority
                  className="h-auto w-full object-contain"
                />
              </div>
              <div className="relative -mr-6 w-[180px] lg:w-[230px]">
                <Image
                  src="/images/home-hero-woman-sunglasses.webp"
                  alt=""
                  width={320}
                  height={440}
                  priority
                  className="h-auto w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Overlapping Olive Chapter Bar */}
        <div className="relative z-10 mx-auto -mt-7 max-w-4xl px-4">
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-[#5C5C2A] p-2 shadow-md sm:justify-between sm:rounded-full sm:px-4 sm:py-2">
            {CHAPTERS.map((item, idx) => {
              const isActive = idx === activeChapterIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveChapterIdx(idx);
                    setPageNum(1);
                  }}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition sm:text-sm ${
                    isActive
                      ? "bg-[#FDF5E2] text-[#682412] shadow-sm"
                      : "text-[#FDF5E2]/90 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Diary Canvas */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-6 py-10">
        <div className="w-full">
          <p className="text-[11px] font-semibold tracking-widest text-[#B95023]">
            {chapter.code}
          </p>
          <h1 className="mt-1 text-xl font-bold text-[#682412] sm:text-2xl">
            {chapter.title}{" "}
            <span className="font-normal text-sm text-[#6B665C]">
              - {chapter.subtitle}
            </span>
          </h1>
        </div>

        {/* Diary Cover / Page Preview */}
        <div className="mt-8 flex justify-center">
          <div className="overflow-hidden rounded-2xl shadow-[0_18px_40px_rgba(104,36,18,0.18)]">
            <Image
              src="/images/cover-art.webp"
              alt="Ente '27 Digital Diary Cover"
              width={420}
              height={540}
              className="h-auto w-[300px] sm:w-[380px]"
            />
          </div>
        </div>

        {/* Pagination Controls */}
        <div className="mt-10 flex w-full max-w-3xl flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            className="rounded-full border border-[#682412]/50 bg-white px-6 py-2.5 text-sm font-medium text-[#682412] transition hover:bg-[#FDF5E2] disabled:opacity-40"
          >
            &lt; Previous Page
          </button>

          <div className="flex flex-col items-center">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#6B665C]">
              {chapter.title}
            </span>
            <span className="mt-0.5 text-sm font-semibold text-[#682412]">
              Page {String(pageNum).padStart(2, "0")} / {chapter.totalPages}
            </span>
            <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-[#EEE7D7]">
              <div
                className="h-full rounded-full bg-[#B95023] transition-all"
                style={{
                  width: `${Math.round((pageNum / chapter.totalPages) * 100)}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={pageNum >= chapter.totalPages}
            onClick={() =>
              setPageNum((p) => Math.min(chapter.totalPages, p + 1))
            }
            className="rounded-full bg-[#682412] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#521C0E] disabled:opacity-40"
          >
            Next Page &gt;
          </button>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="mt-6 rounded-full bg-[#682412] px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#521C0E]"
        >
          Download my 2027 Diary
        </button>
      </main>

      {/* Footer */}
      <footer className="bg-[#3B462E] px-6 py-6 text-[#FDF5E2] sm:px-12">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#E1A336]">Ente 2027</p>
            <p className="mt-1 text-xs text-[#FDF5E2]/80">
              &ldquo;Your little universe, your memories , your 2027&rdquo;
            </p>
          </div>
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span className="rounded-full bg-[#682412] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#FDF5E2]">
              MEMORY JOURNAL ED.
            </span>
            <p className="text-[11px] text-[#FDF5E2]/70">
              &copy; Ente 2027 Digital Diary.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
