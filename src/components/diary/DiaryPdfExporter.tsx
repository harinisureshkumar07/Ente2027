"use client";

import React, { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useDiary } from "@/src/lib/diary-store";
import { type ModuleId, getPageMeta } from "@/src/lib/diary-modules";
import {
  type OverflowTextEntry,
  type PdfExportMode,
  appendImagePageToPdf,
  captureNodeAsJpeg,
  createPdfDocument,
  getPdfExportPlan,
  prepareImagesAndFontsForExport,
  resolveFontEmbedCssSafe,
  sanitizeExportDom,
} from "@/src/lib/pdf-export";
import { ChillDuckCoverArtwork } from "@/src/components/ui/Artwork";
import { SpreadSpiralNotebook } from "@/src/components/ui/SpiralNotebook";
import {
  getSpreadLeafSurface,
  isEdgeToEdgePage,
} from "@/src/components/diary/BookFlipStage";
import { SpreadLeftPage, SpreadRightPage } from "@/src/components/diary/DiaryPages";

export interface PdfExportRequest {
  mode: PdfExportMode;
  moduleId?: ModuleId;
  id: number;
}

export interface PdfExportProgress {
  current: number;
  total: number;
  label: string;
}

interface DiaryPdfExporterProps {
  request: PdfExportRequest | null;
  onProgress: (progress: PdfExportProgress) => void;
  onComplete: () => void;
  onError: (message: string) => void;
}

const SPREAD_WIDTH = 1166;
const SPREAD_HEIGHT = 780;
const COVER_WIDTH = 590;
const COVER_HEIGHT = 780;
const CONTINUATION_HEIGHT = 719;

function waitForNextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

