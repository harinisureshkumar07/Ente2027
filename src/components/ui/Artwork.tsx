import React from "react";
import Image from "next/image";

export function SparkleIcon({
  className = "w-8 h-8",
  fill = "#E1A336",
  stroke = "#24170D",
}: {
  className?: string;
  fill?: string;
  stroke?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path
        d="M32 4C35 23 41 29 60 32C41 35 35 41 32 60C29 41 23 35 4 32C23 29 29 23 32 4Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Retro split-screen illustration for Login / Sign up / Forgot / OTP / Reset
 */
export function AuthCoupleArtwork() {
  return (
    <div className="relative w-full max-w-[460px] mx-auto select-none">
      <svg
        viewBox="0 0 460 410"
        className="w-full h-auto overflow-visible"
        aria-label="Illustrated Ente '27 memory keepers with camera, journal, and vintage sun arch"
      >
        {/* Soft Olive Background Card */}
        <rect
          x="18"
          y="215"
          width="115"
          height="145"
          rx="18"
          fill="#5C5C2A"
        />
        <rect
          x="338"
          y="132"
          width="74"
          height="180"
          rx="16"
          fill="#5C5C2A"
        />

        {/* Mustard Sunburst Arch */}
        <path
          d="M95 360 V175 C95 85 162 28 242 28 C322 28 386 85 386 175 V360 Z"
          fill="#E1A336"
        />
        {/* Sunburst Rays inside Arch */}
        <g opacity="0.34" fill="#FDF5E2">
          <polygon points="240,185 128,96 146,82" />
          <polygon points="240,185 168,66 190,56" />
          <polygon points="240,185 215,44 238,42" />
          <polygon points="240,185 262,43 285,48" />
          <polygon points="240,185 306,58 327,70" />
          <polygon points="240,185 344,86 362,102" />
          <polygon points="240,185 106,136 116,116" />
          <polygon points="240,185 370,122 378,144" />
        </g>

        {/* Gold Starburst Top Right */}
        <g transform="translate(362 56)">
          {Array.from({ length: 16 }).map((_, i) => (
            <ellipse
              key={i}
              cx="0"
              cy="-22"
              rx="2.6"
              ry="13"
              transform={`rotate(${i * 22.5})`}
              fill="#E1A336"
              stroke="#682412"
              strokeWidth="1"
            />
          ))}
          <circle cx="0" cy="0" r="6" fill="#E1A336" stroke="#682412" strokeWidth="1.2" />
        </g>

        {/* Left Character: Woman with Vintage Sunglasses & Camera */}
        <g transform="translate(96, 86)">
          {/* Hair back */}
          <path
            d="M42 48 C18 60 12 96 22 118 C36 105 42 98 48 96 Z"
            fill="#1D120D"
          />
          {/* Neck */}
          <path d="M56 102 L58 140 L84 140 L80 100 Z" fill="#F0B794" />
          <path d="M58 106 Q70 116 80 104" fill="#D48D69" />
          {/* Red Shirt */}
          <path
            d="M20 230 C26 168 42 138 68 134 C94 132 116 155 128 228 Z"
            fill="#C92A1E"
            stroke="#2B140C"
            strokeWidth="2"
          />
          <path
            d="M54 138 L70 165 L86 138"
            fill="#A11E15"
            stroke="#2B140C"
            strokeWidth="1.8"
          />
          {/* Face */}
          <path
            d="M44 52 C42 84 48 108 66 112 C86 116 98 96 98 68 C98 44 74 34 44 52 Z"
            fill="#F4C1A1"
            stroke="#2B140C"
            strokeWidth="1.8"
          />
          {/* Hair front */}
          <path
            d="M36 66 C34 32 62 18 86 24 C106 30 114 52 104 78 C96 58 84 48 66 50 C52 52 42 60 36 66 Z"
            fill="#1D120D"
          />
          {/* Sunglasses */}
          <circle cx="56" cy="70" r="11.5" fill="#2A1B14" stroke="#E1A336" strokeWidth="2.2" />
          <circle cx="82" cy="72" r="11" fill="#2A1B14" stroke="#E1A336" strokeWidth="2.2" />
          <line x1="67" y1="70" x2="72" y2="71" stroke="#E1A336" strokeWidth="2.2" />
          {/* Lips */}
          <path d="M54 96 Q62 101 69 96 Q62 93 54 96 Z" fill="#C92A1E" />
          {/* Vintage Camera */}
          <g transform="translate(8 158) rotate(-8)">
            <rect x="0" y="10" width="70" height="44" rx="7" fill="#D9D3C7" stroke="#2B140C" strokeWidth="2" />
            <rect x="0" y="24" width="70" height="24" fill="#3B3530" />
            <rect x="14" y="2" width="26" height="10" rx="3" fill="#B8B0A2" stroke="#2B140C" strokeWidth="1.8" />
            <circle cx="38" cy="34" r="14" fill="#1F1D1B" stroke="#E7DFD1" strokeWidth="3" />
            <circle cx="38" cy="34" r="8" fill="#3C4A4B" />
            <circle cx="35" cy="31" r="2.4" fill="#FFFFFF" opacity="0.8" />
          </g>
        </g>

        {/* Right Character: Man with Headphones & Diary */}
        <g transform="translate(216, 152)">
          {/* Neck & Shirt */}
          <path d="M54 88 L52 122 L82 122 L82 88 Z" fill="#E8A984" />
          <path
            d="M12 208 C16 146 42 118 72 118 C108 118 134 146 142 208 Z"
            fill="#B9271A"
            stroke="#2B140C"
            strokeWidth="2"
          />
          {/* Face */}
          <path
            d="M46 44 C44 74 52 96 72 98 C92 98 102 78 100 50 C96 28 62 24 46 44 Z"
            fill="#F2BC9B"
            stroke="#2B140C"
            strokeWidth="1.8"
          />
          {/* Messy Hair */}
          <path
            d="M36 56 C32 28 54 12 80 16 C104 20 116 42 108 66 C98 48 82 40 62 44 C48 46 40 52 36 56 Z"
            fill="#1D120D"
          />
          {/* Closed eyes & serene smile */}
          <path d="M56 60 Q62 64 68 60" fill="none" stroke="#2B140C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M78 61 Q84 65 90 61" fill="none" stroke="#2B140C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M64 80 Q73 85 81 80" fill="none" stroke="#8C3422" strokeWidth="2.2" strokeLinecap="round" />
          {/* Headphones */}
          <path
            d="M41 62 C36 22 104 20 103 62"
            fill="none"
            stroke="#26221F"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <rect x="32" y="54" width="14" height="26" rx="7" fill="#3B3530" stroke="#1A1512" strokeWidth="2" />
          <rect x="96" y="54" width="14" height="26" rx="7" fill="#3B3530" stroke="#1A1512" strokeWidth="2" />
          {/* Open Olive Book */}
          <g transform="translate(8 124) rotate(-8)">
            <path d="M0 10 L46 2 L46 64 L0 72 Z" fill="#5C5C2A" stroke="#241B12" strokeWidth="2" />
            <path d="M46 2 L94 12 L94 74 L46 64 Z" fill="#3B462E" stroke="#241B12" strokeWidth="2" />
            <path d="M46 4 L46 64" stroke="#FDF5E2" strokeWidth="2" />
          </g>
        </g>

        {/* Wax-Sealed Envelope Sticker */}
        <g transform="translate(52, 312) rotate(-14)">
          <rect x="0" y="0" width="78" height="54" rx="5" fill="#E8D8BC" stroke="#682412" strokeWidth="1.8" />
          <path d="M2 2 L39 30 L76 2" fill="#DFC9A4" stroke="#682412" strokeWidth="1.6" />
          <circle cx="39" cy="29" r="9" fill="#9E251A" stroke="#682412" strokeWidth="1.4" />
        </g>

        {/* Retro Smiley Sticker */}
        <g transform="translate(154, 344)">
          <circle cx="24" cy="24" r="24" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="20" fill="#E1A336" stroke="#2B140C" strokeWidth="2" />
          <ellipse cx="17" cy="19" rx="2.5" ry="4" fill="#2B140C" />
          <ellipse cx="31" cy="19" rx="2.5" ry="4" fill="#2B140C" />
          <path d="M13 28 Q24 38 35 28" fill="none" stroke="#2B140C" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* Sparkle Stickers */}
        <g transform="translate(32, 286)">
          <path d="M24 0 C27 16 32 21 48 24 C32 27 27 32 24 48 C21 32 16 27 0 24 C16 21 21 16 24 0 Z" fill="#E1A336" stroke="#24170D" strokeWidth="2" />
        </g>
        <g transform="translate(362, 240)">
          <path d="M22 0 C25 14 30 19 44 22 C30 25 25 30 22 44 C19 30 14 25 0 22 C14 19 19 14 22 0 Z" fill="#FFFFFF" />
          <path d="M22 4 C24 15 29 20 40 22 C29 24 24 29 22 40 C20 29 15 24 4 22 C15 20 20 15 22 4 Z" fill="#E1A336" stroke="#24170D" strokeWidth="2" />
        </g>
        <g transform="translate(358, 134)">
          <path d="M14 0 C16 9 19 12 28 14 C19 16 16 19 14 28 C12 19 9 16 0 14 C9 12 12 9 14 0 Z" fill="#FDF5E2" stroke="#24170D" strokeWidth="1.8" />
        </g>
        <g transform="translate(88, 250)">
          <path d="M11 0 C13 7 15 9 22 11 C15 13 13 15 11 22 C9 15 7 13 0 11 C7 9 9 7 11 0 Z" fill="#682412" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Refined quill feather pen + ink flourish matching header-hero-reference.png
 */
export function QuillFeatherArtwork({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 260"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Feather vane */}
      <path
        d="M158 14C126 22 92 48 68 84C52 108 42 134 38 158L48 164C64 150 88 134 108 112C118 100 124 88 128 76L116 82L133 62C142 46 151 29 158 14Z"
        fill="#BA8123"
        fillOpacity="0.68"
      />
      {/* Central quill shaft */}
      <path
        d="M156 16C116 62 72 124 34 190"
        stroke="#A46E1B"
        strokeOpacity="0.72"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Pen nib */}
      <path
        d="M34 190L24 218L44 196Z"
        fill="#A46E1B"
        fillOpacity="0.72"
      />
      <path
        d="M34 190L24 218L44 196L38 188Z"
        stroke="#925F13"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="33" cy="202" r="1.8" fill="#E1A336" />
      {/* Subtle ink loop below nib */}
      <path
        d="M24 219C48 228 96 232 106 218C112 208 92 202 74 208"
        stroke="#A46E1B"
        strokeOpacity="0.58"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Right-side couple illustration inside Mustard Diary Hero Banner
 * Uses original transparent PNG exports preserving proportions and right-edge placement.
 */
export function HeroCoupleArtwork() {
  return (
    <div
      className="relative w-full h-full select-none pointer-events-none"
      aria-hidden="true"
    >
      {/* Sunglasses character pinned flush right */}
      <Image
        src="/assets/ente/cover_character_sunglasses.png"
        alt="Woman wearing sunglasses in red shirt"
        width={254}
        height={547}
        priority
        unoptimized
        className="absolute right-0 bottom-0 h-[260px] sm:h-[390px] lg:h-[515px] w-auto object-contain object-bottom z-10"
      />
      {/* Headphones character overlapping front-left */}
      <Image
        src="/assets/ente/cover_character_headphones.png"
        alt="Young man listening to headphones in red shirt"
        width={438}
        height={407}
        priority
        unoptimized
        className="absolute right-[72px] sm:right-[112px] lg:right-[142px] bottom-0 h-[215px] sm:h-[320px] lg:h-[420px] w-auto object-contain object-bottom z-20"
      />
    </div>
  );
}

/**
 * Screen 1 — Chill Duck Spiral Notebook Cover
 * Layered from the exact supplied transparent WebP assets in ENTE_27_Cover_Page_Assets.
 */
export function ChillDuckCoverArtwork() {
  const rings = Array.from({ length: 16 }, (_, i) => i);

  return (
    <div className="relative w-full max-w-[590px] aspect-[590/719] mx-auto pl-[20px] select-none">
      {/* Subtle white inner page strip along left spiral binding edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[16px] top-[6px] bottom-[6px] w-[16px] rounded-l-[6px] bg-[#EFEFED] border-l border-[#D5D1C8] z-0"
      />

      {/* Left spiral double-loop black wire rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-5 bottom-5 z-30 flex flex-col justify-between"
      >
        {rings.map((ring) => (
          <div key={ring} className="flex items-center">
            <div className="w-[34px] h-[10px] rounded-full border-2 border-[#161311] bg-gradient-to-b from-[#3A342F] via-[#1B1714] to-[#0D0B0A] shadow-[0_1px_2px_rgba(0,0,0,0.5)]" />
            <div className="w-[8px] h-[8px] -ml-[5px] rounded-full bg-[#161311]" />
          </div>
        ))}
      </div>

      {/* Deep-brown hardcover (#682611) */}
      <div className="relative z-10 w-full h-full rounded-r-[20px] rounded-l-[8px] bg-[#682611] overflow-hidden shadow-[0_24px_50px_rgba(104,36,18,0.32)] border border-[#4E1A0A]">
        {/* Large Chill Duck with sunglasses pinned to left & bottom */}
        <Image
          src="/assets/ente/cover/cover-character-sunglasses.webp"
          alt="Chill duck wearing gold-rimmed sunglasses"
          width={583}
          height={799}
          priority
          unoptimized
          className="pointer-events-none select-none absolute left-0 bottom-0 h-[97%] w-auto max-w-none object-contain object-left-bottom z-10"
        />

        {/* ENTE '27 gold wordmark above CHILL */}
        <Image
          src="/assets/ente/cover/ente-27-wordmark.webp"
          alt="ENTE '27"
          width={115}
          height={26}
          priority
          unoptimized
          className="pointer-events-none select-none absolute right-[5.5%] top-[45%] w-[20.5%] h-auto object-contain z-20"
        />

        {/* Dusty-rose wavy CHILL lettering */}
        <Image
          src="/assets/ente/cover/cover-wave-typography.webp"
          alt="CHILL"
          width={327}
          height={415}
          priority
          unoptimized
          className="pointer-events-none select-none absolute right-[4.5%] bottom-[2.5%] w-[42%] h-auto object-contain z-10"
        />
      </div>
    </div>
  );
}

/**
 * Self Care Breakfast Bowl Illustration (used as default preset in Screen 2 Polaroid 2)
 */
export function SelfCarePresetIllustration() {
  return (
    <svg viewBox="0 0 200 180" className="w-full h-full object-cover" aria-hidden="true">
      {/* Marble / tabletop */}
      <rect width="200" height="180" fill="#E8ECEA" />
      <path d="M0 45 Q70 30 140 60 T200 40" fill="none" stroke="#D1D8D5" strokeWidth="4" />
      {/* Orange juice glass top-left */}
      <circle cx="38" cy="24" r="24" fill="#F29B1D" stroke="#FFFFFF" strokeWidth="3" />
      <circle cx="36" cy="22" r="18" fill="#FBB03B" />
      {/* Toast plate bottom-left */}
      <rect x="-10" y="96" width="74" height="62" rx="14" fill="#D2955A" stroke="#8C5828" strokeWidth="3" />
      <ellipse cx="32" cy="126" rx="18" ry="12" fill="#9BB563" />
      {/* Main yogurt / smoothie bowl */}
      <circle cx="116" cy="84" r="56" fill="#FFFFFF" stroke="#D5DBD8" strokeWidth="4" />
      <circle cx="116" cy="84" r="46" fill="#F7F5EE" />
      {/* Avocado slices */}
      <ellipse cx="90" cy="70" rx="14" ry="8" transform="rotate(-30 90 70)" fill="#7EB544" />
      <ellipse cx="86" cy="86" rx="14" ry="8" transform="rotate(-12 86 86)" fill="#96CA54" />
      {/* Blueberries & raspberries */}
      <circle cx="118" cy="64" r="7" fill="#32466B" />
      <circle cx="132" cy="72" r="7" fill="#2A3B59" />
      <circle cx="122" cy="80" r="6" fill="#C9334B" />
      <circle cx="138" cy="92" r="7" fill="#32466B" />
      {/* Banana slices */}
      <circle cx="106" cy="108" r="9" fill="#F4DFA2" stroke="#D8BE76" strokeWidth="2" />
      <circle cx="124" cy="112" r="9" fill="#F4DFA2" stroke="#D8BE76" strokeWidth="2" />
      {/* Orange slice bottom-right */}
      <circle cx="176" cy="134" r="22" fill="#F39221" stroke="#FDF5E2" strokeWidth="3" />
    </svg>
  );
}

/**
 * Profile Hero Character + "ennava irukum" Sticker
 * Uses the full-resolution transparent PNGs extracted from the Figma Profile Header SVG.
 */
export function ProfileHeroSticker() {
  return (
    <div className="relative w-[170px] sm:w-[215px] md:w-[240px] lg:w-[300px] xl:w-[330px] select-none pointer-events-none shrink-0">
      <Image
        src="/assets/ente/profile-tagline-ennava-irukum.png"
        alt="Ennava irukum"
        width={1920}
        height={368}
        priority
        unoptimized
        className="absolute right-[56%] md:right-[73%] bottom-[22%] md:bottom-[30%] w-[102%] md:w-[107.6%] max-w-none h-auto object-contain z-10"
      />
      <Image
        src="/assets/ente/profile-hero-character.png"
        alt="Profile hero character illustration"
        width={1024}
        height={1052}
        priority
        unoptimized
        className="relative z-0 block w-full h-auto object-contain object-bottom"
      />
    </div>
  );
}

/**
 * Profile Archive Card Sticker ("EDA MONE HAPPY ALLE?")
 * Uses the full-resolution 1024x1024 transparent PNG from the Download card assets.
 */
export function EdaMoneSticker() {
  return (
    <div className="relative flex items-end justify-center select-none pointer-events-none">
      <Image
        src="/assets/ente/profile-memory-card-illustration.png"
        alt="Eda mone happy alle character illustration"
        width={1024}
        height={1024}
        unoptimized
        className="w-[180px] sm:w-[200px] md:w-[213px] h-auto object-contain object-bottom"
      />
    </div>
  );
}
