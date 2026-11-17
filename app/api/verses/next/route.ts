import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { supabase } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    // دریافت شناسه دستگاه از کوکی
    let deviceToken = request.cookies.get("quran_device")?.value;

    // اگر شناسه وجود نداشت یا معتبر نبود، شناسه جدید بساز
    if (!deviceToken || !/^[a-f0-9]{64}$/.test(deviceToken)) {
      deviceToken = randomBytes(32).toString("hex");
    }

    // ساخت هش SHA-256 از شناسه دستگاه
    const tokenHash = createHash("sha256")
      .update(deviceToken)
      .digest("hex");

    // درخواست تخصیص آیه از Supabase
    const { data, error } = await supabase.rpc("assign_next_verse", {
      p_token_hash: tokenHash,
    });

    if (error) {
      console.error("Verse assignment error:", error);

      return NextResponse.json(
        { success: false, message: "خطا در تخصیص آیه" },
        { status: 500 }
      );
    }

    const verse = Array.isArray(data) ? data[0] : data;

    if (!verse) {
      return NextResponse.json(
        { success: false, message: "آیه‌ای دریافت نشد" },
        { status: 404 }
      );
    }

    // دریافت متن تفسیر آیه از جدول verses در صورتی که در خروجی RPC نباشد
    if (!verse.tafsir && verse.verse_id) {
      const { data: verseDetails } = await supabase
        .from("verses")
        .select("tafsir")
        .eq("id", verse.verse_id)
        .maybeSingle();

      if (verseDetails?.tafsir) {
        verse.tafsir = verseDetails.tafsir;
      }
    }

    // پاسخ موفق
    const response = NextResponse.json({
      success: true,
      verse,
    });

    // ذخیره شناسه دستگاه در کوکی امن
    response.cookies.set("quran_device", deviceToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 5,
    });

    return response;
  } catch (error) {
    console.error("Unexpected API error:", error);

    return NextResponse.json(
      { success: false, message: "خطای داخلی سرور" },
      { status: 500 }
    );
  }
}