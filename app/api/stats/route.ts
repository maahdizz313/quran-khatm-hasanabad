import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { supabase } from "@/lib/supabase";

const TOTAL_VERSES = 6236;
const CACHE_TTL_MS = 10_000; // ۱۰ ثانیه کش در حافظه سرور

interface GlobalStatsCache {
  expiresAt: number;
  currentKhatmAssigned: number;
  completedKhatms: number;
  khatmNumber: number | null;
}

let globalCache: GlobalStatsCache | null = null;

async function getGlobalKhatmStats(): Promise<Omit<GlobalStatsCache, "expiresAt">> {
  const now = Date.now();
  if (globalCache && globalCache.expiresAt > now) {
    return {
      currentKhatmAssigned: globalCache.currentKhatmAssigned,
      completedKhatms: globalCache.completedKhatms,
      khatmNumber: globalCache.khatmNumber,
    };
  }

  const [activeKhatmResult, completedKhatmsResult] = await Promise.all([
    supabase
      .from("khatms")
      .select("id, khatm_number")
      .eq("status", "active")
      .maybeSingle(),
    supabase
      .from("khatms")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed"),
  ]);

  if (activeKhatmResult.error) throw activeKhatmResult.error;
  if (completedKhatmsResult.error) throw completedKhatmsResult.error;

  const activeKhatm = activeKhatmResult.data;

  const currentKhatmResult = activeKhatm
    ? await supabase
        .from("verse_assignments")
        .select("id", { count: "exact", head: true })
        .eq("khatm_id", activeKhatm.id)
    : { count: 0, error: null };

  if (currentKhatmResult.error) throw currentKhatmResult.error;

  const freshData = {
    currentKhatmAssigned: currentKhatmResult.count ?? 0,
    completedKhatms: completedKhatmsResult.count ?? 0,
    khatmNumber: activeKhatm?.khatm_number ?? null,
  };

  globalCache = {
    ...freshData,
    expiresAt: now + CACHE_TTL_MS,
  };

  return freshData;
}

export async function GET(request: NextRequest) {
  try {
    const deviceToken = request.cookies.get("quran_device")?.value;
    const isValidToken = Boolean(
      deviceToken && /^[a-f0-9]{64}$/.test(deviceToken)
    );
    const tokenHash = isValidToken
      ? createHash("sha256").update(deviceToken!).digest("hex")
      : null;

    // اجرای هم‌زمان آمار کش‌شده + آمار اختصاصی دستگاه کاربر
    const [globalStats, myAssigned] = await Promise.all([
      getGlobalKhatmStats(),
      (async () => {
        if (!tokenHash) return 0;
        const { data: device, error: devErr } = await supabase
          .from("devices")
          .select("id")
          .eq("token_hash", tokenHash)
          .maybeSingle();

        if (devErr) throw devErr;
        if (!device) return 0;

        const { count, error: countErr } = await supabase
          .from("verse_assignments")
          .select("id", { count: "exact", head: true })
          .eq("device_id", device.id);

        if (countErr) throw countErr;
        return count ?? 0;
      })(),
    ]);

    const remaining = Math.max(
      TOTAL_VERSES - globalStats.currentKhatmAssigned,
      0
    );
    const progressPercent = Math.min(
      100,
      Number(((globalStats.currentKhatmAssigned / TOTAL_VERSES) * 100).toFixed(2))
    );

    return NextResponse.json({
      success: true,
      stats: {
        currentKhatmAssigned: globalStats.currentKhatmAssigned,
        myAssigned,
        completedKhatms: globalStats.completedKhatms,
        remaining,
        progressPercent,
        khatmNumber: globalStats.khatmNumber,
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