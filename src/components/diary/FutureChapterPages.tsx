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
      return Array.from({ length: len }, (_, i) =>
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
    requestAuth: () => requestGuestAuth(pageNumber),
    getText,
    getArray,
    setText,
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
}: {
  url: string | null;
  label: string;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  className?: string;
  darkBg?: boolean;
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
          darkBg ? "bg-[#1A1A1A]" : "bg-[#F3EAE0]"
        }`}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={label} className="w-full h-full object-cover" />
        ) : (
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

function WritingCard({
  prompt,
  value,
  onChange,
  onFocus,
  placeholder,
  className = "",
}: {
  prompt: string;
  value: string;
  onChange: (val: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex-1 rounded-[24px] bg-[#FAF3E6] border-2 border-[#CBBBA0] p-5 sm:p-6 shadow-md flex flex-col ${className}`}
    >
      <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#1E1A17] mb-2">
        <span aria-hidden="true">✒️</span>
        <span className="underline underline-offset-2">{prompt}</span>
      </div>
      <textarea
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? prompt}
        className="w-full flex-1 bg-transparent text-[14.5px] leading-6 text-[#1E1A17] placeholder:text-[#7A7A7A]/70 focus:outline-none resize-none"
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
      <div className="relative h-full min-h-[780px] bg-[#38422C] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/unfiltered-things-title-page.png"
          alt="My Unfiltered Things"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        {/* Crisp high-res wordmark overlay */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/my-unfiltered-things-title-wordmark.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-[26%] left-1/2 -translate-x-1/2 w-[74%] h-auto object-contain"
        />
      </div>
    );
  }

  if (page === 30) {
    const words = um.getArray("repeat_words", 6);
    const songs = um.getArray("repeat_songs", 6);
    const wordPositions = [
      "top-[15.2%] left-[10.8%] w-[32.5%]",
      "top-[15.2%] left-[50.5%] w-[32.5%]",
      "top-[22.8%] left-[16%] w-[32.5%]",
      "top-[22.8%] left-[56.2%] w-[32.5%]",
      "top-[30.4%] left-[10.8%] w-[32.5%]",
      "top-[30.4%] left-[50.8%] w-[32.5%]",
    ];
    const songPositions = [
      "top-[45.2%] left-[21.5%] w-[22%]",
      "top-[45.2%] left-[50.5%] w-[32.5%]",
      "top-[52.8%] left-[16%] w-[32.5%]",
      "top-[52.8%] left-[56.2%] w-[32.5%]",
      "top-[60.4%] left-[10.8%] w-[32.5%]",
      "top-[60.4%] left-[50.8%] w-[32.5%]",
    ];
    return (
      <div className="relative h-full min-h-[780px] bg-[#23335A] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/always-on-my-mind-prompt-page.png"
          alt="Always on repeat"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        {words.map((w, i) => (
          <input
            key={`rw-${i}`}
            type="text"
            value={w}
            onFocus={um.requestAuth}
            onChange={(e) => um.setArrayItem("repeat_words", 6, i, e.target.value)}
            placeholder={i === 0 ? "Enadhu idhu - ahaaan" : "Innum repeat aagudha?"}
            aria-label={`Repeat word ${i + 1}`}
            className={`absolute ${wordPositions[i]} h-[4.4%] rounded-full bg-white px-2 text-[11px] font-medium text-[#1E1A17] placeholder:text-[#8A8A8A] focus:outline-none`}
          />
        ))}
        {songs.map((s, i) => (
          <input
            key={`rs-${i}`}
            type="text"
            value={s}
            onFocus={um.requestAuth}
            onChange={(e) => um.setArrayItem("repeat_songs", 6, i, e.target.value)}
            placeholder={i === 0 ? "song name here.." : "Currently stuck on loop?"}
            aria-label={`Repeat song ${i + 1}`}
            className={`absolute ${songPositions[i]} h-[4.4%] rounded-full bg-white px-2 text-[11px] font-medium text-[#1E1A17] placeholder:text-[#8A8A8A] focus:outline-none`}
          />
        ))}
        <textarea
          value={um.getText("mind_repeats_space")}
          onFocus={um.requestAuth}
          onChange={(e) => um.setText("mind_repeats_space", e.target.value)}
          placeholder="Drop it here.."
          aria-label="A Space for Your Mind's Repeats"
          className="absolute top-[76.5%] left-[12.5%] w-[73%] h-[16.5%] bg-[#FAF6E8] p-2 text-[12.5px] leading-5 text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
        />
      </div>
    );
  }

  if (page === 31) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#4B4C1E] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/what-if-people-writing-page.png"
          alt="What If Apdi Aagiduchuna?"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        <textarea
          value={um.getText("worst_fears")}
          onFocus={um.requestAuth}
          onChange={(e) => um.setText("worst_fears", e.target.value)}
          placeholder="Drop your worst fears here..."
          aria-label="What If Apdi Aagiduchuna?"
          className="absolute top-[23%] left-[14%] w-[70%] h-[58%] bg-[#FAF6E8] p-2 text-[14px] leading-6 text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/olaratha-da-comedy-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[37%] h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 32) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#4A1922] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/unfiltered-thoughts-burgundy-writing-page.png"
          alt="Delulu Is The Solulu - My Delulu Diary"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        <textarea
          value={um.getText("delulu_left")}
          onFocus={um.requestAuth}
          onChange={(e) => um.setText("delulu_left", e.target.value)}
          placeholder="Drop here..."
          aria-label="My Delulu Diary"
          className="absolute top-[35%] left-[18%] w-[65%] h-[55%] bg-[#F4EBD7] p-2 text-[14px] leading-6 text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
        />
      </div>
    );
  }

  if (page === 33) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#13294B] p-8 flex flex-col items-center justify-center overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/page_artwork/my-little-universe-section-cover.png"
          alt="My Little Universe"
          className="w-full h-full object-cover absolute inset-0"
        />
      </div>
    );
  }

  if (page === 34) {
    const captions = lu.getArray("screen_captions", 6);
    return (
      <div className="relative h-full min-h-[780px] bg-[#38422C] p-5 sm:p-6 flex flex-col overflow-hidden">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="font-aladin text-[26px] text-[#FAF3E6]">
            En Screen உலகம்!!
          </h3>
          <span className="text-[11px] italic text-[#E1A336]">
            Favourite movies, series, anime
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3.5 flex-1">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`scr-${idx}`}
              className={`bg-white p-2 rounded-[3px] shadow-md flex flex-col ${
                idx % 2 === 0 ? "-rotate-2" : "rotate-2"
              }`}
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`screen_${idx}`)}
                label={`Screen ${idx + 1}`}
                onUpload={(f) => lu.uploadPhoto(`screen_${idx}`, f)}
                onRemove={() => lu.removePhoto(`screen_${idx}`)}
                className="w-full flex-1 min-h-[115px]"
              />
              <input
                type="text"
                value={captions[idx]}
                onFocus={lu.requestAuth}
                onChange={(e) =>
                  lu.setArrayItem("screen_captions", 6, idx, e.target.value)
                }
                placeholder="Fill me in..."
                className="mt-1.5 text-center text-[11px] font-semibold text-[#682412] bg-transparent focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 35) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#642614] p-6 sm:p-7 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6]">
          If You Know Me, You Know
        </h3>
        <p className="text-[11.5px] italic text-[#E1A336] mb-3">
          Your signature favourites and habits
        </p>
        <WritingCard
          prompt="Your space to write"
          value={lu.getText("if_you_know_me")}
          onFocus={lu.requestAuth}
          onChange={(v) => lu.setText("if_you_know_me", v)}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/tom-and-jerry-cartoon-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-2 w-28 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 36) {
    const labels = lu.getArray("gaming_labels", 5);
    return (
      <div className="relative h-full min-h-[780px] bg-gradient-to-b from-[#5F228A] via-[#A91E79] to-[#D91B5C] p-5 sm:p-6 flex flex-col overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/stickers/gaming-moments-title-sticker.png"
          alt="Gaming Moments"
          className="w-60 h-auto object-contain mb-1"
        />
        <p className="text-[11px] italic text-white/90 mb-3">
          Every level-up, win, and little gaming memory deserves a place here.
        </p>
        <div className="grid grid-cols-3 gap-2.5 flex-1 items-center">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={`gm-${idx}`}
              className="rounded-xl border-2 border-[#00E5FF] bg-[#141126] p-1.5 flex flex-col shadow-lg"
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`gaming_${idx}`)}
                label={`Gaming ${idx + 1}`}
                onUpload={(f) => lu.uploadPhoto(`gaming_${idx}`, f)}
                onRemove={() => lu.removePhoto(`gaming_${idx}`)}
                className="w-full aspect-[3/4] rounded-md"
                darkBg={false}
              />
              <input
                type="text"
                value={labels[idx]}
                onFocus={lu.requestAuth}
                onChange={(e) =>
                  lu.setArrayItem("gaming_labels", 5, idx, e.target.value)
                }
                placeholder="Add"
                className="mt-1 text-center text-[10.5px] font-semibold text-white bg-transparent focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 37) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#965529] p-5 sm:p-6 flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-2 mb-3">
          <h3 className="font-aladin text-[26px] text-[#FAF3E6]">
            Fvrt Instagram Stories
          </h3>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/decorations/main-character-energy-heading.png"
            alt="Main Character Energy"
            className="w-28 h-auto object-contain"
          />
        </div>
        <div className="grid grid-cols-3 gap-3 flex-1 items-center">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`ig-${idx}`}
              className={`bg-white p-1.5 pb-3 rounded-[2px] shadow-md ${
                idx % 2 === 0 ? "-rotate-3" : "rotate-3"
              }`}
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`insta_${idx}`)}
                label={`Story ${idx + 1}`}
                onUpload={(f) => lu.uploadPhoto(`insta_${idx}`, f)}
                onRemove={() => lu.removePhoto(`insta_${idx}`)}
                className="w-full aspect-[3/4]"
                darkBg={false}
              />
              <div className="mt-1 text-[9px] text-[#682412] flex justify-between px-0.5">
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
      <div className="relative h-full min-h-[780px] bg-[#7892B5] flex flex-col items-center justify-center overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/page_artwork/the-year-i-lived-section-title.png"
          alt="The Year I Lived"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (page === 39) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#642614] p-6 sm:p-7 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6] mb-3">
          அட - Idhuvum kathukiten !!
        </h3>
        <WritingCard
          prompt="Enna kathukitta..."
          value={yl.getText("lessons_learned")}
          onFocus={yl.requestAuth}
          onChange={(v) => yl.setText("lessons_learned", v)}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/naangu-dhaan-villain-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-28 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 40) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#38422C] p-5 sm:p-6 flex flex-col justify-between overflow-hidden">
        <div>
          <h3 className="font-aladin text-[26px] text-[#FAF3E6] mb-3">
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
                  url={yl.getPhotoUrl(`people_${idx}`)}
                  label={`Person ${idx + 1}`}
                  onUpload={(f) => yl.uploadPhoto(`people_${idx}`, f)}
                  onRemove={() => yl.removePhoto(`people_${idx}`)}
                  className="w-full aspect-[4/5]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          <p className="text-[20px] italic text-[#E1A336] font-semibold mb-2">
            En-nenjil kudiyirukkum !!!
          </p>
          <WritingCard
            prompt="Yaaru adhu?"
            value={yl.getText("people_note")}
            onFocus={yl.requestAuth}
            onChange={(v) => yl.setText("people_note", v)}
          />
        </div>
      </div>
    );
  }

  if (page === 41) {
    const unexpected = yl.getArray("unexpected_things", 5);
    return (
      <div className="relative h-full min-h-[780px] bg-[#A74423] p-6 sm:p-7 flex flex-col justify-between overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6] mb-3">
          Things I didn&apos;t expect
        </h3>
        <div className="flex flex-col gap-3 flex-1 justify-center z-10">
          {unexpected.map((val, idx) => (
            <div
              key={`unexp-${idx}`}
              className={`w-[78%] rounded-[16px] bg-white border-2 border-[#1E1A17] px-4 py-2.5 shadow-md ${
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
                className="w-full bg-transparent text-[13px] text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none"
              />
            </div>
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/friends-hugging-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1 w-40 h-auto object-contain z-20"
        />
      </div>
    );
  }

  // Page 42 Left: Closing Seal
  return (
    <div className="relative h-full min-h-[780px] bg-[#5E2813] p-7 flex flex-col items-center justify-center text-center overflow-hidden">
      <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#E1A336]">
        2027 MEMORY JOURNAL
      </p>
      <h3 className="font-aladin text-[42px] text-[#FAF3E6] mt-2 leading-tight">
        The Year I Lived
      </h3>
      <p className="text-[14px] text-[#FAF3E6]/80 mt-3 max-w-[300px] leading-6">
        Every laugh, every lesson, every late-night thought — sealed in your
        2027 digital diary.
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
      <div className="relative h-full min-h-[780px] bg-[#38422C] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/unfiltered-things-writing-page.png"
          alt="Solla Nenachum"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        <textarea
          value={um.getText("solla_nenachum")}
          onFocus={um.requestAuth}
          onChange={(e) => um.setText("solla_nenachum", e.target.value)}
          placeholder="Type here..."
          aria-label="Solla Nenachum"
          className="absolute top-[24%] left-[13%] w-[67%] h-[57%] bg-[#FAF6E8] p-2 text-[14px] leading-6 text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
        />
        {/* Crisp high-res sticker overlay */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/motorcycle-quote-character-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[34%] h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 30) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#23335A] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/things-that-give-me-tension-writing-page.png"
          alt="Things that give me tension"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        <textarea
          value={um.getText("tension_notes")}
          onFocus={um.requestAuth}
          onChange={(e) => um.setText("tension_notes", e.target.value)}
          placeholder="- Enna tension? Spill it here..."
          aria-label="Things that give me tension"
          className="absolute top-[24%] left-[13%] w-[70%] h-[55%] bg-[#FAF6E8] p-2 text-[14px] leading-6 text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/tamil-comedy-quote-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[34%] h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 31) {
    const thoughts = um.getArray("two_am_thoughts", 6);
    const bubblePositions = [
      "top-[17.5%] left-[7.5%] w-[39%] h-[8.5%]",
      "top-[28.5%] left-[53.5%] w-[39%] h-[8.5%]",
      "top-[40.5%] left-[7.5%] w-[39%] h-[8.5%]",
      "top-[52%] left-[53%] w-[39%] h-[8.5%]",
      "top-[69%] left-[8%] w-[39%] h-[8.5%]",
      "top-[80.5%] left-[51.5%] w-[39%] h-[8.5%]",
    ];
    return (
      <div className="relative h-full min-h-[780px] bg-[#4B4C1E] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/2-am-thoughts-speech-bubble-page.png"
          alt="2 AM Thoughts"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        {thoughts.map((t, idx) => (
          <textarea
            key={`2am-${idx}`}
            value={t}
            onFocus={um.requestAuth}
            onChange={(e) =>
              um.setArrayItem("two_am_thoughts", 6, idx, e.target.value)
            }
            placeholder="What random thought is keeping you awake?"
            aria-label={`2 AM thought ${idx + 1}`}
            className={`absolute ${bubblePositions[idx]} bg-white px-2 py-1 text-[11px] leading-tight text-[#1E1A17] placeholder:text-[#8A8A8A] focus:outline-none resize-none`}
          />
        ))}
      </div>
    );
  }

  if (page === 32) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#4A1922] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/single_pages/unfiltered-thoughts-paper-writing-page.png"
          alt="Delulu continuation"
          className="w-full h-full object-fill select-none pointer-events-none"
        />
        <textarea
          value={um.getText("delulu_right")}
          onFocus={um.requestAuth}
          onChange={(e) => um.setText("delulu_right", e.target.value)}
          placeholder="More delulu dreams..."
          aria-label="My Delulu Diary continuation"
          className="absolute top-[10%] left-[16%] w-[72%] h-[70%] bg-[#F4EBD7] p-2 text-[14px] leading-6 text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/unfiltered-mind/stickers/i-have-no-desire-to-fit-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 right-0 w-[26%] h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 33) {
    const songTitles = lu.getArray("music_titles", 6);
    return (
      <div className="relative h-full min-h-[780px] bg-[#1E355E] p-5 sm:p-6 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/little-universe/decorations/vinyl-record-illustration.png"
            alt=""
            aria-hidden="true"
            className="w-16 h-auto object-contain"
          />
          <h3 className="font-aladin text-[28px] text-[#FAF3E6]">
            My Music World
          </h3>
        </div>
        <div className="grid grid-cols-3 gap-3 flex-1 items-center">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`mus-${idx}`}
              className="rounded-xl bg-white p-2 shadow-lg flex flex-col"
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`music_${idx}`)}
                label={`Track ${idx + 1}`}
                onUpload={(f) => lu.uploadPhoto(`music_${idx}`, f)}
                onRemove={() => lu.removePhoto(`music_${idx}`)}
                className="w-full aspect-square rounded-md bg-[#23395D]"
              />
              <input
                type="text"
                value={songTitles[idx]}
                onFocus={lu.requestAuth}
                onChange={(e) =>
                  lu.setArrayItem("music_titles", 6, idx, e.target.value)
                }
                placeholder="Song / Artist..."
                className="mt-1.5 text-[10.5px] font-semibold text-[#1E355E] bg-transparent focus:outline-none text-center"
              />
              <div className="mt-1 text-[10px] text-[#1E355E]/70 text-center select-none">
                ⏮ ▶ ⏭
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 34) {
    const comfortTexts = lu.getArray("comfort_texts", 5);
    return (
      <div className="relative h-full min-h-[780px] bg-[#38422C] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6]">
          En Comfort Zone
        </h3>
        <p className="text-[11px] italic text-[#E1A336] mb-3">
          Favourite food, coffee orders, snacks, restaurants and little things
          that make your day.
        </p>
        <div className="flex flex-col gap-3 flex-1 justify-between z-10">
          {[0, 1, 2, 3, 4].map((idx) => (
            <StarPhotoPillRow
              key={`cmf-${idx}`}
              textValue={comfortTexts[idx]}
              photoUrl={lu.getPhotoUrl(`comfort_${idx}`)}
              placeholder="Type Pannunga..."
              onFocus={lu.requestAuth}
              onTextChange={(v) =>
                lu.setArrayItem("comfort_texts", 5, idx, v)
              }
              onUpload={(f) => lu.uploadPhoto(`comfort_${idx}`, f)}
              onRemove={() => lu.removePhoto(`comfort_${idx}`)}
            />
          ))}
        </div>
      </div>
    );
  }

  if (page === 35) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#642614] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6]">
          My Style Diary
        </h3>
        <p className="text-[11px] italic text-[#E1A336] mb-3">
          Favourite outfits, fashion inspirations, accessories &amp; personal
          aesthetics.
        </p>
        <div className="grid grid-cols-3 gap-3 flex-1 items-center">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={`sty-${idx}`}
              className={`bg-white p-2 pb-5 rounded-[2px] shadow-md ${
                idx % 2 === 0 ? "-rotate-2" : "rotate-2"
              }`}
            >
              <ChapterPhotoButton
                url={lu.getPhotoUrl(`style_${idx}`)}
                label={`Style ${idx + 1}`}
                onUpload={(f) => lu.uploadPhoto(`style_${idx}`, f)}
                onRemove={() => lu.removePhoto(`style_${idx}`)}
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
      <div className="relative h-full min-h-[780px] bg-gradient-to-b from-[#5F228A] via-[#A91E79] to-[#233258] p-6 sm:p-7 flex flex-col overflow-hidden">
        <WritingCard
          prompt="Share your game story here..."
          value={lu.getText("gaming_story")}
          onFocus={lu.requestAuth}
          onChange={(v) => lu.setText("gaming_story", v)}
          className="max-h-[470px]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/page_artwork/my-drive-or-car-moments-page.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 w-full h-44 object-contain object-bottom z-10"
        />
      </div>
    );
  }

  if (page === 37) {
    const walkNotes = lu.getArray("walk_notes", 6);
    return (
      <div className="relative h-full min-h-[780px] bg-[#965529] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6]">
          Open-air Moments
        </h3>
        <p className="text-[11px] italic text-[#FAF3E6]/85 mb-3">
          Keep the memories of your peaceful walks alive
        </p>
        <div className="flex flex-col gap-2.5 flex-1 justify-center z-10">
          {walkNotes.map((w, idx) => (
            <div
              key={`walk-${idx}`}
              className={`w-[78%] rounded-[14px] bg-white border-2 border-[#1E1A17] px-3.5 py-2 shadow-md ${
                idx % 2 === 1 ? "self-end" : "self-start"
              }`}
            >
              <input
                type="text"
                value={w}
                onFocus={lu.requestAuth}
                onChange={(e) =>
                  lu.setArrayItem("walk_notes", 6, idx, e.target.value)
                }
                placeholder="Walk notes.."
                className="w-full bg-transparent text-[12px] text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none"
              />
            </div>
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/little-universe/decorations/travel-couple-illustration.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-2 w-32 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 38) {
    const victoryDates = yl.getArray("victory_dates", 3);
    return (
      <div className="relative h-full min-h-[780px] bg-[#1F355E] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6] mb-3">
          Little Victories
        </h3>
        <div className="grid grid-cols-12 gap-3 flex-1">
          <div className="col-span-8 flex flex-col">
            <WritingCard
              prompt="Type here..."
              value={yl.getText("little_victories")}
              onFocus={yl.requestAuth}
              onChange={(v) => yl.setText("little_victories", v)}
            />
          </div>
          <div className="col-span-4 flex flex-col justify-between gap-2.5">
            {[0, 1, 2].map((idx) => (
              <div
                key={`vic-${idx}`}
                className={`bg-white p-1.5 pb-2 rounded-[2px] shadow-md ${
                  idx % 2 === 0 ? "-rotate-3" : "rotate-3"
                }`}
              >
                <ChapterPhotoButton
                  url={yl.getPhotoUrl(`victories_${idx}`)}
                  label={`Victory ${idx + 1}`}
                  onUpload={(f) => yl.uploadPhoto(`victories_${idx}`, f)}
                  onRemove={() => yl.removePhoto(`victories_${idx}`)}
                  className="w-full aspect-square"
                />
                <input
                  type="text"
                  value={victoryDates[idx]}
                  onFocus={yl.requestAuth}
                  onChange={(e) =>
                    yl.setArrayItem("victory_dates", 3, idx, e.target.value)
                  }
                  placeholder="Date"
                  className="mt-1 w-full text-center text-[10px] text-[#682412] bg-transparent focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (page === 39) {
    const expTexts = yl.getArray("experiences_texts", 5);
    return (
      <div className="relative h-full min-h-[780px] bg-[#642614] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6] mb-3">
          Marakka Mudiyatha Experiences
        </h3>
        <div className="flex flex-col gap-3 flex-1 justify-between z-10">
          {[0, 1, 2, 3, 4].map((idx) => (
            <StarPhotoPillRow
              key={`exp-${idx}`}
              textValue={expTexts[idx]}
              photoUrl={yl.getPhotoUrl(`experiences_${idx}`)}
              placeholder="Type Pannunga..."
              onFocus={yl.requestAuth}
              onTextChange={(v) =>
                yl.setArrayItem("experiences_texts", 5, idx, v)
              }
              onUpload={(f) => yl.uploadPhoto(`experiences_${idx}`, f)}
              onRemove={() => yl.removePhoto(`experiences_${idx}`)}
            />
          ))}
        </div>
      </div>
    );
  }

  if (page === 40) {
    const achievements = yl.getArray("achievements", 10);
    return (
      <div className="relative h-full min-h-[780px] bg-[#38422C] p-5 sm:p-6 flex flex-col overflow-hidden">
        <h3 className="font-aladin text-[28px] text-[#FAF3E6] mb-3">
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
              className="h-14 rounded-[18px] bg-[#FAF3E6] border-2 border-[#1E1A17] px-3.5 text-[12px] text-[#1E1A17] placeholder:text-[#7A7A7A] shadow-[3px_3px_0_#1D1A18] focus:outline-none"
            />
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/year-lived/stickers/friends-character-duo-sticker.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-2 w-40 h-auto object-contain z-20"
        />
      </div>
    );
  }

  if (page === 41) {
    return (
      <div className="relative h-full min-h-[780px] bg-[#A74423] p-6 sm:p-7 flex flex-col overflow-hidden">
        <div className="flex-1 rounded-[18px] bg-[#FAF3E6] border-4 border-dashed border-[#A74423] p-6 shadow-md flex flex-col">
          <h3 className="font-aladin text-[26px] text-[#682412] tracking-wide mb-2">
            A LETTER YOUR FUTURE SELF
          </h3>
          <textarea
            value={yl.getText("future_letter")}
            onFocus={yl.requestAuth}
            onChange={(e) => yl.setText("future_letter", e.target.value)}
            placeholder="Start write here.."
            className="w-full flex-1 bg-transparent text-[15px] leading-7 text-[#1E1A17] placeholder:text-[#7A7A7A] focus:outline-none resize-none"
          />
        </div>
      </div>
    );
  }

  // Page 42 Right: Closing Quote Character Cover
  return (
    <div className="relative h-full min-h-[780px] bg-[#5E2813] flex items-center justify-center overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/year-lived/page_artwork/year-highlight-character-page.png"
        alt="Scratch your watches, wear your dresses, drive your car, live your life"
        className="w-full h-full object-cover"
      />
    </div>
  );
}
