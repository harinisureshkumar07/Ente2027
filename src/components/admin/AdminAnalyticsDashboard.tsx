"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDiary } from "@/src/lib/diary-store";
import {
  getIstDateString,
  shiftIstDate,
  type AdminAnalyticsSummary,
  type AdminVisitorAnalytics,
  type DateRangePreset,
} from "@/src/lib/admin/types";

interface AdminAnalyticsDashboardProps {
  adminEmail: string;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0.00 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  return `${mb.toFixed(2)} MB`;
}

function formatIstTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(d)} IST`;
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function MetricCard({
  label,
  value,
  sublabel,
  badge,
  accent = "brown",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  badge?: "Historical" | "Current" | "In Range";
  accent?: "brown" | "olive" | "mustard";
}) {
  const topBorder =
    accent === "olive"
      ? "border-t-[#5A5B2A]"
      : accent === "mustard"
      ? "border-t-[#E1A336]"
      : "border-t-[#682412]";

  return (
    <div
      className={`rounded-[18px] bg-white border border-[#682412]/15 border-t-[3px] ${topBorder} p-4 sm:p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#6B665C]">
          {label}
        </p>
        {badge && (
          <span className="rounded-full bg-[#FDF5E2] border border-[#682412]/15 px-2 py-0.5 text-[10px] font-semibold text-[#682412]">
            {badge}
          </span>
        )}
      </div>
      <p className="mt-2 text-[28px] sm:text-[32px] font-bold leading-none text-[#682412]">
        {value}
      </p>
      {sublabel && (
        <p className="mt-2 text-[12px] text-[#3B462E]/85">{sublabel}</p>
      )}
    </div>
  );
}

