import { NextRequest, NextResponse } from "next/server";
import { getKhatmStatsHybrid } from "@/lib/hybrid-khatm";
import { supabase } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const tokenHash = request.headers.get("x-device-token");
  const stats = await getKhatmStatsHybrid(tokenHash);

  // تست مستقیم اتصال به Supabase برای مشاهده خطای احتمالی
  let supabaseStatus = "ok";
  try {
    const { error } = await supabase.from("khatms").select("id").limit(1);
    if (error) supabaseStatus = `DB Error: ${error.message}`;
  } catch (err: unknown) {
    supabaseStatus = `Network/Env Error: ${err instanceof Error ? err.message : String(err)}`;
  }

  return NextResponse.json({
    success: true,
    supabaseStatus,
    hasUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    hasSecret: Boolean(process.env.SUPABASE_SECRET_KEY),
    stats: {
      ...stats,
      remaining: Math.max(0, 6236 - stats.currentKhatmAssigned),
      progressPercent: Math.round((stats.currentKhatmAssigned / 6236) * 100),
    },
  });
}