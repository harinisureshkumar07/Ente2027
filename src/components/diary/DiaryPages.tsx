"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  DiaryModuleMeta,
  MONTHS_2027,
  MONTH_BY_MONTH_THEMES,
  get2027CalendarCells,
  getPageMeta,
} from "@/src/lib/diary-modules";
import { DreamItemSlot, PolaroidSlot, useDiary } from "@/src/lib/diary-store";
import { resizeImageFileToDataUrl } from "@/src/lib/image-resize";
import {
  ChillDuckCoverArtwork,
  SelfCarePresetIllustration,
} from "@/src/components/ui/Artwork";
import { SpreadSpiralNotebook } from "@/src/components/ui/SpiralNotebook";
import { EnteButton } from "@/src/components/ui/EnteButton";

function PolaroidCard({
  slot,
  isAuthenticated,
  onRequireAuth,
  onChangeCaption,
  onUploadImage,
  onClearImage,
}: {
  slot: PolaroidSlot;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onChangeCaption: (caption: string) => void;
  onUploadImage: (file: File) => Promise<void>;
  onClearImage: () => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setIsUploading(true);
    try {
      await onUploadImage(file);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="relative bg-white p-2 pb-2.5 shadow-[0_6px_14px_rgba(0,0,0,0.28)] rounded-[2px] flex flex-col">
      {/* 3D Red Pushpin */}
      <div
        aria-hidden="true"
        className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#F24B3B] to-[#8F150C] border border-[#4D0B06] shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
      />

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="group relative w-full aspect-[4/3] bg-[#1F1B18] overflow-hidden flex items-center justify-center">
        <button
          type="button"
          disabled={isUploading}
          onClick={() => {
            if (!isAuthenticated) {
              onRequireAuth();
              return;
            }
            fileRef.current?.click();
          }}
          title="Upload photo to polaroid"
          className="relative w-full h-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E1A336] disabled:opacity-60"
        >
          {slot.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={slot.imageUrl}
              alt={slot.caption || "Moodboard photo"}
              className="w-full h-full object-cover"
            />
          ) : slot.presetTheme === "self-care" ? (
            <SelfCarePresetIllustration />
          ) : (
            <Image
              src="/assets/ente/photo_upload_folder_icon.png"
              alt="Add photo"
              width={52}
              height={49}
              className="w-11 h-auto transition-transform duration-200 group-hover:scale-110"
            />
          )}
          <span className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-end justify-center pb-1.5 opacity-0 group-hover:opacity-100">
            <span className="text-[10px] font-semibold bg-[#FDF5E2] text-[#682412] px-2 py-0.5 rounded-full shadow">
              {isUploading
                ? "Uploading..."
                : slot.imageUrl
                  ? "Change photo"
                  : "Upload photo"}
            </span>
          </span>
        </button>

        {slot.imageUrl && !isUploading && (
          <button
            type="button"
            aria-label="Remove polaroid photo"
            onClick={(e) => {
              e.stopPropagation();
              if (!isAuthenticated) {
                onRequireAuth();
                return;
              }
              void onClearImage();
            }}
            className="absolute top-1 right-1 z-20 w-5 h-5 rounded-full bg-black/65 text-white text-[12px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
          >
            ×
          </button>
        )}
      </div>

      <input
        type="text"
        value={slot.caption}
        aria-label="Polaroid caption"
        onChange={(e) => {
          if (!isAuthenticated) {
            onRequireAuth();
            return;
          }
          onChangeCaption(e.target.value);
        }}
        placeholder="Fill me in..."
        className={`mt-1.5 w-full text-center text-[11px] font-medium bg-transparent truncate focus:outline-none ${
          slot.caption && slot.caption !== "Fill me in..."
            ? "text-[#752112] font-semibold border-b border-transparent focus:border-[#B95023]"
            : "text-[#6B665C] underline underline-offset-2 decoration-[#6B665C]/60 focus:text-[#682412]"
        }`}
      />
    </div>
  );
}

