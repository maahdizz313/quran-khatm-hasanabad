"use client";


import AudioSettingsControl from "@/components/safiran/AudioSettingsControl";
import { setSafiranSfxMuted } from "@/lib/safiran-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SAFIRAN_MISSIONS, type MissionConfig } from "@/lib/safiran-missions";
import { safiranMusic } from "@/lib/safiran/safiranMusic";
import SafiranBattleField from "@/components/safiran/SafiranBattleField";
import SafiranCharacterShowcase from "@/components/safiran/SafiranCharacterShowcase";
import { DefenderSvg } from "@/components/safiran/SafiranArt";
import SageGuideOverlay, { SageAvatarSvg } from "@/components/safiran/SageGuideOverlay";
import {
  UTOPIA_BUILDINGS,
  MORAL_COUNTERS,
  getBuildingUpgradeCost,
  computeCityModifiers,
  getDeterministicDailyChallenge,
  getCompetitiveLeaderboard,
} from "@/lib/safiran/utopiaEngine";

type HeroKey = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";
type GamePhase = "welcome_steps" | "hub" | "playing" | "endless_summary" | "dossier" | "gameover";
type HubTab = "utopia" | "counters" | "leaderboard" | "story";

const ALL_HERO_CARDS: Array<{
  key: HeroKey;
  name: string;
  cost: number;
  tag: string;
}> = [
  { key: "torch", name: "یاد خدا", cost: 50, tag: "بیداری" },
  { key: "salawat", name: "گل صلوات", cost: 40, tag: "توکل" },
  { key: "shield", name: "سپر صبر", cost: 55, tag: "استقامت" },
  { key: "lightning", name: "برق امید", cost: 85, tag: "امید" },
  { key: "ilm", name: "کتاب معرفت", cost: 75, tag: "بصیرت" },
  { key: "taqwa", name: "نگین تقوا", cost: 70, tag: "تقوا" },
  { key: "isar", name: "بمب ایثار", cost: 95, tag: "ایثار" },
];

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const ONBOARDING_STEPS = [
  {
    step: 1,
    title: "مراقب خیمه عهد باش!",
    text: "غفلت و وسوسه از چپ میان؛ نذار به خیمه عهدت با امام زمان (عج) برسن.",
  },
  {
    step: 2,
    title: "نورهای زرد رو بگیر",
    text: "روی گوی‌های زرد آسمونی بزن تا انرژی بگیری.",
  },
  {
    step: 3,
    title: "قهرمان بکار و قوی‌ترش کن",
    text: "قهرمان رو توی خونه سبز بکار؛ دوباره روش بزنی قوی‌تر می‌شه!",
  },
];

