"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SAFIRAN_MISSIONS, type MissionConfig } from "@/lib/safiran-missions";
import SafiranBattleField from "@/components/safiran/SafiranBattleField";
import SafiranCharacterShowcase from "@/components/safiran/SafiranCharacterShowcase";

type LeaderboardEntry = {
  id: string;
  name: string;
  base: string;
  score: number;
  levelCleared: number;
  isMe?: boolean;
};

type GamePhase = "menu" | "playing" | "dossier" | "gameover";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const INITIAL_BOARD: LeaderboardEntry[] = [
  { id: "b1", name: "امیرحسین رضایی", base: "حسن‌آباد خالصه", score: 6840, levelCleared: 6 },
  { id: "b2", name: "محمدطاها کریمی", base: "حسن‌آباد خالصه", score: 5120, levelCleared: 5 },
  { id: "b3", name: "علی‌اصغر محمدی", base: "حسن‌آباد خالصه", score: 3790, levelCleared: 4 },
  { id: "b4", name: "ابوالفضل حسینی", base: "حسن‌آباد خالصه", score: 2450, levelCleared: 3 },
  { id: "b5", name: "مهدی قاسمی", base: "حسن‌آباد خالصه", score: 1380, levelCleared: 2 },
];

export default function SafiranPage() {
  const [phase, setPhase] = useState<GamePhase>("menu");
  const [activeMission, setActiveMission] = useState<MissionConfig>(SAFIRAN_MISSIONS[0]);
  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState<number>(0);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [showShowcaseModal, setShowShowcaseModal] = useState(false);
  const [devUnlockAll, setDevUnlockAll] = useState(false);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [salawatDone, setSalawatDone] = useState(0);
  const [quranVersesRead, setQuranVersesRead] = useState(0);
  const [checkingQuran, setCheckingQuran] = useState(false);
  const [muted, setMuted] = useState(false);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [playerBase, setPlayerBase] = useState("حسن‌آباد خالصه");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(INITIAL_BOARD);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (type: "place" | "upgrade" | "zap" | "boom" | "noorWave" | "win" | "lose") => {
      if (muted || typeof window === "undefined") return;
      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") void ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        const now = ctx.currentTime;

        if (type === "place") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(720, now + 0.08);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
          osc.start(now);
          osc.stop(now + 0.09);
        } else if (type === "upgrade") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(560, now);
          osc.frequency.exponentialRampToValueAtTime(1120, now + 0.16);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
          osc.start(now);
          osc.stop(now + 0.18);
        } else if (type === "zap") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
          osc.start(now);
          osc.stop(now + 0.1);
        } else if (type === "boom") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(240, now);
          osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.start(now);
          osc.stop(now + 0.16);
        } else if (type === "noorWave") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(380, now);
          osc.frequency.exponentialRampToValueAtTime(1280, now + 0.35);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.start(now);
          osc.stop(now + 0.4);
        } else if (type === "win") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(523, now);
          osc.frequency.setValueAtTime(659, now + 0.11);
          osc.frequency.setValueAtTime(784, now + 0.22);
          osc.frequency.setValueAtTime(1046, now + 0.33);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
          osc.start(now);
          osc.stop(now + 0.52);
        } else if (type === "lose") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.exponentialRampToValueAtTime(55, now + 0.36);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);
          osc.start(now);
          osc.stop(now + 0.38);
        }
      } catch {
        // ignore
      }
    },
    [muted]
  );

  const seasons = useMemo(() => {
    return Array.from(new Set(SAFIRAN_MISSIONS.map((m) => m.season)));
  }, []);

  const currentSeasonName = seasons[selectedSeasonIdx] || seasons[0];

  const visibleMissions = useMemo(() => {
    return SAFIRAN_MISSIONS.filter((m) => m.season === currentSeasonName);
  }, [currentSeasonName]);

  const refreshQuranProgress = useCallback(async () => {
    setCheckingQuran(true);
    try {
      const res = await fetch("/api/verses/history", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.verses)) {
        const count = data.verses.length;
        setQuranVersesRead(count);
        try {
          window.localStorage.setItem("noora_safiran_quran", String(count));
        } catch {}
      }
    } catch {
      // ignore
    } finally {
      setCheckingQuran(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedBest = Number(window.localStorage.getItem("noora_safiran_best") || "0");
      if (savedBest > 0) setBestScore(savedBest);

      const savedCompleted = window.localStorage.getItem("noora_safiran_completed");
      if (savedCompleted) {
        const parsed = JSON.parse(savedCompleted);
        if (Array.isArray(parsed)) {
          setCompletedIds(parsed);
          // انتخاب خودکار فصلی که بازیکن در آن قرار دارد
          const nextUnfinished = SAFIRAN_MISSIONS.find((m) => !parsed.includes(m.id));
          if (nextUnfinished) {
            const uniqueSeasons = Array.from(new Set(SAFIRAN_MISSIONS.map((m) => m.season)));
            const sIdx = uniqueSeasons.indexOf(nextUnfinished.season);
            if (sIdx !== -1) setSelectedSeasonIdx(sIdx);
          }
        }
      }

      const savedSalawat = Number(window.localStorage.getItem("noora_safiran_salawat") || "0");
      if (savedSalawat > 0) setSalawatDone(savedSalawat);

      const savedQuran = Number(window.localStorage.getItem("noora_safiran_quran") || "0");
      if (savedQuran > 0) setQuranVersesRead(savedQuran);

      const savedName = window.localStorage.getItem("noora_safiran_name");
      if (savedName) setPlayerName(savedName);

      const savedBase = window.localStorage.getItem("noora_safiran_base");
      if (savedBase) setPlayerBase(savedBase);

      const savedBoard = window.localStorage.getItem("noora_safiran_board");
      if (savedBoard) {
        const parsed = JSON.parse(savedBoard);
        if (Array.isArray(parsed) && parsed.length > 0) setLeaderboard(parsed);
      }
    } catch {
      // ignore
    }
    void refreshQuranProgress();
  }, [refreshQuranProgress]);

  const isMissionUnlocked = useCallback(
    (mission: MissionConfig) => {
      if (devUnlockAll) return true;
      if (mission.id === 1) return true;
      // شرط اجباری اول: مرحله قبلی حتماً باید فتح شده باشد
      const prevCleared = completedIds.includes(mission.id - 1);
      if (!prevCleared) return false;

      // شرط ویژه همان مرحله (در صورت وجود)
      const req = mission.unlock;
      if (req.type === "free" || req.type === "prev_mission") return true;
      if (req.type === "salawat") return salawatDone >= req.count;
      if (req.type === "quran") return quranVersesRead >= req.verses;
      return false;
    },
    [devUnlockAll, completedIds, salawatDone, quranVersesRead]
  );

  // پیدا کردن اولین مرحله بازِ فتح‌نشده برای دکمه «ادامه سریع» در بالای صفحه
  const recommendedMission = useMemo(() => {
    const unfinishedUnlocked = SAFIRAN_MISSIONS.find(
      (m) => !completedIds.includes(m.id) && isMissionUnlocked(m)
    );
    if (unfinishedUnlocked) return unfinishedUnlocked;
    const firstLocked = SAFIRAN_MISSIONS.find((m) => !completedIds.includes(m.id));
    return firstLocked || SAFIRAN_MISSIONS[SAFIRAN_MISSIONS.length - 1];
  }, [completedIds, isMissionUnlocked]);

  const handleSalawatClick = () => {
    setSalawatDone((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem("noora_safiran_salawat", String(next));
      } catch {}
      playTone("place");
      return next;
    });
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(18);
  };

  const startMission = (mission: MissionConfig, keepScore = false) => {
    if (!isMissionUnlocked(mission)) return;
    setActiveMission(mission);
    if (!keepScore) setScore(0);
    setSelectedOption(null);
    setQuizAnswered(false);
    setSavedToast(false);
    setPhase("playing");
    playTone("upgrade");
  };

  const handleBattleWin = useCallback(
    (finalTotal: number) => {
      setScore(finalTotal);
      setBestScore((b) => {
        const nb = Math.max(b, finalTotal);
        try {
          window.localStorage.setItem("noora_safiran_best", String(nb));
        } catch {}
        return nb;
      });
      setCompletedIds((prev) => {
        const updated = prev.includes(activeMission.id) ? prev : [...prev, activeMission.id];
        try {
          window.localStorage.setItem("noora_safiran_completed", JSON.stringify(updated));
        } catch {}
        return updated;
      });
      setPhase("dossier");
    },
    [activeMission.id]
  );

  const handleBattleLose = useCallback((finalTotal: number) => {
    setScore(finalTotal);
    setPhase("gameover");
  }, []);

  const handleAnswerQuiz = (optIdx: number) => {
    if (quizAnswered) return;
    setSelectedOption(optIdx);
    setQuizAnswered(true);

    if (optIdx === activeMission.correctIndex) {
      playTone("win");
      setScore((s) => {
        const updated = s + 250;
        setBestScore((b) => {
          const nb = Math.max(b, updated);
          try {
            window.localStorage.setItem("noora_safiran_best", String(nb));
          } catch {}
          return nb;
        });
        return updated;
      });
    } else {
      playTone("lose");
    }
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = playerName.trim() || "منتظر گمنام";
    const cleanBase = playerBase.trim() || "حسن‌آباد خالصه";

    try {
      window.localStorage.setItem("noora_safiran_name", cleanName);
      window.localStorage.setItem("noora_safiran_base", cleanBase);
    } catch {}

    setLeaderboard((prev) => {
      const filtered = prev.filter((item) => !item.isMe);
      const updated: LeaderboardEntry[] = [
        ...filtered,
        {
          id: "me-" + Date.now(),
          name: cleanName,
          base: cleanBase,
          score,
          levelCleared: completedIds.length || activeMission.id,
          isMe: true,
        },
      ]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      try {
        window.localStorage.setItem("noora_safiran_board", JSON.stringify(updated));
      } catch {}
      return updated;
    });

    setSavedToast(true);
  };

  const handleShare = async () => {
    const text = `🛡️ در بازی استراتژیک «پاسداران خیمه: عملیات فجر» سامانه نورا به امتیاز ${PERSIAN_DIGITS(score)} رسیدم و مرحله #${PERSIAN_DIGITS(activeMission.id)} رو فتح کردم!\nمی‌تونی رکوردم رو بزنی؟ 👇\n${typeof window !== "undefined" ? window.location.origin + "/safiran" : ""}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "پاسداران خیمه • عملیات فجر", text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      }
    } catch {}
  };

  const nextMission = SAFIRAN_MISSIONS.find((m) => m.id === activeMission.id + 1);
  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#060918] text-slate-100 antialiased selection:bg-amber-400 selection:text-black pb-16"
    >
      <div className="mx-auto max-w-md px-4 pt-4 space-y-4">
        {/* نوار بالای ساده و خلوت */}
        <header className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-white/25 hover:text-white"
          >
            <span>{"\u2192"}</span>
            <span>{"خانه"}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDevUnlockAll((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                devUnlockAll
                  ? "border-emerald-400 bg-emerald-500/25 text-emerald-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25"
              }`}
            >
              <span>{devUnlockAll ? "🔓" : "🔒"}</span>
              <span>{devUnlockAll ? "حالت عادی" : "همه مراحل"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowShowcaseModal(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25"
            >
              <span>{"📖"}</span>
              <span>{"کاراکترها"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLeaderboardModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/20"
            >
              <span>{"🏆"}</span>
              <span>{"جدول برترین‌ها"}</span>
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "روشن کردن صدا" : "قطع صدا"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sm text-slate-300 transition hover:border-white/25"
            >
              {muted ? "🔇" : "🔊"}
            </button>
          </div>
        </header>

        {phase === "menu" && (
          <div className="space-y-5">
            {/* کارت اصلی معرفی + دکمه شروع سریع مرحله جاری */}
            <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-b from-[#111a38] to-[#0b1024] p-5 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-lg font-black text-white">
                    {"پاسداران خیمه: عملیات فجر"}
                  </h1>
                  <p className="mt-1 text-xs text-slate-400">
                    {"پیشرفت شما: "}
                    <span className="font-bold text-emerald-300">
                      {PERSIAN_DIGITS(completedIds.length)} {" از "} {PERSIAN_DIGITS(SAFIRAN_MISSIONS.length)} {" مرحله"}
                    </span>
                    {" • رکورد: "}
                    <span className="font-bold text-amber-300">
                      {PERSIAN_DIGITS(bestScore)}
                    </span>
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/30 text-2xl">
                  {"🛡️"}
                </span>
              </div>

              {isMissionUnlocked(recommendedMission) ? (
                <button
                  type="button"
                  onClick={() => startMission(recommendedMission, false)}
                  className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-3.5 text-right text-white shadow-lg transition hover:brightness-110 active:scale-[0.99]"
                >
                  <div>
                    <span className="block text-[10px] font-bold text-amber-100/90">
                      {"آماده نبرد • مرحله "} {PERSIAN_DIGITS(recommendedMission.id)}
                    </span>
                    <span className="text-sm font-black">
                      {recommendedMission.title}
                    </span>
                  </div>
                  <span className="rounded-xl bg-black/25 px-3 py-1.5 text-xs font-black">
                    {"شروع ◄"}
                  </span>
                </button>
              ) : recommendedMission.unlock.type === "salawat" ? (
                <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/35 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-emerald-200">
                      {"مرحله "} {PERSIAN_DIGITS(recommendedMission.id)} {": "} {recommendedMission.title}
                    </span>
                    <span className="text-amber-300 tabular-nums">
                      {PERSIAN_DIGITS(Math.min(recommendedMission.unlock.count, salawatDone))} / {PERSIAN_DIGITS(recommendedMission.unlock.count)} {" صلوات"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSalawatClick}
                    className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-black text-white transition hover:bg-emerald-500 active:scale-95"
                  >
                    {"📿 فرستادن صلوات برای بازگشایی مرحله (+۱)"}
                  </button>
                </div>
              ) : recommendedMission.unlock.type === "quran" ? (
                <div className="rounded-2xl border border-cyan-400/35 bg-cyan-950/35 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-cyan-200">
                      {"مرحله "} {PERSIAN_DIGITS(recommendedMission.id)} {": "} {recommendedMission.title}
                    </span>
                    <span className="text-amber-300 tabular-nums">
                      {PERSIAN_DIGITS(Math.min(recommendedMission.unlock.verses, quranVersesRead))} / {PERSIAN_DIGITS(recommendedMission.unlock.verses)} {" آیه"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/khatm"
                      className="flex items-center justify-center rounded-xl bg-cyan-600 py-2 text-xs font-black text-white hover:bg-cyan-500"
                    >
                      {"📖 رفتن به ختم قرآن"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void refreshQuranProgress()}
                      className="rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
                    >
                      {checkingQuran ? "در حال بررسی..." : "🔄 بررسی آیات"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* انتخاب‌گر ساده فصل‌ها (۴ فصل) */}
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-white/5 p-1">
                {seasons.map((season, idx) => {
                  const shortLabel = `فصل ${PERSIAN_DIGITS(idx + 1)}`;
                  const active = selectedSeasonIdx === idx;
                  return (
                    <button
                      key={season}
                      type="button"
                      onClick={() => setSelectedSeasonIdx(idx)}
                      className={`rounded-xl py-2 text-xs font-black transition ${
                        active
                          ? "bg-amber-400 text-slate-950 shadow"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="px-1 text-xs font-bold text-slate-400">
                {currentSeasonName}
              </div>

              {/* نمایش فقط ۴ مرحله مربوط به فصل انتخاب‌شده */}
              <div className="space-y-2.5">
                {visibleMissions.map((m) => {
                  const unlocked = isMissionUnlocked(m);
                  const isDone = completedIds.includes(m.id);
                  const isCurrentFrontier = m.id === 1 || completedIds.includes(m.id - 1);

                  return (
                    <div
                      key={m.id}
                      className={`rounded-2xl border p-4 transition ${
                        unlocked
                          ? "border-white/15 bg-[#0d142b] hover:border-amber-400/40"
                          : isCurrentFrontier
                          ? "border-amber-400/35 bg-[#0f1730]"
                          : "border-white/5 bg-[#080c1a]/75 opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                                isDone
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : unlocked
                                  ? "bg-amber-500/20 text-amber-300"
                                  : isCurrentFrontier
                                  ? "bg-amber-500/15 text-amber-200"
                                  : "bg-white/5 text-slate-500"
                              }`}
                            >
                              {isDone ? "✓" : PERSIAN_DIGITS(m.id)}
                            </span>
                            <h2 className="truncate text-sm font-black text-white">
                              {devUnlockAll || isCurrentFrontier || isDone ? m.title : `مأموریت محرمانه #${PERSIAN_DIGITS(m.id)}`}
                            </h2>
                          </div>
                          <p className="mt-1 pr-8 text-xs text-slate-400 line-clamp-1">
                            {devUnlockAll || isCurrentFrontier || isDone
                              ? m.subtitle
                              : `ابتدا مرحله ${PERSIAN_DIGITS(m.id - 1)} را فتح کنید تا این مرحله آشکار شود.`}
                          </p>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() => startMission(m, false)}
                            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-black transition active:scale-95 ${
                              isDone
                                ? "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                                : "bg-amber-500 text-slate-950 hover:bg-amber-400"
                            }`}
                          >
                            {isDone ? "تکرار" : "بازی"}
                          </button>
                        ) : (
                          <span className="shrink-0 text-xs font-bold text-slate-500">
                            {"🔒 قفل"}
                          </span>
                        )}
                      </div>

                      {/* شرط بازگشایی فقط زمانی که بازیکن به این مرحله رسیده باشد نمایش داده می‌شود */}
                      {!unlocked && isCurrentFrontier && m.unlock.type === "salawat" && (
                        <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-emerald-300">
                            {"شرط ورود: "} {PERSIAN_DIGITS(Math.min(m.unlock.count, salawatDone))} / {PERSIAN_DIGITS(m.unlock.count)} {" صلوات"}
                          </span>
                          <button
                            type="button"
                            onClick={handleSalawatClick}
                            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-black text-white transition hover:bg-emerald-500 active:scale-95"
                          >
                            {"📿 فرستادن صلوات (+۱)"}
                          </button>
                        </div>
                      )}

                      {!unlocked && isCurrentFrontier && m.unlock.type === "quran" && (
                        <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-cyan-300">
                            {"شرط ورود: "} {PERSIAN_DIGITS(Math.min(m.unlock.verses, quranVersesRead))} / {PERSIAN_DIGITS(m.unlock.verses)} {" آیه قرآن"}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Link
                              href="/khatm"
                              className="rounded-xl bg-cyan-600 px-3 py-1.5 text-[11px] font-black text-white hover:bg-cyan-500"
                            >
                              {"ختم قرآن"}
                            </Link>
                            <button
                              type="button"
                              onClick={() => void refreshQuranProgress()}
                              className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/10"
                            >
                              {checkingQuran ? "..." : "بررسی"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {showShowcaseModal && <SafiranCharacterShowcase onClose={() => setShowShowcaseModal(false)} />}

        {/* پنجره پاپ‌آپ جدول برترین‌ها برای جلوگیری از شلوغی صفحه اصلی */}
        {showLeaderboardModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0d142b] p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-amber-300">
                  {"🏆 جدول برترین پاسداران خیمه"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowLeaderboardModal(false)}
                  className="rounded-xl border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-slate-300 hover:text-white"
                >
                  {"بستن"}
                </button>
              </div>

              <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                {leaderboard.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs ${
                      item.isMe
                        ? "border-amber-400/50 bg-amber-500/15"
                        : "border-white/10 bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${
                          idx === 0
                            ? "bg-amber-400 text-black"
                            : idx === 1
                            ? "bg-slate-300 text-black"
                            : idx === 2
                            ? "bg-amber-700 text-white"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {PERSIAN_DIGITS(idx + 1)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-black text-white">{item.name}</div>
                        <div className="truncate text-[10px] text-slate-400">
                          {item.base} • {PERSIAN_DIGITS(item.levelCleared)} {" مرحله"}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 font-black text-amber-300 tabular-nums">
                      {PERSIAN_DIGITS(item.score)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {phase === "playing" && (
          <SafiranBattleField
            mission={activeMission}
            initialScore={score}
            isFirstTime={activeMission.id === 1 && completedIds.length === 0}
            playTone={playTone}
            onWin={handleBattleWin}
            onLose={handleBattleLose}
            onExit={() => setPhase("menu")}
          />
        )}

        {phase === "dossier" && (
          <div className="space-y-4">
            <div className="rounded-3xl border border-emerald-400/40 bg-[#0d182d] p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-black text-emerald-300">
                  {"🏆 پیروزی در مرحله "} {PERSIAN_DIGITS(activeMission.id)}
                </span>
                <span className="text-sm font-black text-amber-300 tabular-nums">
                  {"امتیاز: "} {PERSIAN_DIGITS(score)}
                </span>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-2 text-right">
                <h2 className="text-sm font-black text-white">
                  {activeMission.dossierTitle}
                </h2>
                <p className="text-xs leading-7 text-slate-300">
                  {activeMission.dossierStory}
                </p>
                <div className="pt-1 text-xs font-bold text-emerald-300">
                  {"✨ عهد عملی: "} {activeMission.actionTip}
                </div>
              </div>

              <div className="space-y-2 text-right">
                <p className="text-xs font-black text-cyan-200">
                  {"🎯 سؤال ۲۵۰ امتیازی: "} {activeMission.question}
                </p>

                <div className="space-y-2">
                  {activeMission.options.map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const isCorrect = idx === activeMission.correctIndex;

                    let btnStyle =
                      "border-white/10 bg-white/5 text-slate-200 hover:border-white/25";
                    if (quizAnswered) {
                      if (isCorrect) {
                        btnStyle = "border-emerald-400 bg-emerald-500/25 text-emerald-200";
                      } else if (isPicked) {
                        btnStyle = "border-rose-400 bg-rose-500/25 text-rose-200";
                      } else {
                        btnStyle = "border-white/5 bg-white/[0.02] opacity-50";
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizAnswered}
                        onClick={() => handleAnswerQuiz(idx)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-right text-xs font-bold transition ${btnStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {nextMission && isMissionUnlocked(nextMission) ? (
                  <button
                    type="button"
                    onClick={() => startMission(nextMission, true)}
                    className="rounded-2xl bg-emerald-500 py-3 text-xs font-black text-slate-950 shadow-lg transition hover:bg-emerald-400"
                  >
                    {"مرحله بعدی ◄"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhase("menu")}
                    className="rounded-2xl bg-amber-500 py-3 text-xs font-black text-slate-950 shadow-lg"
                  >
                    {"باز کردن مرحله بعد"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPhase("gameover")}
                  className="rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-black text-amber-200 hover:bg-white/10"
                >
                  {"ثبت رکورد"}
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === "gameover" && (
          <div className="space-y-4">
            <div className="rounded-3xl border border-white/15 bg-[#0d142b] p-5 text-center shadow-2xl space-y-4">
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-400">
                  {"مرحله "} {PERSIAN_DIGITS(activeMission.id)}{": "} {activeMission.title}
                </span>
                <h2 className="text-2xl font-black text-white tabular-nums pt-1">
                  {"امتیاز: "}
                  <span className="text-amber-300">{PERSIAN_DIGITS(score)}</span>
                </h2>
              </div>

              {!savedToast ? (
                <form onSubmit={handleSaveRecord} className="space-y-2.5 text-right">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="نام شما"
                      maxLength={24}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs font-bold text-white placeholder:text-white/35 focus:border-amber-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={playerBase}
                      onChange={(e) => setPlayerBase(e.target.value)}
                      placeholder="پایگاه / شهر"
                      maxLength={24}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs font-bold text-white placeholder:text-white/35 focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white transition hover:bg-emerald-500"
                  >
                    {"ثبت در جدول برترین‌ها"}
                  </button>
                </form>
              ) : (
                <div className="rounded-xl bg-emerald-500/20 py-2 text-xs font-black text-emerald-300">
                  {"✓ امتیاز ثبت شد"}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => startMission(activeMission, false)}
                  className="rounded-2xl bg-amber-500 py-3 text-xs font-black text-slate-950 transition hover:bg-amber-400"
                >
                  {"تکرار مرحله"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-black text-slate-200 transition hover:bg-white/10"
                >
                  {copiedShare ? "✓ لینک کپی شد" : "دعوت از دوستان"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPhase("menu")}
                className="w-full py-1 text-xs font-bold text-slate-400 hover:text-white"
              >
                {"بازگشت به مراحل"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}