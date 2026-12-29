import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/src/lib/supabase/server";
import { getSupabaseEnv } from "@/src/lib/supabase/env";
import { verifyAdminAccess } from "@/src/lib/admin/auth";
import {
  getIstDateString,
  shiftIstDate,
  type DateRangePreset,
} from "@/src/lib/admin/types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function resolveDateRange(
  preset: DateRangePreset,
  customStart: string | null,
  customEnd: string | null
): { startDate: string | null; endDate: string | null } {
  const todayIst = getIstDateString();
  if (preset === "today") {
    return { startDate: todayIst, endDate: todayIst };
  }
  if (preset === "7d") {
    return { startDate: shiftIstDate(todayIst, -6), endDate: todayIst };
  }
  if (preset === "30d") {
    return { startDate: shiftIstDate(todayIst, -29), endDate: todayIst };
  }
  if (preset === "custom" && customStart && customEnd) {
    if (DATE_RE.test(customStart) && DATE_RE.test(customEnd)) {
      return customStart <= customEnd
        ? { startDate: customStart, endDate: customEnd }
        : { startDate: customEnd, endDate: customStart };
    }
  }
  return { startDate: null, endDate: todayIst };
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const auth = await verifyAdminAccess(supabase);

    if (!auth.authorized) {
      return NextResponse.json(
        {
          ok: false,
          error:
            auth.reason === "unauthenticated"
              ? "Authentication required."
              : "Administrator access denied.",
        },
        {
          status: auth.reason === "unauthenticated" ? 401 : 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const { searchParams } = new URL(request.url);
    const presetParam = (searchParams.get("preset") ?? "30d") as DateRangePreset;
    const { startDate, endDate } = resolveDateRange(
      presetParam,
      searchParams.get("start"),
      searchParams.get("end")
    );

    const [{ data, error }, { data: visitorData }] = await Promise.all([
      supabase.rpc("get_admin_analytics_summary", {
        p_start_date: startDate,
        p_end_date: endDate,
      }),
      supabase.rpc("get_admin_visitor_analytics", {
        p_start_date: startDate,
        p_end_date: endDate,
      }),
    ]);

    if (!error && data) {
      return NextResponse.json(
        {
          ok: true,
          data,
          visitorData: visitorData ?? null,
          fetchedAt: new Date().toISOString(),
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // If admin is authorized via ADMIN_USER_IDS env var without a row in admin_users,
    // use service-role client if available on server.
    const serviceKey =
      process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (serviceKey) {
      const { supabaseUrl } = getSupabaseEnv();
      const adminClient = createSupabaseAdminClient(supabaseUrl, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const [{ data: adminData, error: adminErr }, { data: adminVisitorData }] =
        await Promise.all([
          adminClient.rpc("get_admin_analytics_summary", {
            p_start_date: startDate,
            p_end_date: endDate,
          }),
          adminClient.rpc("get_admin_visitor_analytics", {
            p_start_date: startDate,
            p_end_date: endDate,
          }),
        ]);
      if (!adminErr && adminData) {
        return NextResponse.json(
          {
            ok: true,
            data: adminData,
            visitorData: adminVisitorData ?? null,
            fetchedAt: new Date().toISOString(),
          },
          { headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    return NextResponse.json(
      {
        ok: false,
        error:
          error?.message ??
          "Analytics RPC unavailable. Please ensure the admin analytics SQL migration has been applied.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error loading analytics.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
