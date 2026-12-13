import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

function getRankTitle(bestWave: number): string {
  if (bestWave >= 25) return "سفیر آماده ظهور";
  if (bestWave >= 15) return "نگهبان خیمه عهد";
  if (bestWave >= 8) return "یاور با بصیرت";
  return "سفیر تازه‌نفس";
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "weekly";
    const playerId = searchParams.get("playerId") || "";

    if (period === "weekly" || period === "monthly") {
      const days = period === "weekly" ? 7 : 30;
      const sinceIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

      const { data: rows, error } = await supabase
        .from("safiran_scores")
        .select("player_id, wave_reached, score, utopia_level, safiran_players(id, full_name, utopia_level)")
        .gte("created_at", sinceIso)
        .order("score", { ascending: false })
        .limit(500);

      if (error) {
        return NextResponse.json({ success: false, message: error.message }, { status: 500 });
      }

      const byPlayer = new Map<
        string,
        {
          id: string;
          name: string;
          bestWave: number;
          utopiaLevel: number;
          score: number;
        }
      >();

      for (const r of rows || []) {
        const pid = r.player_id;
        const pInfo = Array.isArray(r.safiran_players) ? r.safiran_players[0] : r.safiran_players;
        const fullName = pInfo?.full_name || "سفیر نور";
        const uLvl = Math.max(r.utopia_level || 0, pInfo?.utopia_level || 0);
        const cur = byPlayer.get(pid);
        if (!cur) {
          byPlayer.set(pid, {
            id: pid,
            name: fullName,
            bestWave: r.wave_reached || 0,
            utopiaLevel: uLvl,
            score: r.score || 0,
          });
        } else {
          cur.bestWave = Math.max(cur.bestWave, r.wave_reached || 0);
          cur.utopiaLevel = Math.max(cur.utopiaLevel, uLvl);
          cur.score = Math.max(cur.score, r.score || 0);
        }
      }

      const sorted = Array.from(byPlayer.values())
        .sort((a, b) => b.score - a.score || b.bestWave - a.bestWave)
        .map((item, idx) => ({
          ...item,
          rank: idx + 1,
          rankTitle: getRankTitle(item.bestWave),
          isPlayer: Boolean(playerId && item.id === playerId),
        }));

      const myEntry = playerId ? sorted.find((e) => e.id === playerId) || null : null;

      return NextResponse.json({
        success: true,
        period,
        entries: sorted.slice(0, 50),
        myEntry,
      });
    }

    // All-time leaderboard
    const { data: players, error: pErr } = await supabase
      .from("safiran_players")
      .select("id, full_name, best_wave, best_score, utopia_level")
      .order("best_score", { ascending: false })
      .order("best_wave", { ascending: false })
      .limit(100);

    if (pErr) {
      return NextResponse.json({ success: false, message: pErr.message }, { status: 500 });
    }

    const ranked = (players || []).map((p, idx) => ({
      id: p.id,
      name: p.full_name,
      bestWave: p.best_wave || 0,
      utopiaLevel: p.utopia_level || 0,
      score: p.best_score || 0,
      rank: idx + 1,
      rankTitle: getRankTitle(p.best_wave || 0),
      isPlayer: Boolean(playerId && p.id === playerId),
    }));

    const myEntry = playerId ? ranked.find((e) => e.id === playerId) || null : null;

    return NextResponse.json({
      success: true,
      period: "all",
      entries: ranked.slice(0, 50),
      myEntry,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : "خطا در دریافت رده‌بندی" },
      { status: 500 }
    );
  }
}
