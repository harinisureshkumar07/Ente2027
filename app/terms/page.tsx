import Link from "next/link";
import { EnteFooter, TopNav } from "@/src/components/ui/Chrome";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FDF5E2] text-[#682412]">
      <TopNav activeTab="home" variant="cream" />

      <main className="flex-1 w-full max-w-[820px] mx-auto px-5 sm:px-8 py-10">
        <div className="rounded-[24px] bg-white border-2 border-[#682412] shadow-[0_6px_0_#682412] p-6 sm:p-10">
          <p className="text-[12px] font-bold tracking-[0.14em] text-[#B95023] uppercase">
            Legal · Version 2027-v1.0
          </p>
          <h1 className="font-aladin text-[38px] sm:text-[44px] leading-tight mt-1">
            Terms &amp; Conditions
          </h1>
          <p className="mt-2 rounded-xl bg-[#FDF5E2] border border-[#682412]/25 px-4 py-2.5 text-[13px] text-[#3B462E]">
            Placeholder legal summary for Ente 2027 (Version{" "}
            <span className="font-semibold">2027-v1.0</span>) — pending final
            legal review before public launch.
          </p>

          <div className="mt-6 space-y-5 text-[15px] leading-7 text-[#3B462E]">
            <section>
              <h2 className="text-[18px] font-semibold text-[#682412]">
                1. Your Personal Diary Space
              </h2>
              <p>
                Ente 2027 provides a private digital diary for your personal
                notes, reflections, goals, and uploaded photos. You retain
                ownership of the content you create and upload.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] font-semibold text-[#682412]">
                2. Account Security
              </h2>
              <p>
                You are responsible for keeping your login credentials secure.
                Passwords must be at least 12 characters long. Permanent account
                deletion requires fresh identity verification.
              </p>
            </section>

            <section>
              <h2 className="text-[18px] font-semibold text-[#682412]">
                3. Acceptable Use
              </h2>
              <p>
                Do not upload unlawful content or attempt to access another
                user&rsquo;s diary entries or private media storage.
              </p>
            </section>
          </div>

          <div className="mt-8 pt-5 border-t border-[#682412]/15 flex flex-wrap gap-4 text-[14px] font-semibold">
            <Link href="/signup" className="underline hover:text-[#B95023]">
              Back to Sign Up
            </Link>
            <Link href="/privacy" className="underline hover:text-[#B95023]">
              Read Privacy Policy
            </Link>
          </div>
        </div>
      </main>

      <EnteFooter />
    </div>
  );
}
