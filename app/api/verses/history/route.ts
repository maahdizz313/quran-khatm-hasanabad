import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { supabase } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    // ۱. دریافت شناسه دستگاه از کوکی
    const deviceToken = request.cookies.get("quran_device")?.value;

    if (!deviceToken || !/^[a-f0-9]{64}$/.test(deviceToken)) {
      return NextResponse.json({
        success: true,
        verses: [],
      });
    }

    // ۲. تبدیل شناسه دستگاه به هش
    const tokenHash = createHash("sha256")
      .update(deviceToken)
      .digest("hex");

    // ۳. پیدا کردن دستگاه در دیتابیس
    const { data: device, error: deviceError } = await supabase
      .from("devices")
      .select("id")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (deviceError) {
      console.error("Device lookup error:", deviceError);

      return NextResponse.json(
        { success: false, message: "خطا در شناسایی دستگاه" },
        { status: 500 }
      );
    }

    // اگر دستگاه در دیتابیس وجود نداشت
    if (!device) {
      return NextResponse.json({
        success: true,
        verses: [],
      });
    }

    // ۴. دریافت آیات اختصاص‌یافته به این دستگاه
    const { data, error } = await supabase
      .from("verse_assignments")
      .select(`
        id,
        assigned_at,
        khatms (
          khatm_number
        ),
        verses (
          global_number,
          surah_number,
          ayah_number,
          arabic_text,
          translation,
          tafsir
        )
      `)
      .eq("device_id", device.id)
      .order("assigned_at", { ascending: false });

    if (error) {
      console.error("History error:", error);

      return NextResponse.json(
        { success: false, message: "خطا در دریافت سابقه آیات" },
        { status: 500 }
      );
    }

    // ۵. ارسال نتیجه به سایت
    return NextResponse.json({
      success: true,
      verses: data,
    });

  } catch (error) {
    console.error("Unexpected history error:", error);

    return NextResponse.json(
      { success: false, message: "خطای داخلی سرور" },
      { status: 500 }
    );
  }
}