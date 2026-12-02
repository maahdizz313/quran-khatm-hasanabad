import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { assignNextVerseHybrid } from "@/lib/hybrid-khatm";

export async function POST(request: NextRequest) {
  try {
    let deviceToken = request.cookies.get("quran_device")?.value;

    if (!deviceToken || !/^[a-f0-9]{64}$/.test(deviceToken)) {
      deviceToken = randomBytes(32).toString("hex");
    }

    const tokenHash = createHash("sha256")
      .update(deviceToken)
      .digest("hex");

    const verse = await assignNextVerseHybrid(tokenHash);

    const response = NextResponse.json({
      success: true,
      verse,
    });

    response.cookies.set("quran_device", deviceToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 5,
    });

    return response;
  } catch (error) {
    console.error("Verse assignment error:", error);
    return NextResponse.json(
      { success: false, message: "خطا در تخصیص آیه" },
      { status: 500 }
    );
  }
}