function LineChartCard({
  title,
  subtitle,
  points,
  strokeColor,
  fillColor,
  emptyLabel,
}: {
  title: string;
  subtitle: string;
  points: Array<{ date: string; value: number }>;
  strokeColor: string;
  fillColor: string;
  emptyLabel: string;
}) {
  const width = 560;
  const height = 200;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const stepX = points.length > 1 ? plotW / (points.length - 1) : 0;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? padL + plotW / 2 : padL + i * stepX;
    const y = padT + plotH - (p.value / maxVal) * plotH;
    return { ...p, x, y };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
          padT + plotH
        ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : "";

  const labelStep = Math.max(1, Math.ceil(coords.length / 6));

  return (
    <div className="rounded-[20px] bg-white border border-[#682412]/15 p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]">
      <div className="mb-3">
        <h3 className="text-[16px] font-bold text-[#682412]">{title}</h3>
        <p className="text-[12px] text-[#6B665C]">{subtitle}</p>
      </div>
      {points.length === 0 ? (
        <div className="h-[200px] flex items-center justify-center text-[13px] text-[#6B665C]">
          {emptyLabel}
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto min-w-[320px]"
            role="img"
            aria-label={title}
          >
            {[0, 0.5, 1].map((ratio) => {
              const y = padT + plotH - ratio * plotH;
              const tick = Math.round(maxVal * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    stroke="#682412"
                    strokeOpacity={0.1}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#6B665C"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {coords.length > 1 && <path d={areaPath} fill={fillColor} />}
            {coords.length > 1 && (
              <path
                d={linePath}
                fill="none"
                stroke={strokeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {coords.map((c, idx) => (
              <g key={c.date}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={coords.length <= 14 ? 3.5 : 2.2}
                  fill={strokeColor}
                >
                  <title>{`${formatShortDate(c.date)}: ${c.value}`}</title>
                </circle>
                {(idx % labelStep === 0 || idx === coords.length - 1) && (
                  <text
                    x={c.x}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#6B665C"
                  >
                    {formatShortDate(c.date)}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

export function AdminAnalyticsDashboard({
  adminEmail,
}: AdminAnalyticsDashboardProps) {
  const router = useRouter();
  const { logout } = useDiary();
  const [preset, setPreset] = useState<DateRangePreset>("30d");
  const [customStart, setCustomStart] = useState(() =>
    shiftIstDate(getIstDateString(), -6)
  );
  const [customEnd, setCustomEnd] = useState(() => getIstDateString());
  const [summary, setSummary] = useState<AdminAnalyticsSummary | null>(null);
  const [visitorAnalytics, setVisitorAnalytics] =
    useState<AdminVisitorAnalytics | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalyticsData = useCallback(async () => {
    const qs = new URLSearchParams({ preset });
    if (preset === "custom") {
      qs.set("start", customStart);
      qs.set("end", customEnd);
    }
    const res = await fetch(`/api/admin/analytics?${qs.toString()}`, {
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      data?: AdminAnalyticsSummary;
      visitorData?: AdminVisitorAnalytics | null;
      fetchedAt?: string;
      error?: string;
    };
    if (!res.ok || !body.ok || !body.data) {
      throw new Error(body.error ?? "Failed to load admin analytics.");
    }
    return {
      data: body.data,
      visitorData: body.visitorData ?? null,
      fetchedAt: body.fetchedAt ?? new Date().toISOString(),
    };
  }, [preset, customStart, customEnd]);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAnalyticsData();
      setSummary(result.data);
      setVisitorAnalytics(result.visitorData);
      setFetchedAt(result.fetchedAt);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetchAnalyticsData()
      .then((result) => {
        if (cancelled) return;
        setSummary(result.data);
        setVisitorAnalytics(result.visitorData);
        setFetchedAt(result.fetchedAt);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Unable to load analytics."
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchAnalyticsData]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const chapterMax = summary
    ? Math.max(1, ...summary.engagement.chapters.map((c) => c.count))
    : 1;

  return (
    <div className="min-h-screen bg-[#FDF5E2] text-[#682412]">
      {/* Minimal Admin Header */}
      <header className="border-b border-[#682412]/15 bg-white/80 backdrop-blur-xs sticky top-0 z-20">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Link
              href="/"
              className="font-aladin text-[24px] tracking-[0.04em] text-[#682412] leading-none"
            >
              ENTE &rsquo;27
            </Link>
            <span className="h-5 w-px bg-[#682412]/20" />
            <div>
              <h1 className="text-[18px] sm:text-[20px] font-bold leading-tight">
                Admin Analytics
              </h1>
              <p className="text-[11px] text-[#6B665C]">
                Signed in as {adminEmail} · Last updated:{" "}
                {formatIstTimestamp(fetchedAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loading}
              className="rounded-full bg-[#E1A336] border border-[#682412] px-4 py-1.5 text-[13px] font-semibold text-[#682412] hover:bg-[#d49628] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
            <Link
              href="/"
              className="rounded-full bg-[#FDF5E2] border border-[#682412]/30 px-4 py-1.5 text-[13px] font-semibold text-[#682412] hover:bg-[#f4e8cd] transition-colors"
            >
              Back to Diary
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-full bg-[#682412] px-4 py-1.5 text-[13px] font-semibold text-[#FDF5E2] hover:bg-[#531c0d] transition-colors cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1240px] mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* Date Range Filter & Tracking Baseline Notice */}
        <section className="rounded-[20px] bg-white border border-[#682412]/15 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_4px_14px_rgba(104,36,18,0.05)]">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["today", "Today"],
                ["7d", "Last 7 Days"],
                ["30d", "Last 30 Days"],
                ["all", "All Time"],
                ["custom", "Custom"],
              ] as Array<[DateRangePreset, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPreset(key)}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                  preset === key
                    ? "bg-[#5A5B2A] text-[#FDF5E2]"
                    : "bg-[#FDF5E2] text-[#682412] border border-[#682412]/20 hover:bg-[#f3e6ca]"
                }`}
              >
                {label}
              </button>
            ))}

            {preset === "custom" && (
              <div className="flex flex-wrap items-center gap-2 ml-1">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="rounded-lg border border-[#682412]/25 bg-[#FDF5E2] px-2.5 py-1 text-[12px] text-[#682412]"
                  aria-label="Start date"
                />
                <span className="text-[12px] text-[#6B665C]">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="rounded-lg border border-[#682412]/25 bg-[#FDF5E2] px-2.5 py-1 text-[12px] text-[#682412]"
                  aria-label="End date"
                />
              </div>
            )}
          </div>

          <div className="text-[12px] text-[#3B462E]">
            <span className="font-semibold">IST Boundaries</span>
            {summary && (
              <>
                {" · "}Range:{" "}
                <span className="font-medium">
                  {summary.dateRange.start} to {summary.dateRange.end}
                </span>
                {" · "}Tracking started:{" "}
                <span className="font-medium">
                  {formatIstTimestamp(summary.analyticsStartedAt)}
                </span>
              </>
            )}
          </div>
        </section>

        {error && (
          <div className="rounded-[18px] bg-[#FEECEB] border border-[#B93822]/40 px-5 py-4 text-[14px] text-[#8E2212]">
            {error}
          </div>
        )}

        {summary && (
          <>
            {/* 1. User Analytics */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[14px] font-bold tracking-[0.14em] uppercase text-[#B95023]">
                  User Analytics (Registered vs Active)
                </h2>
                <span className="text-[12px] text-[#6B665C]">
                  Guest visitors are excluded from authenticated user counts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  label="Total Lifetime Signups"
                  value={summary.userMetrics.totalLifetimeSignups}
                  badge="Historical"
                  accent="brown"
                  sublabel={`Baseline: ${summary.userMetrics.baselineSignups} · Never decreases on deletion`}
                />
                <MetricCard
                  label="Existing Registered Accounts"
                  value={summary.userMetrics.existingRegisteredAccounts}
                  badge="Current"
                  accent="olive"
                  sublabel="Active profiles currently in database"
                />
                <MetricCard
                  label={
                    preset === "today"
                      ? "New Signups Today (IST)"
                      : "New Signups (In Range)"
                  }
                  value={
                    preset === "today"
                      ? summary.userMetrics.newSignupsToday
                      : summary.userMetrics.newSignupsInRange
                  }
                  badge={preset === "today" ? "Current" : "In Range"}
                  accent="mustard"
                  sublabel={
                    preset === "today"
                      ? `${summary.userMetrics.newSignupsInRange} in selected range`
                      : `Today (IST): ${summary.userMetrics.newSignupsToday}`
                  }
                />
                <MetricCard
                  label="Deleted Accounts"
                  value={
                    preset === "all"
                      ? summary.userMetrics.deletedAccountsTotal
                      : summary.userMetrics.deletedAccountsInRange
                  }
                  badge={preset === "all" ? "Historical" : "In Range"}
                  accent="brown"
                  sublabel={`Lifetime total: ${summary.userMetrics.deletedAccountsTotal}`}
                />
                <MetricCard
                  label={
                    preset === "today"
                      ? "Daily Active Users (Today)"
                      : "Active Users (In Range)"
                  }
                  value={
                    preset === "today"
                      ? summary.userMetrics.dailyActiveUsersToday
                      : summary.userMetrics.activeUsersInRange
                  }
                  badge={preset === "today" ? "Current" : "In Range"}
                  accent="olive"
                  sublabel={
                    preset === "today"
                      ? `${summary.userMetrics.activeUsersInRange} unique active in selected range`
                      : `Today (IST): ${summary.userMetrics.dailyActiveUsersToday} unique active`
                  }
                />
                <MetricCard
                  label="Returning Users"
                  value={summary.userMetrics.returningUsersInRange}
                  badge="In Range"
                  accent="mustard"
                  sublabel="Distinct users active on multiple days or post-signup"
                />
                <MetricCard
                  label="Users With Saved Entries"
                  value={summary.userMetrics.usersWithSavedEntries}
                  badge="Current"
                  accent="olive"
                  sublabel="Accounts with ≥ 1 saved text, photo, or MP3"
                />
              </div>
            </section>

            {/* 2. Primary Charts */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <LineChartCard
                title="Signup Growth"
                subtitle="New account registrations per IST day"
                points={summary.series.map((s) => ({
                  date: s.date,
                  value: s.signups,
                }))}
                strokeColor="#B95023"
                fillColor="rgba(185, 80, 35, 0.12)"
                emptyLabel="No signup data in this date range."
              />
              <LineChartCard
                title="Daily User Activity"
                subtitle="Distinct authenticated users actively using the diary per IST day"
                points={summary.series.map((s) => ({
                  date: s.date,
                  value: s.activeUsers,
                }))}
                strokeColor="#5A5B2A"
                fillColor="rgba(90, 91, 42, 0.14)"
                emptyLabel="No user activity recorded in this date range."
              />
            </section>

            {/* 3. Diary Engagement & Chapter Horizontal Bar Chart */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-[14px] font-bold tracking-[0.14em] uppercase text-[#B95023]">
                  Diary Engagement ({summary.dateRange.start} →{" "}
                  {summary.dateRange.end})
                </h2>
                <div className="grid grid-cols-2 gap-3.5">
                  <MetricCard
                    label="Text Entry Saves"
                    value={summary.engagement.textSaves}
                    badge="In Range"
                    accent="brown"
                  />
                  <MetricCard
                    label="Photo Uploads"
                    value={summary.engagement.photoUploads}
                    badge="In Range"
                    accent="mustard"
                  />
                  <MetricCard
                    label="MP3 Uploads"
                    value={summary.engagement.mp3Uploads}
                    badge="In Range"
                    accent="olive"
                  />
                  <MetricCard
                    label="Section PDF Downloads"
                    value={summary.engagement.sectionDownloads}
                    badge="In Range"
                    accent="brown"
                  />
                  <div className="col-span-2">
                    <MetricCard
                      label="Complete Diary PDF Downloads"
                      value={summary.engagement.completeDownloads}
                      badge="In Range"
                      accent="olive"
                      sublabel="Full 2027 diary exports from Profile"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-[20px] bg-white border border-[#682412]/15 p-5 sm:p-6 shadow-[0_6px_18px_rgba(104,36,18,0.06)] flex flex-col justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-[#682412]">
                    Chapter Engagement
                  </h3>
                  <p className="text-[12px] text-[#6B665C]">
                    Saves, uploads, and section downloads across all 5 diary
                    chapters (no private content collected)
                  </p>
                </div>

                <div className="mt-5 space-y-4">
                  {summary.engagement.chapters.map((ch) => {
                    const pct = Math.round((ch.count / chapterMax) * 100);
                    return (
                      <div key={ch.id}>
                        <div className="flex items-center justify-between text-[13px] font-semibold text-[#682412] mb-1.5">
                          <span>{ch.label}</span>
                          <span>{ch.count}</span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-[#FDF5E2] border border-[#682412]/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#E1A336] transition-all duration-300"
                            style={{ width: `${ch.count > 0 ? Math.max(4, pct) : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 4. Storage Usage Analytics */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[14px] font-bold tracking-[0.14em] uppercase text-[#B95023]">
                  Storage Usage Analytics (100 MB Free Allowance)
                </h2>
                <span className="text-[12px] text-[#6B665C]">
                  Calculated from currently saved user media &amp; MP3 metadata
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <MetricCard
                  label="Total Active Storage Used"
                  value={formatBytes(summary.storage.totalUsedBytes)}
                  badge="Current"
                  accent="brown"
                  sublabel={`Across ${summary.userMetrics.existingRegisteredAccounts} accounts (${formatBytes(summary.storage.totalQuotaBytes)} total allowance)`}
                />
                <MetricCard
                  label="Image Storage Usage"
                  value={formatBytes(summary.storage.totalImageBytes)}
                  badge="Current"
                  accent="mustard"
                  sublabel="Resized avatars, moodboards, dreams & chapter photos"
                />
                <MetricCard
                  label="Audio Storage Usage"
                  value={formatBytes(summary.storage.totalAudioBytes)}
                  badge="Current"
                  accent="olive"
                  sublabel="My Music World MP3 uploads"
                />
                <MetricCard
                  label="Average Storage / Account"
                  value={formatBytes(summary.storage.averageBytesPerUser)}
                  badge="Current"
                  accent="olive"
                />
                <MetricCard
                  label="Approaching Limit (≥ 80%)"
                  value={summary.storage.usersApproachingLimit}
                  badge="Current"
                  accent="mustard"
                  sublabel="Users between 80 MB and 99.9 MB"
                />
                <MetricCard
                  label="At Storage Limit (100%)"
                  value={summary.storage.usersAtLimit}
                  badge="Current"
                  accent="brown"
                  sublabel="Users at or above their quota"
                />
              </div>
            </section>

            {/* 5. Anonymous Visitor Analytics */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[14px] font-bold tracking-[0.14em] uppercase text-[#B95023]">
                  Visitor Analytics (Anonymous Estimates)
                </h2>
                <span className="text-[12px] text-[#6B665C]">
                  Session-based estimates · Zero IPs, GPS, or personal identifiers collected
                </span>
              </div>

              {visitorAnalytics ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <MetricCard
                      label="Total Website Visitors"
                      value={visitorAnalytics.totalVisitors}
                      badge="In Range"
                      accent="brown"
                      sublabel="Distinct session visits (estimates)"
                    />
                    <MetricCard
                      label="Anonymous Guest Visits"
                      value={visitorAnalytics.anonymousGuestVisits}
                      badge="In Range"
                      accent="mustard"
                      sublabel="Browsed without signing in"
                    />
                    <MetricCard
                      label="Total Page Views"
                      value={visitorAnalytics.totalPageViews}
                      badge="In Range"
                      accent="olive"
                      sublabel="Public pages (admin routes excluded)"
                    />
                    <MetricCard
                      label="Guest-to-Signup Conversions"
                      value={`${visitorAnalytics.signupConversions} (${visitorAnalytics.conversionRatePct}%)`}
                      badge="In Range"
                      accent="brown"
                      sublabel="Guest sessions that registered"
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <LineChartCard
                      title="Visitor & Page View Trend"
                      subtitle="Daily anonymous visitor sessions (IST)"
                      points={visitorAnalytics.dailySeries.map((d) => ({
                        date: d.date,
                        value: d.visitors,
                      }))}
                      strokeColor="#682412"
                      fillColor="rgba(104, 36, 18, 0.10)"
                      emptyLabel="No visitor sessions recorded in this range yet."
                    />

                    {/* Hourly Visit Time Trend (IST) */}
                    <div className="rounded-[20px] bg-white border border-[#682412]/15 p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]">
                      <div className="mb-3">
                        <h3 className="text-[16px] font-bold text-[#682412]">
                          Visit Time-of-Day Trend (IST)
                        </h3>
                        <p className="text-[12px] text-[#6B665C]">
                          Hourly page views from 00:00 to 23:00 IST
                        </p>
                      </div>
                      <div className="h-[180px] flex items-end gap-1 pt-4">
                        {(() => {
                          const maxHr = Math.max(
                            1,
                            ...visitorAnalytics.hourlyTrends.map((h) => h.pageViews)
                          );
                          return visitorAnalytics.hourlyTrends.map((h) => {
                            const pct = Math.round((h.pageViews / maxHr) * 100);
                            return (
                              <div
                                key={h.hour}
                                className="flex-1 flex flex-col items-center justify-end h-full group"
                                title={`${String(h.hour).padStart(2, "0")}:00 IST — ${h.pageViews} views`}
                              >
                                <div
                                  className="w-full rounded-t bg-[#E1A336] group-hover:bg-[#B95023] transition-colors"
                                  style={{
                                    height: `${h.pageViews > 0 ? Math.max(6, pct) : 2}%`,
                                    opacity: h.pageViews > 0 ? 1 : 0.2,
                                  }}
                                />
                                {h.hour % 4 === 0 && (
                                  <span className="mt-1 text-[9px] text-[#6B665C]">
                                    {String(h.hour).padStart(2, "0")}
                                  </span>
                                )}
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Breakdowns: Sources, Countries/Regions, Devices/Browsers/OS, Pages & Chapters */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="rounded-[20px] bg-white border border-[#682412]/15 p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]">
                      <h3 className="text-[15px] font-bold text-[#682412] mb-3">
                        Traffic Sources &amp; Referrers
                      </h3>
                      {visitorAnalytics.sources.length === 0 ? (
                        <p className="text-[13px] text-[#6B665C]">No referrer data yet.</p>
                      ) : (
                        <ul className="space-y-2 text-[13px]">
                          {visitorAnalytics.sources.map((s) => (
                            <li key={s.label} className="flex justify-between">
                              <span className="text-[#3B462E]">{s.label}</span>
                              <span className="font-semibold text-[#682412]">{s.count}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-[20px] bg-white border border-[#682412]/15 p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]">
                      <h3 className="text-[15px] font-bold text-[#682412] mb-3">
                        Countries &amp; Approximate Regions
                      </h3>
                      {visitorAnalytics.countries.length === 0 ? (
                        <p className="text-[13px] text-[#6B665C]">No location data yet.</p>
                      ) : (
                        <ul className="space-y-2 text-[13px]">
                          {visitorAnalytics.countries.map((c, idx) => (
                            <li key={`${c.country}-${c.region}-${idx}`} className="flex justify-between">
                              <span className="text-[#3B462E]">
                                {c.country}
                                {c.region && c.region !== "Unknown" ? ` (${c.region})` : ""}
                              </span>
                              <span className="font-semibold text-[#682412]">{c.count}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-[20px] bg-white border border-[#682412]/15 p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]">
                      <h3 className="text-[15px] font-bold text-[#682412] mb-3">
                        Devices, Browsers &amp; OS
                      </h3>
                      <div className="space-y-3 text-[12px]">
                        <div>
                          <p className="font-semibold text-[#B95023] uppercase tracking-wider mb-1">Devices</p>
                          <div className="flex flex-wrap gap-2">
                            {visitorAnalytics.devices.map((d) => (
                              <span key={d.label} className="rounded-full bg-[#FDF5E2] px-2.5 py-0.5 text-[#682412]">
                                {d.label}: <strong>{d.count}</strong>
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="font-semibold text-[#5A5B2A] uppercase tracking-wider mb-1">Browsers</p>
                          <div className="flex flex-wrap gap-2">
                            {visitorAnalytics.browsers.map((b) => (
                              <span key={b.label} className="rounded-full bg-[#FDF5E2] px-2.5 py-0.5 text-[#682412]">
                                {b.label}: <strong>{b.count}</strong>
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="font-semibold text-[#682412] uppercase tracking-wider mb-1">Operating Systems</p>
                          <div className="flex flex-wrap gap-2">
                            {visitorAnalytics.operatingSystems.map((o) => (
                              <span key={o.label} className="rounded-full bg-[#FDF5E2] px-2.5 py-0.5 text-[#682412]">
                                {o.label}: <strong>{o.count}</strong>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-[20px] bg-white border border-[#682412]/15 p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]">
                      <h3 className="text-[15px] font-bold text-[#682412] mb-3">
                        Most Visited Pages
                      </h3>
                      {visitorAnalytics.topPages.length === 0 ? (
                        <p className="text-[13px] text-[#6B665C]">No page views yet.</p>
                      ) : (
                        <ul className="space-y-2 text-[13px]">
                          {visitorAnalytics.topPages.map((p) => (
                            <li key={p.path} className="flex justify-between">
                              <code className="text-[#3B462E]">{p.path}</code>
                              <span className="font-semibold text-[#682412]">{p.views}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="md:col-span-2 rounded-[20px] bg-white border border-[#682412]/15 p-5 shadow-[0_6px_18px_rgba(104,36,18,0.06)]">
                      <h3 className="text-[15px] font-bold text-[#682412] mb-3">
                        Most Explored Diary Chapters (Click / Browse Interactions)
                      </h3>
                      <div className="space-y-3">
                        {(() => {
                          const maxCh = Math.max(
                            1,
                            ...visitorAnalytics.exploredChapters.map((c) => c.views)
                          );
                          return visitorAnalytics.exploredChapters.map((ch) => {
                            const pct = Math.round((ch.views / maxCh) * 100);
                            return (
                              <div key={ch.id}>
                                <div className="flex justify-between text-[13px] font-semibold text-[#682412] mb-1">
                                  <span>{ch.label}</span>
                                  <span>{ch.views}</span>
                                </div>
                                <div className="h-2.5 w-full rounded-full bg-[#FDF5E2] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#5A5B2A]"
                                    style={{
                                      width: `${ch.views > 0 ? Math.max(4, pct) : 0}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-[18px] bg-white border border-[#682412]/15 p-5 text-[13px] text-[#6B665C]">
                  Visitor analytics migration (`202612290003_visitor_analytics.sql`) has not been applied in Supabase yet.
                </div>
              )}
            </section>

            {/* 6. Website Traffic Analytics (Vercel Web Analytics) */}
            <section className="rounded-[20px] bg-white border border-[#682412]/15 p-5 sm:p-6 shadow-[0_6px_18px_rgba(104,36,18,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[12px] font-bold tracking-[0.12em] uppercase text-[#5A5B2A]">
                  Website Traffic · Vercel Web Analytics
                </p>
                <h3 className="text-[18px] font-bold text-[#682412] mt-1">
                  Visitors, Page Views, Referrers &amp; Devices
                </h3>
                <p className="text-[13px] text-[#3B462E] mt-1 max-w-[700px]">
                  Vercel Web Analytics is active across public Ente 2027 pages
                  (with <code className="px-1 py-0.5 rounded bg-[#FDF5E2]">/admin/*</code>{" "}
                  excluded) to monitor visitors, LinkedIn/Behance/Instagram
                  referrers, popular routes, and device categories. Direct
                  server-side API export is not available on the standard plan,
                  so view live traffic directly in Vercel Analytics.
                </p>
              </div>
              <a
                href="https://vercel.com/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#682412] px-5 py-2.5 text-[13px] font-semibold text-[#FDF5E2] hover:bg-[#531c0d] transition-colors"
              >
                Open Vercel Analytics ↗
              </a>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
