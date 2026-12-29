import { NextResponse } from "next/server";
import { createClient } from "@/src/lib/supabase/server";
import { verifyAdminAccess } from "@/src/lib/admin/auth";

export async function GET() {
  try {
    const supabase = await createClient();
    const auth = await verifyAdminAccess(supabase);
    return NextResponse.json(
      { isAdmin: auth.authorized },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { isAdmin: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
