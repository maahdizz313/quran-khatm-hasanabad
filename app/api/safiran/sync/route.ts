import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { DAILY_PLAY_LIMIT_SECONDS, getTehranDateKey } from "@/lib/safiran-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const playerId = String(body?.playerId || "").trim();
    if (!playerId) {
      return NextResponse.json({ success: false, message: "شناسه بازیکن نامعتبر است." }, { status: 400 });
    }

    const { data: player, error } = await supabase
      .from("safiran_players")
      .select("id, best_wave, best_score, utopia_level, save_state, daily_used_seconds, daily_usage_date")
      .eq("id", playerId)
      .maybeSingle();

    if (error || !player) {
      return NextResponse.json({ success: false, message: "حساب کاربری یافت نشد." }, { status: 404 });
    }

    const todayKey = getTehranDateKey();
    const currentUsed = player.daily_usage_date === todayKey ? (player.daily_used_seconds || 0) : 0;
    const addSeconds = Math.max(0, Math.min(300, Math.floor(Number(body?.addPlayedSeconds || 0))));
    const nextUsedSeconds = Math.min(DAILY_PLAY_LIMIT_SECONDS, currentUsed + addSeconds);

    const incomingSave = body?.saveState && typeof body.saveState === "object" ? body.saveState : null;
    const mergedSaveState = incomingSave
      ? { ...(player.save_state || {}), ...incomingSave }
      : (player.save_state || {});

    const nextBestWave = Math.max(player.best_wave || 0, Math.floor(Number(body?.bestWave || 0)));
    const nextBestScore = Math.max(player.best_score || 0, Math.floor(Number(body?.bestScore || 0)));
    const nextUtopiaLevel = Math.max(player.utopia_level || 0, Math.floor(Number(body?.utopiaLevel || 0)));

    const { error: updateErr } = await supabase
      .from("safiran_players")
      .update({
        save_state: mergedSaveState,
        best_wave: nextBestWave,
        best_score: nextBestScore,
        utopia_level: nextUtopiaLevel,
        daily_used_seconds: nextUsedSeconds,
        daily_usage_date: todayKey,
        updated_at: new Date().toISOString(),
      })
      .eq("id", playerId);

    if (updateErr) {
      return NextResponse.json({ success: false, message: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      dailyUsedSeconds: nextUsedSeconds,
      dailyUsageDate: todayKey,
      remainingSeconds: Math.max(0, DAILY_PLAY_LIMIT_SECONDS - nextUsedSeconds),
      saveState: mergedSaveState,
      bestWave: nextBestWave,
      bestScore: nextBestScore,
      utopiaLevel: nextUtopiaLevel,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : "خطا در ذخیره‌سازی بازی" },
      { status: 500 }
    );
  }
}