export function PageOneCover({
  onOpenBook,
}: {
  onOpenBook?: () => void;
}) {
  const { setCurrentPage } = useDiary();
  const handleOpen = () => {
    if (onOpenBook) {
      onOpenBook();
    } else {
      setCurrentPage(2);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-3">
      <div
        onClick={handleOpen}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpen();
          }
        }}
        title="Click or swipe to flip open your 2027 diary"
        className="group relative w-full max-w-[590px] cursor-pointer transition-all duration-300 [transform-style:preserve-3d] hover:[transform:perspective(1200px)_rotateY(-9deg)_translateY(-6px)] active:scale-[0.99]"
      >
        {/* Subtle stacked white page edges peeking from right/bottom */}
        <div
          aria-hidden="true"
          className="absolute inset-y-[3px] left-[20px] right-0 translate-x-[8px] translate-y-[4px] rounded-r-[20px] bg-[#EFE5D2] border border-[#D4C4A8] shadow-md"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-[2px] left-[20px] right-0 translate-x-[4px] translate-y-[2px] rounded-r-[20px] bg-[#FDF5E2] border border-[#DFD0B5]"
        />

        <div className="relative z-10">
          <ChillDuckCoverArtwork />
        </div>

        {/* Interactive corner peel cue on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 z-30 rounded-full bg-[#FDF5E2]/95 border border-[#682412]/30 px-3 py-1 text-[11px] font-semibold text-[#682412] shadow-md opacity-0 group-hover:opacity-100 transition-all"
        >
          Click to open book →
        </div>
      </div>

      <p className="mt-5 text-[13px] text-[#6B665C]">
        Touch or click the diary cover to flip open <span className="font-semibold text-[#682412]">Page 02</span>
      </p>
    </div>
  );
}

/**
 * Page 2 Left & Right faces separated so the 3D cover-open and page-turn
 * engine can place them on opposite sides of a turning 3D leaf.
 */
export function PageTwoLeft() {
  const {
    authStatus,
    pages,
    requestGuestAuth,
    savePolaroidCaption,
    uploadPolaroidImage,
    clearPolaroidImage,
  } = useDiary();
  const isAuthenticated = authStatus === "authenticated";

  return (
    <div className="relative flex flex-col h-full justify-between px-2 sm:px-4 py-2">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[22px] sm:text-[26px] font-bold text-[#FFF8E9] tracking-tight flex items-center gap-2">
          <span>நம்ம</span>
          <span className="font-amaranth">2027-era</span>
          <span aria-hidden="true" className="text-[20px]">
            🧿
          </span>
        </h3>
      </div>

      <div className="relative flex gap-3 items-stretch pb-4 sm:pb-6">
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 flex-1">
          {pages.polaroids.map((slot, idx) => (
            <PolaroidCard
              key={slot.id}
              slot={slot}
              isAuthenticated={isAuthenticated}
              onRequireAuth={() => requestGuestAuth(2)}
              onChangeCaption={(caption) => savePolaroidCaption(idx, caption)}
              onUploadImage={async (file) => {
                await uploadPolaroidImage(idx, file);
              }}
              onClearImage={async () => {
                await clearPolaroidImage(idx);
              }}
            />
          ))}
        </div>

        {/* Vertical Moodboard label + purple shirt character pointing */}
        <div className="hidden sm:flex flex-col items-center justify-end pb-24 w-7 shrink-0">
          <span
            className="font-amatic text-[24px] font-bold tracking-[0.22em] text-[#FFF8E9]/90"
            style={{ writingMode: "vertical-rl" }}
          >
            Moodboard
          </span>
        </div>

        <Image
          src="/assets/ente/book_character_purple_shirt.png"
          alt=""
          width={143}
          height={141}
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute -right-4 -bottom-5 w-28 h-auto z-20 select-none"
        />
      </div>
    </div>
  );
}

export function PageTwoRight() {
  const { authStatus, pages, saveUnManasuText, requestGuestAuth } = useDiary();

  return (
    <div className="relative flex flex-col h-full px-2 sm:px-4 py-2">
      <h3 className="font-aladin text-[28px] sm:text-[32px] text-[#FFF8E9] mb-3 tracking-wide">
        Un Manasu ena soludhu...
      </h3>

      <div className="relative flex-1 min-h-[430px] rounded-[24px] bg-[#FDF5E2] paper-grain p-5 sm:p-6 shadow-inner flex flex-col">
        <div className="flex items-start gap-2.5 flex-1">
          <Image
            src="/assets/ente/writing_area_leaf_icon.png"
            alt=""
            width={28}
            height={35}
            aria-hidden="true"
            className="w-6 h-auto shrink-0 mt-0.5 select-none"
          />
          <textarea
            value={pages.unManasuText}
            onChange={(e) => {
              if (authStatus !== "authenticated") {
                requestGuestAuth(2);
                return;
              }
              saveUnManasuText(e.target.value);
            }}
            placeholder="Type here..."
            aria-label="Un Manasu reflection"
            className="w-full h-full min-h-[360px] bg-transparent text-[16px] leading-7 text-[#682412] placeholder:text-[#6B665C] placeholder:underline placeholder:underline-offset-4 focus:outline-none resize-none"
          />
        </div>

        {/* Supplied two-people illustration tucked at bottom right */}
        <Image
          src="/assets/ente/book_character_two_people.png"
          alt=""
          width={187}
          height={136}
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute -right-2 -bottom-4 w-40 h-auto z-20 select-none"
        />
      </div>
    </div>
  );
}

export function PageTwoMoodboardSpread() {
  return (
    <SpreadSpiralNotebook
      leftPage={<PageTwoLeft />}
      rightPage={<PageTwoRight />}
    />
  );
}

function DreamItemStrip({
  item,
  isAuthenticated,
  onRequireAuth,
  onChangeText,
  onUploadImage,
  onClearImage,
}: {
  item: DreamItemSlot;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onChangeText: (text: string) => void;
  onUploadImage: (file: File) => Promise<void>;
  onClearImage: () => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const loadImageFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setIsUploading(true);
    try {
      await onUploadImage(file);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
          void loadImageFile(file);
        }
      }}
      className={`group relative w-full aspect-[438/111] flex items-center transition-transform ${
        isDragging ? "scale-[1.03]" : ""
      }`}
    >
      <Image
        src="/assets/ente/resolutions/resolution-star-note-field.webp"
        alt=""
        fill
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none object-fill"
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void loadImageFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="relative z-10 w-full flex items-center gap-1.5 px-3.5 sm:px-4">
        {item.imageUrl && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Change dropped photo"
            className="relative w-7 h-7 rounded-[8px] overflow-hidden border border-[#642711]/40 shrink-0 cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.text || "Dream keepsake"}
              className="w-full h-full object-cover"
            />
          </button>
        )}
        <input
          type="text"
          value={item.text}
          aria-label="Dream item"
          onChange={(e) => {
            if (!isAuthenticated) {
              onRequireAuth();
              return;
            }
            onChangeText(e.target.value);
          }}
          placeholder="Drop it here.."
          className={`min-w-0 flex-1 bg-transparent text-[11px] sm:text-[12px] font-medium focus:outline-none ${
            item.text
              ? "text-[#24211F] font-semibold"
              : "text-[#24211F] placeholder:text-[#7A7269] placeholder:underline placeholder:underline-offset-2"
          }`}
        />
        {item.imageUrl ? (
          <button
            type="button"
            disabled={isUploading}
            aria-label="Remove dropped photo"
            onClick={() => {
              if (!isAuthenticated) {
                onRequireAuth();
                return;
              }
              void onClearImage();
            }}
            className="text-[11px] text-[#7A7269] hover:text-[#642711] px-1 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer disabled:opacity-40"
          >
            ×
          </button>
        ) : (
          <button
            type="button"
            disabled={isUploading}
            onClick={() => {
              if (!isAuthenticated) {
                onRequireAuth();
                return;
              }
              fileRef.current?.click();
            }}
            title="Drop or upload a photo"
            className="text-[10px] font-semibold text-[#642711]/70 hover:text-[#642711] px-1 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shrink-0 cursor-pointer disabled:opacity-40"
          >
            {isUploading ? "..." : "+pic"}
          </button>
        )}
      </div>
    </div>
  );
}

