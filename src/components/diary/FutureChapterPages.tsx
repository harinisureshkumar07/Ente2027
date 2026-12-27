"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { useDiary } from "@/src/lib/diary-store";
import { resizeImageFileToDataUrl } from "@/src/lib/image-resize";
import type { ChapterSectionKey } from "@/src/types/database";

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
}: {
  url: string | null;
  label: string;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  className?: string;
  darkBg?: boolean;
  transparentEmpty?: boolean;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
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
        className={`w-full h-full flex items-center justify-center cursor-pointer ${
          transparentEmpty && !url
            ? "bg-transparent"
            : darkBg
              ? "bg-[#1A1A1A]"
              : "bg-[#F3EAE0]"
        }`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={label} className="w-full h-full object-cover" />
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
      {url && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={`Remove ${label}`}
          className="absolute top-1 right-1 z-20 w-5 h-5 rounded-full bg-black/70 text-white text-[12px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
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
    const storedSongs = um.getArray("always_on_repeat_songs", 0);
    const songs = storedSongs.length > 0 ? storedSongs : Array<string>(6).fill("");

    const addSong = () => {
      um.setArray("always_on_repeat_songs", [...songs, ""]);
    };

    const removeSong = (idx: number) => {
      if (songs.length <= 1) {
        um.setArray("always_on_repeat_songs", [""]);
        return;
      }
      um.setArray(
        "always_on_repeat_songs",
        songs.filter((_, i) => i !== idx)
      );
    };

    return (
      <div className="relative h-full min-h-[780px] bg-[#173F70] p-6 sm:p-7 flex flex-col justify-between overflow-hidden">
        {/* Top-right gold sparkles */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/decorations/gold-sparkle-pair-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-3 right-0 w-24 h-auto object-contain"
        />

        <div className="relative z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/unfiltered-mind/decorations/always-on-my-mind-heading-strip.png"
            alt="Always on repeat"
            className="h-7 w-auto object-contain"
          />

          {/* Section 1: Jz Typing (words here..) */}
          <p className="text-[12px] italic text-[#E8AD35] mt-3 mb-2">
            words here..
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {words.map((w, i) => (
              <div
                key={`rw-${i}`}
                className={`relative rounded-full bg-white border border-[#25231F] px-3.5 py-1.5 shadow-[3px_3px_0_#0D2444] ${
                  i % 2 === 1 ? "translate-y-0.5" : ""
                } ${i === 2 || i === 3 ? "translate-x-2" : ""}`}
              >
                <input
                  type="text"
                  value={w}
                  onFocus={um.requestAuth}
                  onChange={(e) =>
                    um.setArrayItem("always_on_repeat_jz", 6, i, e.target.value)
                  }
                  placeholder={
                    i === 0 ? "Enadhu idhu - ahaaan" : "Innum repeat aagudha?"
                  }
                  aria-label={`Word on repeat ${i + 1}`}
                  className="w-full bg-transparent text-[11px] font-medium text-[#25231F] placeholder:text-[#7A7A7A] focus:outline-none"
                />
              </div>
            ))}
          </div>

          {/* Section 2: Songs */}
          <div className="flex items-center justify-between mt-4 mb-2">
            <p className="text-[12px] italic text-[#E8AD35]">Songs here..</p>
            <button
              type="button"
              onClick={addSong}
              className="rounded-full bg-[#E8AD35] px-2.5 py-0.5 text-[10px] font-bold text-[#25231F] hover:bg-[#F3BC4A] transition-colors cursor-pointer"
            >
              + Add song
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 max-h-[168px] overflow-y-auto pr-1">
            {songs.map((s, i) => (
              <div
                key={`rs-${i}`}
                className="group relative flex items-center gap-1.5 rounded-full bg-white border border-[#25231F] px-3 py-1.5 shadow-[3px_3px_0_#0D2444]"
              >
                <input
                  type="text"
                  value={s}
                  onFocus={um.requestAuth}
                  onChange={(e) =>
                    um.setArrayItem(
                      "always_on_repeat_songs",
                      songs.length,
                      i,
                      e.target.value
                    )
                  }
                  placeholder={
                    i === 0 ? "song name here.." : "Currently stuck on loop?"
                  }
                  aria-label={`Song on repeat ${i + 1}`}
                  className="w-full bg-transparent text-[11px] font-medium text-[#25231F] placeholder:text-[#7A7A7A] focus:outline-none"
                />
                {songs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSong(i)}
                    aria-label={`Remove song ${i + 1}`}
                    className="text-[12px] font-bold text-[#682412]/60 hover:text-[#682412] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Writing Space */}
        <div className="relative z-10 mt-3">
          <p className="text-[13px] italic text-[#E8AD35] mb-1.5">
            A Space for Your Mind&apos;s Repeats
          </p>
          <textarea
            rows={4}
            value={um.getText("always_on_repeat_writing")}
            onFocus={um.requestAuth}
            onChange={(e) =>
              um.setText("always_on_repeat_writing", e.target.value)
            }
            placeholder="Drop it here.."
            aria-label="A Space for Your Mind's Repeats"
            className="w-full rounded-[20px] bg-[#FFF5E3] border-2 border-[#6F7440] p-3.5 text-[13px] leading-5 text-[#25231F] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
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
        <div className="grid grid-cols-2 gap-3.5 flex-1 relative z-10 pr-2">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`scr-${idx}`}
              className={`relative bg-white p-2 rounded-[3px] shadow-md flex flex-col ${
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
                onUpload={(f) => lu.uploadPhoto(`screen_ulagam_photo_0${idx + 1}`, f)}
                onRemove={() => lu.removePhoto(`screen_ulagam_photo_0${idx + 1}`)}
                className="w-full flex-1 min-h-[115px]"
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
                className="mt-1.5 text-center text-[11px] font-semibold text-[#682412] placeholder:text-[#7A7A7A] placeholder:underline bg-transparent focus:outline-none"
              />
            </div>
          ))}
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
    const renderCyberCard = (idx: number) => (
      <div
        key={`gm-${idx}`}
        className="relative w-[158px] aspect-[160/248] shrink-0 select-none"
      >
        {/* Crisp Vector Cyber Frame SVG matching uploaded card design */}
        <svg
          viewBox="0 0 160 248"
          className="pointer-events-none w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.38)]"
          aria-hidden="true"
        >
          {/* Outer dark body */}
          <polygon
            points="22,6 138,6 154,24 154,224 138,242 22,242 6,224 6,24"
            fill="#0B0E17"
            stroke="#157A9E"
            strokeWidth="3"
          />
          {/* Top & bottom cyan cyber corner brackets */}
          <polyline
            points="6,46 6,24 22,6 42,6"
            fill="none"
            stroke="#1CB5E0"
            strokeWidth="5"
          />
          <polyline
            points="118,6 138,6 154,24 154,46"
            fill="none"
            stroke="#1CB5E0"
            strokeWidth="5"
          />
          <polyline
            points="6,202 6,224 22,242 42,242"
            fill="none"
            stroke="#1CB5E0"
            strokeWidth="5"
          />
          <polyline
            points="118,242 138,242 154,224 154,202"
            fill="none"
            stroke="#1CB5E0"
            strokeWidth="5"
          />
          {/* Side vertical gold accent lines */}
          <line x1="2.5" y1="88" x2="2.5" y2="162" stroke="#F2B830" strokeWidth="1.2" />
          <line x1="157.5" y1="88" x2="157.5" y2="162" stroke="#F2B830" strokeWidth="1.2" />
          {/* Top gold crown bar */}
          <polygon points="42,2 118,2 108,8 52,8" fill="#F2B830" />
          {/* Inner gold octagonal border */}
          <polygon
            points="30,14 130,14 146,32 146,216 130,234 30,234 14,216 14,32"
            fill="none"
            stroke="#F2B830"
            strokeWidth="2.2"
          />
          {/* Inner photo window backdrop */}
          <polygon
            points="32,19 128,19 141,34 141,188 19,188 19,34"
            fill="#F6F1FA"
          />
          {/* Bottom dark label tray */}
          <polygon
            points="19,188 141,188 141,214 128,229 32,229 19,214"
            fill="#07090F"
          />
          {/* Decorative corner dots */}
          <circle cx="9" cy="10" r="2" fill="#F2B830" />
          <circle cx="151" cy="10" r="2" fill="#F2B830" />
          <circle cx="9" cy="238" r="2.2" fill="none" stroke="#F2B830" strokeWidth="1" />
          <circle cx="151" cy="238" r="2.2" fill="none" stroke="#F2B830" strokeWidth="1" />
          <circle cx="72" cy="238" r="1.5" fill="#F2B830" />
          <circle cx="78" cy="238" r="1.5" fill="#F2B830" />
          <circle cx="84" cy="238" r="1.5" fill="#F2B830" />
          <circle cx="90" cy="238" r="1.5" fill="#F2B830" />
        </svg>

        {/* Photo upload slot inside upper octagonal window */}
        <div
          className="absolute top-[7.7%] left-[11.9%] right-[11.9%] bottom-[24.2%] z-10 overflow-hidden"
          style={{
            clipPath: "polygon(11% 0%, 89% 0%, 100% 9%, 100% 100%, 0% 100%, 0% 9%)",
          }}
        >
          <ChapterPhotoButton
            url={lu.getPhotoUrl(`gaming_photo_0${idx + 1}`)}
            label={`Gaming photo ${idx + 1}`}
            onUpload={(f) => lu.uploadPhoto(`gaming_photo_0${idx + 1}`, f)}
            onRemove={() => lu.removePhoto(`gaming_photo_0${idx + 1}`)}
            darkBg={false}
            className="w-full h-full"
          />
        </div>

        {/* Game title / caption input inside bottom dark tray */}
        <input
          type="text"
          value={labels[idx]}
          onFocus={lu.requestAuth}
          onChange={(e) =>
            lu.setArrayItem("gaming_texts", 5, idx, e.target.value)
          }
          placeholder="Add"
          aria-label={`Gaming label ${idx + 1}`}
          className="absolute bottom-[8%] left-[14%] right-[14%] h-[12%] z-20 px-4 text-left text-[12px] font-medium text-white placeholder:text-[#B0B5C0] placeholder:underline bg-transparent focus:outline-none"
        />
      </div>
    );

    return (
      <div
        className="relative h-full min-h-[780px] p-6 sm:p-7 flex flex-col overflow-hidden bg-[#573377]"
        style={{
          backgroundImage: 'url("/assets/little-universe/gaming/gaming-bg.png")',
          backgroundSize: "200% auto",
          backgroundPosition: "left bottom",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="relative z-10 mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/stickers/gaming-moments-title-sticker.png"
            alt="GAMING MOMENTS"
            className="w-[330px] max-w-full h-auto object-contain mb-1.5"
          />
          <p className="text-[12px] italic text-white/90">
            Every level-up, win, and little gaming memory deserves a place here.
          </p>
        </div>

        <div className="relative z-10 flex-1 grid grid-cols-3 gap-2 items-center justify-items-center py-2">
          <div className="flex flex-col gap-6 items-center">
            {renderCyberCard(0)}
            {renderCyberCard(3)}
          </div>
          <div className="flex flex-col justify-center items-center">
            {renderCyberCard(2)}
          </div>
          <div className="flex flex-col gap-6 items-center">
            {renderCyberCard(1)}
            {renderCyberCard(4)}
          </div>
        </div>
      </div>
    );
  }

  if (page === 37) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#965529] p-5 sm:p-6 flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-2 mb-3 relative z-10">
          <h3 className="font-aladin text-[26px] text-[#FFF5E3]">
            Fvrt Instagram Stories
          </h3>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/decorations/main-character-energy-heading.png"
            alt="Main Character Energy"
            className="w-28 h-auto object-contain"
          />
        </div>
        <div className="grid grid-cols-3 gap-3 flex-1 items-center relative z-10">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`ig-${idx}`}
              className={`bg-white p-1.5 pb-2.5 rounded-[2px] shadow-md ${
                idx % 2 === 0 ? "-rotate-3" : "rotate-3"
              }`}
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
                className="w-full aspect-[3/4]"
                darkBg={false}
              />
              <div className="mt-1 text-[9px] text-[#682412] flex justify-between px-0.5 select-none">
                <span>♥ ○ ▽</span>
                <span>🔖</span>
              </div>
            </div>
          ))}
        </div>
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
    return (
      <div className="relative h-full min-h-[780px] bg-[#A84622] p-6 sm:p-7 flex flex-col justify-between overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/decorations/olive-leaf-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-28 h-auto object-contain opacity-60"
        />
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] mb-3 relative z-10">
          Things I didn&apos;t expect
        </h3>
        <div className="flex flex-col gap-3 flex-1 justify-center z-10">
          {unexpected.map((val, idx) => (
            <div
              key={`unexp-${idx}`}
              className={`relative w-[76%] rounded-[16px] bg-white border-2 border-[#25231F] px-4 py-2.5 shadow-md ${
                idx % 2 === 1 ? "self-end" : "self-start"
              }`}
            >
              <input
                type="text"
                value={val}
                onFocus={yl.requestAuth}
                onChange={(e) =>
                  yl.setArrayItem("unexpected_things", 5, idx, e.target.value)
                }
                placeholder="Ennachu?"
                aria-label={`Unexpected thing ${idx + 1}`}
                className="w-full bg-transparent text-[13px] text-[#25231F] placeholder:text-[#7A7A7A] placeholder:underline focus:outline-none"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2.5 left-5 w-4 h-4 bg-white border-r-2 border-b-2 border-[#25231F] rotate-45"
              />
            </div>
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/friends-hugging-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-1 w-40 h-auto object-contain z-20"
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
          <h3 className="font-aladin text-[28px] text-[#FFF5E3]">
            Solla Nenachum
          </h3>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/unfiltered-mind/decorations/solla-nenachum-heading-tamil-strip.png"
            alt="சொல்லாத விஷயங்கள்!!"
            className="h-5 w-auto object-contain ml-8 mt-0.5"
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
    const bubbleKeys = [
      "two_am_bubble_1",
      "two_am_bubble_2",
      "two_am_bubble_3",
      "two_am_bubble_4",
      "two_am_bubble_5",
      "two_am_bubble_6",
    ] as const;
    return (
      <div className="relative h-full min-h-[780px] bg-[#4B4C1E] p-6 sm:p-7 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/decorations/olive-leaf-corner-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-36 h-auto object-contain opacity-50"
        />
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] relative z-10">
          2 AM Thoughts
        </h3>
        <p className="text-[11.5px] italic text-[#E8AD35] mb-3 relative z-10">
          Random questions, sudden realisations, philosophical thoughts and
          weird ideas that appear when you&apos;re trying to sleep.
        </p>
        <div className="relative z-10 flex flex-col gap-2.5 flex-1 justify-center">
          {bubbleKeys.map((bKey, idx) => (
            <div
              key={bKey}
              className={`relative w-[68%] rounded-[14px] bg-white border-2 border-[#25231F] px-3.5 py-2 shadow-[4px_4px_0_#26270E] ${
                idx % 2 === 1 ? "self-end" : "self-start"
              }`}
            >
              <textarea
                rows={2}
                value={um.getText(bKey)}
                onFocus={um.requestAuth}
                onChange={(e) => um.setText(bKey, e.target.value)}
                placeholder="What random thought is keeping you awake?"
                aria-label={`2 AM thought ${idx + 1}`}
                className="w-full bg-transparent text-[11.5px] leading-snug text-[#25231F] placeholder:text-[#7A7A7A] placeholder:underline focus:outline-none resize-none"
              />
              {/* Speech bubble tail */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2.5 left-5 w-4 h-4 bg-white border-r-2 border-b-2 border-[#25231F] rotate-45"
              />
            </div>
          ))}
        </div>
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
    const songTitles = lu.getArray("music_songs", 6);
    return (
      <div className="relative h-full min-h-[780px] bg-[#173F70] p-5 sm:p-6 flex flex-col overflow-hidden">
        {/* Top-left vinyl + guitar & top-right music staff */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/vinyl-record-illustration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 left-0 w-20 h-auto object-contain z-10"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/ui_elements/music-staff-note-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-2 right-0 w-36 h-auto object-contain opacity-80"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/torn-vintage-newspaper-strip.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-44 h-auto object-contain opacity-90"
        />

        <div className="flex items-center justify-end mb-3 relative z-10 pr-2">
          <h3 className="font-aladin text-[28px] text-[#FFF5E3]">
            My Music World
          </h3>
        </div>
        <div className="grid grid-cols-3 gap-3 flex-1 items-center relative z-10 pb-8">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`mus-${idx}`}
              className="group relative rounded-xl bg-white p-2 shadow-lg flex flex-col"
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`music_photo_0${idx + 1}`)}
                label={`Song cover ${idx + 1}`}
                onUpload={(f) => lu.uploadPhoto(`music_photo_0${idx + 1}`, f)}
                onRemove={() => lu.removePhoto(`music_photo_0${idx + 1}`)}
                className="w-full aspect-square rounded-md bg-[#1B325E]"
              />
              <div className="mt-1.5 flex items-center gap-1">
                <input
                  type="text"
                  value={songTitles[idx]}
                  onFocus={lu.requestAuth}
                  onChange={(e) =>
                    lu.setArrayItem("music_songs", 6, idx, e.target.value)
                  }
                  placeholder="Song name..."
                  aria-label={`Music World song ${idx + 1}`}
                  className="w-full text-[10.5px] font-semibold text-[#173F70] placeholder:text-[#7A7A7A] bg-transparent focus:outline-none text-center"
                />
                {songTitles[idx] && (
                  <button
                    type="button"
                    onClick={() => lu.setArrayItem("music_songs", 6, idx, "")}
                    aria-label={`Clear song ${idx + 1}`}
                    className="text-[11px] font-bold text-[#682412]/60 hover:text-[#682412] opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
              <div className="mt-1 text-[10px] text-[#173F70]/70 text-center select-none">
                ≡ &nbsp; ↺ &nbsp; ⏮ ▶ ⏭ &nbsp; 🔀
              </div>
            </div>
          ))}
        </div>
      </div>
    );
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
    return (
      <div className="relative h-full min-h-[780px] bg-[#8B3D25] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FFF5E3]">
          My Style Diary
        </h3>
        <p className="text-[11px] italic text-[#E8AD35] mb-3">
          Favourite outfits, fashion inspirations, accessories, dream looks and
          personal aesthetics.
        </p>
        <div className="grid grid-cols-3 gap-3 flex-1 items-center relative z-10">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`sty-${idx}`}
              className={`bg-white p-2 pb-5 rounded-[2px] shadow-md ${
                idx % 2 === 0 ? "-rotate-2" : "rotate-2"
              }`}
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
                className="w-full aspect-[3/4]"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 36) {
    return (
      <div
        className="relative h-full min-h-[780px] p-6 sm:p-7 flex flex-col overflow-hidden bg-[#573377]"
        style={{
          backgroundImage: 'url("/assets/little-universe/gaming/gaming-bg.png")',
          backgroundSize: "200% auto",
          backgroundPosition: "right bottom",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="relative z-20 rounded-[28px] bg-[#FAF3E6] border-[2px] border-[#25231F] p-5 shadow-md flex items-start gap-3 h-[415px]">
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
            className="w-full h-full bg-transparent text-[14px] leading-6 text-[#25231F] placeholder:text-[#7A7A7A] placeholder:underline focus:outline-none resize-none pr-14 pb-12"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/gaming/paws-cat.png"
            alt="Paws for a moment"
            className="pointer-events-none select-none absolute bottom-1 right-4 w-16 h-auto object-contain"
          />
        </div>
      </div>
    );
  }

  if (page === 37) {
    const walkNotes = lu.getArray("open_air_notes", 6);
    return (
      <div className="relative h-full min-h-[780px] bg-[#965529] p-5 sm:p-6 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/nit star sky 2.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-overlay"
        />
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] relative z-10">
          Open-air Moments
        </h3>
        <p className="text-[11px] italic text-[#FFF5E3]/85 mb-3 relative z-10">
          Keep the memories of your peaceful walks alive
        </p>
        <div className="flex flex-col gap-2.5 flex-1 justify-center z-10">
          {walkNotes.map((w, idx) => (
            <div
              key={`walk-${idx}`}
              className={`relative w-[76%] rounded-[14px] bg-white border-2 border-[#25231F] px-3.5 py-2 shadow-md ${
                idx % 2 === 1 ? "self-end" : "self-start"
              }`}
            >
              <input
                type="text"
                value={w}
                onFocus={lu.requestAuth}
                onChange={(e) =>
                  lu.setArrayItem("open_air_notes", 6, idx, e.target.value)
                }
                placeholder="Walk notes.."
                aria-label={`Open-air note ${idx + 1}`}
                className="w-full bg-transparent text-[12px] text-[#25231F] placeholder:text-[#7A7A7A] placeholder:underline focus:outline-none"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-2 left-5 w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-[#25231F] rotate-45"
              />
            </div>
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/travel-couple-illustration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-2 w-32 h-auto object-contain z-20"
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
    return (
      <div className="relative h-full min-h-[780px] bg-[#3D482F] p-5 sm:p-6 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/decorations/gold-sparkle-pair-decoration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-3 right-0 w-20 h-auto object-contain opacity-80"
        />
        <h3 className="font-aladin text-[28px] text-[#FFF5E3] mb-3 relative z-10">
          Ennaala Mudinjadhu !!
        </h3>
        <div className="grid grid-cols-2 gap-3 z-10">
          {achievements.map((val, idx) => (
            <input
              key={`ach-${idx}`}
              type="text"
              value={val}
              onFocus={yl.requestAuth}
              onChange={(e) =>
                yl.setArrayItem("achievements", 10, idx, e.target.value)
              }
              placeholder={idx === 0 ? "Iphone vaangitenn" : "Drop here.."}
              aria-label={`Achievement ${idx + 1}`}
              className="h-14 rounded-[18px] bg-[#FFF5E3] border-2 border-[#25231F] px-3.5 text-[12px] text-[#25231F] placeholder:text-[#7A7A7A] placeholder:underline shadow-[3px_3px_0_#1D1A18] focus:outline-none"
            />
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/friends-character-duo-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-2 w-40 h-auto object-contain z-20"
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
