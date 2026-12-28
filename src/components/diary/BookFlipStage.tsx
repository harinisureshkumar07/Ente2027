"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { ChillDuckCoverArtwork } from "@/src/components/ui/Artwork";
import { SpreadSpiralNotebook } from "@/src/components/ui/SpiralNotebook";
import {
  MONTH_BY_MONTH_THEMES,
  TOTAL_ACTIVE_PAGES,
  getPageMeta,
} from "@/src/lib/diary-modules";
import {
  PageOneCover,
  PageTwoLeft,
  PageTwoRight,
  SpreadLeftPage,
  SpreadRightPage,
} from "./DiaryPages";
import { PageFortyTwoClosingCover } from "./FutureChapterPages";

export function isEdgeToEdgePage(p: number): boolean {
  return p === 3 || p === 4 || (p >= 5 && p <= TOTAL_ACTIVE_PAGES);
}

export function getSpreadLeafSurface(p: number, side: "left" | "right"): string {
  if (p === 3) return "bg-[#B84F24]";
  if (p === 4) return side === "left" ? "bg-[#FFF5E3]" : "bg-[#123F70]";
  if (p >= 5 && p <= 28) {
    const meta = getPageMeta(p);
    const theme =
      MONTH_BY_MONTH_THEMES[meta.monthIndex ?? 0] ??
      MONTH_BY_MONTH_THEMES[0];
    return `bg-[${theme.bgHex}]`;
  }
  const chapterColors: Record<number, string> = {
    29: "bg-[#38422C]",
    30: "bg-[#253560]",
    31: side === "right" ? "bg-[#424616]" : "bg-[#4B4C1E]",
    32: "bg-[#4A1922]",
    33: side === "right" ? "bg-[#24345E]" : "bg-[#13294B]",
    34: "bg-[#38422C]",
    35: side === "right" ? "bg-[#622414]" : "bg-[#642614]",
    36: "bg-[#573377]",
    37: "bg-[#965529]",
    38: side === "left" ? "bg-[#7892B5]" : "bg-[#1F355E]",
    39: "bg-[#642614]",
    40: side === "right" ? "bg-[#3B4429]" : "bg-[#38422C]",
    41: side === "left" ? "bg-[#B54B23]" : "bg-[#A74423]",
    42: "bg-[#5E2813]",
  };
  if (chapterColors[p]) return chapterColors[p];
  return "bg-[#3C462E] p-5";
}

export type FlipTransition = {
  kind:
    | "open-cover"
    | "close-cover"
    | "open-back-cover"
    | "close-back-cover"
    | "flip-next"
    | "flip-prev";
  fromPage: number;
  toPage: number;
} | null;

interface BookFlipStageProps {
  currentPage: number;
  transition: FlipTransition;
  onFlipTo: (targetPage: number) => void;
}