function PageThreeResolutionsLeft() {
  const { authStatus, pages, saveResolutionText, requestGuestAuth } = useDiary();
  const resolutions = pages.resolutions;

  const updateResolution = (idx: number, val: string) => {
    if (authStatus !== "authenticated") {
      requestGuestAuth(3);
      return;
    }
    saveResolutionText(idx, val);
  };

  return (
    <div className="relative bg-[#B84F24] min-h-[680px] lg:min-h-[750px] px-6 sm:px-9 pt-7 pb-6 flex flex-col overflow-hidden">
      {/* Supplied decorative botanical layers */}
      <Image
        src="/assets/ente/resolutions/resolution-peach-botanical-left-decoration.webp"
        alt=""
        width={132}
        height={298}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-0 top-[25%] w-[82px] sm:w-[98px] h-auto object-contain z-0"
      />
      <Image
        src="/assets/ente/resolutions/resolution-peach-leaf-decoration.webp"
        alt=""
        width={159}
        height={439}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-0 top-0 w-[96px] sm:w-[118px] h-auto object-contain z-0"
      />
      <Image
        src="/assets/ente/resolutions/resolution-olive-leaf-decoration.webp"
        alt=""
        width={139}
        height={243}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-0 bottom-12 w-[92px] sm:w-[114px] h-auto object-contain z-0"
      />
      <Image
        src="/assets/ente/resolutions/resolution-small-botanical-corner.webp"
        alt=""
        width={62}
        height={83}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-0 bottom-0 w-[44px] sm:w-[54px] h-auto object-contain z-0"
      />

      <h3 className="relative z-10 font-aladin text-[28px] sm:text-[32px] text-[#FFF5E3] tracking-wide mb-3.5">
        Resolution ena-bhaa
      </h3>

      {/* 5 Star-Corner Resolution Note Fields */}
      <div className="relative z-10 flex flex-col gap-3 flex-1 justify-between pb-2">
        {resolutions.map((text, idx) => {
          const offsetClass =
            idx === 0
              ? "mr-3 sm:mr-9"
              : idx === 1
                ? "ml-2 sm:ml-4 mr-1 sm:mr-4"
                : idx === 2
                  ? "mr-2 sm:mr-5"
                  : idx === 3
                    ? "ml-2 sm:ml-4 mr-1 sm:mr-4"
                    : "mr-3 sm:mr-8";
          return (
            <div
              key={idx}
              className={`relative w-full aspect-[438/111] flex items-stretch ${offsetClass}`}
            >
              <Image
                src="/assets/ente/resolutions/resolution-star-note-field.webp"
                alt=""
                fill
                unoptimized
                aria-hidden="true"
                className="pointer-events-none select-none object-fill"
              />
              <textarea
                value={text}
                onChange={(e) => updateResolution(idx, e.target.value)}
                placeholder="Type Pannunga..."
                aria-label={`Resolution ${idx + 1}`}
                className={`relative z-10 w-full h-full bg-transparent px-5 sm:px-6 py-3 sm:py-3.5 text-[11.5px] sm:text-[12.5px] leading-[1.45] text-[#24211F] placeholder:text-[#7A7269] placeholder:underline placeholder:underline-offset-2 focus:outline-none resize-none ${
                  idx === 4 ? "pr-28 sm:pr-36" : ""
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* SOLLLLUUU! Two-Character Duo tucked bottom-right near spine */}
      <Image
        src="/assets/ente/resolutions/resolution-character-duo-solluu.webp"
        alt="SOLLLLUUU!"
        width={232}
        height={136}
        unoptimized
        className="pointer-events-none select-none absolute right-0 bottom-0 w-[162px] sm:w-[198px] h-auto object-contain z-20"
      />
    </div>
  );
}

function PageThreeResolutionsRight() {
  const {
    authStatus,
    pages,
    requestGuestAuth,
    saveDreamText,
    uploadDreamImage,
    clearDreamImage,
  } = useDiary();
  const isAuthenticated = authStatus === "authenticated";
  const leftCol = pages.dreamItems.slice(0, 5);
  const rightCol = pages.dreamItems.slice(5, 10);

  return (
    <div className="relative bg-[#B84F24] min-h-[680px] lg:min-h-[750px] px-6 sm:px-8 pt-6 pb-6 flex flex-col overflow-hidden">
      {/* Subtle peach organic wave near bottom-left spine matching reference */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 200"
        className="pointer-events-none select-none absolute left-0 bottom-0 w-[135px] sm:w-[155px] h-auto z-0"
      >
        <path
          d="M0 78C38 72 64 112 96 138C128 164 155 154 172 198L0 198Z"
          fill="#F5B49C"
          opacity="0.88"
        />
        <path
          d="M28 52C26 95 44 142 54 198"
          stroke="#642711"
          strokeWidth="1.2"
          fill="none"
          opacity="0.55"
        />
      </svg>

      {/* Top-right Decorative DREAM lettering */}
      <Image
        src="/assets/ente/resolutions/resolution-dream-lettering.webp"
        alt="DREAM"
        width={225}
        height={215}
        unoptimized
        className="pointer-events-none select-none absolute right-2 top-0 w-[135px] sm:w-[172px] h-auto object-contain z-0"
      />

      {/* Bottom-right Red Vintage Car */}
      <Image
        src="/assets/ente/resolutions/resolution-red-vintage-car.webp"
        alt="Vintage red car"
        width={221}
        height={372}
        unoptimized
        className="pointer-events-none select-none absolute right-0 bottom-0 w-[138px] sm:w-[172px] h-auto object-contain z-0"
      />

      {/* Tamil Heading: ஒரு நாள் Sondhamaagum!.. */}
      <div className="relative z-10 pt-1 pl-1 sm:pl-2">
        <Image
          src="/assets/ente/resolutions/resolution-tamil-heading.webp"
          alt="Oru naal Sondhamaagum!.."
          width={279}
          height={67}
          unoptimized
          className="w-[185px] sm:w-[232px] h-auto object-contain select-none"
        />
      </div>

      {/* Staggered Two-Column Dream & Drop-it-here Strips */}
      <div className="relative z-10 mt-6 flex-1 grid grid-cols-2 gap-4 sm:gap-5 items-start">
        <div className="flex flex-col gap-6 sm:gap-8">
          {leftCol.map((item, idx) => (
            <DreamItemStrip
              key={item.id}
              item={item}
              isAuthenticated={isAuthenticated}
              onRequireAuth={() => requestGuestAuth(3)}
              onChangeText={(text) => saveDreamText(idx, text)}
              onUploadImage={async (file) => {
                await uploadDreamImage(idx, file);
              }}
              onClearImage={async () => {
                await clearDreamImage(idx);
              }}
            />
          ))}
        </div>

        <div className="flex flex-col gap-6 sm:gap-8 pt-14 sm:pt-16">
          {rightCol.map((item, idx) => (
            <DreamItemStrip
              key={item.id}
              item={item}
              isAuthenticated={isAuthenticated}
              onRequireAuth={() => requestGuestAuth(3)}
              onChangeText={(text) => saveDreamText(idx + 5, text)}
              onUploadImage={async (file) => {
                await uploadDreamImage(idx + 5, file);
              }}
              onClearImage={async () => {
                await clearDreamImage(idx + 5);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function PageFourManifestationLeft() {
  const { authStatus, pages, saveTravelText, requestGuestAuth } = useDiary();
  const bubbles = pages.payanamBubbles;

  const updateBubble = (idx: number, val: string) => {
    if (authStatus !== "authenticated") {
      requestGuestAuth(4);
      return;
    }
    saveTravelText(idx, val);
  };

  return (
    <div className="relative bg-[#FFF5E3] min-h-[680px] lg:min-h-[750px] px-5 sm:px-7 pt-5 pb-6 flex flex-col overflow-hidden">
      {/* Top-left torn postcard corner + camera sticker */}
      <Image
        src="/assets/ente/manifestation/manifestation-torn-postcard-paper.webp"
        alt=""
        width={166}
        height={169}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-0 top-0 w-[108px] sm:w-[132px] h-auto object-contain z-0"
      />
      <Image
        src="/assets/ente/manifestation/manifestation-memories-camera-sticker.webp"
        alt="Memories camera"
        width={111}
        height={84}
        unoptimized
        className="pointer-events-none select-none absolute left-4 sm:left-6 top-1 w-[78px] sm:w-[94px] h-auto object-contain z-20"
      />

      {/* Right-edge torn paper edge along spiral spine */}
      <Image
        src="/assets/ente/manifestation/manifestation-torn-paper-edge.webp"
        alt=""
        width={47}
        height={676}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-0 top-0 bottom-0 h-full w-[26px] sm:w-[34px] object-cover z-20"
      />

      {/* Middle-right botanical sprig + shooting star doodle */}
      <Image
        src="/assets/ente/manifestation/manifestation-beige-botanical-sprig.webp"
        alt=""
        width={98}
        height={175}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-3 bottom-[168px] w-[72px] sm:w-[86px] h-auto object-contain z-0"
      />
      <Image
        src="/assets/ente/manifestation/manifestation-shooting-star-doodle.webp"
        alt=""
        width={101}
        height={83}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-0 bottom-[162px] w-[76px] sm:w-[92px] h-auto object-contain z-0"
      />

      {/* Lower-left vintage newspaper + lower-right torn texture & steam train */}
      <Image
        src="/assets/ente/manifestation/manifestation-vintage-newspaper-collage.webp"
        alt=""
        width={355}
        height={199}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-0 bottom-0 w-[235px] sm:w-[275px] h-auto object-contain z-0"
      />
      <Image
        src="/assets/ente/manifestation/manifestation-torn-paper-texture-strip.webp"
        alt=""
        width={320}
        height={130}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-0 bottom-0 w-[220px] sm:w-[260px] h-auto object-contain z-0"
      />
      <Image
        src="/assets/ente/manifestation/manifestation-vintage-steam-train.webp"
        alt="Vintage steam train"
        width={205}
        height={191}
        unoptimized
        className="pointer-events-none select-none absolute right-0 bottom-0 w-[155px] sm:w-[185px] h-auto object-contain z-10"
      />

      {/* Heading: Oru naal, Oru Payanam ! */}
      <h3 className="relative z-10 pl-24 sm:pl-28 pt-1 font-aladin text-[25px] sm:text-[30px] text-[#642711] tracking-wide mb-4">
        Oru naal, Oru Payanam !
      </h3>

      {/* 5 Staggered Speech-Bubble Fields */}
      <div className="relative z-10 flex flex-col gap-3 flex-1 pb-6">
        {bubbles.map((text, idx) => {
          const alignClass =
            idx === 0
              ? "self-start ml-2 sm:ml-4"
              : idx === 1
                ? "self-end mr-4 sm:mr-10"
                : idx === 2
                  ? "self-start ml-2 sm:ml-4"
                  : idx === 3
                    ? "self-end mr-3 sm:mr-7"
                    : "self-start ml-2 sm:ml-4";

          return (
            <div
              key={idx}
              className={`relative w-[68%] sm:w-[59%] aspect-[273/114] ${alignClass}`}
            >
              <Image
                src="/assets/ente/manifestation/manifestation-speech-bubble-field.webp"
                alt=""
                fill
                unoptimized
                aria-hidden="true"
                className="pointer-events-none select-none object-fill"
              />
              <textarea
                value={text}
                onChange={(e) => updateBubble(idx, e.target.value)}
                placeholder="Enga Ponum"
                aria-label={`Travel destination ${idx + 1}`}
                className="relative z-10 w-full h-full bg-transparent px-4 sm:px-5 pt-3.5 sm:pt-4 pb-6 text-[11.5px] sm:text-[12.5px] leading-[1.4] text-[#25231F] placeholder:text-[#7A7269] placeholder:underline placeholder:underline-offset-2 focus:outline-none resize-none"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PageFourManifestationRight() {
  const { authStatus, pages, saveManifestationWish, requestGuestAuth } =
    useDiary();

  return (
    <div className="relative bg-gradient-to-b from-[#123F70] to-[#082D56] min-h-[680px] lg:min-h-[750px] px-4 sm:px-6 pt-5 pb-6 flex flex-col overflow-hidden">
      {/* Hanging top-left evil eye charm + bottom sunburst evil eye medallion */}
      <Image
        src="/assets/ente/manifestation/manifestation-blue-evil-eye-medallion.webp"
        alt=""
        width={583}
        height={711}
        unoptimized
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-left-bottom z-0"
      />

      {/* Vertical cursive caption with evil eye beside spiral */}
      <Image
        src="/assets/ente/manifestation/manifestation-vertical-caption-evil-eye.webp"
        alt="Manifest um Pannuvom work um Pannuvom"
        width={50}
        height={208}
        unoptimized
        className="pointer-events-none select-none absolute left-2 sm:left-3 bottom-[108px] w-[32px] sm:w-[40px] h-auto object-contain z-10"
      />

      <h3 className="relative z-10 text-center pl-8 font-aladin text-[28px] sm:text-[34px] text-white tracking-wide mb-3">
        11:11 Manifestation
      </h3>

      {/* Cream Wish Panel with Organic Teal Border */}
      <div className="relative z-10 ml-10 sm:ml-12 mr-2 sm:mr-3 flex-1 flex items-center justify-center">
        <div className="relative w-full max-w-[430px] aspect-[453/579] flex">
          <Image
            src="/assets/ente/manifestation/manifestation-wish-paper-panel.webp"
            alt=""
            fill
            unoptimized
            aria-hidden="true"
            className="pointer-events-none select-none object-contain"
          />
          <div className="relative z-10 w-full h-full px-6 sm:px-8 pt-6 sm:pt-8 pb-7 flex items-start gap-2.5">
            <Image
              src="/assets/ente/manifestation/manifestation-blue-feather-icon.png"
              alt=""
              width={28}
              height={35}
              unoptimized
              aria-hidden="true"
              className="w-5 sm:w-6 h-auto shrink-0 mt-0.5 select-none"
            />
            <textarea
              value={pages.manifestationWish}
              onChange={(e) => {
                if (authStatus !== "authenticated") {
                  requestGuestAuth(4);
                  return;
                }
                saveManifestationWish(e.target.value);
              }}
              placeholder="A little wish corner..."
              aria-label="11:11 Manifestation wish corner"
              className="w-full h-full bg-transparent text-[13.5px] sm:text-[14.5px] leading-7 text-[#25231F] placeholder:text-[#25231F]/80 placeholder:underline placeholder:underline-offset-4 focus:outline-none resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function BeforeYearLeftPage({ page }: { page: number }) {
  const { pages, updatePages } = useDiary();

  if (page === 3) {
    return <PageThreeResolutionsLeft />;
  }

  if (page === 4) {
    return <PageFourManifestationLeft />;
  }

  if (page === 5) {
    return (
      <div className="rounded-[20px] bg-[#FDF5E2] paper-grain p-6 sm:p-7 h-full flex flex-col gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-[2px] text-[#B95023] uppercase">
            PAGE 05 · CULTURE SHELF
          </p>
          <h3 className="font-aladin text-[32px] text-[#682412] mt-1">
            Reading, Films &amp; Soundtrack
          </h3>
        </div>
        <div>
          <label className="text-[14px] font-semibold text-[#682412] block mb-1.5">
            Books &amp; Films Wishlist
          </label>
          <textarea
            rows={4}
            value={pages.booksAndFilms}
            onChange={(e) =>
              updatePages((prev) => ({
                ...prev,
                booksAndFilms: e.target.value,
              }))
            }
            className="w-full rounded-[16px] border border-[#682412] bg-white p-3.5 text-[15px] text-[#682412] focus:outline-none focus:border-[#B95023]"
          />
        </div>
        <div>
          <label className="text-[14px] font-semibold text-[#682412] block mb-1.5">
            2027 Soundtrack &amp; Artists
          </label>
          <textarea
            rows={4}
            value={pages.soundtrack2027}
            onChange={(e) =>
              updatePages((prev) => ({
                ...prev,
                soundtrack2027: e.target.value,
              }))
            }
            className="w-full rounded-[16px] border border-[#682412] bg-white p-3.5 text-[15px] text-[#682412] focus:outline-none focus:border-[#B95023]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] bg-[#FDF5E2] paper-grain p-6 sm:p-7 h-full flex flex-col justify-between">
      <div>
        <p className="text-[11px] font-bold tracking-[2px] text-[#B95023] uppercase">
          PAGE 06 · TIME CAPSULE
        </p>
        <h3 className="font-aladin text-[32px] text-[#682412] mt-1 mb-2">
          3 Predictions for 2027
        </h3>
        <p className="text-[14px] text-[#3B462E] mb-4">
          Guess what will surprise you most by December 2027.
        </p>
        <div className="flex flex-col gap-3">
          {pages.predictions.map((pred, idx) => (
            <div key={idx} className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#E1A336] text-[#682412] font-bold text-[13px] flex items-center justify-center shrink-0">
                0{idx + 1}
              </span>
              <input
                type="text"
                value={pred}
                onChange={(e) => {
                  const next: [string, string, string] = [
                    ...pages.predictions,
                  ] as [string, string, string];
                  next[idx] = e.target.value;
                  updatePages((prev) => ({ ...prev, predictions: next }));
                }}
                className="flex-1 rounded-[14px] border border-[#682412] bg-white px-3.5 py-2 text-[14px] text-[#682412] focus:outline-none focus:border-[#B95023]"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-[16px] bg-[#E1A336]/20 border border-[#E1A336] p-4">
        <p className="text-[12px] font-bold uppercase tracking-wider text-[#682412]">
          Next Up: Month by Month Timeline (Pages 07–30)
        </p>
        <p className="text-[13px] text-[#3B462E] mt-1">
          Flip to Page 07 to start logging your January–December 2027 dates!
        </p>
      </div>
    </div>
  );
}

function BeforeYearRightPage({ page }: { page: number }) {
  const { pages, updatePages } = useDiary();

  if (page === 3) {
    return <PageThreeResolutionsRight />;
  }

  if (page === 4) {
    return <PageFourManifestationRight />;
  }

  if (page === 5) {
    return (
      <div className="rounded-[20px] bg-[#FDF5E2] paper-grain p-6 sm:p-7 h-full flex flex-col">
        <p className="text-[11px] font-bold tracking-[2px] text-[#B95023] uppercase">
          THANKFUL HEART
        </p>
        <h3 className="font-aladin text-[32px] text-[#682412] mt-1 mb-3">
          Gratitude Anchors
        </h3>
        <textarea
          value={pages.gratitudeAnchors}
          onChange={(e) =>
            updatePages((prev) => ({
              ...prev,
              gratitudeAnchors: e.target.value,
            }))
          }
          placeholder="People, places, and tiny everyday things I never want to take for granted..."
          className="w-full flex-1 min-h-[280px] rounded-[16px] border border-[#682412] bg-white p-4 text-[16px] leading-7 text-[#682412] focus:outline-none focus:border-[#B95023] resize-none"
        />
      </div>
    );
  }

  return (
    <div className="rounded-[20px] bg-[#FDF5E2] paper-grain p-6 sm:p-7 h-full flex flex-col">
      <h3 className="font-aladin text-[32px] text-[#682412] mb-3">
        Letter to December 2027 Me
      </h3>
      <textarea
        value={pages.futureLetter}
        onChange={(e) =>
          updatePages((prev) => ({ ...prev, futureLetter: e.target.value }))
        }
        className="w-full flex-1 min-h-[300px] rounded-[16px] border border-[#682412] bg-white p-4 text-[16px] leading-7 text-[#682412] focus:outline-none focus:border-[#B95023] resize-none"
      />
    </div>
  );
}

function CalendarDayCard({
  day,
  note,
  monthName,
  isSelected,
  onSelect,
  onChangeNote,
  onRequireAuth,
  isAuthenticated,
}: {
  day: number | null;
  note: string;
  monthName: string;
  isSelected: boolean;
  onSelect: () => void;
  onChangeNote: (val: string) => void;
  onRequireAuth: () => void;
  isAuthenticated: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  if (day === null) {
    return (
      <div className="relative h-full min-h-[78px] sm:min-h-[88px] rounded-[14px] bg-[#FAF3E6] shadow-[0_2px_6px_rgba(0,0,0,0.18)] flex items-center justify-center select-none">
        <span
          aria-hidden="true"
          className="absolute -top-1 left-3 w-1 h-2.5 rounded-full bg-[#7A6B62]"
        />
        <span
          aria-hidden="true"
          className="absolute -top-1 right-3 w-1 h-2.5 rounded-full bg-[#7A6B62]"
        />
        <span className="font-belanosima text-[22px] sm:text-[26px] text-[#DED4C8]">
          --
        </span>
      </div>
    );
  }

  const hasText = note.trim().length > 0;

  return (
    <div
      onClick={() => {
        onSelect();
        if (!isAuthenticated) {
          onRequireAuth();
          return;
        }
        textareaRef.current?.focus();
      }}
      className={`group relative h-full min-h-[78px] sm:min-h-[88px] rounded-[14px] bg-[#FAF3E6] shadow-[0_2px_6px_rgba(0,0,0,0.2)] p-2 transition-all flex flex-col justify-center cursor-text ${
        isSelected ? "ring-2 ring-[#E1A336]" : "hover:ring-1 hover:ring-[#E1A336]/70"
      }`}
    >
      <span
        aria-hidden="true"
        className="absolute -top-1 left-3 w-1 h-2.5 rounded-full bg-[#7A6B62]"
      />
      <span
        aria-hidden="true"
        className="absolute -top-1 right-3 w-1 h-2.5 rounded-full bg-[#7A6B62]"
      />

      {/* Date watermark when empty, small corner badge when caption exists */}
      <span
        className={`pointer-events-none select-none transition-all ${
          hasText
            ? "absolute top-1 right-1.5 text-[9.5px] font-bold text-[#682412]/55"
            : "font-belanosima text-[24px] sm:text-[28px] text-[#DED4C8] text-center leading-none group-focus-within:opacity-15"
        }`}
      >
        {String(day).padStart(2, "0")}
      </span>

      <textarea
        ref={textareaRef}
        rows={3}
        maxLength={90}
        value={note}
        aria-label={`${monthName} ${day}, 2027 caption`}
        onFocus={() => {
          onSelect();
          if (!isAuthenticated) {
            onRequireAuth();
          }
        }}
        onChange={(e) => {
          if (!isAuthenticated) {
            onRequireAuth();
            return;
          }
          onChangeNote(e.target.value);
        }}
        placeholder="Type..."
        className={`relative z-10 w-full h-full bg-transparent text-[10.5px] sm:text-[11px] leading-[1.25] font-semibold text-[#1E1A17] placeholder:text-[#9A8F84] resize-none focus:outline-none overflow-hidden ${
          hasText ? "opacity-100" : "opacity-0 focus:opacity-100"
        }`}
      />
    </div>
  );
}

function PhotoDumpFilmstripSlot({
  imageUrl,
  slotNumber,
  isAuthenticated,
  onRequireAuth,
  onUpload,
  onRemove,
}: {
  imageUrl: string | null;
  slotNumber: number;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setIsUploading(true);
    try {
      await onUpload(file);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="group relative w-full aspect-[4/3] bg-white/35 overflow-hidden flex items-center justify-center rounded-[2px]">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
      <button
        type="button"
        disabled={isUploading}
        onClick={() => {
          if (!isAuthenticated) {
            onRequireAuth();
            return;
          }
          fileRef.current?.click();
        }}
        aria-label={`Upload photo dump ${slotNumber}`}
        className="w-full h-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E1A336]"
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={`Photo dump ${slotNumber}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <Image
            src="/assets/ente/photo_upload_folder_icon.png"
            alt="Add photo"
            width={44}
            height={41}
            className="w-8 sm:w-9 h-auto transition-transform duration-200 group-hover:scale-110"
          />
        )}
      </button>
      {imageUrl && !isUploading && (
        <button
          type="button"
          aria-label={`Remove photo ${slotNumber}`}
          onClick={(e) => {
            e.stopPropagation();
            if (!isAuthenticated) {
              onRequireAuth();
              return;
            }
            onRemove();
          }}
          className="absolute top-1 right-1 z-20 w-5 h-5 rounded-full bg-black/70 text-white text-[12px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
        >
          ×
        </button>
      )}
    </div>
  );
}

function getSplitWeekRows(monthIndex: number): Array<{
  left: Array<number | null>;
  right: Array<number | null>;
}> {
  const cells = get2027CalendarCells(monthIndex);
  const rows: Array<{ left: Array<number | null>; right: Array<number | null> }> = [];
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    rows.push({
      left: week.slice(0, 3),
      right: week.slice(3, 7),
    });
  }
  return rows;
}

function MonthTimelineLeftPage({
  monthIndex,
  half,
  pageNumber,
}: {
  monthIndex: number;
  half: "calendar" | "reflection";
  pageNumber: number;
}) {
  const {
    authStatus,
    pages,
    updateMonth,
    uploadMonthPhoto,
    clearMonthPhoto,
    requestGuestAuth,
  } = useDiary();
  const monthMeta = MONTHS_2027[monthIndex] ?? MONTHS_2027[0];
  const theme = MONTH_BY_MONTH_THEMES[monthIndex] ?? MONTH_BY_MONTH_THEMES[0];
  const monthData = pages.months[monthIndex];
  const selectedDay = monthData?.selectedDay ?? 1;
  const rows = getSplitWeekRows(monthIndex);
  const isAuthenticated = authStatus === "authenticated";

  const handlePhotoDumpUpload = async (slotIdx: number, file: File) => {
    const res = await uploadMonthPhoto(monthIndex, slotIdx, file);
    if (!res.ok) {
      // Fallback to local resized data URL if backend table isn't migrated yet
      try {
        const dataUrl = await resizeImageFileToDataUrl(file);
        const next = [...(monthData?.photoDump ?? Array(8).fill(null))];
        next[slotIdx] = dataUrl;
        updateMonth(monthIndex, { photoDump: next });
      } catch {
        // ignore
      }
    }
  };

  const handlePhotoDumpRemove = (slotIdx: number) => {
    void clearMonthPhoto(monthIndex, slotIdx);
    const next = [...(monthData?.photoDump ?? Array(8).fill(null))];
    next[slotIdx] = null;
    updateMonth(monthIndex, { photoDump: next });
  };

  if (half === "calendar") {
    return (
      <div
        className="relative h-full min-h-[719px] px-4 py-6 sm:px-6 sm:py-7 flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: theme.bgHex }}
      >
        {/* Subtle decorative background artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35 mix-blend-soft-light bg-cover bg-left"
          style={{ backgroundImage: `url("${theme.calendarBg}")` }}
        />

        <div className="relative z-10 flex items-stretch gap-3 sm:gap-4 flex-1">
          {/* Vertical Month Label */}
          <div className="flex items-center justify-center w-10 sm:w-14 shrink-0 py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={theme.labelImage}
              alt={monthMeta.name}
              className="max-h-[420px] w-auto object-contain drop-shadow"
            />
          </div>

          {/* SUN MON TUE columns */}
          <div className="flex-1 flex flex-col">
            <div className="grid grid-cols-3 gap-3 text-center mb-3">
              {["SUN", "MON", "TUE"].map((dayLabel) => (
                <span
                  key={dayLabel}
                  className="font-amatic text-[24px] sm:text-[26px] font-bold tracking-wider text-[#FAF3E6]"
                >
                  {dayLabel}
                </span>
              ))}
            </div>

            <div className="flex flex-col gap-3 flex-1 justify-between">
              {rows.map((row, rIdx) => (
                <div key={`left-row-${rIdx}`} className="grid grid-cols-3 gap-3 flex-1">
                  {row.left.map((day, cIdx) => (
                    <CalendarDayCard
                      key={`l-${rIdx}-${cIdx}`}
                      day={day}
                      note={day ? monthData?.dayNotes?.[day] ?? "" : ""}
                      monthName={monthMeta.name}
                      isSelected={day === selectedDay}
                      isAuthenticated={isAuthenticated}
                      onRequireAuth={() => requestGuestAuth(pageNumber)}
                      onSelect={() => {
                        if (day) updateMonth(monthIndex, { selectedDay: day });
                      }}
                      onChangeNote={(val) => {
                        if (!day) return;
                        updateMonth(monthIndex, {
                          dayNotes: {
                            ...(monthData?.dayNotes ?? {}),
                            [day]: val,
                          },
                        });
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Page 2 Left: Photo Dump (8 filmstrip slots)
  const photoDump = monthData?.photoDump ?? Array(8).fill(null);

  return (
    <div
      className="relative h-full min-h-[719px] px-5 py-6 sm:px-7 sm:py-7 flex flex-col justify-between overflow-hidden"
      style={{ backgroundColor: theme.bgHex }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35 mix-blend-soft-light bg-cover bg-left"
        style={{ backgroundImage: `url("${theme.spreadBg}")` }}
      />

      {/* Top-right Photo Dump Title */}
      <div className="relative z-10 flex justify-end pr-2 sm:pr-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/month-by-month/decorations/photo-dump-title.png"
          alt="Photo Dump"
          className="w-32 sm:w-40 h-auto object-contain"
        />
      </div>

      {/* Two Tilted Filmstrips (4 + 4 slots) */}
      <div className="relative z-10 grid grid-cols-2 gap-4 sm:gap-5 items-center my-2 px-1 sm:px-3">
        <div className="bg-[#0D0B0A] p-2.5 sm:p-3 rounded-[4px] shadow-xl -rotate-2 flex flex-col gap-2.5">
          {[0, 1, 2, 3].map((slotIdx) => (
            <PhotoDumpFilmstripSlot
              key={`film-a-${slotIdx}`}
              slotNumber={slotIdx + 1}
              imageUrl={photoDump[slotIdx] ?? null}
              isAuthenticated={isAuthenticated}
              onRequireAuth={() => requestGuestAuth(pageNumber)}
              onUpload={(file) => handlePhotoDumpUpload(slotIdx, file)}
              onRemove={() => handlePhotoDumpRemove(slotIdx)}
            />
          ))}
        </div>

        <div className="bg-[#0D0B0A] p-2.5 sm:p-3 rounded-[4px] shadow-xl rotate-1 translate-y-3 flex flex-col gap-2.5">
          {[4, 5, 6, 7].map((slotIdx) => (
            <PhotoDumpFilmstripSlot
              key={`film-b-${slotIdx}`}
              slotNumber={slotIdx + 1}
              imageUrl={photoDump[slotIdx] ?? null}
              isAuthenticated={isAuthenticated}
              onRequireAuth={() => requestGuestAuth(pageNumber)}
              onUpload={(file) => handlePhotoDumpUpload(slotIdx, file)}
              onRemove={() => handlePhotoDumpRemove(slotIdx)}
            />
          ))}
        </div>
      </div>

      {/* Decorative stickers */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/month-by-month/decorations/sunglasses-collage.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none relative z-10 w-16 sm:w-20 h-auto object-contain -mt-4"
      />
    </div>
  );
}

function MonthTimelineRightPage({
  monthIndex,
  half,
  pageNumber,
}: {
  monthIndex: number;
  half: "calendar" | "reflection";
  pageNumber: number;
}) {
  const { authStatus, pages, updateMonth, requestGuestAuth } = useDiary();
  const monthMeta = MONTHS_2027[monthIndex] ?? MONTHS_2027[0];
  const theme = MONTH_BY_MONTH_THEMES[monthIndex] ?? MONTH_BY_MONTH_THEMES[0];
  const monthData = pages.months[monthIndex];
  const selectedDay = monthData?.selectedDay ?? 1;
  const rows = getSplitWeekRows(monthIndex);
  const isAuthenticated = authStatus === "authenticated";

  if (half === "calendar") {
    return (
      <div
        className="relative h-full min-h-[719px] px-4 py-6 sm:px-6 sm:py-7 flex flex-col justify-between overflow-hidden"
        style={{ backgroundColor: theme.bgHex }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35 mix-blend-soft-light bg-cover bg-right"
          style={{ backgroundImage: `url("${theme.calendarBg}")` }}
        />

        <div className="relative z-10 flex-1 flex flex-col pl-1 sm:pl-2">
          <div className="grid grid-cols-4 gap-3 text-center mb-3">
            {["WED", "THU", "FRI", "SAT"].map((dayLabel) => (
              <span
                key={dayLabel}
                className="font-amatic text-[24px] sm:text-[26px] font-bold tracking-wider text-[#FAF3E6]"
              >
                {dayLabel}
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-3 flex-1 justify-between">
            {rows.map((row, rIdx) => (
              <div key={`right-row-${rIdx}`} className="grid grid-cols-4 gap-3 flex-1">
                {row.right.map((day, cIdx) => (
                  <CalendarDayCard
                    key={`r-${rIdx}-${cIdx}`}
                    day={day}
                    note={day ? monthData?.dayNotes?.[day] ?? "" : ""}
                    monthName={monthMeta.name}
                    isSelected={day === selectedDay}
                    isAuthenticated={isAuthenticated}
                    onRequireAuth={() => requestGuestAuth(pageNumber)}
                    onSelect={() => {
                      if (day) updateMonth(monthIndex, { selectedDay: day });
                    }}
                    onChangeNote={(val) => {
                      if (!day) return;
                      updateMonth(monthIndex, {
                        dayNotes: {
                          ...(monthData?.dayNotes ?? {}),
                          [day]: val,
                        },
                      });
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Page 2 Right: Monthly MIND - கதை
  return (
    <div
      className="relative h-full min-h-[719px] px-5 py-6 sm:px-8 sm:py-7 flex flex-col overflow-hidden"
      style={{ backgroundColor: theme.bgHex }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35 mix-blend-soft-light bg-cover bg-right"
        style={{ backgroundImage: `url("${theme.spreadBg}")` }}
      />

      {/* Heading: Monthly MIND – கதை */}
      <div className="relative z-10 mb-3 pl-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/month-by-month/decorations/monthly-mind-title-tamil.png"
          alt="Monthly MIND - கதை"
          className="h-7 sm:h-8 w-auto object-contain"
        />
      </div>

      {/* Cream Reflection Paper */}
      <div className="relative z-10 flex-1 rounded-[26px] bg-[#FAF3E6] p-5 sm:p-6 shadow-md flex flex-col">
        <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#1E1A17] mb-2">
          <span aria-hidden="true">✒️</span>
          <span className="underline underline-offset-2">Type here...</span>
        </div>

        <textarea
          value={monthData?.reflection ?? ""}
          onFocus={() => {
            if (!isAuthenticated) {
              requestGuestAuth(pageNumber);
            }
          }}
          onChange={(e) => {
            if (!isAuthenticated) {
              requestGuestAuth(pageNumber);
              return;
            }
            updateMonth(monthIndex, { reflection: e.target.value });
          }}
          placeholder={`Write your ${monthMeta.name} 2027 story...`}
          className="w-full flex-1 min-h-[280px] bg-transparent text-[15px] leading-7 text-[#1E1A17] placeholder:text-[#7A7A7A]/70 focus:outline-none resize-none"
        />

        {/* Bottom-right botanical leaf sticker */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/month-by-month/decorations/botanical-leaves.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-2 -right-2 w-24 sm:w-28 h-auto object-contain"
        />
      </div>
    </div>
  );
}

export function SpreadLeftPage({ page }: { page: number }) {
  if (page <= 2) return <PageTwoLeft />;
  if (page <= 6) return <BeforeYearLeftPage page={page} />;
  const meta = getPageMeta(page);
  return (
    <MonthTimelineLeftPage
      monthIndex={meta.monthIndex ?? 0}
      half={meta.monthHalf ?? "calendar"}
      pageNumber={page}
    />
  );
}

export function SpreadRightPage({ page }: { page: number }) {
  if (page <= 2) return <PageTwoRight />;
  if (page <= 6) return <BeforeYearRightPage page={page} />;
  const meta = getPageMeta(page);
  return (
    <MonthTimelineRightPage
      monthIndex={meta.monthIndex ?? 0}
      half={meta.monthHalf ?? "calendar"}
      pageNumber={page}
    />
  );
}

export function OpenBookSpreadView({ page }: { page: number }) {
  const isEdgeToEdge = page === 3 || page === 4 || (page >= 7 && page <= 30);
  return (
    <SpreadSpiralNotebook
      variant={isEdgeToEdge ? "edge-to-edge" : "olive-frame"}
      leftPage={<SpreadLeftPage page={page} />}
      rightPage={<SpreadRightPage page={page} />}
    />
  );
}

export function UpcomingModulePreview({
  moduleMeta,
  onReturnToActive,
}: {
  moduleMeta: DiaryModuleMeta;
  onReturnToActive: () => void;
}) {
  return (
    <SpreadSpiralNotebook
      leftPage={
        <div className="rounded-[20px] bg-[#FDF5E2] paper-grain p-6 sm:p-8 h-full flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#E1A336] px-3.5 py-1 text-[11px] font-bold tracking-[0.14em] text-[#682412] uppercase">
              FUTURE MODULE SLOT
            </span>
            <h3 className="font-aladin text-[38px] text-[#682412] mt-3 leading-tight">
              {moduleMeta.title}
            </h3>
            <p className="text-[15px] text-[#3B462E] mt-2 leading-6">
              {moduleMeta.upcomingSummary}
            </p>
          </div>

          <div className="mt-6 rounded-[16px] border border-[#682412]/25 bg-white p-4">
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#B95023]">
              Reserved Spread Range
            </p>
            <p className="font-amaranth text-[26px] font-bold text-[#682412] mt-0.5">
              Pages {moduleMeta.pageStart} – {moduleMeta.pageEnd}
            </p>
            <p className="text-[13px] text-[#6B665C] mt-1">
              Ready to plug into the Ente &rsquo;27 module registry (`src/lib/diary-modules.ts`).
            </p>
          </div>
        </div>
      }
      rightPage={
        <div className="rounded-[20px] bg-[#FDF5E2] paper-grain p-6 sm:p-8 h-full flex flex-col justify-between">
          <div>
            <h4 className="font-aladin text-[30px] text-[#682412]">
              What&rsquo;s Planned Here
            </h4>
            <ul className="mt-4 flex flex-col gap-3">
              {(moduleMeta.upcomingFeatures ?? []).map((feat, i) => (
                <li
                  key={feat}
                  className="flex items-center gap-3 rounded-[14px] bg-white border border-[#682412]/20 px-4 py-3"
                >
                  <span className="w-7 h-7 rounded-full bg-[#5C5C2A] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                    0{i + 1}
                  </span>
                  <span className="text-[15px] font-medium text-[#682412]">
                    {feat}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-[#682412]/15 flex justify-end">
            <EnteButton type="button" onClick={onReturnToActive}>
              Back to Active Pages (1 – 30)
            </EnteButton>
          </div>
        </div>
      }
    />
  );
}