export default function SafiranPage() {
  const [phase, setPhase] = useState<GamePhase>("hub");
  const [welcomeIdx, setWelcomeIdx] = useState<number>(0);
  const [hubSageMinimized, setHubSageMinimized] = useState<boolean>(true);
  const [isNewUserSession, setIsNewUserSession] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<HubTab>("utopia");
  const [gameMode, setGameMode] = useState<"story" | "endless" | "daily">("endless");
  const [selectedDeck, setSelectedDeck] = useState<HeroKey[]>([
    "torch",
    "salawat",
    "shield",
    "lightning",
  ]);
  const [showDeckPicker, setShowDeckPicker] = useState<boolean>(false);

  const [activeMission, setActiveMission] = useState<MissionConfig>(SAFIRAN_MISSIONS[0]);
  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState<number>(0);
  const [showShowcaseModal, setShowShowcaseModal] = useState(false);

  const [utopiaGems, setUtopiaGems] = useState<number>(0);
  const [heroLevels, setHeroLevels] = useState<Record<HeroKey, number>>({
    torch: 1,
    salawat: 1,
    shield: 1,
    lightning: 1,
    ilm: 1,
    taqwa: 1,
    isar: 1,
  });
  const [buildingLevels, setBuildingLevels] = useState<Record<string, number>>({
    minaret: 0,
    bazaar: 0,
    academy: 0,
    citadel: 0,
    observatory: 0,
  });
  const [bestWave, setBestWave] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(0);
  const [lastEndlessResult, setLastEndlessResult] = useState<{
    waveReached: number;
    score: number;
    gemsEarned: number;
    dailyCompleted?: boolean;
    isNewRecord: boolean;
  } | null>(null);

  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [quranVersesRead, setQuranVersesRead] = useState<number>(0);
  const [claimedQuranVerses, setClaimedQuranVerses] = useState<number>(0);
  const [checkingQuran, setCheckingQuran] = useState(false);
  const [muted, setMuted] = useState(false);

  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [playerName, setPlayerName] = useState("");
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

        if (type === "upgrade" || type === "win") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(1040, now + 0.18);
          gain.gain.setValueAtTime(0.11, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now);
          osc.stop(now + 0.22);
        } else {
          osc.type = "sine";
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.start(now);
          osc.stop(now + 0.1);
        }
      } catch {}
    },
    [muted]
  );

    useEffect(() => {
    const startAudioOnGesture = () => {
      safiranMusic.unlockAndStart();
    };
    window.addEventListener("pointerdown", startAudioOnGesture);
    window.addEventListener("keydown", startAudioOnGesture);
    return () => {
      window.removeEventListener("pointerdown", startAudioOnGesture);
      window.removeEventListener("keydown", startAudioOnGesture);
      safiranMusic.stop();
    };
  }, []);

  useEffect(() => {
    safiranMusic.setMuted(muted); setSafiranSfxMuted(muted); if (!muted) safiranMusic.unlockAndStart();
  }, [muted]);

  useEffect(() => {
    safiranMusic.setMood(phase === "playing" ? "battle" : "hub");
  }, [phase]);
  const [dailyChallenge, setDailyChallenge] = useState(() =>
    getDeterministicDailyChallenge(new Date("2026-01-01T12:00:00Z"))
  );
  useEffect(() => {
    setDailyChallenge(getDeterministicDailyChallenge(new Date()));
  }, []);
  const cityModifiers = useMemo(() => computeCityModifiers(buildingLevels), [buildingLevels]);

  const totalCityLevel = useMemo(
    () => Object.values(buildingLevels).reduce((acc, v) => acc + (v || 0), 0),
    [buildingLevels]
  );

  const utopiaIlluminationPct = useMemo(
    () => Math.min(100, Math.round((totalCityLevel / (UTOPIA_BUILDINGS.length * 10)) * 100)),
    [totalCityLevel]
  );

  const leaderboard = useMemo(
    () => getCompetitiveLeaderboard(playerName, bestWave, totalCityLevel),
    [playerName, bestWave, totalCityLevel]
  );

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
    } catch {} finally {
      setCheckingQuran(false);
    }
  }, []);

  const resetAllLocalData = useCallback(() => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith("noora_")) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      window.localStorage.setItem("noora_safiran_fresh_v5", "1");
    } catch {}

    setUtopiaGems(0);
    setHeroLevels({
      torch: 1,
      salawat: 1,
      shield: 1,
      lightning: 1,
      ilm: 1,
      taqwa: 1,
      isar: 1,
    });
    setBuildingLevels({
      minaret: 0,
      bazaar: 0,
      academy: 0,
      citadel: 0,
      observatory: 0,
    });
    setBestWave(0);
    setBestScore(0);
    setCompletedIds([]);
    setClaimedQuranVerses(0);
    setPlayerName("");
    setSelectedDeck(["torch", "salawat", "shield", "lightning"]);
    setIsNewUserSession(true);
    setWelcomeIdx(0);
    setPhase("welcome_steps");
  }, []);

  useEffect(() => {
    try {
      const alreadyFresh = window.localStorage.getItem("noora_safiran_fresh_v5");
      if (!alreadyFresh) {
        resetAllLocalData();
        void refreshQuranProgress();
        return;
      }

      const savedDeck = window.localStorage.getItem("noora_safiran_deck");
      if (savedDeck) {
        const parsed = JSON.parse(savedDeck);
        if (Array.isArray(parsed) && parsed.length === 4) {
          setSelectedDeck(parsed);
        }
      }

      const savedGems = window.localStorage.getItem("noora_utopia_gems");
      if (savedGems !== null) setUtopiaGems(Number(savedGems));

      const savedHeroLevels = window.localStorage.getItem("noora_safiran_hero_levels");
      if (savedHeroLevels) {
        setHeroLevels((prev) => ({ ...prev, ...JSON.parse(savedHeroLevels) }));
      }

      const savedBuildings = window.localStorage.getItem("noora_utopia_buildings");
      if (savedBuildings) setBuildingLevels(JSON.parse(savedBuildings));

      const savedWave = Number(window.localStorage.getItem("noora_utopia_best_wave") || "0");
      setBestWave(savedWave);

      const savedBest = Number(window.localStorage.getItem("noora_safiran_best") || "0");
      setBestScore(savedBest);

      const savedCompleted = window.localStorage.getItem("noora_safiran_completed");
      if (savedCompleted) setCompletedIds(JSON.parse(savedCompleted));

      const savedQuran = Number(window.localStorage.getItem("noora_safiran_quran") || "0");
      if (savedQuran > 0) setQuranVersesRead(savedQuran);

      const savedClaimed = Number(window.localStorage.getItem("noora_utopia_claimed_quran") || "0");
      if (savedClaimed > 0) setClaimedQuranVerses(savedClaimed);

      const savedName = window.localStorage.getItem("noora_safiran_name");
      if (savedName) setPlayerName(savedName);

      if (savedWave === 0 && !savedCompleted) {
        setIsNewUserSession(true);
        setWelcomeIdx(0);
        setPhase("welcome_steps");
      }
    } catch {}
    void refreshQuranProgress();
  }, [refreshQuranProgress, resetAllLocalData]);

  const toggleHeroInDeck = (key: HeroKey) => {
    playTone("place");
    setSelectedDeck((prev) => {
      let next: HeroKey[];
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev;
        next = prev.filter((k) => k !== key);
      } else if (prev.length < 4) {
        next = [...prev, key];
      } else {
        next = [...prev.slice(1), key];
      }
      if (next.length === 4) {
        try {
          window.localStorage.setItem("noora_safiran_deck", JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  };

  const handleUpgradeBuilding = (bId: string, cost: number, maxLevel: number) => {
    const cur = buildingLevels[bId] || 0;
    if (cur >= maxLevel || utopiaGems < cost) return;

    const nextGems = utopiaGems - cost;
    const nextLevels = { ...buildingLevels, [bId]: cur + 1 };
    setUtopiaGems(nextGems);
    setBuildingLevels(nextLevels);
    playTone("upgrade");

    try {
      window.localStorage.setItem("noora_utopia_gems", String(nextGems));
      window.localStorage.setItem("noora_utopia_buildings", JSON.stringify(nextLevels));
    } catch {}
  };

  const unclaimedVerses = Math.max(0, quranVersesRead - claimedQuranVerses);
  const handleClaimQuranGems = () => {
    if (unclaimedVerses <= 0) return;
    const reward = unclaimedVerses * 8;
    const nextGems = utopiaGems + reward;
    setUtopiaGems(nextGems);
    setClaimedQuranVerses(quranVersesRead);
    playTone("win");
    try {
      window.localStorage.setItem("noora_utopia_gems", String(nextGems));
      window.localStorage.setItem("noora_utopia_claimed_quran", String(quranVersesRead));
    } catch {}
  };

  const handleUpgradeHero = (key: HeroKey) => {
    const cur = heroLevels[key] || 1;
    if (cur >= 5) return;
    const cost = 25 * cur;
    if (utopiaGems < cost) return;

    const nextGems = utopiaGems - cost;
    const nextLevels = { ...heroLevels, [key]: cur + 1 };
    setUtopiaGems(nextGems);
    setHeroLevels(nextLevels);
    playTone("upgrade");

    try {
      window.localStorage.setItem("noora_utopia_gems", String(nextGems));
      window.localStorage.setItem("noora_safiran_hero_levels", JSON.stringify(nextLevels));
    } catch {}
  };

  const startEndlessBattle = (mode: "endless" | "daily") => {
    if (selectedDeck.length !== 4) {
      setShowDeckPicker(true);
      return;
    }
    setGameMode(mode);
    setActiveMission(SAFIRAN_MISSIONS[SAFIRAN_MISSIONS.length - 1]);
    setScore(0);
    setPhase("playing");
    playTone("upgrade");
  };

  const handleEndlessEnd = useCallback(
    (result: { waveReached: number; score: number; gemsEarned: number; dailyCompleted?: boolean }) => {
      const isNewRecord = result.waveReached > bestWave;
      const nextBestWave = Math.max(bestWave, result.waveReached);
      const nextBestScore = Math.max(bestScore, result.score);
      const totalGemsEarned = Math.max(15, result.gemsEarned);
      const nextGems = utopiaGems + totalGemsEarned;

      setBestWave(nextBestWave);
      setBestScore(nextBestScore);
      setUtopiaGems(nextGems);
      setIsNewUserSession(false);
      setLastEndlessResult({
        ...result,
        gemsEarned: totalGemsEarned,
        isNewRecord,
      });
      setPhase("endless_summary");

      try {
        window.localStorage.setItem("noora_utopia_best_wave", String(nextBestWave));
        window.localStorage.setItem("noora_safiran_best", String(nextBestScore));
        window.localStorage.setItem("noora_utopia_gems", String(nextGems));
      } catch {}
    },
    [bestWave, bestScore, utopiaGems]
  );

  const seasons = useMemo(() => Array.from(new Set(SAFIRAN_MISSIONS.map((m) => m.season))), []);
  const currentSeasonName = seasons[selectedSeasonIdx] || seasons[0];
  const visibleMissions = useMemo(
    () => SAFIRAN_MISSIONS.filter((m) => m.season === currentSeasonName),
    [currentSeasonName]
  );

  const startStoryMission = (mission: MissionConfig) => {
    if (selectedDeck.length !== 4) {
      setShowDeckPicker(true);
      return;
    }
    setGameMode("story");
    setActiveMission(mission);
    setScore(0);
    setSelectedOption(null);
    setQuizAnswered(false);
    setPhase("playing");
    playTone("upgrade");
  };

  const handleStoryWin = useCallback(
    (finalTotal: number) => {
      setScore(finalTotal);
      setIsNewUserSession(false);
      const bonusGems = 35;
      setUtopiaGems((g) => {
        const ng = g + bonusGems;
        try {
          window.localStorage.setItem("noora_utopia_gems", String(ng));
        } catch {}
        return ng;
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

  const handleShareRecord = async () => {
    const text = `🏙️ توی بازی «سفیران: قرارگاه منتظران» تا موج ${PERSIAN_DIGITS(bestWave)} رفتم! می‌تونی رکوردم رو بزنی؟ 👇\n${typeof window !== "undefined" ? window.location.origin + "/safiran" : ""}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "سفیران • قرارگاه منتظران", text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      }
    } catch {}
  };

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-[100dvh] overflow-x-hidden bg-gradient-to-b from-sky-300 via-sky-100 to-emerald-100 text-slate-800 antialiased pb-20"
    >
      {phase !== "playing" && (<div className="mx-auto w-full max-w-lg px-3 pt-3 space-y-3">
        {/* نوار بالای ساده و تمیز */}
        <header className="flex items-center justify-between gap-2 rounded-2xl border-2 border-white bg-white/95 px-2.5 py-2 shadow-sm">
          <Link
            href="/"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sm font-black text-sky-900"
            title="خانه"
          >
            {"→"}
          </Link>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-900 tabular-nums">
              <span>{"✨"}</span>
              <span>{PERSIAN_DIGITS(utopiaGems)}</span>
            </span>

            <button
              type="button"
              onClick={() => setShowShowcaseModal(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-sky-100 px-2.5 py-1 text-xs font-black text-sky-900"
            >
              <span>{"🦸"}</span>
              <span>{"باورها"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWelcomeIdx(0);
                setPhase("welcome_steps");
              }}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-xs font-black text-emerald-900"
              title="آموزش"
            >
              {"؟"}
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-xs"
              title="صدا"
            >
              {muted ? "🔇" : "🔊"}
            </button>
          </div>
        </header>

        {/* راهنمای اجرای تمام‌صفحه و نصب اپ برای کاربران مرورگر داخلی ایتا */}
        <div id="noora-pwa-install-banner" className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50/95 px-3 py-2 text-right shadow-xs">
          <div className="min-w-0">
            <p className="text-[11px] font-black text-amber-950">
              {"📱 اجرای تمام‌صفحه و افقی بدون نوار بالای ایتا"}
            </p>
            <p className="text-[10px] font-bold text-amber-800">
              {"لینک را در Chrome باز کنید و گزینه «نصب اپلیکیشن» را بزنید تا تمام‌صفحه اجرا شود."}
            </p>
          </div>
          <a
            href="https://github.com/maahdizz313/quran-khatm-hasanabad/releases/latest"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl bg-amber-500 px-2.5 py-1.5 text-[10px] font-black text-slate-950 shadow-2xs"
          >
            {"دانلود اپ"}
          </a>
        </div>

        {/* خوش‌آمدگویی ۳ قدمی */}
        {phase === "welcome_steps" && (
          <div className="rounded-3xl border-2 border-amber-300 bg-white p-5 text-center shadow-xl space-y-4">
            <div className="flex items-center justify-center gap-1.5">
              {ONBOARDING_STEPS.map((st, idx) => (
                <span
                  key={st.step}
                  className={`h-2 rounded-full transition-all ${
                    idx === welcomeIdx ? "w-7 bg-amber-400" : "w-2 bg-slate-200"
                  }`}
                />
              ))}
            </div>

            <div className="mx-auto flex flex-col items-center gap-1">
              <SageAvatarSvg talking={true} size={115} />
              <span className="rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-black text-amber-900">
                {"بابا دانا"}
              </span>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-black text-slate-900">
                {ONBOARDING_STEPS[welcomeIdx].title}
              </h2>
              <p className="text-xs font-bold leading-6 text-slate-600">
                {ONBOARDING_STEPS[welcomeIdx].text}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPhase("hub")}
                className="rounded-2xl bg-slate-100 px-4 py-3 text-xs font-bold text-slate-500"
              >
                {"رد کردن"}
              </button>

              {welcomeIdx < ONBOARDING_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    playTone("place");
                    setWelcomeIdx((i) => i + 1);
                  }}
                  className="flex-1 rounded-2xl bg-amber-400 py-3 text-sm font-black text-slate-950 shadow"
                >
                  {"بعدی ◄"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPhase("hub")}
                  className="flex-1 rounded-2xl bg-emerald-500 py-3 text-sm font-black text-white shadow-lg"
                >
                  {"شروع بازی ◄"}
                </button>
              )}
            </div>
          </div>
        )}

        {phase === "hub" && (
          <div className="space-y-3">
            {/* کارت اصلی لابی بازی — خلوت، شاد و بدون متن اضافه */}
            <div className="rounded-3xl border-2 border-white bg-white/95 p-4 shadow-xl space-y-3.5">
              {/* بنر عنوان و رکورد */}
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-l from-sky-500 via-cyan-500 to-teal-500 p-3.5 text-white shadow-md">
                <div>
                  <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black">
                    {"🕌 قرارگاه منتظران • سطح "} {PERSIAN_DIGITS(totalCityLevel)}
                  </span>
                  <h1 className="mt-1 text-lg font-black tracking-tight">
                    {"سفیران عهد"}
                  </h1>
                </div>

                <div className="rounded-2xl bg-white/20 px-3.5 py-1.5 text-center backdrop-blur-xs">
                  <span className="block text-[9.5px] font-bold text-amber-100">{"رکورد موج"}</span>
                  <span className="text-xl font-black text-amber-300 tabular-nums">
                    {PERSIAN_DIGITS(bestWave)}
                  </span>
                </div>
              </div>

              {/* ترکیب ۴ قهرمان — نمایش فشرده و لمسی */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800">
                    {"🃏 ۴ قهرمان من"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowDeckPicker((v) => !v)}
                    className="rounded-xl bg-white px-2.5 py-1 text-[11px] font-black text-sky-800 shadow-xs border border-sky-200"
                  >
                    {showDeckPicker ? "بستن ▲" : "تغییر ✎"}
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {selectedDeck.map((k) => {
                    const info = ALL_HERO_CARDS.find((h) => h.key === k)!;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setShowDeckPicker((v) => !v)}
                        className="flex flex-col items-center rounded-xl border border-emerald-300 bg-white py-1.5 px-1 shadow-2xs"
                      >
                        <div className="scale-90">
                          <DefenderSvg type={k} level={1} />
                        </div>
                        <span className="text-[10px] font-black text-slate-900 truncate max-w-full">
                          {info.name}
                        </span>
                        <span className="mt-0.5 rounded bg-amber-100 px-1.5 text-[8.5px] font-black text-amber-900">
                          {`سطح ${PERSIAN_DIGITS(heroLevels[k] || 1)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {showDeckPicker && (
                  <div className="grid grid-cols-4 gap-1.5 border-t border-sky-200 pt-2">
                    {ALL_HERO_CARDS.map((hero) => {
                      const isPicked = selectedDeck.includes(hero.key);
                      const hLvl = heroLevels[hero.key] || 1;
                      const isMaxLvl = hLvl >= 5;
                      const upCost = 25 * hLvl;
                      const canUp = !isMaxLvl && utopiaGems >= upCost;
                      return (
                        <div key={hero.key} className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => toggleHeroInDeck(hero.key)}
                            className={`flex flex-col items-center rounded-xl border-2 p-1 text-center transition ${
                              isPicked
                                ? "border-emerald-500 bg-emerald-50"
                                : "border-slate-200 bg-white opacity-70"
                            }`}
                          >
                            <div className="scale-75 -my-1">
                              <DefenderSvg type={hero.key} level={Math.min(3, hLvl)} />
                            </div>
                            <span className="text-[9.5px] font-black text-slate-900 truncate max-w-full">
                              {hero.name}
                            </span>
                            <span className="text-[8.5px] font-bold text-emerald-700">
                              {`سطح ${PERSIAN_DIGITS(hLvl)}`}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={!canUp}
                            onClick={() => handleUpgradeHero(hero.key)}
                            className={`rounded-lg py-0.5 text-[8.5px] font-black transition ${
                              isMaxLvl
                                ? "bg-amber-100 text-amber-800"
                                : canUp
                                ? "bg-amber-400 text-slate-950 shadow-2xs active:scale-95"
                                : "bg-slate-200 text-slate-500 opacity-60"
                            }`}
                          >
                            {isMaxLvl ? "🌟 مکس" : `⬆️ ✨${PERSIAN_DIGITS(upCost)}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* دو دکمه اصلی شروع بازی */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={selectedDeck.length !== 4}
                  onClick={() => startEndlessBattle("endless")}
                  className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 py-3.5 px-2 text-slate-950 shadow-lg transition active:scale-95"
                >
                  <span className="text-xl">{"⚔️"}</span>
                  <span className="mt-0.5 text-sm font-black">{"شروع بازی"}</span>
                </button>

                <button
                  type="button"
                  disabled={selectedDeck.length !== 4}
                  onClick={() => startEndlessBattle("daily")}
                  className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-500 to-teal-600 py-3.5 px-2 text-white shadow-lg transition active:scale-95"
                >
                  <span className="text-xl">{"⚡"}</span>
                  <span className="mt-0.5 text-sm font-black">{"چالش امروز"}</span>
                </button>
              </div>
            </div>

            {/* ۴ تب ساده پایین */}
            <div className="grid grid-cols-4 gap-1 rounded-2xl border-2 border-white bg-white/90 p-1 shadow-xs">
              {[
                { id: "utopia", label: "🏙️ شهر" },
                { id: "counters", label: "⚔️ راهنما" },
                { id: "leaderboard", label: "🏆 رتبه‌ها" },
                { id: "story", label: "📜 مراحل" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as HubTab)}
                  className={`rounded-xl py-2 text-xs font-black transition ${
                    activeTab === t.id
                      ? "bg-amber-400 text-slate-950 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* محتوای تب‌ها — مختصر و کاربردی */}
            {activeTab === "utopia" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-2xl border border-emerald-300 bg-emerald-50 px-3 py-2.5">
                  <span className="text-xs font-black text-emerald-900">
                    {unclaimedVerses > 0
                      ? `📖 ${PERSIAN_DIGITS(unclaimedVerses)} آیه جدید (+${PERSIAN_DIGITS(unclaimedVerses * 8)} ✨)`
                      : "📖 سکه رایگان با ختم قرآن"}
                  </span>
                  {unclaimedVerses > 0 ? (
                    <button
                      type="button"
                      onClick={handleClaimQuranGems}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-black text-white"
                    >
                      {"دریافت"}
                    </button>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Link
                        href="/khatm"
                        className="rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-black text-white"
                      >
                        {"ختم"}
                      </Link>
                      <button
                        type="button"
                        onClick={() => void refreshQuranProgress()}
                        className="rounded-xl bg-white px-2 py-1.5 text-xs border border-emerald-200"
                      >
                        {checkingQuran ? "..." : "🔄"}
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {UTOPIA_BUILDINGS.map((b) => {
                    const lvl = buildingLevels[b.id] || 0;
                    const isMax = lvl >= b.maxLevel;
                    const cost = getBuildingUpgradeCost(b, lvl);
                    const canAfford = !isMax && utopiaGems >= cost;

                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-white bg-white/95 p-3 shadow-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-xs font-black text-slate-900">{b.title}</h3>
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                              {PERSIAN_DIGITS(lvl)}/{PERSIAN_DIGITS(b.maxLevel)}
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-emerald-700">
                            {b.effectLabel(lvl)}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleUpgradeBuilding(b.id, cost, b.maxLevel)}
                          className={`shrink-0 rounded-xl px-3 py-2 text-xs font-black ${
                            isMax
                              ? "bg-emerald-100 text-emerald-800"
                              : canAfford
                              ? "bg-amber-400 text-slate-950 shadow-xs"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          {isMax ? "کامل ✓" : `✨ ${PERSIAN_DIGITS(cost)}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "counters" && (
              <div className="space-y-2">
                {MORAL_COUNTERS.map((item) => (
                  <div
                    key={item.viceKey}
                    className="flex items-center justify-between rounded-2xl border border-white bg-white/95 px-3 py-2.5 shadow-xs"
                  >
                    <span className="rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-black text-rose-900">
                      {item.viceName}
                    </span>
                    <span className="text-xs font-black text-amber-500">{"⚡ ضدِ"}</span>
                    <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-2.5 py-1">
                      <div className="h-7 w-7">
                        <DefenderSvg type={item.virtueKey} level={2} />
                      </div>
                      <span className="text-xs font-black text-emerald-950">{item.virtueName}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "leaderboard" && (
              <div className="rounded-3xl border border-white bg-white/95 p-3.5 shadow-xs space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => {
                      setPlayerName(e.target.value);
                      try {
                        window.localStorage.setItem("noora_safiran_name", e.target.value);
                      } catch {}
                    }}
                    placeholder="اسمت رو بنویس..."
                    maxLength={24}
                    className="flex-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleShareRecord()}
                    className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-black text-amber-900"
                  >
                    {copiedShare ? "کپی شد ✓" : "📤"}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {leaderboard.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                        entry.isPlayer ? "bg-amber-100 font-black" : "bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white text-[10px] font-black">
                          {PERSIAN_DIGITS(idx + 1)}
                        </span>
                        <span className="truncate font-bold text-slate-900">{entry.name}</span>
                      </div>
                      <span className="font-black text-orange-600 tabular-nums">
                        {"موج "} {PERSIAN_DIGITS(entry.bestWave)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "story" && (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-1 rounded-2xl bg-white/90 p-1">
                  {seasons.map((season, idx) => (
                    <button
                      key={season}
                      type="button"
                      onClick={() => setSelectedSeasonIdx(idx)}
                      className={`rounded-xl py-1.5 text-[11px] font-black ${
                        selectedSeasonIdx === idx ? "bg-amber-400 text-slate-950" : "text-slate-600"
                      }`}
                    >
                      {`فصل ${PERSIAN_DIGITS(idx + 1)}`}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {visibleMissions.map((m) => {
                    const isDone = completedIds.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-2xl bg-white/95 px-3 py-2.5 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-xs font-black text-amber-900">
                            {isDone ? "✓" : PERSIAN_DIGITS(m.id)}
                          </span>
                          <span className="truncate text-xs font-black text-slate-900">{m.title}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => startStoryMission(m)}
                          className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950"
                        >
                          {"شروع"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* دکمه جمع‌وجور بابا دانا در لابی تا صفحه شلوغ نشود */}
            <SageGuideOverlay
              compact
              minimized={hubSageMinimized}
              onRestore={() => setHubSageMinimized(false)}
              onDismiss={() => setHubSageMinimized(true)}
              badge="بابا دانا"
              message={
                utopiaGems >= 30
                  ? "توشه تلاوت داری! از تب «قرارگاه» سنگرهای ایمانت رو قوی‌تر کن."
                  : "۴ باور قرآنی رو بچین و دکمه «شروع بازی» رو بزن!"
              }
              actionLabel={utopiaGems >= 30 ? "تقویت قرارگاه ◄" : "شروع بازی ◄"}
              onAction={() => {
                if (utopiaGems >= 30) {
                  setActiveTab("utopia");
                  setHubSageMinimized(true);
                } else {
                  startEndlessBattle("endless");
                }
              }}
            />
          </div>
        )}

        {showShowcaseModal && <SafiranCharacterShowcase onClose={() => setShowShowcaseModal(false)} />}

        {phase === "endless_summary" && lastEndlessResult && (
          <div className="rounded-3xl border-2 border-amber-300 bg-white p-5 text-center shadow-xl space-y-4">
            {lastEndlessResult.isNewRecord && (
              <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
                {"🎉 رکورد جدید!"}
              </span>
            )}

            <h2 className="text-lg font-black text-slate-900">{"نبرد تموم شد!"}</h2>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-sky-50 p-2.5">
                <span className="block text-[10px] font-bold text-sky-800">{"موج"}</span>
                <span className="text-base font-black text-slate-900 tabular-nums">
                  {PERSIAN_DIGITS(lastEndlessResult.waveReached)}
                </span>
              </div>
              <div className="rounded-2xl bg-amber-50 p-2.5">
                <span className="block text-[10px] font-bold text-amber-800">{"توشه تلاوت"}</span>
                <span className="text-base font-black text-orange-600 tabular-nums">
                  {"+"}{PERSIAN_DIGITS(lastEndlessResult.gemsEarned)}{" ✨"}
                </span>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-2.5">
                <span className="block text-[10px] font-bold text-emerald-800">{"امتیاز"}</span>
                <span className="text-base font-black text-emerald-700 tabular-nums">
                  {PERSIAN_DIGITS(lastEndlessResult.score)}
                </span>
              </div>
            </div>

            {!savedToast ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="اسمت برای جدول رتبه‌ها..."
                  className="flex-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    try {
                      window.localStorage.setItem("noora_safiran_name", playerName.trim());
                    } catch {}
                    setSavedToast(true);
                  }}
                  className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-black text-white"
                >
                  {"ثبت"}
                </button>
              </div>
            ) : (
              <div className="text-xs font-black text-emerald-700">{"✓ ثبت شد"}</div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("utopia");
                  setPhase("hub");
                }}
                className="rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950"
              >
                {"🕌 تقویت قرارگاه"}
              </button>
              <button
                type="button"
                onClick={() => startEndlessBattle(gameMode === "daily" ? "daily" : "endless")}
                className="rounded-2xl bg-sky-100 py-3 text-xs font-black text-sky-900"
              >
                {"🔄 دوباره"}
              </button>
            </div>
          </div>
        )}

        {phase === "dossier" && (
          <div className="rounded-3xl border-2 border-emerald-300 bg-white p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-900">
                {"🏆 برنده شدی! (+۳۵ ✨)"}
              </span>
              <span className="text-xs font-black text-orange-600 tabular-nums">
                {PERSIAN_DIGITS(score)}
              </span>
            </div>
            <h2 className="text-sm font-black text-slate-900">{activeMission.dossierTitle}</h2>
            <p className="text-xs leading-6 text-slate-700">{activeMission.dossierStory}</p>
            <div className="space-y-1.5">
              <p className="text-xs font-black text-sky-900">{activeMission.question}</p>
              {activeMission.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  disabled={quizAnswered}
                  onClick={() => {
                    setSelectedOption(idx);
                    setQuizAnswered(true);
                    if (idx === activeMission.correctIndex) {
                      playTone("win");
                      setUtopiaGems((g) => g + 20);
                    }
                  }}
                  className={`w-full rounded-xl border px-3 py-2 text-right text-xs font-bold ${
                    quizAnswered && idx === activeMission.correctIndex
                      ? "border-emerald-400 bg-emerald-100 text-emerald-950"
                      : quizAnswered && idx === selectedOption
                      ? "border-rose-400 bg-rose-100 text-rose-950"
                      : "border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPhase("hub")}
              className="w-full rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950"
            >
              {"برگشت به لابی"}
            </button>
          </div>
        )}

        {phase === "gameover" && (
          <div className="rounded-3xl border-2 border-white bg-white p-5 text-center shadow-xl space-y-4">
            <h2 className="text-base font-black text-slate-900">{"دشمن‌ها به خیمه رسیدن!"}</h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => startStoryMission(activeMission)}
                className="rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950"
              >
                {"تلاش دوباره"}
              </button>
              <button
                type="button"
                onClick={() => setPhase("hub")}
                className="rounded-2xl bg-slate-100 py-3 text-xs font-black text-slate-800"
              >
                {"برگشت به لابی"}
              </button>
            </div>
          </div>
        )}
            </div>)}

      {phase === "playing" && (
        <div className="fixed inset-0 z-50 h-[100dvh] w-screen overflow-hidden bg-[#090215]">
          
          <SafiranBattleField
            mission={activeMission}
            initialScore={score}
            isFirstTime={isNewUserSession}
            playTone={playTone}
            onWin={handleStoryWin}
            onLose={() => setPhase("gameover")}
            onExit={() => setPhase("hub")}
            gameMode={gameMode}
            cityModifiers={cityModifiers}
            dailyChallenge={dailyChallenge}
            playerBestWave={bestWave}
            selectedDeck={selectedDeck}
            heroLevels={heroLevels}
            onEndlessEnd={handleEndlessEnd}
          />
        
        </div>
      )}
      {phase !== "playing" && <AudioSettingsControl muted={muted} onToggleMute={() => setMuted((m) => !m)} />}
    </div>
  );
}