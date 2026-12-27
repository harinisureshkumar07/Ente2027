"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useDiary } from "@/src/lib/diary-store";
import { EnteFooter, TopNav } from "@/src/components/ui/Chrome";
import { EnteButton } from "@/src/components/ui/EnteButton";
import { SparkleIcon } from "@/src/components/ui/Artwork";

function formatMb(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(2);
}

interface SamplePlan {
  id: string;
  name: string;
  badge?: string;
  priceSample: string;
  storageLabel: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

const SAMPLE_PLANS: SamplePlan[] = [
  {
    id: "free",
    name: "Free Memories",
    badge: "Current Plan",
    priceSample: "₹0 / year",
    storageLabel: "100 MB Storage",
    description:
      "Included free for every Ente '27 diary account to write your story and save your favourite moments.",
    features: [
      "100 MB private cloud photo storage",
      "All 42 interactive Ente '27 diary pages",
      "Autosave & Supabase encrypted sync",
      "Download your 2027 diary anytime",
    ],
  },
  {
    id: "plus",
    name: "Little Universe Plus",
    badge: "Sample Plan",
    priceSample: "₹149 / year",
    storageLabel: "2 GB Storage",
    description:
      "Sample placeholder tier for users who need extra space for monthly photo dumps and Polaroids.",
    features: [
      "2 GB private cloud photo storage",
      "Extra space for Month by Month photo dumps",
      "Priority media backup & sync",
      "All Free Memories features included",
    ],
    highlighted: true,
  },
  {
    id: "forever",
    name: "Forever Archive",
    badge: "Sample Plan",
    priceSample: "₹299 / year",
    storageLabel: "10 GB Storage",
    description:
      "Sample placeholder tier for heavy memory keepers across every chapter of Ente '27.",
    features: [
      "10 GB private cloud photo storage",
      "Room for every photo dump & Polaroid wall",
      "Long-term 2027 archive preservation",
      "Priority support & future diary editions",
    ],
  },
];

export function SubscriptionScreen() {
  const { authStatus, storageUsage } = useDiary();
  const [selectedSamplePlan, setSelectedSamplePlan] = useState<string | null>(
    null
  );

  const usedMb = formatMb(storageUsage.usedBytes);
  const quotaMb = Math.round(storageUsage.quotaBytes / (1024 * 1024));
  const usedPct = Math.min(
    100,
    Math.round((storageUsage.usedBytes / Math.max(1, storageUsage.quotaBytes)) * 100)
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FDF5E2] text-[#2B251F]">
      <div className="bg-[#DF9E34] pb-10 rounded-b-[36px] shadow-[0_10px_30px_rgba(104,36,18,0.12)]">
        <TopNav activeTab="subscription" variant="mustard" />

        <div className="max-w-[1120px] mx-auto px-5 sm:px-10 pt-8 pb-2 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#682412] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FDF5E2] mb-3">
              <SparkleIcon className="w-3.5 h-3.5 text-[#E1A336]" />
              <span>Storage &amp; Subscription</span>
            </div>
            <h1 className="font-aladin text-[36px] sm:text-[46px] leading-tight text-[#682412]">
              Expand Your Ente &rsquo;27 Storage
            </h1>
            <p className="mt-2 max-w-[620px] text-[15px] text-[#4E2311]/90">
              Every account includes <strong>100 MB</strong> of free private
              photo storage. Below is a sample subscription layout — final
              pricing and checkout will be updated soon.
            </p>
          </div>

          <div className="w-full md:w-[340px] rounded-[20px] bg-[#FDF5E2] border border-[#682412]/15 p-5 shadow-md">
            <div className="flex items-center justify-between text-[13px] font-semibold text-[#682412]">
              <span>Your Cloud Storage</span>
              <span className="uppercase tracking-wider text-[11px] px-2 py-0.5 rounded-full bg-[#DF9E34]/25">
                {storageUsage.subscriptionTier}
              </span>
            </div>
            <p className="mt-2 text-[22px] font-bold text-[#2B251F]">
              {usedMb} MB{" "}
              <span className="text-[14px] font-normal text-[#6B665C]">
                / {quotaMb} MB used
              </span>
            </p>
            <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#E8DEC7] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  usedPct >= 90 ? "bg-[#B93822]" : "bg-[#3B462E]"
                }`}
                style={{ width: `${usedPct}%` }}
              />
            </div>
            <p className="mt-2 text-[12px] text-[#6B665C]">
              {authStatus === "authenticated"
                ? `${usedPct}% of your ${quotaMb} MB storage used.`
                : "Sign in to view your live cloud storage usage."}
            </p>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-[1120px] w-full mx-auto px-5 sm:px-10 py-10">
        {selectedSamplePlan && (
          <div className="mb-8 rounded-[18px] border border-[#E1A336] bg-[#FFF8E8] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div>
              <p className="text-[14px] font-semibold text-[#682412]">
                Sample Subscription Preview ({selectedSamplePlan})
              </p>
              <p className="text-[13px] text-[#5C4E3C] mt-0.5">
                This is sample placeholder text. Subscription checkout and
                automatic quota upgrades will be enabled once your final
                subscription design is uploaded.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSamplePlan(null)}
              className="self-start sm:self-center text-[12px] font-semibold text-[#682412] underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_PLANS.map((plan) => {
            const isCurrent =
              plan.id === storageUsage.subscriptionTier.toLowerCase();
            return (
              <div
                key={plan.id}
                className={`rounded-[24px] p-6 flex flex-col justify-between transition-shadow ${
                  plan.highlighted
                    ? "bg-[#3B462E] text-[#FDF5E2] shadow-[0_18px_40px_rgba(59,70,46,0.22)] ring-2 ring-[#E1A336]"
                    : "bg-[#FFFDF7] text-[#2B251F] border border-[#DFD2BA] shadow-sm"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-[0.1em] px-2.5 py-1 rounded-full ${
                        plan.highlighted
                          ? "bg-[#E1A336] text-[#2B251F]"
                          : "bg-[#FDF5E2] text-[#682412] border border-[#682412]/20"
                      }`}
                    >
                      {plan.badge}
                    </span>
                    <span
                      className={`text-[12px] font-semibold ${
                        plan.highlighted ? "text-[#E1A336]" : "text-[#3B462E]"
                      }`}
                    >
                      {plan.storageLabel}
                    </span>
                  </div>

                  <h2 className="font-aladin text-[28px] leading-tight">
                    {plan.name}
                  </h2>
                  <p className="mt-2 text-[26px] font-bold">
                    {plan.priceSample}
                  </p>
                  <p
                    className={`mt-2 text-[13.5px] leading-relaxed ${
                      plan.highlighted
                        ? "text-[#FDF5E2]/85"
                        : "text-[#6B665C]"
                    }`}
                  >
                    {plan.description}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-[13.5px]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className={
                            plan.highlighted
                              ? "text-[#E1A336] font-bold"
                              : "text-[#3B462E] font-bold"
                          }
                        >
                          ✓
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7">
                  {isCurrent ? (
                    <div className="w-full rounded-[14px] border border-[#682412]/25 bg-[#FDF5E2] py-2.5 text-center text-[14px] font-semibold text-[#682412]">
                      Active Plan (100 MB Limit)
                    </div>
                  ) : (
                    <EnteButton
                      variant={plan.highlighted ? "primary" : "outline"}
                      className="w-full"
                      onClick={() => setSelectedSamplePlan(plan.name)}
                    >
                      Upgrade to {plan.name}
                    </EnteButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex items-center justify-center">
          <Link
            href="/"
            className="text-[14px] font-semibold text-[#682412] underline underline-offset-4 hover:opacity-80"
          >
            ← Back to Ente &rsquo;27 Diary
          </Link>
        </div>
      </main>

      <EnteFooter />
    </div>
  );
}