export function BookFlipStage({
  currentPage,
  transition,
  onFlipTo,
}: BookFlipStageProps) {
  const swipeStartX = useRef<number | null>(null);
  const swipeStartTarget = useRef<EventTarget | null>(null);

  // Keyboard arrow navigation when not typing inside inputs
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight" && currentPage < TOTAL_ACTIVE_PAGES) {
        onFlipTo(currentPage + 1);
      } else if (e.key === "ArrowLeft" && currentPage > 1) {
        onFlipTo(currentPage - 1);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [currentPage, onFlipTo]);

  const handlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest("input, textarea, button, a, label, [role='button']")
    ) {
      swipeStartX.current = null;
      return;
    }
    swipeStartX.current = e.clientX;
    swipeStartTarget.current = e.target;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(dx) < 48) return;
    if (dx < 0 && currentPage < TOTAL_ACTIVE_PAGES) {
      onFlipTo(currentPage + 1);
    } else if (dx > 0 && currentPage > 1) {
      onFlipTo(currentPage - 1);
    }
  };

  const renderDesktopSpiralRings = () => {
    const rings = Array.from({ length: 14 }, (_, i) => i);
    return (
      <div
        aria-hidden="true"
        className="hidden lg:flex flex-col justify-between py-6 absolute left-1/2 -translate-x-1/2 top-0 bottom-0 z-40 pointer-events-none"
      >
        {rings.map((ring) => (
          <div key={ring} className="flex items-center">
            <div className="w-[36px] h-[10px] rounded-full border-[2.5px] border-[#191410] bg-gradient-to-b from-[#493E36] via-[#26201B] to-[#120E0B] shadow-[0_2px_4px_rgba(0,0,0,0.45)]" />
          </div>
        ))}
      </div>
    );
  };

  const cornerHotspots = [
    {
      key: "top-left",
      show: currentPage > 1,
      label: "Flip to previous page",
      onClick: () => onFlipTo(currentPage - 1),
      posClass: "top-0 left-0",
      curlStyle: {
        background:
          "linear-gradient(135deg, rgba(253,245,226,0.92) 48%, rgba(104,36,18,0.22) 50%, transparent 54%)",
      },
    },
    {
      key: "bottom-left",
      show: currentPage > 1,
      label: "Flip to previous page",
      onClick: () => onFlipTo(currentPage - 1),
      posClass: "bottom-0 left-0",
      curlStyle: {
        background:
          "linear-gradient(45deg, rgba(253,245,226,0.92) 48%, rgba(104,36,18,0.22) 50%, transparent 54%)",
      },
    },
    {
      key: "top-right",
      show: currentPage < TOTAL_ACTIVE_PAGES,
      label: "Flip to next page",
      onClick: () => onFlipTo(currentPage + 1),
      posClass: "top-0 right-0",
      curlStyle: {
        background:
          "linear-gradient(225deg, rgba(253,245,226,0.92) 48%, rgba(104,36,18,0.22) 50%, transparent 54%)",
      },
    },
    {
      key: "bottom-right",
      show: currentPage < TOTAL_ACTIVE_PAGES,
      label: "Flip to next page",
      onClick: () => onFlipTo(currentPage + 1),
      posClass: "bottom-0 right-0",
      curlStyle: {
        background:
          "linear-gradient(315deg, rgba(253,245,226,0.92) 48%, rgba(104,36,18,0.22) 50%, transparent 54%)",
      },
    },
  ] as const;

  // 1. IDLE STATE (no active flip)
  if (!transition) {
    if (currentPage === 1) {
      return (
        <div
          className="book-stage"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          <div className="relative w-full max-w-[590px] mx-auto">
            <PageOneCover onOpenBook={() => onFlipTo(2)} />
            {cornerHotspots
              .filter((c) => c.show && c.key.endsWith("right"))
              .map((c) => (
                <button
                  key={c.key}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  onClick={c.onClick}
                  style={c.curlStyle}
                  className={`hidden lg:block absolute ${c.posClass} z-30 w-14 h-14 opacity-0 hover:opacity-90 transition-opacity duration-200 cursor-pointer focus-visible:opacity-90 focus-visible:outline-none`}
                />
              ))}
          </div>
        </div>
      );
    }

    if (currentPage === TOTAL_ACTIVE_PAGES) {
      return (
        <div
          className="book-stage"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          <div className="relative w-full max-w-[590px] mx-auto">
            <PageFortyTwoClosingCover
              onTurnBack={() => onFlipTo(TOTAL_ACTIVE_PAGES - 1)}
            />
            {cornerHotspots
              .filter((c) => c.show && c.key.endsWith("left"))
              .map((c) => (
                <button
                  key={c.key}
                  type="button"
                  aria-label={c.label}
                  title={c.label}
                  onClick={c.onClick}
                  style={c.curlStyle}
                  className={`hidden lg:block absolute ${c.posClass} z-30 w-14 h-14 opacity-25 hover:opacity-100 transition-opacity duration-200 cursor-pointer focus-visible:opacity-100 focus-visible:outline-none`}
                />
              ))}
          </div>
        </div>
      );
    }

    return (
      <div
        className="book-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <div className="relative w-full max-w-[1166px] mx-auto">
          <SpreadSpiralNotebook
            variant={
              currentPage === 3 ||
              currentPage === 4 ||
              (currentPage >= 5 && currentPage <= TOTAL_ACTIVE_PAGES)
                ? "edge-to-edge"
                : "olive-frame"
            }
            leftPage={<SpreadLeftPage page={currentPage} />}
            rightPage={<SpreadRightPage page={currentPage} />}
          />
          {cornerHotspots
            .filter((c) => c.show)
            .map((c) => (
              <button
                key={c.key}
                type="button"
                aria-label={c.label}
                title={c.label}
                onClick={c.onClick}
                style={c.curlStyle}
                className={`hidden lg:block absolute ${c.posClass} z-30 w-14 h-14 opacity-25 hover:opacity-100 transition-all duration-200 cursor-pointer focus-visible:opacity-100 focus-visible:outline-none`}
              />
            ))}
        </div>
      </div>
    );
  }

  // 2. COVER OPEN / CLOSE 3D FLIP (Page 1 <-> Page 2)
  if (transition.kind === "open-cover" || transition.kind === "close-cover") {
    const isOpening = transition.kind === "open-cover";

    return (
      <div className="book-stage w-full overflow-visible">
        {/* Desktop 3D Book Opening / Closing */}
        <div
          className={`hidden lg:block relative w-full max-w-[1166px] mx-auto preserve-3d ${
            isOpening ? "animate-book-slide-in" : "animate-book-slide-out"
          }`}
        >
          {/* Base Right Half of the Open Olive Book */}
          <div
            className={`relative w-full grid grid-cols-2 lg:h-[780px] ${
              isOpening ? "animate-reveal-open-base" : "animate-hide-close-base"
            }`}
          >
            <div aria-hidden="true" />
            <div className="relative rounded-r-[12px] bg-[#3C462E] p-5 pl-6 shadow-[0_26px_64px_rgba(40,46,30,0.36)] overflow-hidden">
              <Image
                src="/assets/ente/decorative_arch_stripes.png"
                alt=""
                width={72}
                height={438}
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 h-[72%] w-auto opacity-30 mix-blend-soft-light -scale-x-100"
              />
              <Image
                src="/assets/ente/decorative_yellow_stars.png"
                alt=""
                width={85}
                height={192}
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-12 w-16 h-auto z-0 -scale-x-100"
              />
              <PageTwoRight />
            </div>
          </div>

          {/* Center Spiral Binding */}
          <div
            className={
              isOpening ? "animate-reveal-open-base" : "animate-hide-close-base"
            }
          >
            {renderDesktopSpiralRings()}
          </div>

          {/* Dynamic Spine Shadow Pulse */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-24 bg-gradient-to-r from-black/0 via-black/45 to-black/0 z-30 animate-flip-shadow"
          />

          {/* Hinged 3D Cover Leaf (Front = Chill Duck Cover, Back = Page 2 Moodboard) */}
          <div
            className={`absolute top-0 bottom-0 left-1/2 w-1/2 z-30 preserve-3d ${
              isOpening ? "animate-book-cover-open" : "animate-book-cover-close"
            }`}
          >
            {/* Front Face: Closed Chill Duck Hardcover */}
            <div className="absolute inset-0 backface-hidden flex items-center justify-center rounded-r-[22px]">
              <div className="w-full max-w-[590px] mx-auto">
                <ChillDuckCoverArtwork />
              </div>
            </div>

            {/* Back Face: Inside Left Moodboard Page */}
            <div className="absolute inset-0 backface-hidden [transform:rotateY(180deg)] rounded-l-[12px] bg-[#3C462E] p-5 pr-6 shadow-[0_26px_64px_rgba(40,46,30,0.36)] overflow-hidden">
              <Image
                src="/assets/ente/decorative_arch_stripes.png"
                alt=""
                width={72}
                height={438}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 bottom-0 h-[72%] w-auto opacity-30 mix-blend-soft-light"
              />
              <Image
                src="/assets/ente/decorative_yellow_stars.png"
                alt=""
                width={85}
                height={192}
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-12 w-20 h-auto z-0"
              />
              <PageTwoLeft />
            </div>
          </div>
        </div>

        {/* Mobile Fallback 3D Cover Flip */}
        <div
          className={`lg:hidden ${
            isOpening ? "animate-mobile-flip-next" : "animate-mobile-flip-prev"
          }`}
        >
          {isOpening ? (
            <SpreadSpiralNotebook
              leftPage={<PageTwoLeft />}
              rightPage={<PageTwoRight />}
            />
          ) : (
            <PageOneCover />
          )}
        </div>
      </div>
    );
  }

  // 2B. BACK COVER CLOSE / OPEN 3D FLIP (Page 41 <-> Page 42)
  if (
    transition.kind === "close-back-cover" ||
    transition.kind === "open-back-cover"
  ) {
    const isClosing = transition.kind === "close-back-cover";

    return (
      <div className="book-stage w-full overflow-visible">
        {/* Desktop 3D Back Cover Closing / Opening */}
        <div
          className={`hidden lg:block relative w-full max-w-[1166px] mx-auto preserve-3d ${
            isClosing ? "animate-book-back-slide-out" : "animate-book-back-slide-in"
          }`}
        >
          {/* Base Left Half of Page 41 (Things I Didn't Expect) */}
          <div
            className={`relative w-full grid grid-cols-2 lg:h-[780px] ${
              isClosing ? "animate-hide-close-base" : "animate-reveal-open-base"
            }`}
          >
            <div className="relative rounded-l-[12px] bg-[#A74423] shadow-[0_26px_64px_rgba(40,26,15,0.34)] overflow-hidden">
              <SpreadLeftPage page={41} />
            </div>
            <div aria-hidden="true" />
          </div>

          {/* Center Spiral Binding */}
          <div
            className={
              isClosing ? "animate-hide-close-base" : "animate-reveal-open-base"
            }
          >
            {renderDesktopSpiralRings()}
          </div>

          {/* Dynamic Spine Shadow Pulse */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-24 bg-gradient-to-r from-black/0 via-black/45 to-black/0 z-30 animate-flip-shadow"
          />

          {/* Hinged 3D Back Cover Leaf (Front = Page 41 Right, Back = Closed Back Cover) */}
          <div
            className={`absolute top-0 bottom-0 left-1/2 w-1/2 z-30 preserve-3d ${
              isClosing
                ? "animate-book-back-cover-close"
                : "animate-book-back-cover-open"
            }`}
          >
            {/* Front Face: Page 41 Right (A Letter Your Future Self) */}
            <div className="absolute inset-0 backface-hidden rounded-r-[12px] bg-[#A74423] shadow-[0_26px_64px_rgba(40,26,15,0.34)] overflow-hidden">
              <SpreadRightPage page={41} />
            </div>

            {/* Back Face: Closed Spiral Back Cover */}
            <div className="absolute inset-0 backface-hidden [transform:rotateY(180deg)] flex items-center justify-center rounded-l-[22px]">
              <div className="w-full max-w-[590px] mx-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/assets/year-lived/page_artwork/back-cover-closing.png"
                  alt="Ente 2027 Back Cover"
                  className="w-full h-auto select-none pointer-events-none drop-shadow-[0_24px_48px_rgba(40,26,15,0.28)]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Fallback 3D Back Cover Flip */}
        <div
          className={`lg:hidden ${
            isClosing ? "animate-mobile-flip-next" : "animate-mobile-flip-prev"
          }`}
        >
          {isClosing ? (
            <PageFortyTwoClosingCover />
          ) : (
            <SpreadSpiralNotebook
              variant="edge-to-edge"
              leftSurfaceClassName={getSpreadLeafSurface(41, "left")}
              rightSurfaceClassName={getSpreadLeafSurface(41, "right")}
              leftPage={<SpreadLeftPage page={41} />}
              rightPage={<SpreadRightPage page={41} />}
            />
          )}
        </div>
      </div>
    );
  }

  // 3. OPEN BOOK PAGE-TO-PAGE 3D LEAF TURN (Pages 2 <-> 30)
  const isNext = transition.kind === "flip-next";
  const baseLeftPage = isNext ? transition.fromPage : transition.toPage;
  const baseRightPage = isNext ? transition.toPage : transition.fromPage;

  const isEdgeToEdge = isEdgeToEdgePage;
  const getLeafSurface = getSpreadLeafSurface;

  return (
    <div className="book-stage w-full">
      {/* Desktop 2-page spread with live turning leaf */}
      <div className="hidden lg:block relative w-full max-w-[1166px] mx-auto preserve-3d">
        <SpreadSpiralNotebook
          variant={isEdgeToEdge(transition.toPage) ? "edge-to-edge" : "olive-frame"}
          leftSurfaceClassName={
            isEdgeToEdge(baseLeftPage) || isEdgeToEdge(baseRightPage)
              ? getLeafSurface(baseLeftPage, "left")
              : ""
          }
          rightSurfaceClassName={
            isEdgeToEdge(baseLeftPage) || isEdgeToEdge(baseRightPage)
              ? getLeafSurface(baseRightPage, "right")
              : ""
          }
          leftPage={<SpreadLeftPage page={baseLeftPage} />}
          rightPage={<SpreadRightPage page={baseRightPage} />}
        />

        {/* Center Shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-24 bg-gradient-to-r from-black/0 via-black/35 to-black/0 z-30 animate-flip-shadow"
        />

        {/* Turning Paper Leaf */}
        <div
          className={`pointer-events-none absolute top-0 bottom-0 w-1/2 z-30 preserve-3d ${
            isNext ? "left-1/2 animate-leaf-next" : "left-0 animate-leaf-prev"
          }`}
        >
          {/* Front Face */}
          <div
            className={`absolute inset-0 backface-hidden rounded-[10px] shadow-2xl overflow-hidden ${
              isNext
                ? getLeafSurface(transition.fromPage, "right")
                : getLeafSurface(transition.fromPage, "left")
            }`}
          >
            {isNext ? (
              <SpreadRightPage page={transition.fromPage} />
            ) : (
              <SpreadLeftPage page={transition.fromPage} />
            )}
          </div>

          {/* Back Face */}
          <div
            className={`absolute inset-0 backface-hidden [transform:rotateY(180deg)] rounded-[10px] shadow-2xl overflow-hidden ${
              isNext
                ? getLeafSurface(transition.toPage, "left")
                : getLeafSurface(transition.toPage, "right")
            }`}
          >
            {isNext ? (
              <SpreadLeftPage page={transition.toPage} />
            ) : (
              <SpreadRightPage page={transition.toPage} />
            )}
          </div>
        </div>
      </div>

      {/* Mobile single-column 3D page flip */}
      <div
        className={`lg:hidden ${
          isNext ? "animate-mobile-flip-next" : "animate-mobile-flip-prev"
        }`}
      >
        <SpreadSpiralNotebook
          variant={isEdgeToEdge(transition.toPage) ? "edge-to-edge" : "olive-frame"}
          leftPage={<SpreadLeftPage page={transition.toPage} />}
          rightPage={<SpreadRightPage page={transition.toPage} />}
        />
      </div>
    </div>
  );
}