export function DiaryPdfExporter({
  request,
  onProgress,
  onComplete,
  onError,
}: DiaryPdfExporterProps) {
  const { flushPendingSaves } = useDiary();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const continuationRef = useRef<HTMLDivElement | null>(null);
  const [activePage, setActivePage] = useState<number | null>(null);
  const [continuationData, setContinuationData] = useState<{
    pageLabel: string;
    entries: OverflowTextEntry[];
  } | null>(null);

  useEffect(() => {
    if (!request) return;
    let cancelled = false;

    const runExport = async () => {
      const plan = getPdfExportPlan(request.mode, request.moduleId);
      const total = plan.pages.length;

      try {
        onProgress({
          current: 0,
          total,
          label: plan.preparingLabel,
        });

        await Promise.race([
          flushPendingSaves(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 4000)),
        ]);
        if (cancelled) return;

        const firstPage = plan.pages[0] ?? 2;
        const firstIsCover = firstPage === 1 || firstPage === 42;
        const pdf = createPdfDocument(
          firstIsCover ? COVER_WIDTH : SPREAD_WIDTH,
          firstIsCover ? COVER_HEIGHT : SPREAD_HEIGHT
        );

        let isFirstPdfPage = true;
        let cachedFontCss: string | null = null;

        for (let i = 0; i < plan.pages.length; i++) {
          if (cancelled) return;
          const pageNum = plan.pages[i];
          const isCover = pageNum === 1 || pageNum === 42;
          const width = isCover ? COVER_WIDTH : SPREAD_WIDTH;
          const height = isCover ? COVER_HEIGHT : SPREAD_HEIGHT;

          onProgress({
            current: i + 1,
            total,
            label: `Generating page ${i + 1} of ${total}...`,
          });

          flushSync(() => {
            setContinuationData(null);
            setActivePage(pageNum);
          });

          await waitForNextFrames();
          if (cancelled) return;

          const node = containerRef.current;
          if (!node) {
            throw new Error("Export rendering container was not available.");
          }

          await prepareImagesAndFontsForExport(node);
          if (cancelled) return;

          if (cachedFontCss === null) {
            cachedFontCss = await resolveFontEmbedCssSafe(node);
            if (cancelled) return;
          }

          const overflowEntries = sanitizeExportDom(node);
          const dataUrl = await captureNodeAsJpeg(
            node,
            width,
            height,
            cachedFontCss
          );
          if (cancelled) return;

          appendImagePageToPdf(pdf, dataUrl, width, height, isFirstPdfPage);
          isFirstPdfPage = false;

          // If any textarea had overflow text, append a cleanly formatted continuation page
          if (overflowEntries.length > 0) {
            const meta = getPageMeta(pageNum);
            flushSync(() => {
              setContinuationData({
                pageLabel: meta.label,
                entries: overflowEntries,
              });
            });
            await waitForNextFrames();
            if (cancelled) return;

            const contNode = continuationRef.current;
            if (contNode) {
              await prepareImagesAndFontsForExport(contNode);
              const contUrl = await captureNodeAsJpeg(
                contNode,
                SPREAD_WIDTH,
                CONTINUATION_HEIGHT,
                cachedFontCss ?? ""
              );
              appendImagePageToPdf(
                pdf,
                contUrl,
                SPREAD_WIDTH,
                CONTINUATION_HEIGHT,
                false
              );
            }
          }
        }

        if (cancelled) return;
        pdf.save(plan.filename);
        flushSync(() => {
          setActivePage(null);
          setContinuationData(null);
        });
        onComplete();
      } catch (err) {
        if (cancelled) return;
        flushSync(() => {
          setActivePage(null);
          setContinuationData(null);
        });
        onError(
          err instanceof Error
            ? err.message
            : "Failed to generate PDF. Please try again."
        );
      }
    };

    void runExport();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.id]);

  if (!request || activePage === null) return null;

  const isCover = activePage === 1 || activePage === 42;
  const edgeToEdge = isEdgeToEdgePage(activePage);

  return (
    <div
      aria-hidden="true"
      className="fixed left-0 top-0 opacity-0 pointer-events-none select-none overflow-hidden"
      style={{ zIndex: -50 }}
    >
      {/* Active Book Cover or 2-Page Spread Render Target */}
      <div
        key={`export-page-${request.id}-${activePage}`}
        ref={containerRef}
        style={{
          width: isCover ? `${COVER_WIDTH}px` : `${SPREAD_WIDTH}px`,
          height: isCover ? `${COVER_HEIGHT}px` : `${SPREAD_HEIGHT}px`,
        }}
        className="bg-[#FDF5E2]"
      >
        {activePage === 1 ? (
          <div className="w-full h-full flex items-center justify-center bg-[#FDF5E2]">
            <div className="w-[590px]">
              <ChillDuckCoverArtwork />
            </div>
          </div>
        ) : activePage === 42 ? (
          <div className="w-full h-full flex items-center justify-center bg-[#FDF5E2]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/year-lived/page_artwork/back-cover-closing.png"
              alt="Ente 2027 Back Cover"
              className="w-[590px] h-auto object-contain"
            />
          </div>
        ) : (
          <div className="w-[1166px] h-[780px] overflow-hidden">
            <SpreadSpiralNotebook
              variant={edgeToEdge ? "edge-to-edge" : "olive-frame"}
              leftSurfaceClassName={
                edgeToEdge ? getSpreadLeafSurface(activePage, "left") : ""
              }
              rightSurfaceClassName={
                edgeToEdge ? getSpreadLeafSurface(activePage, "right") : ""
              }
              leftPage={<SpreadLeftPage page={activePage} />}
              rightPage={<SpreadRightPage page={activePage} />}
            />
          </div>
        )}
      </div>

      {/* Optional Continuation Page for Overflow Text */}
      {continuationData && (
        <div
          key={`export-cont-${request.id}-${activePage}`}
          ref={continuationRef}
          style={{
            width: `${SPREAD_WIDTH}px`,
            height: `${CONTINUATION_HEIGHT}px`,
          }}
          className="bg-[#FFF5E3] p-10 flex flex-col border-[12px] border-[#3C462E]"
        >
          <div className="border-b-2 border-[#682412]/20 pb-3 mb-5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B95023]">
                ENTE &rsquo;27 · CONTINUED NOTE
              </p>
              <h2 className="font-aladin text-[28px] text-[#682412]">
                {continuationData.pageLabel}
              </h2>
            </div>
            <span className="text-[12px] font-semibold text-[#3B462E]">
              Full Entry Archive
            </span>
          </div>

          <div className="flex-1 flex flex-col gap-5 overflow-hidden">
            {continuationData.entries.map((entry, idx) => (
              <div
                key={`${entry.label}-${idx}`}
                className="rounded-[18px] bg-white/80 border border-[#CBBBA0] p-5"
              >
                <p className="text-[12px] font-bold uppercase tracking-wider text-[#682412] mb-2">
                  {entry.label}
                </p>
                <p className="text-[14px] leading-6 text-[#25231F] whitespace-pre-wrap break-words">
                  {entry.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
