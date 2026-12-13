import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const playerId = String(body?.playerId || "").trim();
    const waveReached = Math.max(0, Math.floor(Number(body?.waveReached || 0)));
    const score = Math.max(0, Math.floor(Number(body?.score || 0)));
    const utopiaLevel = Math.max(0, Math.floor(Number(body?.utopiaLevel || 0)));
    const mode = String(body?.mode || "endless").slice(0, 24);

    if (!playerId) {
      return NextResponse.json({ success: false, message: "شناسه بازیکن نامعتبر است." }, { status: 400 });
    }

    const { data: player, error: fetchErr } = await supabase
      .from("safiran_players")
      .select("id, best_wave, best_score, total_score, utopia_level")
      .eq("id", playerId)
      .maybeSingle();

    if (fetchErr || !player) {
      return NextResponse.json({ success: false, message: "بازیکن در پایگاه داده یافت نشد." }, { status: 404 });
    }

    if (waveReached > 0 || score > 0) {
      await supabase.from("safiran_scores").insert({
        player_id: playerId,
        wave_reached: waveReached,
        score,
        utopia_level: utopiaLevel,
        mode,
      });
    }

    const nextBestWave = Math.max(player.best_wave || 0, waveReached);
    const nextBestScore = Math.max(player.best_score || 0, score);
    const nextTotalScore = (player.total_score || 0) + score;
    const nextUtopia = Math.max(player.utopia_level || 0, utopiaLevel);

    const { error: updateErr } = await supabase
      .from("safiran_players")
      .update({
        best_wave: nextBestWave,
        best_score: nextBestScore,
        total_score: nextTotalScore,
        utopia_level: nextUtopia,
        updated_at: new Date().toISOString(),
      })
      .eq("id", playerId);

    if (updateErr) {
      return NextResponse.json({ success: false, message: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      stats: {
        bestWave: nextBestWave,
        bestScore: nextBestScore,
        utopiaLevel: nextUtopia,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : "خطا در ثبت امتیاز" },
      { status: 500 }
    );
  }
}
