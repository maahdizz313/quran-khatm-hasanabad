import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import {
  getTehranDateKey,
  normalizeUsername,
  verifyPassword,
} from "@/lib/safiran-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = normalizeUsername(String(body?.username || ""));
    const password = String(body?.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: "لطفاً نام کاربری و رمز عبور خود را وارد کنید." },
        { status: 400 }
      );
    }

    const { data: player, error } = await supabase
      .from("safiran_players")
      .select("id, full_name, username, password_hash, best_wave, best_score, utopia_level, save_state, daily_used_seconds, daily_usage_date")
      .ilike("username", username)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { success: false, message: "خطا در ارتباط با پایگاه داده: " + error.message },
        { status: 500 }
      );
    }

    if (!player || !verifyPassword(password, player.password_hash)) {
      return NextResponse.json(
        { success: false, message: "نام کاربری یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const todayKey = getTehranDateKey();
    let dailyUsedSeconds = player.daily_used_seconds || 0;
    if (player.daily_usage_date !== todayKey) {
      dailyUsedSeconds = 0;
      await supabase
        .from("safiran_players")
        .update({
          daily_used_seconds: 0,
          daily_usage_date: todayKey,
          updated_at: new Date().toISOString(),
        })
        .eq("id", player.id);
    }

    return NextResponse.json({
      success: true,
      player: {
        id: player.id,
        fullName: player.full_name,
        username: player.username,
        bestWave: player.best_wave || 0,
        bestScore: player.best_score || 0,
        utopiaLevel: player.utopia_level || 0,
        saveState: player.save_state || {},
        dailyUsedSeconds,
        dailyUsageDate: todayKey,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : "خطا در ورود به حساب" },
      { status: 500 }
    );
  }
}
