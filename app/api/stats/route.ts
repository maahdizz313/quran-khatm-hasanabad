import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getKhatmStatsLocal } from "@/lib/local-db";

const TOTAL_VERSES = 6236;

export async function GET(request: NextRequest) {
  try {
    const deviceToken = request.cookies.get("quran_device")?.value;
    const isValidToken = Boolean(
      deviceToken && /^[a-f0-9]{64}$/.test(deviceToken)
    );
    const tokenHash = isValidToken
      ? createHash("sha256").update(deviceToken!).digest("hex")
      : null;

    const statsData = getKhatmStatsLocal(tokenHash);

    const remaining = Math.max(
      TOTAL_VERSES - statsData.currentKhatmAssigned,
      0
    );
    const progressPercent = Math.min(
      100,
      Number(((statsData.currentKhatmAssigned / TOTAL_VERSES) * 100).toFixed(2))
    );

    return NextResponse.json({
      success: true,
      stats: {
        currentKhatmAssigned: statsData.currentKhatmAssigned,
        myAssigned: statsData.myAssigned,
        completedKhatms: statsData.completedKhatms,
        remaining,
        progressPercent,
        khatmNumber: statsData.khatmNumber,
      },
    });
  } catch (error) {
    console.error("Local Stats API error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت آمار ختم" },
      { status: 500 }
    );
  }
}