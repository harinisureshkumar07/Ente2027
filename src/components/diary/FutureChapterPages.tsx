"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { useDiary } from "@/src/lib/diary-store";
import { resizeImageFileToDataUrl } from "@/src/lib/image-resize";
import type { ChapterSectionKey } from "@/src/types/database";
import { MyMusicWorldPage } from "./MyMusicWorldPage";

function useChapterHelpers(
  sectionKey: ChapterSectionKey,
  pageNumber: number
) {
  const {
    authStatus,
    pages,
    updateChapterField,
    uploadChapterPhoto,
    clearChapterPhoto,
    requestGuestAuth,
  } = useDiary();
  const isAuthenticated = authStatus === "authenticated";
  const sectionData = pages.chapterData[sectionKey] ?? {};

  const getText = (key: string): string => {
    const val = sectionData[key];
    return typeof val === "string" ? val : "";
  };

  const getArray = (key: string, len: number): string[] => {
    const val = sectionData[key];
    if (Array.isArray(val)) {
      const targetLen = len > 0 ? len : val.length;
      return Array.from({ length: targetLen }, (_, i) =>
        typeof val[i] === "string" ? val[i] : ""
      );
    }
    return Array(len).fill("");
  };

  const setText = (key: string, value: string) => {
    if (!isAuthenticated) {
      requestGuestAuth(pageNumber);
      return;
    }
    updateChapterField(sectionKey, key, value);
  };

  const setArray = (key: string, next: string[]) => {
    if (!isAuthenticated) {
      requestGuestAuth(pageNumber);
      return;
    }
    updateChapterField(sectionKey, key, next);
  };

  const setArrayItem = (
    key: string,
    len: number,
    index: number,
    value: string
  ) => {
    if (!isAuthenticated) {
      requestGuestAuth(pageNumber);
      return;
    }
    const next = getArray(key, len);
    next[index] = value;
    updateChapterField(sectionKey, key, next);
  };

  const getPhotoUrl = (slotKey: string): string | null => {
    const fromStore = pages.chapterPhotos[`${sectionKey}:${slotKey}`]?.url;
    if (fromStore) return fromStore;
    const localFallback = sectionData[`photo_${slotKey}`];
    return typeof localFallback === "string" && localFallback
      ? localFallback
      : null;
  };

  const uploadPhoto = async (slotKey: string, file: File) => {
    if (!isAuthenticated) {
      requestGuestAuth(pageNumber);
      return;
    }
    const res = await uploadChapterPhoto(sectionKey, slotKey, file);
    if (!res.ok) {
      try {
        const dataUrl = await resizeImageFileToDataUrl(file);
        updateChapterField(sectionKey, `photo_${slotKey}`, dataUrl);
      } catch {
        // ignore
      }
    }
  };

  const removePhoto = (slotKey: string) => {
    if (!isAuthenticated) {
      requestGuestAuth(pageNumber);
      return;
    }
    void clearChapterPhoto(sectionKey, slotKey);
    if (sectionData[`photo_${slotKey}`]) {
      updateChapterField(sectionKey, `photo_${slotKey}`, "");
    }
  };

  return {
    isAuthenticated,
    requestAuth: () => {
      if (!isAuthenticated) {
        requestGuestAuth(pageNumber);
      }
    },
    getText,
    getArray,
    setText,
    setArray,
    setArrayItem,
    getPhotoUrl,
    uploadPhoto,
    removePhoto,
  };
}

function ChapterPhotoButton({
  url,
  label,
  onUpload,
  onRemove,
  className = "",
  darkBg = true,
  transparentEmpty = false,
  imgFitMode = "center",
  onCycleFit,
}: {
  url: string | null;
  label: string;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  className?: string;
  darkBg?: boolean;
  transparentEmpty?: boolean;
  imgFitMode?: "center" | "top" | "bottom" | "contain";
  onCycleFit?: () => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  const imgClass =
    imgFitMode === "contain"
      ? "w-full h-full object-contain"
      : imgFitMode === "top"
        ? "w-full h-full object-cover object-top"
        : imgFitMode === "bottom"
          ? "w-full h-full object-cover object-bottom"
          : "w-full h-full object-cover object-center";

  const fitLabel =
    imgFitMode === "contain"
      ? "Fit"
      : imgFitMode === "top"
        ? "Top"
        : imgFitMode === "bottom"
          ? "Bottom"
          : "Center";

  return (
    <div className={`group relative overflow-hidden ${className}`}>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void onUpload(f);
        }}
      />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        aria-label={label}
        className={`relative w-full h-full flex items-center justify-center cursor-pointer overflow-hidden ${
          transparentEmpty && !url
            ? "bg-transparent"
            : darkBg
              ? "bg-[#1A1A1A]"
              : "bg-[#F3EAE0]"
        }`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={label}
            className={`absolute inset-0 ${imgClass}`}
          />
        ) : transparentEmpty ? null : (
          <Image
            src="/assets/ente/photo_upload_folder_icon.png"
            alt="Upload"
            width={40}
            height={38}
            className="w-7 h-auto opacity-85 group-hover:scale-110 transition-transform"
          />
        )}
      </button>
      {url && onCycleFit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCycleFit();
          }}
          title="Adjust photo framing (Center / Top / Bottom / Fit)"
          aria-label={`Adjust ${label} framing`}
          className="no-print absolute bottom-1 left-1 z-20 rounded-full bg-black/70 text-white text-[9.5px] font-medium px-2 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          {fitLabel}
        </button>
      )}
      {url && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={`Remove ${label}`}
          className="no-print absolute top-1 right-1 z-20 w-5 h-5 rounded-full bg-black/70 text-white text-[12px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          ×
        </button>
      )}
    </div>
  );
}

