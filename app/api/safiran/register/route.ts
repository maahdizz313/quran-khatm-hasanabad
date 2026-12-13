import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import {
  getTehranDateKey,
  hashPassword,
  isValidPersianName,
  isValidUsername,
  normalizeUsername,
} from "@/lib/safiran-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = String(body?.fullName || "").replace(/\s+/g, " ").trim();
    const username = normalizeUsername(String(body?.username || ""));
    const password = String(body?.password || "");

    if (!isValidPersianName(fullName)) {
      return NextResponse.json(
        {
          success: false,
          message: "لطفاً نام و نام خانوادگی خود را فقط با حروف فارسی وارد کنید (حداقل ۳ حرف).",
        },
        { status: 400 }
      );
    }

    if (!isValidUsername(username)) {
      return NextResponse.json(
        {
          success: false,
          message: "نام کاربری باید بین ۳ تا ۲۴ کاراکتر و بدون فاصله باشد (حروف انگلیسی، فارسی، عدد یا _).",
        },
        { status: 400 }
      );
    }

    if (password.length < 4 || password.length > 64) {
      return NextResponse.json(
        {
          success: false,
          message: "رمز عبور باید حداقل ۴ کاراکتر باشد.",
        },
        { status: 400 }
      );
    }

    const { data: existing, error: checkError } = await supabase
      .from("safiran_players")
      .select("id")
      .ilike("username", username)
      .maybeSingle();

    if (checkError) {
      return NextResponse.json(
        { success: false, message: "خطا در ارتباط با پایگاه داده: " + checkError.message },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "این نام کاربری قبلاً انتخاب شده است. لطفاً نام کاربری دیگری وارد کنید.",
        },
        { status: 409 }
      );
    }

    const todayKey = getTehranDateKey();
    const passwordHash = hashPassword(password);

    const { data: inserted, error: insertError } = await supabase
      .from("safiran_players")
      .insert({
        full_name: fullName,
        username,
        password_hash: passwordHash,
        best_wave: 0,
        best_score: 0,
        total_score: 0,
        utopia_level: 0,
        save_state: {},
        daily_used_seconds: 0,
        daily_usage_date: todayKey,
      })
      .select("id, full_name, username, best_wave, best_score, utopia_level, save_state, daily_used_seconds, daily_usage_date")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          { success: false, message: "این نام کاربری قبلاً ثبت شده است." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { success: false, message: "ساخت حساب ناموفق بود: " + insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      player: {
        id: inserted.id,
        fullName: inserted.full_name,
        username: inserted.username,
        bestWave: inserted.best_wave || 0,
        bestScore: inserted.best_score || 0,
        utopiaLevel: inserted.utopia_level || 0,
        saveState: inserted.save_state || {},
        dailyUsedSeconds: inserted.daily_used_seconds || 0,
        dailyUsageDate: inserted.daily_usage_date || todayKey,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "خطای غیرمنتظره در ساخت حساب کاربری",
      },
      { status: 500 }
    );
  }
}
