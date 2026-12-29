import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/lib/supabase/server";
import { verifyAdminAccess } from "@/src/lib/admin/auth";
import { AdminAnalyticsDashboard } from "@/src/components/admin/AdminAnalyticsDashboard";

export const metadata: Metadata = {
  title: "Admin Analytics · ENTE '27",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

async function AdminAnalyticsGate() {
  const supabase = await createClient();
  const auth = await verifyAdminAccess(supabase);

  if (auth.reason === "unauthenticated") {
    redirect("/login?next=/admin/analytics");
  }

  if (!auth.authorized) {
    return (
      <div className="min-h-screen bg-[#FDF5E2] text-[#682412] flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[460px] rounded-[24px] bg-white border-2 border-[#682412] shadow-[0_6px_0_#682412] p-8 text-center">
          <p className="text-[12px] font-bold tracking-[0.16em] text-[#B95023] uppercase">
            403 · Restricted Area
          </p>
          <h1 className="font-aladin text-[36px] leading-tight mt-2">
            Admin Access Required
          </h1>
          <p className="text-[14px] text-[#3B462E] mt-3 leading-6">
            This analytics dashboard is restricted to the authorised Ente 2027
            administrator account.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-[#682412] text-[#FDF5E2] px-6 py-2.5 text-[14px] font-semibold hover:bg-[#531c0d] transition-colors"
            >
              Back to Diary
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminAnalyticsDashboard adminEmail={auth.user?.email ?? ""} />;
}

export default function AdminAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDF5E2] text-[#682412] flex items-center justify-center px-6">
          <p className="text-[15px] font-semibold">
            Verifying administrator access...
          </p>
        </div>
      }
    >
      <AdminAnalyticsGate />
    </Suspense>
  );
}
