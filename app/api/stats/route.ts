import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getKhatmStatsHybrid } from "@/lib/hybrid-khatm";

const TOTAL_VERSES = 6236;

export async function GET(request: NextRequest) {
  try {
    const deviceToken = request.cookies.get("quran_device")?.value;
    const tokenHash =
      deviceToken && /^[a-f0-9]{64}$/.test(deviceToken)
        ? createHash("sha256").update(deviceToken).digest("hex")
        : null;

    const raw = await getKhatmStatsHybrid(tokenHash);
    const remaining = Math.max(0, TOTAL_VERSES - raw.currentKhatmAssigned);
    const progressPercent = Number(
      Math.min(100, (raw.currentKhatmAssigned / TOTAL_VERSES) * 100).toFixed(1)
    );

    return NextResponse.json({
      success: true,
      stats: {
        ...raw,
        remaining,
        progressPercent,
      },
    });
  } catch (error) {
    console.error("Stats API error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت آمار" },
      { status: 500 }
    );
  }
}

