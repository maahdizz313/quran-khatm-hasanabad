import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getUserHistoryHybrid } from "@/lib/hybrid-khatm";

export async function GET(request: NextRequest) {
  try {
    const deviceToken = request.cookies.get("quran_device")?.value;
    if (!deviceToken || !/^[a-f0-9]{64}$/.test(deviceToken)) {
      return NextResponse.json({ success: true, verses: [] });
    }

    const tokenHash = createHash("sha256").update(deviceToken).digest("hex");
    const verses = await getUserHistoryHybrid(tokenHash, 30);

    return NextResponse.json({
      success: true,
      verses,
    });
  } catch (error) {
    console.error("History API error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در دریافت تاریخچه" },
      { status: 500 }
    );
  }
}

