import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .trim();
}

function isValidPersianName(name: string): boolean {
  const cleaned = name.replace(/\s+/g, " ").trim();
  if (cleaned.length < 3 || cleaned.length > 40) return false;
  const hasPersianLetters = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]{2,}/.test(cleaned);
  const onlyAllowedChars = /^[\u0600-\u06FF\u200C\u200F\s]+$/.test(cleaned);
  return hasPersianLetters && onlyAllowedChars;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = String(body?.fullName || "").replace(/\s+/g, " ").trim();
    const phone = normalizeDigits(String(body?.phone || "")).replace(/\s+/g, "");

    if (!isValidPersianName(fullName)) {
      return NextResponse.json(
        {
          success: false,
          message: "لطفاً نام و نام خانوادگی خود را فقط با حروف فارسی وارد کنید (حداقل ۳ حرف).",
        },
        { status: 400 }
      );
    }

    if (!/^09\d{9}$/.test(phone)) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره تلفن همراه باید ۱۱ رقم و با ۰۹ شروع شود.",
        },
        { status: 400 }
      );
    }

    // بررسی تکراری نبودن شماره تلفن
    const { data: existing, error: checkError } = await supabase
      .from("safiran_players")
      .select("id, full_name, phone")
      .eq("phone", phone)
      .maybeSingle();

    if (checkError) {
      return NextResponse.json(
        {
          success: false,
          message: "خطا در ارتباط با پایگاه داده: " + checkError.message,
        },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          duplicate: true,
          message: "این شماره تلفن قبلاً در بازی ثبت شده است! شماره تکراری مجاز نیست.",
        },
        { status: 409 }
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from("safiran_players")
      .insert({
        full_name: fullName,
        phone,
        best_wave: 0,
        best_score: 0,
        total_score: 0,
        utopia_level: 0,
      })
      .select("id, full_name, phone, best_wave, best_score, utopia_level")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          {
            success: false,
            duplicate: true,
            message: "این شماره تلفن قبلاً ثبت شده است! شماره تکراری مجاز نیست.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          message: "ثبت اطلاعات ناموفق بود: " + insertError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      player: {
        id: inserted.id,
        fullName: inserted.full_name,
        phone: inserted.phone,
        bestWave: inserted.best_wave,
        bestScore: inserted.best_score,
        utopiaLevel: inserted.utopia_level,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "خطای غیرمنتظره در ثبت‌نام بازیکن",
      },
      { status: 500 }
    );
  }
}