function FeatherPaperPanel({
  prompt,
  value,
  onChange,
  onFocus,
  paperBgClass = "bg-[#FFF5E3]",
  borderClass = "border-[#6F7440]",
  className = "",
}: {
  prompt: string;
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  paperBgClass?: string;
  borderClass?: string;
  className?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  return (
    <div
      onClick={() => textareaRef.current?.focus()}
      className={`relative flex-1 rounded-[22px] ${paperBgClass} border-2 ${borderClass} p-5 sm:p-6 shadow-[0_6px_18px_rgba(0,0,0,0.18)] flex items-start gap-2.5 cursor-text overflow-hidden ${className}`}
    >
      <Image
        src="/assets/ente/writing_area_leaf_icon.png"
        alt=""
        width={24}
        height={30}
        aria-hidden="true"
        className="w-5 h-auto shrink-0 mt-0.5 select-none pointer-events-none"
      />
      <textarea
        ref={textareaRef}
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={prompt}
        aria-label={prompt}
        className="w-full h-full bg-transparent text-[14.5px] leading-6 text-[#25231F] placeholder:text-[#6B665C] placeholder:underline placeholder:underline-offset-4 focus:outline-none resize-none"
      />
    </div>
  );
}

function StarPhotoPillRow({
  textValue,
  photoUrl,
  placeholder,
  onTextChange,
  onUpload,
  onRemove,
  onFocus,
}: {
  textValue: string;
  photoUrl: string | null;
  placeholder: string;
  onTextChange: (val: string) => void;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  onFocus?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="relative rounded-[22px] bg-[#FAF3E6] border-2 border-[#231F20] px-4 py-2.5 shadow-[4px_4px_0_#1D1A18] flex items-center justify-between gap-2 min-h-[78px]">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void onUpload(f);
        }}
      />
      <textarea
        rows={2}
        value={textValue}
        onFocus={onFocus}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 bg-transparent text-[12.5px] leading-snug text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
      />
      <div className="shrink-0 flex items-center gap-1.5">
        {photoUrl ? (
          <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#231F20] group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl} alt="Moment" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={onRemove}
              className="absolute inset-0 bg-black/55 text-white text-xs font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer"
            >
              ×
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="text-[11px] font-bold text-[#682412] hover:underline cursor-pointer"
          >
            + Upload photo
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 1. MY UNFILTERED MIND (Pages 29 - 32)
 * ========================================================================== */

export function FutureChapterLeftPage({ page }: { page: number }) {
  // MY UNFILTERED MIND (29..32)
  const um = useChapterHelpers("unfiltered_mind", page);
  // MY LITTLE UNIVERSE (33..37)
  const lu = useChapterHelpers("little_universe", page);
  // THE YEAR I LIVED (38..42)
  const yl = useChapterHelpers("year_lived", page);

  if (page === 29) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#3D482F] p-8 flex flex-col items-center justify-center overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/my-unfiltered-things-title-wordmark.png"
          alt="My Unfiltered Things"
          className="relative z-10 w-[76%] max-w-[380px] h-auto object-contain -mt-12 select-none"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/decorations/cream-organic-petal-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[68%] h-auto object-contain"
        />
      </div>
    );
  }

  if (page === 30) {
    const words = um.getArray("always_on_repeat_jz", 6);
    const pillCoords = [
      { left: 53, top: 118 },
      { left: 284, top: 118 },
      { left: 85, top: 176 },
      { left: 320, top: 176 },
      { left: 53, top: 234 },
      { left: 288, top: 234 },
    ];

    return (
      <div className="relative h-full min-h-[780px] bg-[#253560] overflow-hidden">
        {/* Bottom-left curved blue lines */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/always-on-repeat/decoration_2.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-36 h-auto object-contain opacity-65"
        />
        {/* Bottom-right curved blue lines */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/always-on-repeat/decoration_2.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-40 h-auto object-contain opacity-65 -scale-x-100"
        />
        {/* Top-right golden sparkles */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/always-on-repeat/decoration_1.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-0 w-28 h-auto object-contain"
        />

        {/* Original heading artwork */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/always-on-repeat/heading.png"
          alt="Always on ரிப்பீட்டு !!"
          style={{ left: "54px", top: "32px" }}
          className="pointer-events-none select-none absolute h-[34px] w-auto object-contain z-10"
        />

        {/* Subtitle: words here.. */}
        <p
          style={{ left: "54px", top: "78px" }}
          className="absolute z-10 text-[18px] italic font-semibold text-[#E8AD35]"
        >
          words here..
        </p>

        {/* Six staggered repeated-word input pills (216 x 41) */}
        {pillCoords.map((pos, i) => (
          <div
            key={`rw-${i}`}
            style={{
              left: `${pos.left}px`,
              top: `${pos.top}px`,
              width: "216px",
              height: "41px",
            }}
            className="absolute z-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/unfiltered-mind/always-on-repeat/input_pill.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />
            {/* Mask baked-in sample text and render live editable input */}
            <div className="absolute inset-y-[5px] left-[22px] right-[28px] bg-white flex items-center">
              <input
                type="text"
                value={words[i]}
                onFocus={um.requestAuth}
                onChange={(e) =>
                  um.setArrayItem("always_on_repeat_jz", 6, i, e.target.value)
                }
                placeholder={
                  i === 0 ? "Enadhu idhu - ahaaan" : "Innum repeat aagudha?"
                }
                aria-label={`Word on repeat ${i + 1}`}
                className="w-full bg-transparent text-[12px] font-medium text-[#25231F] underline underline-offset-2 placeholder:text-[#9E9E9E] placeholder:underline focus:outline-none"
              />
            </div>
          </div>
        ))}

        {/* Section 2 Heading */}
        <p
          style={{ left: "50px", top: "312px" }}
          className="absolute z-10 text-[18px] italic font-semibold text-[#E8AD35]"
        >
          A Space for Your Mind&apos;s Repeats
        </p>

        {/* Large cream writing panel (466 x 361 scaled cleanly to 466 x 396) */}
        <div
          style={{
            left: "50px",
            top: "346px",
            width: "466px",
            height: "396px",
          }}
          className="absolute z-10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/unfiltered-mind/always-on-repeat/writing_panel.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none w-full h-full object-fill"
          />
          <textarea
            value={um.getText("always_on_repeat_writing")}
            onFocus={um.requestAuth}
            onChange={(e) =>
              um.setText("always_on_repeat_writing", e.target.value)
            }
            placeholder="Drop it here.."
            aria-label="A Space for Your Mind's Repeats"
            className="absolute inset-x-7 top-6 bottom-7 bg-transparent text-[13.5px] leading-6 text-[#25231F] placeholder:text-[#9E9E9E] placeholder:underline focus:outline-none resize-none overflow-y-auto"
          />
        </div>
      </div>
    );
  }

  if (page === 31) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#4B4C1E] p-6 sm:p-7 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[30px] text-[#FFF5E3] mb-3">
          What If Apdi Aagiduchuna?
        </h3>
        <FeatherPaperPanel
          prompt="Drop your worst fears here..."
          value={um.getText("what_if_content")}
          onFocus={um.requestAuth}
          onChange={(v) => um.setText("what_if_content", v)}
          borderClass="border-[#8C94A0]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/decorations/olive-leaf-corner-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-36 h-auto object-contain opacity-60"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/olaratha-da-comedy-sticker.png"
          alt="Olaratha da"
          className="pointer-events-none select-none absolute bottom-0 right-1 w-40 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 32) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#64243A] p-6 sm:p-7 flex flex-col overflow-hidden">
        <div className="flex items-start gap-3 mb-2 relative z-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/unfiltered-mind/stickers/delulu-is-the-solulu-sticker.png"
            alt="Delulu is the solulu"
            className="w-28 h-auto object-contain shrink-0 -ml-2 -mt-2"
          />
          <div>
            <h3 className="font-aladin text-[28px] text-[#FFF5E3] tracking-wide">
              MY DELULU DIARY
            </h3>
            <p className="text-[11.5px] text-[#FFF5E3]/85 leading-4 mt-1">
              Imagine randomly getting a call saying I&apos;ve won a fully paid
              trip to Paris. I&apos;m packing my bags, wearing my dream outfit
              and living my Pinterest life. Reality: still in bed.
            </p>
          </div>
        </div>
        <FeatherPaperPanel
          prompt="Drop here..."
          value={um.getText("delulu_page_1_content")}
          onFocus={um.requestAuth}
          onChange={(v) => um.setText("delulu_page_1_content", v)}
          paperBgClass="bg-[#F8EEDB]"
          borderClass="border-[#9B4961]"
        />
      </div>
    );
  }

  if (page === 33) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#142D58] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/page_artwork/my-little-universe-section-cover.png"
          alt="My Little Universe"
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      </div>
    );
  }

  if (page === 34) {
    const captions = lu.getArray("screen_ulagam_texts", 6);
    return (
      <div className="relative h-full min-h-[780px] bg-[#3D482F] p-5 sm:p-6 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/gold-sparkle-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-2 right-2 w-16 h-auto object-contain opacity-80"
        />
        <div className="flex items-baseline justify-between mb-3 relative z-10">
          <h3 className="font-aladin text-[26px] text-[#FFF5E3]">
            En Screen உலகம்!!
          </h3>
          <span className="text-[11px] italic text-[#E8AD35]">
            Favourite movies, series, anime
          </span>
        </div>
        <div className="grid grid-cols-2 grid-rows-3 gap-x-4 gap-y-3.5 relative z-10 pr-2">
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const fits = lu.getArray("screen_ulagam_fits", 6);
            const rawFit = fits[idx] ?? "center";
            const currentFit: "center" | "top" | "bottom" | "contain" =
              rawFit === "top" || rawFit === "bottom" || rawFit === "contain"
                ? rawFit
                : "center";
            const cycleFit = () => {
              const order: Array<"center" | "top" | "bottom" | "contain"> = [
                "center",
                "top",
                "bottom",
                "contain",
              ];
              const nextFit =
                order[(order.indexOf(currentFit) + 1) % order.length];
              lu.setArrayItem("screen_ulagam_fits", 6, idx, nextFit);
            };

            return (
              <div
                key={`scr-${idx}`}
                className={`relative h-[196px] bg-white p-2 rounded-[3px] shadow-md flex flex-col justify-between ${
                  idx % 2 === 0 ? "-rotate-2" : "rotate-2"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-10 w-3 h-3 rounded-full bg-gradient-to-br from-[#F24B3B] to-[#8F150C] border border-[#4D0B06]"
                />
                <ChapterPhotoButton
                  url={lu.getPhotoUrl(`screen_ulagam_photo_0${idx + 1}`)}
                  label={`Screen Ulagam photo ${idx + 1}`}
                  onUpload={(f) =>
                    lu.uploadPhoto(`screen_ulagam_photo_0${idx + 1}`, f)
                  }
                  onRemove={() =>
                    lu.removePhoto(`screen_ulagam_photo_0${idx + 1}`)
                  }
                  imgFitMode={currentFit}
                  onCycleFit={cycleFit}
                  className="w-full h-[146px] shrink-0"
                />
                <input
                  type="text"
                  value={captions[idx]}
                  onFocus={lu.requestAuth}
                  onChange={(e) =>
                    lu.setArrayItem("screen_ulagam_texts", 6, idx, e.target.value)
                  }
                  placeholder="Fill me in..."
                  aria-label={`Screen Ulagam caption ${idx + 1}`}
                  className="mt-1 text-center text-[11px] font-semibold text-[#682412] placeholder:text-[#7A7A7A] placeholder:underline bg-transparent focus:outline-none"
                />
              </div>
            );
          })}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/stickers/anime-laughing-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-28 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 35) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#8B3D25] p-6 sm:p-7 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FFF5E3]">
          If You Know Me, You Know
        </h3>
        <p className="text-[11.5px] italic text-[#E8AD35] mb-3">
          Your signature favourites and habits
        </p>
        <FeatherPaperPanel
          prompt="Your space to write"
          value={lu.getText("know_me_text_01")}
          onFocus={lu.requestAuth}
          onChange={(v) => lu.setText("know_me_text_01", v)}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/tom-and-jerry-cartoon-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-1 left-2 w-28 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 36) {
    const labels = lu.getArray("gaming_texts", 5);
    const frameCoords = [
      { left: 40, top: 162 },
      { left: 380, top: 162 },
      { left: 220, top: 272 },
      { left: 45, top: 460 },
      { left: 390, top: 460 },
    ];

    return (
      <div
        className="relative h-full min-h-[780px] overflow-hidden"
        style={{
          backgroundImage: 'url("/assets/little-universe/gaming/gaming-bg.png")',
          backgroundSize: "200% 100%",
          backgroundPosition: "left center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="relative z-10 px-9 pt-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/stickers/gaming-moments-title-sticker.png"
            alt="GAMING MOMENTS"
            className="w-[340px] max-w-full h-auto object-contain mb-1.5"
          />
          <p className="text-[12.5px] italic text-[#F4D078]">
            Every level-up, win, and little gaming memory deserves a place here.
          </p>
        </div>

        {frameCoords.map((pos, idx) => (
          <div
            key={`gm-${idx}`}
            style={{
              left: `${pos.left}px`,
              top: `${pos.top}px`,
              width: "145px",
              height: "215px",
            }}
            className="absolute z-10 select-none"
          >
            {/* Exact supplied gaming-frame.png (145 x 215) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/little-universe/gaming/gaming-frame.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />

            {/* Clipped octagonal photo upload slot inside upper cream window */}
            <div
              className="absolute top-[8.4%] left-[12.4%] right-[12.4%] bottom-[24.2%] z-10 overflow-hidden"
              style={{
                clipPath:
                  "polygon(11% 0%, 89% 0%, 100% 9%, 100% 100%, 0% 100%, 0% 9%)",
              }}
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`gaming_photo_0${idx + 1}`)}
                label={`Gaming photo ${idx + 1}`}
                onUpload={(f) => lu.uploadPhoto(`gaming_photo_0${idx + 1}`, f)}
                onRemove={() => lu.removePhoto(`gaming_photo_0${idx + 1}`)}
                transparentEmpty
                darkBg={false}
                className="w-full h-full"
              />
            </div>

            {/* Editable label input inside the black bottom tray */}
            <input
              type="text"
              value={labels[idx]}
              onFocus={lu.requestAuth}
              onChange={(e) =>
                lu.setArrayItem("gaming_texts", 5, idx, e.target.value)
              }
              placeholder=""
              aria-label={`Gaming label ${idx + 1}`}
              className={`absolute bottom-[8.4%] left-[14%] right-[14%] h-[11.5%] z-20 px-3 text-left text-[11px] font-medium text-white rounded focus:outline-none ${
                labels[idx]
                  ? "bg-[#06080D]"
                  : "bg-transparent focus:bg-[#06080D]"
              }`}
            />
          </div>
        ))}
      </div>
    );
  }

  if (page === 37) {
    const storyFrames = [
      { left: 28, top: 238, rot: 2, z: 10 },
      { left: 162, top: 184, rot: -20, z: 20 },
      { left: 298, top: 224, rot: 4, z: 10 },
      { left: 410, top: 324, rot: -13, z: 20 },
      { left: 26, top: 446, rot: -18, z: 10 },
      { left: 148, top: 374, rot: -12, z: 10 },
      { left: 256, top: 404, rot: 3, z: 20 },
      { left: 368, top: 492, rot: 4, z: 10 },
    ] as const;

    return (
      <div className="relative h-full min-h-[780px] bg-[#965529] overflow-hidden">
        {/* Left-edge decorative botanical illustration (216 x 636) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/instagram-stories/decoration_1.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-[216px] h-[636px] object-contain"
        />

        {/* Original heading artwork (267 x 34) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/instagram-stories/heading.png"
          alt="Fvrt Instagram Stories"
          style={{ left: "72px", top: "32px", width: "267px", height: "34px" }}
          className="pointer-events-none select-none absolute object-contain z-10"
        />

        {/* MAIN CHARACTER ENERGY sticker (206 x 273 scaled cleanly) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/instagram-stories/sticker.png"
          alt="Main Character Energy"
          style={{ right: "14px", top: "18px", width: "178px" }}
          className="pointer-events-none select-none absolute h-auto object-contain z-10"
        />

        {/* Eight irregular overlapping Instagram story frames (171 x 209 PNG) */}
        {storyFrames.map((spec, idx) => (
          <div
            key={`ig-${idx}`}
            style={{
              left: `${spec.left}px`,
              top: `${spec.top}px`,
              width: "171px",
              height: "209px",
              transform: `rotate(${spec.rot}deg)`,
              zIndex: spec.z,
            }}
            className="absolute select-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/little-universe/instagram-stories/story_frame.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />
            {/* Clickable inner grey photo area aligned to story_frame.png's +12deg tilt */}
            <div
              style={{
                top: "10.5%",
                left: "16.5%",
                width: "68.5%",
                height: "64.5%",
                transform: "rotate(12deg)",
              }}
              className="absolute overflow-hidden"
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`instagram_story_photo_0${idx + 1}`)}
                label={`Instagram story ${idx + 1}`}
                onUpload={(f) =>
                  lu.uploadPhoto(`instagram_story_photo_0${idx + 1}`, f)
                }
                onRemove={() =>
                  lu.removePhoto(`instagram_story_photo_0${idx + 1}`)
                }
                transparentEmpty
                darkBg={false}
                className="w-full h-full"
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (page === 38) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#7892B5] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/page_artwork/the-year-i-lived-section-title.png"
          alt="The Year I Lived"
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      </div>
    );
  }

  if (page === 39) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#642711] p-6 sm:p-7 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] mb-3 relative z-10">
          அட - Idhuvum kathukiten !!
        </h3>
        <FeatherPaperPanel
          prompt="Enna kathukitta..."
          value={yl.getText("idhuvum_kathukiten_content")}
          onFocus={yl.requestAuth}
          onChange={(v) => yl.setText("idhuvum_kathukiten_content", v)}
          borderClass="border-[#9B6B56]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/naangu-dhaan-villain-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-28 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 40) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#3D482F] p-5 sm:p-6 flex flex-col justify-between overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/decorations/gold-sparkle-pair-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-3 right-0 w-20 h-auto object-contain opacity-80"
        />
        <div className="relative z-10">
          <h3 className="font-aladin text-[26px] text-[#FFF5E3] mb-3">
            People who made my year
          </h3>
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[0, 1, 2].map((idx) => (
              <div
                key={`ppl-${idx}`}
                className={`bg-white p-2 pb-5 rounded-[2px] shadow-md ${
                  idx === 0 ? "-rotate-3" : idx === 2 ? "rotate-2" : ""
                }`}
              >
                <ChapterPhotoButton
                  url={yl.getPhotoUrl(`people_photo_0${idx + 1}`)}
                  label={`Special person ${idx + 1}`}
                  onUpload={(f) => yl.uploadPhoto(`people_photo_0${idx + 1}`, f)}
                  onRemove={() => yl.removePhoto(`people_photo_0${idx + 1}`)}
                  className="w-full aspect-[4/5]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col relative z-10">
          <p className="text-[20px] italic text-[#E8AD35] font-semibold mb-2">
            En-nenjil kudiyirukkum !!!
          </p>
          <FeatherPaperPanel
            prompt="Yaaru adhu?"
            value={yl.getText("people_who_made_my_year_content")}
            onFocus={yl.requestAuth}
            onChange={(v) => yl.setText("people_who_made_my_year_content", v)}
          />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/self-reflection-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-28 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 41) {
    const unexpected = yl.getArray("unexpected_things", 5);
    const bubbleCoords = [
      { left: 68, top: 102 },
      { left: 248, top: 214 },
      { left: 68, top: 356 },
      { left: 248, top: 468 },
      { left: 56, top: 610 },
    ] as const;

    return (
      <div className="relative h-full min-h-[780px] bg-[#B54B23] overflow-hidden">
        {/* Upper-right botanical decoration (79 x 180) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/things-i-didnt-expect/decoration_1.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-0 w-[79px] h-[180px] object-contain"
        />
        {/* Middle-left botanical decoration (92 x 261) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/things-i-didnt-expect/decoration_2.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute left-0 top-[185px] w-[92px] h-[261px] object-contain"
        />
        {/* Bottom-left botanical decoration (62 x 83) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/things-i-didnt-expect/decoration_3.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-[62px] h-[83px] object-contain"
        />
        {/* Bottom-right botanical decoration (182 x 281) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/things-i-didnt-expect/decoration_4.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[182px] h-[281px] object-contain"
        />

        {/* Original heading artwork (249 x 34) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/things-i-didnt-expect/heading.png"
          alt="Things I didn't expect"
          style={{ left: "52px", top: "28px", width: "249px", height: "34px" }}
          className="pointer-events-none select-none absolute object-contain z-10"
        />

        {/* Five alternating staggered speech bubbles (296 x 123) */}
        {bubbleCoords.map((pos, idx) => (
          <div
            key={`unexp-${idx}`}
            style={{
              left: `${pos.left}px`,
              top: `${pos.top}px`,
              width: "296px",
              height: "123px",
            }}
            className="absolute z-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/year-lived/things-i-didnt-expect/speech_bubble.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />
            <textarea
              value={unexpected[idx] ?? ""}
              onFocus={yl.requestAuth}
              onChange={(e) =>
                yl.setArrayItem("unexpected_things", 5, idx, e.target.value)
              }
              placeholder="Ennachu?"
              aria-label={`Unexpected thing ${idx + 1}`}
              className="absolute top-[14px] left-[16px] right-[20px] bottom-[38px] bg-transparent text-[12px] leading-[1.4] text-[#25231F] placeholder:text-[#9E9E9E] placeholder:underline focus:outline-none resize-none overflow-y-auto"
            />
          </div>
        ))}

        {/* Bottom-right character sticker (255 x 180) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/things-i-didnt-expect/sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[255px] h-[180px] object-contain z-20"
        />
      </div>
    );
  }

  return <PageFortyTwoClosingCover />;
}

export function PageFortyTwoClosingCover({
  onTurnBack,
}: {
  onTurnBack?: () => void;
}) {
  const { setCurrentPage } = useDiary();
  const handleTurnBack = () => {
    if (onTurnBack) {
      onTurnBack();
    } else {
      setCurrentPage(41);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-3">
      <div
        onClick={handleTurnBack}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleTurnBack();
          }
        }}
        title="Click or swipe to flip back to Page 41"
        className="group relative w-full max-w-[590px] cursor-pointer transition-all duration-300 [transform-style:preserve-3d] hover:[transform:perspective(1200px)_rotateY(9deg)_translateY(-6px)] active:scale-[0.99]"
      >
        {/* Subtle stacked white page edges peeking from left/bottom */}
        <div
          aria-hidden="true"
          className="absolute inset-y-[3px] right-[20px] left-0 -translate-x-[8px] translate-y-[4px] rounded-l-[20px] bg-[#EFE5D2] border border-[#D4C4A8] shadow-md"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-[2px] right-[20px] left-0 -translate-x-[4px] translate-y-[2px] rounded-l-[20px] bg-[#FDF5E2] border border-[#DFD0B5]"
        />

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/page_artwork/back-cover-closing.png"
          alt="Scratch your watches, wear your dresses, drive your car, live your life — Ente 2027 Back Cover"
          className="relative z-10 w-full h-auto select-none pointer-events-none drop-shadow-[0_24px_48px_rgba(40,26,15,0.28)]"
        />

        {/* Interactive corner peel cue on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-3 bottom-3 z-30 rounded-full bg-[#FDF5E2]/95 border border-[#682412]/30 px-3 py-1 text-[11px] font-semibold text-[#682412] shadow-md opacity-0 group-hover:opacity-100 transition-all"
        >
          ← Click to turn back
        </div>
      </div>

      <p className="mt-5 text-[13px] text-[#6B665C]">
        Touch or click the back cover to flip back to{" "}
        <span className="font-semibold text-[#682412]">Page 41</span>
      </p>
    </div>
  );
}

export function FutureChapterRightPage({ page }: { page: number }) {
  const um = useChapterHelpers("unfiltered_mind", page);
  const lu = useChapterHelpers("little_universe", page);
  const yl = useChapterHelpers("year_lived", page);

  if (page === 29) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#3D482F] p-6 sm:p-7 flex flex-col overflow-hidden">
        {/* Top-right gold sparkle */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/decorations/gold-sparkle-pair-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-3 right-0 w-24 h-auto object-contain"
        />
        <div className="mb-3 relative z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/unfiltered-mind/decorations/solla-nenachum-heading-tamil-strip.png"
            alt="Solla Nenachum சொல்லாத விஷயங்கள் !!"
            className="w-[320px] max-w-full h-auto object-contain"
          />
        </div>
        <FeatherPaperPanel
          prompt="Type here..."
          value={um.getText("solla_nenachum_content")}
          onFocus={um.requestAuth}
          onChange={(v) => um.setText("solla_nenachum_content", v)}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/motorcycle-quote-character-sticker.png"
          alt="Words that stay only in my heart"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-40 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 30) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#173F70] p-6 sm:p-7 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/decorations/olive-botanical-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 left-0 w-32 h-auto object-contain opacity-35"
        />
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] mb-3 relative z-10">
          Things that give me tension...
        </h3>
        <FeatherPaperPanel
          prompt="- Enna tension? Spill it here..."
          value={um.getText("tension_content")}
          onFocus={um.requestAuth}
          onChange={(v) => um.setText("tension_content", v)}
          borderClass="border-[#8E9EBA]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/tamil-comedy-quote-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-36 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 31) {
    const bubbleSpecs = [
      { key: "two_am_bubble_1", left: 33, top: 122 },
      { key: "two_am_bubble_2", left: 302, top: 207 },
      { key: "two_am_bubble_3", left: 35, top: 303 },
      { key: "two_am_bubble_4", left: 297, top: 390 },
      { key: "two_am_bubble_5", left: 37, top: 524 },
      { key: "two_am_bubble_6", left: 293, top: 614 },
    ] as const;

    return (
      <div className="relative h-full min-h-[780px] bg-[#424616] overflow-hidden">
        {/* Upper-right botanical decoration (70 x 100) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/two-am-thoughts/decoration_1.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-0 w-[70px] h-[100px] object-contain"
        />
        {/* Lower-left botanical decoration (218 x 230) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/two-am-thoughts/decoration_2.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-[218px] h-[230px] object-contain"
        />
        {/* Lower-right botanical decoration (139 x 243) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/two-am-thoughts/decoration_3.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[139px] h-[243px] object-contain"
        />

        {/* Original heading and subline artwork (418 x 67) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/two-am-thoughts/heading_subline.png"
          alt="2 AM Thoughts — Random questions, sudden realisations, philosophical thoughts and weird ideas that appear when you're trying to sleep."
          style={{ left: "39px", top: "28px", width: "418px", height: "67px" }}
          className="pointer-events-none select-none absolute object-contain z-10"
        />

        {/* Six staggered speech-bubble inputs (256 x 106 each) */}
        {bubbleSpecs.map((b, idx) => (
          <div
            key={b.key}
            style={{
              left: `${b.left}px`,
              top: `${b.top}px`,
              width: "256px",
              height: "106px",
            }}
            className="absolute z-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/unfiltered-mind/two-am-thoughts/speech_bubble.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />
            {/* Mask baked-in placeholder and render live editable textarea inside white bubble body */}
            <div className="absolute top-[12px] left-[12px] right-[18px] bottom-[34px] bg-white rounded-[8px] px-1.5 py-1 flex">
              <textarea
                value={um.getText(b.key)}
                onFocus={um.requestAuth}
                onChange={(e) => um.setText(b.key, e.target.value)}
                placeholder="What random thought is keeping you awake?"
                aria-label={`2 AM thought ${idx + 1}`}
                className="w-full h-full bg-transparent text-[11px] leading-[1.35] text-[#25231F] placeholder:text-[#9E9E9E] placeholder:underline focus:outline-none resize-none overflow-y-auto"
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (page === 32) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#64243A] p-6 sm:p-7 flex flex-col overflow-hidden">
        <FeatherPaperPanel
          prompt="Drop here..."
          value={um.getText("delulu_page_2_content")}
          onFocus={um.requestAuth}
          onChange={(v) => um.setText("delulu_page_2_content", v)}
          paperBgClass="bg-[#F8EEDB]"
          borderClass="border-[#9B4961]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/i-have-no-desire-to-fit-sticker.png"
          alt="I have no desire to fit in"
          className="pointer-events-none select-none absolute bottom-0 right-1 w-32 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 33) {
    return <MyMusicWorldPage />;
  }

  if (page === 34) {
    const comfortTexts = lu.getArray("comfort_zone_texts", 5);
    return (
      <div className="relative h-full min-h-[780px] bg-[#3D482F] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FFF5E3]">
          En Comfort Zone
        </h3>
        <p className="text-[11px] italic text-[#E8AD35] mb-3">
          Favourite food, coffee orders, snacks, restaurants and little things
          that make your day.
        </p>
        <div className="flex flex-col gap-3 flex-1 justify-between z-10">
          {[0, 1, 2, 3, 4].map((idx) => (
            <StarPhotoPillRow
              key={`cmf-${idx}`}
              textValue={comfortTexts[idx]}
              photoUrl={lu.getPhotoUrl(`comfort_zone_photo_0${idx + 1}`)}
              placeholder="Type Pannunga..."
              onFocus={lu.requestAuth}
              onTextChange={(v) =>
                lu.setArrayItem("comfort_zone_texts", 5, idx, v)
              }
              onUpload={(f) => lu.uploadPhoto(`comfort_zone_photo_0${idx + 1}`, f)}
              onRemove={() => lu.removePhoto(`comfort_zone_photo_0${idx + 1}`)}
            />
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/friends-on-sofa-illustration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-36 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 35) {
    const polaroidSpecs = [
      { left: 24, top: 112, w: 175, h: 242, rot: 0 },
      { left: 192, top: 176, w: 175, h: 242, rot: -1 },
      { left: 378, top: 124, w: 168, h: 232, rot: -7 },
      { left: 44, top: 416, w: 172, h: 238, rot: 1 },
      { left: 218, top: 486, w: 168, h: 232, rot: -7 },
      { left: 396, top: 404, w: 168, h: 232, rot: -9 },
    ] as const;

    return (
      <div className="relative h-full min-h-[780px] bg-[#622414] overflow-hidden">
        {/* Top-right botanical decoration */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/my-style-diary/decoration_1.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-0 w-24 h-auto object-contain"
        />
        {/* Middle-left botanical decoration */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/my-style-diary/decoration_2.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute left-0 top-[210px] w-24 h-auto object-contain"
        />
        {/* Bottom-right botanical decoration */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/my-style-diary/decoration_3.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-28 h-auto object-contain"
        />

        {/* Original heading and subline artwork (491 x 56) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/my-style-diary/heading_subline.png"
          alt="My Style Diary — Favourite outfits, fashion inspirations, accessories, dream looks and personal aesthetics."
          style={{ left: "44px", top: "24px", width: "491px", height: "56px" }}
          className="pointer-events-none select-none absolute object-contain z-10"
        />

        {/* Six tilted Polaroid photo frames */}
        {polaroidSpecs.map((spec, idx) => (
          <div
            key={`sty-${idx}`}
            style={{
              left: `${spec.left}px`,
              top: `${spec.top}px`,
              width: `${spec.w}px`,
              height: `${spec.h}px`,
              transform: `rotate(${spec.rot}deg)`,
            }}
            className="absolute z-10 select-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/little-universe/my-style-diary/polaroid_frame.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />
            {/* Clickable inner black photo area aligned to polaroid_frame.png's +7deg tilt */}
            <div
              style={{
                top: "10.5%",
                left: "16.5%",
                width: "71.5%",
                height: "67.5%",
                transform: "rotate(7deg)",
              }}
              className="absolute overflow-hidden"
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`style_diary_photo_0${idx + 1}`)}
                label={`Style Diary photo ${idx + 1}`}
                onUpload={(f) =>
                  lu.uploadPhoto(`style_diary_photo_0${idx + 1}`, f)
                }
                onRemove={() =>
                  lu.removePhoto(`style_diary_photo_0${idx + 1}`)
                }
                transparentEmpty
                darkBg
                className="w-full h-full"
              />
            </div>
          </div>
        ))}

        {/* Bottom-left sticker (133 x 132) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/my-style-diary/sticker.png"
          alt="Idhu Vaaliba Vayasu"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-[133px] h-[132px] object-contain z-20"
        />
      </div>
    );
  }

  if (page === 36) {
    return (
      <div
        className="relative h-full min-h-[780px] overflow-hidden"
        style={{
          backgroundImage: 'url("/assets/little-universe/gaming/gaming-bg.png")',
          backgroundSize: "200% 100%",
          backgroundPosition: "right center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div
          style={{
            left: "36px",
            top: "40px",
            width: "490px",
            height: "429px",
          }}
          className="absolute z-20 rounded-[26px] bg-[#FAF3E6] border-[1.5px] border-[#25231F] p-5 shadow-md flex items-start gap-3"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/gaming/joystick.png"
            alt=""
            aria-hidden="true"
            className="w-9 h-auto object-contain select-none shrink-0 mt-0.5"
          />
          <textarea
            value={lu.getText("gaming_page_2_text_01")}
            onFocus={lu.requestAuth}
            onChange={(e) => lu.setText("gaming_page_2_text_01", e.target.value)}
            placeholder="Share your game story here..."
            aria-label="Gaming Moments story"
            className="w-full h-full bg-transparent text-[14px] leading-6 text-[#25231F] placeholder:text-[#7A7A7A] placeholder:underline focus:outline-none resize-none pr-16 pb-14"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/gaming/paws-cat.png"
            alt="Paws for a moment"
            className="pointer-events-none select-none absolute bottom-1.5 right-4 w-16 h-auto object-contain"
          />
        </div>
      </div>
    );
  }

  if (page === 37) {
    const walkNotes = lu.getArray("open_air_notes", 5);
    const bubbleCoords = [
      { left: 92, top: 122 },
      { left: 316, top: 214 },
      { left: 94, top: 302 },
      { left: 310, top: 398 },
      { left: 94, top: 490 },
    ] as const;

    return (
      <div className="relative h-full min-h-[780px] bg-[#A77442] overflow-hidden">
        {/* Original warm brown landscape, mountains and road background */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/open-air-moments/background.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover"
        />

        {/* Original heading and subline artwork (497 x 57) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/open-air-moments/heading_subline.png"
          alt="Open-air Moments — Keep the memories of your peaceful walks alive"
          style={{ left: "44px", top: "28px", width: "497px", height: "57px" }}
          className="pointer-events-none select-none absolute object-contain z-10"
        />

        {/* Five alternating staggered speech bubbles (255 x 106) */}
        {bubbleCoords.map((pos, idx) => (
          <div
            key={`walk-${idx}`}
            style={{
              left: `${pos.left}px`,
              top: `${pos.top}px`,
              width: "255px",
              height: "106px",
            }}
            className="absolute z-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/little-universe/open-air-moments/speech_bubble.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />
            <textarea
              value={walkNotes[idx] ?? ""}
              onFocus={lu.requestAuth}
              onChange={(e) =>
                lu.setArrayItem("open_air_notes", 5, idx, e.target.value)
              }
              placeholder="Walk notes.."
              aria-label={`Open-air note ${idx + 1}`}
              className="absolute top-[12px] left-[14px] right-[18px] bottom-[34px] bg-transparent text-[11.5px] leading-[1.35] text-[#25231F] placeholder:text-[#9E9E9E] placeholder:underline focus:outline-none resize-none overflow-y-auto"
            />
          </div>
        ))}

        {/* Bottom-left character sticker (157 x 201) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/open-air-moments/sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-[157px] h-[201px] object-contain z-20"
        />
      </div>
    );
  }

  if (page === 38) {
    const victoryDates = yl.getArray("little_victories_dates", 3);
    return (
      <div className="relative h-full min-h-[780px] bg-[#17385F] p-5 sm:p-6 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/decorations/year-highlight-celebration-title.png"
          alt="Varalaru Mukkiyam Amaichare"
          className="pointer-events-none select-none absolute top-2 right-2 w-24 h-auto object-contain z-20"
        />
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] mb-3 relative z-10">
          Little Victories
        </h3>
        <div className="grid grid-cols-12 gap-3 flex-1 relative z-10">
          <div className="col-span-8 flex flex-col">
            <FeatherPaperPanel
              prompt="Type here..."
              value={yl.getText("little_victories_content")}
              onFocus={yl.requestAuth}
              onChange={(v) => yl.setText("little_victories_content", v)}
              borderClass="border-[#6F9BC2]"
            />
          </div>
          <div className="col-span-4 flex flex-col justify-between gap-2.5 pt-8">
            {[0, 1, 2].map((idx) => (
              <div
                key={`vic-${idx}`}
                className={`relative bg-white p-1.5 pb-2 rounded-[2px] shadow-md ${
                  idx % 2 === 0 ? "-rotate-3" : "rotate-3"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-10 w-3 h-3 rounded-full bg-gradient-to-br from-[#F24B3B] to-[#8F150C] border border-[#4D0B06]"
                />
                <ChapterPhotoButton
                  url={yl.getPhotoUrl(`little_victories_photo_0${idx + 1}`)}
                  label={`Little Victory photo ${idx + 1}`}
                  onUpload={(f) =>
                    yl.uploadPhoto(`little_victories_photo_0${idx + 1}`, f)
                  }
                  onRemove={() =>
                    yl.removePhoto(`little_victories_photo_0${idx + 1}`)
                  }
                  className="w-full aspect-square"
                />
                <input
                  type="text"
                  value={victoryDates[idx]}
                  onFocus={yl.requestAuth}
                  onChange={(e) =>
                    yl.setArrayItem(
                      "little_victories_dates",
                      3,
                      idx,
                      e.target.value
                    )
                  }
                  placeholder="Date"
                  aria-label={`Victory date ${idx + 1}`}
                  className="mt-1 w-full text-center text-[10px] text-[#682412] placeholder:text-[#7A7A7A] placeholder:underline bg-transparent focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (page === 39) {
    const expTexts = yl.getArray("memorable_experiences", 5);
    return (
      <div className="relative h-full min-h-[780px] bg-[#642711] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] mb-3 relative z-10">
          Marakka Mudiyatha Experiences
        </h3>
        <div className="flex flex-col gap-3 flex-1 justify-between z-10">
          {[0, 1, 2, 3, 4].map((idx) => (
            <StarPhotoPillRow
              key={`exp-${idx}`}
              textValue={expTexts[idx]}
              photoUrl={yl.getPhotoUrl(`experiences_photo_0${idx + 1}`)}
              placeholder="Type Pannunga..."
              onFocus={yl.requestAuth}
              onTextChange={(v) =>
                yl.setArrayItem("memorable_experiences", 5, idx, v)
              }
              onUpload={(f) =>
                yl.uploadPhoto(`experiences_photo_0${idx + 1}`, f)
              }
              onRemove={() => yl.removePhoto(`experiences_photo_0${idx + 1}`)}
            />
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/enna-solla-poringa-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-32 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 40) {
    const achievements = yl.getArray("achievements", 10);
    const boxCoords = [
      { left: 52, top: 128 },
      { left: 306, top: 128 },
      { left: 52, top: 232 },
      { left: 306, top: 232 },
      { left: 52, top: 336 },
      { left: 306, top: 336 },
      { left: 52, top: 440 },
      { left: 306, top: 440 },
      { left: 52, top: 544 },
      { left: 306, top: 544 },
    ] as const;

    return (
      <div className="relative h-full min-h-[780px] bg-[#3B4429] overflow-hidden">
        {/* Bottom curved olive lines decoration (583 x 443) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/ennaala-mudinjadhu/decoration_2.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 right-0 w-full h-auto object-contain opacity-85"
        />

        {/* Top-right golden sparkles decoration (89 x 202) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/ennaala-mudinjadhu/decoration_1.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-10 right-0 w-[89px] h-[202px] object-contain z-10"
        />

        {/* Original heading artwork (263 x 34) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/ennaala-mudinjadhu/heading.png"
          alt="Ennaala Mudinjadhu !!"
          style={{ left: "52px", top: "44px", width: "263px", height: "34px" }}
          className="pointer-events-none select-none absolute object-contain z-10"
        />

        {/* Ten achievement input boxes (238 x 79 each) */}
        {boxCoords.map((pos, idx) => (
          <div
            key={`ach-${idx}`}
            style={{
              left: `${pos.left}px`,
              top: `${pos.top}px`,
              width: "238px",
              height: "79px",
            }}
            className="absolute z-10"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/year-lived/ennaala-mudinjadhu/input_box.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none w-full h-full object-contain"
            />
            {/* Mask baked-in sample text and render live editable textarea */}
            <div className="absolute top-[10px] left-[18px] right-[26px] bottom-[16px] bg-white rounded-[8px] px-1.5 py-1 flex">
              <textarea
                value={achievements[idx]}
                onFocus={yl.requestAuth}
                onChange={(e) =>
                  yl.setArrayItem("achievements", 10, idx, e.target.value)
                }
                placeholder={idx === 0 ? "Iphone vaangitenn" : "Drop here.."}
                aria-label={`Achievement ${idx + 1}`}
                className="w-full h-full bg-transparent text-[11.5px] leading-[1.35] text-[#25231F] placeholder:text-[#9E9E9E] placeholder:underline focus:outline-none resize-none overflow-y-auto"
              />
            </div>
          </div>
        ))}

        {/* Bottom-right character duo sticker (247 x 122) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/ennaala-mudinjadhu/sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[247px] h-[122px] object-contain z-20"
        />
      </div>
    );
  }

  if (page === 41) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#A84622] p-6 sm:p-7 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/decorations/olive-botanical-corner-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-0 w-24 h-auto object-contain opacity-65 z-20"
        />
        <div className="flex-1 rounded-[18px] bg-[#FFF5E3] border-4 border-dashed border-[#A84622] p-6 shadow-md flex flex-col relative z-10">
          <h3 className="font-aladin text-[26px] text-[#682412] tracking-wide mb-2">
            A LETTER YOUR FUTURE SELF
          </h3>
          <textarea
            value={yl.getText("future_self_letter_content")}
            onFocus={yl.requestAuth}
            onChange={(e) =>
              yl.setText("future_self_letter_content", e.target.value)
            }
            placeholder="Start write here.."
            aria-label="A Letter to Your Future Self"
            className="w-full flex-1 bg-transparent text-[15px] leading-7 text-[#25231F] placeholder:text-[#7A7A7A] placeholder:underline focus:outline-none resize-none"
          />
        </div>
      </div>
    );
  }

  return <PageFortyTwoClosingCover />;
}
