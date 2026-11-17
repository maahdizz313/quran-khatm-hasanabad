import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { supabase } from "@/lib/supabase";

const TOTAL_VERSES = 6236;

export async function GET(request: NextRequest) {
  try {
    const deviceToken = request.cookies.get("quran_device")?.value;
    const isValidToken = Boolean(deviceToken && /^[a-f0-9]{64}$/.test(deviceToken));
    const tokenHash = isValidToken
      ? createHash("sha256").update(deviceToken!).digest("hex")
      : null;

    // اجرای هم‌زمان کوئری‌های مستقل برای افزایش سرعت
    const [deviceResult, activeKhatmResult, completedKhatmsResult] = await Promise.all([
      tokenHash
        ? supabase.from("devices").select("id").eq("token_hash", tokenHash).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase.from("khatms").select("id, khatm_number").eq("status", "active").maybeSingle(),
      supabase.from("khatms").select("id", { count: "exact", head: true }).eq("status", "completed"),
    ]);

    if (deviceResult.error) throw deviceResult.error;
    if (activeKhatmResult.error) throw activeKhatmResult.error;
    if (completedKhatmsResult.error) throw completedKhatmsResult.error;

    const device = deviceResult.data;
    const activeKhatm = activeKhatmResult.data;

    // اجرای هم‌زمان شمارش آیات دستگاه و آیات ختم جاری
    const [myAssignedResult, currentKhatmResult] = await Promise.all([
      device
        ? supabase
            .from("verse_assignments")
            .select("id", { count: "exact", head: true })
            .eq("device_id", device.id)
        : Promise.resolve({ count: 0, error: null }),
      activeKhatm
        ? supabase
            .from("verse_assignments")
            .select("id", { count: "exact", head: true })
            .eq("khatm_id", activeKhatm.id)
        : Promise.resolve({ count: 0, error: null }),
    ]);

    if (myAssignedResult.error) throw myAssignedResult.error;
    if (currentKhatmResult.error) throw currentKhatmResult.error;

    const myAssigned = myAssignedResult.count ?? 0;
    const currentKhatmAssigned = currentKhatmResult.count ?? 0;
    const remaining = Math.max(TOTAL_VERSES - currentKhatmAssigned, 0);
    const progressPercent = Math.min(
      100,
      Number(((currentKhatmAssigned / TOTAL_VERSES) * 100).toFixed(2))
    );

    return NextResponse.json({
      success: true,
      stats: {
        currentKhatmAssigned,
        myAssigned,
        completedKhatms: completedKhatmsResult.count ?? 0,
        remaining,
        progressPercent,
        khatmNumber: activeKhatm?.khatm_number ?? null,
      },
    });
  } catch (error) {
    console.error("Stats API error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت آمار ختم" },
      { status: 500 }
    );
  }
}