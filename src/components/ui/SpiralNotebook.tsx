import React from "react";
import Image from "next/image";

interface SingleSpiralNotebookProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  ringsCount?: number;
  compact?: boolean;
}

export function SingleSpiralNotebook({
  children,
  className = "",
  contentClassName = "",
  ringsCount = 13,
  compact = false,
}: SingleSpiralNotebookProps) {
  const rings = Array.from({ length: ringsCount }, (_, i) => i);

  return (
    <div className={`relative select-text ${className}`}>
      {/* Stacked back pages edge (bottom & right) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-[10px] translate-y-[4px] rounded-[24px] bg-[#E5D9C3] border border-[#D4C4A8] shadow-xl"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-[5px] translate-y-[2px] rounded-[24px] bg-[#EFE5D2] border border-[#DFD0B5]"
      />

      {/* Left spiral wire column */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[18px] top-6 bottom-6 z-20 flex flex-col justify-between py-2"
      >
        {rings.map((ring) => (
          <div key={ring} className="relative flex items-center h-4">
            {/* Wire loop */}
            <div className="w-[34px] h-[9px] rounded-full border-[2.5px] border-[#2B2118] bg-gradient-to-b from-[#E7C675] via-[#B88933] to-[#4A3718] shadow-sm" />
            {/* Punched hole inside paper */}
            <div className="w-[10px] h-[10px] -ml-[6px] rounded-full bg-[#3A2A1D] ring-1 ring-[#D9CBB2]" />
          </div>
        ))}
      </div>

      {/* Main cream notebook page */}
      <div
        className={`relative z-10 h-full flex flex-col rounded-[24px] bg-[#FDF5E2] paper-grain border border-[#E7DAC1] shadow-[0_20px_50px_rgba(104,36,18,0.16)] ${
          compact ? "px-6 py-7 sm:px-8 sm:py-8" : "px-7 py-8 sm:px-11 sm:py-10"
        }`}
      >
        <div className={`pl-3 sm:pl-4 flex-1 min-h-0 flex flex-col ${contentClassName}`}>
          {children}
        </div>
      </div>
    </div>
  );
}

interface SpreadSpiralNotebookProps {
  leftPage: React.ReactNode;
  rightPage: React.ReactNode;
  className?: string;
  variant?: "olive-frame" | "edge-to-edge";
  leftSurfaceClassName?: string;
  rightSurfaceClassName?: string;
}

export function SpreadSpiralNotebook({
  leftPage,
  rightPage,
  className = "",
  variant = "olive-frame",
  leftSurfaceClassName = "",
  rightSurfaceClassName = "",
}: SpreadSpiralNotebookProps) {
  const rings = Array.from({ length: 14 }, (_, i) => i);

  if (variant === "edge-to-edge") {
    return (
      <div
        className={`relative w-full max-w-[1166px] mx-auto lg:h-[737px] lg:aspect-[1166/737] rounded-[10px] shadow-[0_26px_64px_rgba(40,26,15,0.34)] overflow-hidden ${className}`}
      >
        {/* Subtle center spine crease shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-10 bg-gradient-to-r from-black/0 via-black/25 to-black/0 z-20"
        />

        <div className="relative z-10 h-full grid grid-cols-1 lg:grid-cols-2 items-stretch">
          {/* Left Page */}
          <div className={`relative h-full flex flex-col overflow-hidden ${leftSurfaceClassName}`}>
            {leftPage}
          </div>

          {/* Center Spiral Spine (desktop) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col justify-between py-6 absolute left-1/2 -translate-x-1/2 top-0 bottom-0 z-30 pointer-events-none"
          >
            {rings.map((ring) => (
              <div key={ring} className="flex items-center">
                <div className="w-[36px] h-[10px] rounded-full border-[2.5px] border-[#191410] bg-gradient-to-b from-[#493E36] via-[#26201B] to-[#120E0B] shadow-[0_2px_4px_rgba(0,0,0,0.45)]" />
              </div>
            ))}
          </div>

          {/* Right Page */}
          <div className={`relative h-full flex flex-col overflow-hidden ${rightSurfaceClassName}`}>
            {rightPage}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full max-w-[1166px] mx-auto lg:h-[737px] lg:aspect-[1166/737] rounded-[10px] bg-[#3C462E] p-3 sm:p-5 shadow-[0_26px_64px_rgba(40,46,30,0.38)] overflow-hidden ${className}`}
    >
      {/* Supplied decorative arch stripes along outer & center edges */}
      <Image
        src="/assets/ente/decorative_arch_stripes.png"
        alt=""
        width={72}
        height={438}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 bottom-0 h-[72%] w-auto opacity-30 mix-blend-soft-light"
      />
      <Image
        src="/assets/ente/decorative_arch_stripes.png"
        alt=""
        width={72}
        height={438}
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute left-[45%] bottom-0 h-[76%] w-auto opacity-30 mix-blend-soft-light -scale-x-100"
      />
      <Image
        src="/assets/ente/decorative_arch_stripes.png"
        alt=""
        width={72}
        height={438}
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-[72%] w-auto opacity-30 mix-blend-soft-light -scale-x-100"
      />

      {/* Supplied yellow sparkle decorations behind center spine and right sheet */}
      <Image
        src="/assets/ente/decorative_yellow_stars.png"
        alt=""
        width={85}
        height={192}
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute left-[44.5%] top-12 w-20 h-auto z-0"
      />
      <Image
        src="/assets/ente/decorative_yellow_stars.png"
        alt=""
        width={85}
        height={192}
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute right-0 top-12 w-16 h-auto z-0 -scale-x-100"
      />

      {/* Subtle center spine crease shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-10 bg-gradient-to-r from-black/0 via-black/25 to-black/0 z-10"
      />

      <div className="relative z-10 h-full grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-0 items-stretch">
        {/* Left Page */}
        <div className="relative h-full lg:pr-6 flex flex-col overflow-hidden">{leftPage}</div>

        {/* Center Spiral Spine (desktop) */}
        <div
          aria-hidden="true"
          className="hidden lg:flex flex-col justify-between py-6 absolute left-1/2 -translate-x-1/2 top-0 bottom-0 z-30 pointer-events-none"
        >
          {rings.map((ring) => (
            <div key={ring} className="flex items-center">
              <div className="w-[36px] h-[10px] rounded-full border-[2.5px] border-[#191410] bg-gradient-to-b from-[#493E36] via-[#26201B] to-[#120E0B] shadow-[0_2px_4px_rgba(0,0,0,0.45)]" />
            </div>
          ))}
        </div>

        {/* Right Page */}
        <div className="relative h-full lg:pl-6 flex flex-col overflow-hidden">{rightPage}</div>
      </div>
    </div>
  );
}
