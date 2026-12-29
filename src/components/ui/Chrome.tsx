"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useDiary } from "@/src/lib/diary-store";
import { UserOutlineIcon } from "./Icons";

interface TopNavProps {
  activeTab: "home" | "profile" | "subscription";
  variant?: "mustard" | "burnt-orange" | "cream";
}

export function TopNav({ activeTab, variant = "mustard" }: TopNavProps) {
  const { authStatus, user } = useDiary();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (authStatus !== "authenticated" || !user.id) {
      return () => {
        cancelled = true;
      };
    }
    fetch("/api/admin/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { isAdmin: false }))
      .then((body: { isAdmin?: boolean }) => {
        if (!cancelled) {
          setIsAdmin(body.isAdmin === true);
        }
      })
      .catch(() => {
        if (!cancelled) setIsAdmin(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authStatus, user.id]);

  const showAdminButton = authStatus === "authenticated" && isAdmin;

  const logoColor =
    variant === "burnt-orange" ? "text-[#FDF5E2]" : "text-[#682412]";
  const inactiveText =
    variant === "burnt-orange"
      ? "text-[#FDF5E2] hover:bg-white/15"
      : "text-[#682412] hover:bg-[#682412]/10";

  const activePillClass =
    variant === "burnt-orange"
      ? "bg-[#3B462E] text-white"
      : "bg-[#682412] text-white";

  return (
    <header className="relative z-20 w-full max-w-[1320px] mx-auto px-5 sm:px-10 lg:px-14 pt-6 sm:pt-7 flex items-center justify-between no-print">
      <Link
        href="/"
        className={`font-aladin text-[28px] sm:text-[32px] leading-none tracking-[0.06em] ${logoColor} hover:opacity-90 transition-opacity`}
      >
        ENTE &rsquo;27
      </Link>

      <nav
        className="flex items-center gap-3 sm:gap-5"
        aria-label="Primary navigation"
      >
        <Link
          href="/"
          className={`inline-flex items-center justify-center px-5 h-9 rounded-[14px] text-[15px] sm:text-[16px] font-medium transition-colors ${
            activeTab === "home" ? activePillClass : inactiveText
          }`}
        >
          Home
        </Link>

        <Link
          href="/profile"
          className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-[14px] text-[15px] sm:text-[16px] font-medium transition-colors ${
            activeTab === "profile" ? activePillClass : inactiveText
          }`}
        >
          <UserOutlineIcon className="w-4 h-4" />
          <span>Profile</span>
        </Link>

        {showAdminButton && (
          <Link
            href="/admin/analytics"
            className={`inline-flex items-center px-4 h-9 rounded-[14px] text-[14px] sm:text-[15px] font-semibold border transition-colors ${
              variant === "burnt-orange"
                ? "border-[#FDF5E2]/60 text-[#FDF5E2] hover:bg-white/15"
                : "border-[#682412]/40 bg-[#FDF5E2]/80 text-[#682412] hover:bg-[#FDF5E2]"
            }`}
          >
            Admin
          </Link>
        )}
      </nav>
    </header>
  );
}

export function EnteFooter() {
  return (
    <footer className="w-full bg-[#3B462E] text-white mt-auto no-print">
      <div className="max-w-[1220px] mx-auto px-6 sm:px-10 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-[18px] font-bold text-[#E1A336] leading-tight">
            Ente 2027
          </p>
          <p className="text-[14px] text-[#FDF5E2]/90 mt-1">
            &ldquo;Your little universe, your memories , your 2027&rdquo;
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-1.5">
          <span className="inline-flex items-center rounded-full bg-[#682412] px-3.5 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#FDF5E2] uppercase">
            MEMORY JOURNAL ED.
          </span>
          <p className="text-[12px] text-[#FDF5E2]/75">
            &copy; Ente 2027 Digital Diary.
          </p>
        </div>
      </div>
    </footer>
  );
}
