import Link from "next/link";
import { EnteFooter, TopNav } from "@/src/components/ui/Chrome";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FDF5E2] text-[#682412]">
      <TopNav activeTab="home" variant="cream" />

      <main className="flex-1 w-full max-w-[820px] mx-auto px-5 sm:px-8 py-10">
        <div className="rounded-[24px] bg-white border-2 border-[#682412] shadow-[0_6px_0_#682412] p-6 sm:p-10">
          <p className="text-[12px] font-bold tracking-[0.14em] text-[#B95023] uppercase">
            Legal · Version 2027-v1.0
          </p>
          <h1 className="font-aladin text-[38px] sm:text-[44px] leading-tight mt-1">
            Privacy Policy
          </h1>
          <p className="mt-2 rounded-xl bg-[#FDF5E2] border border-[#682412]/25 px-4 py-2.5 text-[13px] text-[#3B462E]">
            Placeholder privacy summary for Ente 2027 (Version{" "}
            <span className="font-semibold">2027-v1.0</span>) — pending final
            legal review before public launch.
          </p>

          <div className="mt-6 space-y-5 text-[15px] leading-7 text-[#3B462E]">
            <section>
              <h2 className="text-[18px] font-semibold text-[#682412]">
                1. Data We Store
              </h2>
              <p>
                We store your account email, profile name, bio, diary entries,
                and resized diary images, along with the version and timestamp
                of your Terms &amp; Conditions and Privacy Policy acceptance.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] font-semibold text-[#682412]">
                2. Private Media &amp; Access Control
              </h2>
              <p>
                Your diary entries and uploaded photos are protected by Row
                Level Security and private storage rules so only your
                authenticated account can access them.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] font-semibold text-[#682412]">
                3. Privacy-Respecting Usage Analytics
              </h2>
              <p>
                To keep Ente 2027 reliable and understand overall feature usage,
                we collect minimal, non-content operational metrics: aggregate
                daily signup and deletion counts, daily active status, storage
                quota usage totals, and anonymous feature interaction counts
                (such as saving an entry, uploading media, or downloading a
                diary PDF, along with the chapter identifier). For anonymous
                guest browsing, we record ephemeral session-based page/chapter
                visit counts along with approximate country/region, device type,
                browser, OS, and referrer source—never raw IP addresses, exact
                GPS coordinates, invasive fingerprints, or personal identifiers.
                We never collect or read your diary text, uploaded photographs,
                MP3 files, or passwords for analytics. Public pages also use
                Vercel Web Analytics for aggregate visitor and referrer
                statistics (excluding private admin routes).
              </p>
            </section>

            <section>
              <h2 className="text-[18px] font-semibold text-[#682412]">
                4. Account Deletion &amp; Data Retention
              </h2>
              <p>
                You can permanently delete your account from Profile Settings
                after fresh identity verification. Deletion permanently removes
                your authentication record, profile, diary entries, stored media
                files, and user-linked daily activity records. Only anonymous,
                non-identifying aggregate historical totals (such as lifetime
                signup and deletion counts) are retained.
              </p>
            </section>
          </div>

          <div className="mt-8 pt-5 border-t border-[#682412]/15 flex flex-wrap gap-4 text-[14px] font-semibold">
            <Link href="/signup" className="underline hover:text-[#B95023]">
              Back to Sign Up
            </Link>
            <Link href="/terms" className="underline hover:text-[#B95023]">
              Read Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </main>

      <EnteFooter />
    </div>
  );
}
