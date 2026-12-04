import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getKhatmStatsHybrid } from "@/lib/hybrid-khatm";

export async function GET(request: NextRequest) {
  const deviceToken = request.cookies.get("quran_device")?.value;
  const tokenHash =
    deviceToken && /^[a-f0-9]{64}$/.test(deviceToken)
      ? createHash("sha256").update(deviceToken).digest("hex")
      : null;

  const stats = await getKhatmStatsHybrid(tokenHash);

  return NextResponse.json({
    success: true,
    stats: {
      ...stats,
      remaining: Math.max(0, 6236 - stats.currentKhatmAssigned),
      progressPercent: Math.round((stats.currentKhatmAssigned / 6236) * 100),
    },
  });
}
