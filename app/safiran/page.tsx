"use client";

import { useBackHandler } from "@/lib/back-navigation";
import AudioSettingsControl from "@/components/safiran/AudioSettingsControl";
import { safiranAudio, setSafiranSfxMuted } from "@/lib/safiran-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SAFIRAN_MISSIONS, type MissionConfig, TUTORIAL_MISSION } from "@/lib/safiran-missions";
import { safiranMusic } from "@/lib/safiran/safiranMusic";
import SafiranBattleField from "@/components/safiran/SafiranBattleField";
import SafiranCharacterShowcase from "@/components/safiran/SafiranCharacterShowcase";
import { DefenderSvg } from "@/components/safiran/SafiranArt";
import SageGuideOverlay, { DialogueStageCard, SageAvatarSvg } from "@/components/safiran/SageGuideOverlay";
import {
  UTOPIA_BUILDINGS,
  MORAL_COUNTERS,
  getBuildingUpgradeCost,
  computeCityModifiers,
  getDeterministicDailyChallenge,
} from "@/lib/safiran/utopiaEngine";
import { WELCOME_SCENES, WELCOME_GUIDE_STEPS, HUB_SECTION_DIALOGUES, HUB_SECTION_GUIDES, HUB_GUIDE_MENU_KEYS, SAGE_SECTIONS_STORAGE_KEY, TUTORIAL_STAGE_DONE_KEY } from "@/lib/safiran/babaDanaGuide";

type HeroKey = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";
type GamePhase = "welcome_steps" | "hub" | "playing" | "endless_summary" | "dossier" | "gameover";
type HubTab = "utopia" | "counters" | "leaderboard" | "story";
type LeaderboardPeriod = "weekly" | "monthly" | "all";
type AuthMode = "register" | "login";

type SavedGameState = {
  utopiaGems?: number;
  heroLevels?: Record<HeroKey, number>;
  buildingLevels?: Record<string, number>;
  bestWave?: number;
  bestScore?: number;
  completedIds?: number[];
  selectedDeck?: HeroKey[];
  claimedQuranVerses?: number;
};

type RegisteredPlayer = {
  id: string;
  fullName: string;
  username: string;
  bestWave?: number;
  bestScore?: number;
  utopiaLevel?: number;
  saveState?: SavedGameState;
  dailyUsedSeconds?: number;
  dailyUsageDate?: string;
};

type RemoteLeaderboardEntry = {
  id: string;
  name: string;
  rank: number;
  rankTitle: string;
  bestWave: number;
  utopiaLevel: number;
  score: number;
  isPlayer?: boolean;
};

const DAILY_LIMIT_SECONDS = 30 * 60; // ۳۰ دقیقه سهمیه روزانه
const STORY_GRACE_MAX_SECONDS = 5 * 60; // تا ۵ دقیقه فرصت اتمام مرحله داستانی فعلی
const ENDLESS_GRACE_MAX_SECONDS = 2 * 60; // تا ۲ دقیقه فرصت اتمام در چالش امروز / بی‌پایان

const TEST_MODE_STORAGE_KEY = "noora_safiran_test_mode_v1";
const DEFAULT_TEST_MODE = true; // قبل از انتشار نهایی عمومی، این مقدار را روی false بگذارید

const ALL_HERO_CARDS: Array<{
  key: HeroKey;
  name: string;
  cost: number;
  tag: string;
  unlockMission: number;
}> = [
  { key: "torch", name: "یاد خدا", cost: 40, tag: "بیداری", unlockMission: 1 },
  { key: "salawat", name: "گل صلوات", cost: 30, tag: "توکل", unlockMission: 2 },
  { key: "shield", name: "سپر صبر", cost: 35, tag: "استقامت", unlockMission: 3 },
  { key: "lightning", name: "برق امید", cost: 60, tag: "امید", unlockMission: 4 },
  { key: "ilm", name: "کتاب معرفت", cost: 75, tag: "بصیرت", unlockMission: 9 },
  { key: "taqwa", name: "نگین تقوا", cost: 50, tag: "تقوا", unlockMission: 14 },
  { key: "isar", name: "بمب ایثار", cost: 65, tag: "ایثار", unlockMission: 15 },
];

const STAGE_ENEMY_UNLOCKS: Record<number, string> = {
  1: "دیو غفلت",
  5: "شبح تردید",
  11: "غول ناامیدی",
  13: "فرمانده هوای نفس",
};

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

function formatTimerPersian(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return PERSIAN_DIGITS(`${mm}:${ss}`);
}

function getTodayDateKey(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

const ONBOARDING_STEPS = WELCOME_GUIDE_STEPS;

const SAGE_GUIDED_KEY = "noora_safiran_sage_guided_v4";
const PLAYER_STORAGE_KEY = "noora_safiran_account_v2";
const GUEST_MODE_KEY = "noora_safiran_guest_mode_v1";
const GUEST_KEYS = {
  gems: "noora_safiran_guest_gems_v1",
  heroes: "noora_safiran_guest_heroes_v1",
  buildings: "noora_safiran_guest_buildings_v1",
  bestWave: "noora_safiran_guest_best_wave_v1",
  bestScore: "noora_safiran_guest_best_score_v1",
  completed: "noora_safiran_guest_completed_v1",
  deck: "noora_safiran_guest_deck_v1",
  claimedQuran: "noora_safiran_guest_claimed_quran_v1",
};

function isValidPersianName(name: string): boolean {
  const cleaned = name.replace(/\s+/g, " ").trim();
  if (cleaned.length < 3 || cleaned.length > 40) return false;
  const hasPersianLetters = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]{2,}/.test(cleaned);
  const onlyAllowedChars = /^[\u0600-\u06FF\u200C\u200F\s]+$/.test(cleaned);
  return hasPersianLetters && onlyAllowedChars;
}

export default function SafiranPage() {
  const [logoutNotice, setLogoutNotice] = useState("");
  const activePlayerIdRef = useRef<string | null>(null);
  // 1. بررسی محیط اجرا (اپلیکیشن نصبی یا لوکال)
  const [appCheckStatus, setAppCheckStatus] = useState<"checking" | "installed" | "not_installed">("checking");

  // 2. حساب کاربری (ثبت‌نام / ورود با نام کاربری و رمز عبور)
  const [registeredPlayer, setRegisteredPlayer] = useState<RegisteredPlayer | null>(null);
  const [isGuestMode, setIsGuestMode] = useState<boolean>(false);
  const [hasGuestProgress, setHasGuestProgress] = useState<boolean>(false);
  useEffect(() => {
    if (registeredPlayer || isGuestMode) return;
    try {
      const completedRaw = window.localStorage.getItem("noora_safiran_completed");
      const completedArr = completedRaw ? JSON.parse(completedRaw) : [];
      const gems = Number(window.localStorage.getItem("noora_utopia_gems") || "0") || 0;
      const bestScoreVal = Number(window.localStorage.getItem("noora_safiran_best") || "0") || 0;
      const bestWaveVal = Number(window.localStorage.getItem("noora_utopia_best_wave") || "0") || 0;
      const usedVal = Number(window.localStorage.getItem("noora_safiran_daily_used") || "0") || 0;
      const rawHeroes = window.localStorage.getItem("noora_safiran_hero_levels");
      const heroObj = rawHeroes ? JSON.parse(rawHeroes) : {};
      const anyHeroUp = heroObj && typeof heroObj === "object" && Object.values(heroObj).some((v) => Number(v) > 1);
      const rawBld = window.localStorage.getItem("noora_utopia_buildings");
      const bldObj = rawBld ? JSON.parse(rawBld) : {};
      const anyBldUp = bldObj && typeof bldObj === "object" && Object.values(bldObj).some((v) => Number(v) > 0);
      const exists =
        (Array.isArray(completedArr) && completedArr.length > 0) ||
        gems > 0 ||
        bestScoreVal > 0 ||
        bestWaveVal > 0 ||
        usedVal > 0 ||
        Boolean(anyHeroUp) ||
        Boolean(anyBldUp);
      setHasGuestProgress(exists);
    } catch {
      setHasGuestProgress(false);
    }
  }, [registeredPlayer, isGuestMode]);
  const [authMode, setAuthMode] = useState<AuthMode>("register");
  const [regNameInput, setRegNameInput] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // 3. تایمر سهمیه روزانه ۳۰ دقیقه (در صفحه اصلی بازی نمایش داده می‌شود، نه داخل نبرد)
  const [dailyUsedSeconds, setDailyUsedSeconds] = useState<number>(0);
  const [dailyUsageDate, setDailyUsageDate] = useState<string>("");
  const [todayDateKey, setTodayDateKey] = useState<string>("");
  const [quotaEndedAlert, setQuotaEndedAlert] = useState<boolean>(false);
  const unsyncedPlaySecondsRef = useRef<number>(0);
  const dailyUsedRef = useRef<number>(0);
  const dailyDateRef = useRef<string>("");
  const [inOvertimeGrace, setInOvertimeGrace] = useState<boolean>(false);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState<number>(0);
  const overtimeActiveRef = useRef<boolean>(false);
  const overtimeElapsedRef = useRef<number>(0);
  const overtimeDateRef = useRef<string>("");
  const quotaReachedDuringRunRef = useRef<boolean>(false);
  const isEndlessRunRef = useRef<boolean>(false);
  const stateHydratedRef = useRef<boolean>(false);

  const [phase, setPhase] = useState<GamePhase>("hub");
  const [welcomeIdx, setWelcomeIdx] = useState<number>(0);
  const [hubSageMinimized, setHubSageMinimized] = useState<boolean>(true);
  const [hubSageTopicKey, setHubSageTopicKey] = useState<string | null>(null);
  const [hubSageShowMenu, setHubSageShowMenu] = useState<boolean>(false);
  const [seenSageSections, setSeenSageSections] = useState<Record<string, boolean>>({});
  const [sageSectionsLoaded, setSageSectionsLoaded] = useState<boolean>(false);
  const hasAutoShownHubIntroRef = useRef<boolean>(false);
  const [isNewUserSession, setIsNewUserSession] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<HubTab>("story");
  const [gameMode, setGameMode] = useState<"story" | "endless" | "daily">("story");
  const [selectedDeck, setSelectedDeck] = useState<HeroKey[]>(["torch"]);
  const [showDeckPicker, setShowDeckPicker] = useState<boolean>(false);

  const [activeMission, setActiveMission] = useState<MissionConfig>(SAFIRAN_MISSIONS[0]);
  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState<number>(0);
  const [showShowcaseModal, setShowShowcaseModal] = useState(false);

  useBackHandler(showShowcaseModal, () => setShowShowcaseModal(false), 30);
  useBackHandler(showDeckPicker, () => setShowDeckPicker(false), 25);
  useBackHandler(!hubSageMinimized && phase !== "playing" && phase !== "welcome_steps", () => { setHubSageShowMenu(false); setHubSageTopicKey(null); setHubSageMinimized(true); }, 22);
  useBackHandler(phase !== "hub" && phase !== "playing", () => setPhase("hub"), 10);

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

  // رده‌بندی واقعی از Supabase (هفتگی، ماهانه، کلی)
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<LeaderboardPeriod>("weekly");
  const [leaderboardEntries, setLeaderboardEntries] = useState<RemoteLeaderboardEntry[]>([]);
  const [myRankEntry, setMyRankEntry] = useState<RemoteLeaderboardEntry | null>(null);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState<boolean>(false);
  const [leaderboardError, setLeaderboardError] = useState<string>("");

  const [completedIds, setCompletedIds] = useState<number[]>([]);
  const [quranVersesRead, setQuranVersesRead] = useState<number>(0);
  const [claimedQuranVerses, setClaimedQuranVerses] = useState<number>(0);
  const [checkingQuran, setCheckingQuran] = useState(false);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);


  const [testMode, setTestMode] = useState<boolean>(DEFAULT_TEST_MODE);
  const testModeRef = useRef<boolean>(DEFAULT_TEST_MODE);
  useEffect(() => {
    testModeRef.current = testMode;
  }, [testMode]);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TEST_MODE_STORAGE_KEY);
      if (saved === "1") setTestMode(true);
      else if (saved === "0") setTestMode(false);
    } catch {}
  }, []);
  const toggleTestMode = useCallback((nextMode: boolean) => {
    setTestMode(nextMode);
    testModeRef.current = nextMode;
    try {
      window.localStorage.setItem(TEST_MODE_STORAGE_KEY, nextMode ? "1" : "0");
    } catch {}
    if (nextMode) setQuotaEndedAlert(false);
  }, []);

  const remainingSeconds = useMemo(() => {
    const effectiveUsed =
      todayDateKey && dailyUsageDate === todayDateKey ? dailyUsedSeconds : 0;
    return Math.max(0, DAILY_LIMIT_SECONDS - effectiveUsed);
  }, [dailyUsedSeconds, dailyUsageDate, todayDateKey]);

  const isDailyLimitReached = testMode ? false : remainingSeconds <= 0;

  const formatGraceClock = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const mm = Math.floor(s / 60);
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  };

  useEffect(() => {
    isEndlessRunRef.current = gameMode !== "story";
  }, [gameMode]);

  useEffect(() => {
    if (phase === "hub" && quotaReachedDuringRunRef.current) {
      quotaReachedDuringRunRef.current = false;
      setQuotaEndedAlert(true);
    }
  }, [phase]);

  const playTone = useCallback(
    (type: "place" | "upgrade" | "zap" | "boom" | "noorWave" | "win" | "lose") => {
      if (muted || typeof window === "undefined") return;
      safiranAudio.play(type);
    },
    [muted]
  );

  // بررسی نصب بودن اپلیکیشن اندروید (APK) یا لوکال تست
  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      NooraNative?: unknown;
      Capacitor?: { isNativePlatform?: () => boolean };
    };
    const isInstalledNative =
      Boolean(w.NooraNative) ||
      Boolean(w.Capacitor?.isNativePlatform && w.Capacitor.isNativePlatform());

    const isLocalTest =
      process.env.NODE_ENV === "development" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname.startsWith("192.168.");

    setAppCheckStatus(isInstalledNative || isLocalTest ? "installed" : "not_installed");
  }, []);

  useEffect(() => {
    if (appCheckStatus !== "installed") return;
    const startAudioOnGesture = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href="/"], a[href="/safiran/exit"]')) {
        safiranMusic.stop();
        return;
      }
      if (target?.closest('[data-audio-control="true"]')) {
        return;
      }
      if (mutedRef.current) return;
      if (!safiranMusic.isPlaying()) safiranMusic.unlockAndStart();
      safiranAudio.unlock();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        safiranMusic.stop();
      } else if (!mutedRef.current && !safiranMusic.isPlaying()) {
        safiranMusic.unlockAndStart();
      }
    };
    const handlePageHide = () => {
      safiranMusic.stop();
    };
    window.addEventListener("pointerdown", startAudioOnGesture, true);
    window.addEventListener("keydown", startAudioOnGesture, true);
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("pointerdown", startAudioOnGesture, true);
      window.removeEventListener("keydown", startAudioOnGesture, true);
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      safiranMusic.stop();
    };
  }, [appCheckStatus]);

  useEffect(() => {
    safiranMusic.setMuted(muted);
    setSafiranSfxMuted(muted);
    if (!muted && appCheckStatus === "installed") {
      if (!safiranMusic.isPlaying()) safiranMusic.unlockAndStart();
      safiranAudio.unlock();
    }
  }, [muted, appCheckStatus]);

  useEffect(() => {
    safiranMusic.setMood(phase === "playing" ? "battle" : "hub");
  }, [phase]);

  const [dailyChallenge, setDailyChallenge] = useState(() =>
    getDeterministicDailyChallenge(new Date("2026-01-01T12:00:00Z"))
  );
  useEffect(() => {
    setDailyChallenge(getDeterministicDailyChallenge(new Date()));
    setTodayDateKey(getTodayDateKey());
  }, []);

  const cityModifiers = useMemo(() => computeCityModifiers(buildingLevels), [buildingLevels]);

  const totalCityLevel = useMemo(
    () => Object.values(buildingLevels).reduce((acc, v) => acc + (v || 0), 0),
    [buildingLevels]
  );

  // تابع اعمال وضعیت ذخیره‌شده حساب روی بازی
  const applyAccountSaveState = useCallback((player: RegisteredPlayer) => {
    const s = player.saveState || {};
    const gems = typeof s.utopiaGems === "number" ? s.utopiaGems : 0;
    const hLevels: Record<HeroKey, number> = {
      torch: 1,
      salawat: 1,
      shield: 1,
      lightning: 1,
      ilm: 1,
      taqwa: 1,
      isar: 1,
      ...(s.heroLevels || {}),
    };
    const bLevels: Record<string, number> = {
      minaret: 0,
      bazaar: 0,
      academy: 0,
      citadel: 0,
      observatory: 0,
      ...(s.buildingLevels || {}),
    };
    const wBest = Math.max(player.bestWave || 0, s.bestWave || 0);
    const sBest = Math.max(player.bestScore || 0, s.bestScore || 0);
    const cIds = Array.isArray(s.completedIds) ? s.completedIds : [];
    let maxStage = 1;
    for (const m of SAFIRAN_MISSIONS) {
      if (m.id === 1 || cIds.includes(m.id - 1)) maxStage = Math.max(maxStage, m.id);
      else break;
    }
    const allowedKeys = ALL_HERO_CARDS.filter((h) => h.unlockMission <= maxStage).map((h) => h.key);
    const savedValid = Array.isArray(s.selectedDeck)
      ? s.selectedDeck.filter((k) => allowedKeys.includes(k))
      : [];
    const deck = (savedValid.length > 0 ? savedValid : allowedKeys).slice(0, 4);
    const claimed = typeof s.claimedQuranVerses === "number" ? s.claimedQuranVerses : 0;

    setUtopiaGems(gems);
    setHeroLevels(hLevels);
    setBuildingLevels(bLevels);
    setBestWave(wBest);
    setBestScore(sBest);
    setCompletedIds(cIds);
    setSelectedDeck(deck);
    setClaimedQuranVerses(claimed);

    const today = getTodayDateKey();
    const used = player.dailyUsageDate === today ? (player.dailyUsedSeconds || 0) : 0;
    dailyDateRef.current = today;
    dailyUsedRef.current = used;
    dailyDateRef.current = today;
    dailyUsedRef.current = used;
    setTodayDateKey(today);
    setDailyUsageDate(today);
    setDailyUsedSeconds(used);

    try {
      window.localStorage.setItem("noora_utopia_gems", String(gems));
      window.localStorage.setItem("noora_safiran_hero_levels", JSON.stringify(hLevels));
      window.localStorage.setItem("noora_utopia_buildings", JSON.stringify(bLevels));
      window.localStorage.setItem("noora_utopia_best_wave", String(wBest));
      window.localStorage.setItem("noora_safiran_best", String(sBest));
      window.localStorage.setItem("noora_safiran_completed", JSON.stringify(cIds));
      window.localStorage.setItem("noora_safiran_deck", JSON.stringify(deck));
      window.localStorage.setItem("noora_utopia_claimed_quran", String(claimed));
      window.localStorage.setItem("noora_safiran_daily_used", String(used));
      window.localStorage.setItem("noora_safiran_daily_date", today);
    } catch {}
    stateHydratedRef.current = true;
  }, []);

  // بارگذاری وضعیت ذخیره‌شده روی گوشی برای حالت مهمان (بدون ثبت‌نام)
  const hydrateLocalGuestState = useCallback(() => {
    try {
      const gems = Number(window.localStorage.getItem("noora_utopia_gems") || "0") || 0;
      const rawHeroes = window.localStorage.getItem("noora_safiran_hero_levels");
      const parsedHeroes = rawHeroes ? JSON.parse(rawHeroes) : {};
      const hLevels: Record<HeroKey, number> = {
        torch: 1,
        salawat: 1,
        shield: 1,
        lightning: 1,
        ilm: 1,
        taqwa: 1,
        isar: 1,
        ...(parsedHeroes && typeof parsedHeroes === "object" ? parsedHeroes : {}),
      };

      const rawBuildings = window.localStorage.getItem("noora_utopia_buildings");
      const parsedBuildings = rawBuildings ? JSON.parse(rawBuildings) : {};
      const bLevels: Record<string, number> = {
        minaret: 0,
        bazaar: 0,
        academy: 0,
        citadel: 0,
        observatory: 0,
        ...(parsedBuildings && typeof parsedBuildings === "object" ? parsedBuildings : {}),
      };

      const wBest = Number(window.localStorage.getItem("noora_utopia_best_wave") || "0") || 0;
      const sBest = Number(window.localStorage.getItem("noora_safiran_best") || "0") || 0;
      const rawCompleted = window.localStorage.getItem("noora_safiran_completed");
      const parsedCompleted = rawCompleted ? JSON.parse(rawCompleted) : [];
      const cIds = Array.isArray(parsedCompleted) ? parsedCompleted : [];

      const rawDeck = window.localStorage.getItem("noora_safiran_deck");
      const parsedDeck = rawDeck ? JSON.parse(rawDeck) : null;
      let maxStage = 1;
      for (const m of SAFIRAN_MISSIONS) {
        if (m.id === 1 || cIds.includes(m.id - 1)) maxStage = Math.max(maxStage, m.id);
        else break;
      }
      const allowedKeys = ALL_HERO_CARDS.filter((h) => h.unlockMission <= maxStage).map((h) => h.key);
      const savedValid = Array.isArray(parsedDeck)
        ? parsedDeck.filter((k: HeroKey) => allowedKeys.includes(k))
        : [];
      const deck = (savedValid.length > 0 ? savedValid : allowedKeys).slice(0, 4);

      const claimed = Number(window.localStorage.getItem("noora_utopia_claimed_quran") || "0") || 0;

      setUtopiaGems(gems);
      setHeroLevels(hLevels);
      setBuildingLevels(bLevels);
      setBestWave(wBest);
      setBestScore(sBest);
      setCompletedIds(cIds);
      setSelectedDeck(deck);
      setClaimedQuranVerses(claimed);

      const today = getTodayDateKey();
      const savedDate = window.localStorage.getItem("noora_safiran_daily_date") || "";
      const savedUsed =
        savedDate === today
          ? Number(window.localStorage.getItem("noora_safiran_daily_used") || "0") || 0
          : 0;
      dailyDateRef.current = today;
      dailyUsedRef.current = savedUsed;
      setTodayDateKey(today);
      setDailyUsageDate(today);
      setDailyUsedSeconds(savedUsed);
    } catch {}
    stateHydratedRef.current = true;
  }, []);


  // همگام‌سازی خودکار با Supabase (ذخیره بازی + زمان مصرفی روزانه)
  const syncWithServer = useCallback(
    async (extraPlaySeconds = 0) => {
      const targetPlayerId = registeredPlayer?.id;
      if (!targetPlayerId || activePlayerIdRef.current !== targetPlayerId) return;
      const snapshot: SavedGameState = {
        utopiaGems,
        heroLevels,
        buildingLevels,
        bestWave,
        bestScore,
        completedIds,
        selectedDeck,
        claimedQuranVerses,
      };
      try {
        const res = await fetch("/api/safiran/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerId: targetPlayerId,
            saveState: snapshot,
            bestWave,
            bestScore,
            utopiaLevel: totalCityLevel,
            addPlayedSeconds: extraPlaySeconds,
          }),
        });
        const data = await res.json();
        if (activePlayerIdRef.current !== targetPlayerId) return;
        if (res.ok && data?.success) {
          dailyUsedRef.current = data.dailyUsedSeconds;
          dailyDateRef.current = data.dailyUsageDate;
          setDailyUsedSeconds(data.dailyUsedSeconds);
          setDailyUsageDate(data.dailyUsageDate);
          try {
            window.localStorage.setItem("noora_safiran_daily_used", String(data.dailyUsedSeconds));
            window.localStorage.setItem("noora_safiran_daily_date", String(data.dailyUsageDate));
            const updatedPlayer: RegisteredPlayer = {
              ...registeredPlayer,
              bestWave: data.bestWave,
              bestScore: data.bestScore,
              utopiaLevel: data.utopiaLevel,
              saveState: data.saveState,
              dailyUsedSeconds: data.dailyUsedSeconds,
              dailyUsageDate: data.dailyUsageDate,
            };
            window.localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(updatedPlayer));
          } catch {}
        }
      } catch {
        // ignore offline hiccup
      }
    },
    [
      registeredPlayer,
      utopiaGems,
      heroLevels,
      buildingLevels,
      bestWave,
      bestScore,
      completedIds,
      selectedDeck,
      claimedQuranVerses,
      totalCityLevel,
    ]
  );

  // شمارش زمان بازی بدون رندر مجدد صفحه در حین نبرد (به‌روزرسانی تایمر هنگام خروج از نبرد)
  useEffect(() => {
    if (phase !== "playing" || testMode || (!registeredPlayer && !isGuestMode)) return;

    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }

      const today = getTodayDateKey();
      if (dailyDateRef.current !== today) {
        dailyDateRef.current = today;
        dailyUsedRef.current = 0;
        unsyncedPlaySecondsRef.current = 0;
      }

      unsyncedPlaySecondsRef.current += 1;
      if (overtimeActiveRef.current) {
        if (overtimeDateRef.current !== today) {
          // شروع روز جدید (عبور از نیمه‌شب)
          overtimeActiveRef.current = false;
          overtimeElapsedRef.current = 0;
          overtimeDateRef.current = "";
          quotaReachedDuringRunRef.current = false;
          setInOvertimeGrace(false);
          setGraceSecondsLeft(0);
        } else {
          unsyncedPlaySecondsRef.current = 0;
          overtimeElapsedRef.current += 1;
          const graceLimit = isEndlessRunRef.current ? ENDLESS_GRACE_MAX_SECONDS : STORY_GRACE_MAX_SECONDS;
          const left = Math.max(0, graceLimit - overtimeElapsedRef.current);
          setGraceSecondsLeft(left);
          if (left <= 0) {
            overtimeActiveRef.current = false;
            overtimeElapsedRef.current = 0;
            overtimeDateRef.current = "";
            quotaReachedDuringRunRef.current = false;
            setInOvertimeGrace(false);
            setGraceSecondsLeft(0);
            setQuotaEndedAlert(true);
            setPhase("hub");
          }
          return;
        }
      }

      const totalUsedToday = dailyUsedRef.current + unsyncedPlaySecondsRef.current;

      try {
        window.localStorage.setItem("noora_safiran_daily_used", String(Math.min(DAILY_LIMIT_SECONDS, totalUsedToday)));
        window.localStorage.setItem("noora_safiran_daily_date", today);
      } catch {}

      if (totalUsedToday >= DAILY_LIMIT_SECONDS) {
        const toFlush = unsyncedPlaySecondsRef.current;
        unsyncedPlaySecondsRef.current = 0;
        dailyUsedRef.current = DAILY_LIMIT_SECONDS;
        setTodayDateKey(today);
        setDailyUsageDate(today);
        setDailyUsedSeconds(DAILY_LIMIT_SECONDS);
        void syncWithServer(toFlush);
        // قفل نرم: قطع نکردن ناگهانی وسط مرحله، فقط فرصت اتمام همین نبرد
        overtimeActiveRef.current = true;
        overtimeElapsedRef.current = 0;
        overtimeDateRef.current = today;
        quotaReachedDuringRunRef.current = true;
        const graceLimit = isEndlessRunRef.current ? ENDLESS_GRACE_MAX_SECONDS : STORY_GRACE_MAX_SECONDS;
        setInOvertimeGrace(true);
        setGraceSecondsLeft(graceLimit);
        return;
      }

      if (unsyncedPlaySecondsRef.current >= 20) {
        const toFlush = unsyncedPlaySecondsRef.current;
        unsyncedPlaySecondsRef.current = 0;
        dailyUsedRef.current = Math.min(DAILY_LIMIT_SECONDS, dailyUsedRef.current + toFlush);
        void syncWithServer(toFlush);
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
      overtimeActiveRef.current = false;
      overtimeElapsedRef.current = 0;
      overtimeDateRef.current = "";
      setInOvertimeGrace(false);
      setGraceSecondsLeft(0);
      if (unsyncedPlaySecondsRef.current > 0) {
        const toFlush = unsyncedPlaySecondsRef.current;
        unsyncedPlaySecondsRef.current = 0;
        const nextVal = Math.min(DAILY_LIMIT_SECONDS, dailyUsedRef.current + toFlush);
        dailyUsedRef.current = nextVal;
        setDailyUsedSeconds(nextVal);
        void syncWithServer(toFlush);
      }
    };
  }, [phase, testMode, registeredPlayer, isGuestMode, syncWithServer]);

  const handleBattleLose = useCallback(() => setPhase("gameover"), []);
  const handleBattleExit = useCallback(() => setPhase("hub"), []);

  // ذخیره خودکار تغییرات پیشرفت بازی در حساب کاربری
  useEffect(() => {
    if (!registeredPlayer?.id || !stateHydratedRef.current) return;
    const t = window.setTimeout(() => {
      void syncWithServer(0);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [
    registeredPlayer?.id,
    utopiaGems,
    heroLevels,
    buildingLevels,
    bestWave,
    bestScore,
    completedIds,
    selectedDeck,
    claimedQuranVerses,
    syncWithServer,
  ]);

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

  const fetchLeaderboard = useCallback(
    async (period: LeaderboardPeriod, pId?: string) => {
      setLoadingLeaderboard(true);
      setLeaderboardError("");
      try {
        const targetId = pId || registeredPlayer?.id || "";
        const qs = new URLSearchParams({ period });
        if (targetId) qs.set("playerId", targetId);
        const res = await fetch(`/api/safiran/leaderboard?${qs.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || "خطا در دریافت رده‌بندی");
        }
        setLeaderboardEntries(Array.isArray(data.entries) ? data.entries : []);
        setMyRankEntry(data.myEntry || null);
      } catch (err) {
        setLeaderboardError(err instanceof Error ? err.message : "خطا در دریافت جدول رده‌بندی");
      } finally {
        setLoadingLeaderboard(false);
      }
    },
    [registeredPlayer?.id]
  );

  const syncScoreToSupabase = useCallback(
    async (payload: {
      playerId: string;
      waveReached: number;
      score: number;
      utopiaLevel: number;
      mode: string;
    }) => {
      try {
        await fetch("/api/safiran/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {}
    },
    []
  );

  // بارگذاری حساب ذخیره‌شده هنگام ورود
  useEffect(() => {
    if (appCheckStatus !== "installed") return;
    try {
      const savedPlayerRaw = window.localStorage.getItem(PLAYER_STORAGE_KEY);
      if (savedPlayerRaw) {
        const parsedPlayer = JSON.parse(savedPlayerRaw) as RegisteredPlayer;
        if (parsedPlayer?.id && parsedPlayer?.fullName && parsedPlayer?.username) {
          activePlayerIdRef.current = parsedPlayer.id;
          setRegisteredPlayer(parsedPlayer);
          setIsGuestMode(false);
          applyAccountSaveState(parsedPlayer);

          // دریافت آخرین وضعیت سهمیه روزانه و ذخیره از سرور
          void fetch("/api/safiran/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ playerId: parsedPlayer.id, addPlayedSeconds: 0 }),
          })
            .then((r) => r.json())
            .then((data) => {
              if (activePlayerIdRef.current !== parsedPlayer.id) return;
              if (data?.success) {
                setDailyUsedSeconds(data.dailyUsedSeconds);
                setDailyUsageDate(data.dailyUsageDate);
                if (data.saveState) {
                  applyAccountSaveState({
                    ...parsedPlayer,
                    bestWave: data.bestWave,
                    bestScore: data.bestScore,
                    utopiaLevel: data.utopiaLevel,
                    saveState: data.saveState,
                    dailyUsedSeconds: data.dailyUsedSeconds,
                    dailyUsageDate: data.dailyUsageDate,
                  });
                }
              }
            })
            .catch(() => {});
        }
      }

      if (!window.localStorage.getItem(PLAYER_STORAGE_KEY) && window.localStorage.getItem(GUEST_MODE_KEY) === "1") {
        setIsGuestMode(true);
        hydrateLocalGuestState();
      }

      const savedQuran = Number(window.localStorage.getItem("noora_safiran_quran") || "0");
      if (savedQuran > 0) setQuranVersesRead(savedQuran);

      const alreadyGuided = window.localStorage.getItem(SAGE_GUIDED_KEY) === "1";
      if (!alreadyGuided) {
        setIsNewUserSession(true);
        setWelcomeIdx(0);
        setPhase("welcome_steps");
      } else {
        setIsNewUserSession(false);
        setPhase("hub");
      }
    } catch {}
    void refreshQuranProgress();
  }, [appCheckStatus, applyAccountSaveState, hydrateLocalGuestState, refreshQuranProgress]);

  useEffect(() => {
    if (appCheckStatus === "installed" && (registeredPlayer || isGuestMode) && activeTab === "leaderboard") {
      void fetchLeaderboard(leaderboardPeriod, registeredPlayer?.id);
    }
  }, [appCheckStatus, registeredPlayer, isGuestMode, activeTab, leaderboardPeriod, fetchLeaderboard]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAGE_SECTIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setSeenSageSections(parsed);
        }
      }
    } catch {}
    setSageSectionsLoaded(true);
  }, []);

  const markSageSectionSeen = useCallback((sectionKey: string) => {
    setSeenSageSections((prev) => {
      if (prev[sectionKey]) return prev;
      const next = { ...prev, [sectionKey]: true };
      try {
        window.localStorage.setItem(SAGE_SECTIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const currentSageSectionKey =
    phase === "dossier"
      ? "phase_dossier"
      : phase === "gameover"
      ? "phase_gameover"
      : phase === "endless_summary"
      ? "phase_endless_summary"
      : showDeckPicker
      ? "deck_picker"
      : activeTab === "utopia"
      ? "tab_utopia"
      : activeTab === "counters"
      ? "tab_counters"
      : activeTab === "leaderboard"
      ? "tab_leaderboard"
      : hasAutoShownHubIntroRef.current && seenSageSections["hub_intro"]
      ? "tab_story"
      : "hub_intro";

  useEffect(() => {
    if (appCheckStatus !== "installed" || (!registeredPlayer && !isGuestMode)) return;
    if (!sageSectionsLoaded || phase === "playing" || phase === "welcome_steps") return;

    const autoKey = currentSageSectionKey;
    if (!seenSageSections[autoKey] && HUB_SECTION_GUIDES[autoKey]) {
      if (autoKey === "hub_intro") hasAutoShownHubIntroRef.current = true;
      setHubSageTopicKey(autoKey);
      setHubSageShowMenu(false);
      setHubSageMinimized(false);
    }
  }, [
    appCheckStatus,
    registeredPlayer,
    isGuestMode,
    sageSectionsLoaded,
    phase,
    currentSageSectionKey,
    seenSageSections,
  ]);

  const markBabaDanaGuided = useCallback(() => {
    setIsNewUserSession(false);
    setHubSageShowMenu(false);
    try {
      window.localStorage.setItem(SAGE_GUIDED_KEY, "1");
    } catch {}
    setHubSageTopicKey("hub_intro");
    setHubSageMinimized(false);
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    const cleanUsername = usernameInput.trim();
    if (cleanUsername.length < 3) {
      setAuthError("نام کاربری باید حداقل ۳ کاراکتر باشد.");
      return;
    }
    if (passwordInput.length < 4) {
      setAuthError("رمز عبور باید حداقل ۴ کاراکتر باشد.");
      return;
    }

    if (authMode === "register") {
      const cleanName = regNameInput.replace(/\s+/g, " ").trim();
      if (!isValidPersianName(cleanName)) {
        setAuthError("لطفاً نام و نام خانوادگی خود را فقط با حروف فارسی وارد کنید.");
        return;
      }
    }

    setAuthLoading(true);
    try {
      const endpoint = authMode === "register" ? "/api/safiran/register" : "/api/safiran/login";
      const payload =
        authMode === "register"
          ? { fullName: regNameInput.replace(/\s+/g, " ").trim(), username: cleanUsername, password: passwordInput }
          : { username: cleanUsername, password: passwordInput };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.player) {
        throw new Error(data?.message || "عملیات ناموفق بود. لطفاً دوباره تلاش کنید.");
      }

      const playerObj: RegisteredPlayer = data.player;
      activePlayerIdRef.current = playerObj.id;
      setLogoutNotice("");
      setRegisteredPlayer(playerObj);
      applyAccountSaveState(playerObj);

      try {
        window.localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(playerObj));
        window.localStorage.setItem("noora_safiran_name", playerObj.fullName);
      } catch {}

      playTone("win");
      const alreadyGuided = window.localStorage.getItem(SAGE_GUIDED_KEY) === "1";
      if (!alreadyGuided) {
        setIsNewUserSession(true);
        setWelcomeIdx(0);
        setPhase("welcome_steps");
      } else {
        setPhase("hub");
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "خطا در برقراری ارتباط");
    } finally {
      setAuthLoading(false);
    }
  };



  const clearAllSafiranLocalStorage = useCallback((clearAccount = true) => {
    try {
      const allKeys = [
        GUEST_MODE_KEY,
        GUEST_KEYS.gems,
        GUEST_KEYS.heroes,
        GUEST_KEYS.buildings,
        GUEST_KEYS.bestWave,
        GUEST_KEYS.bestScore,
        GUEST_KEYS.completed,
        GUEST_KEYS.deck,
        GUEST_KEYS.claimedQuran,
        "noora_utopia_gems",
        "noora_safiran_hero_levels",
        "noora_utopia_buildings",
        "noora_utopia_best_wave",
        "noora_safiran_best",
        "noora_safiran_completed",
        "noora_safiran_deck",
        "noora_utopia_claimed_quran",
        "noora_safiran_daily_used",
        "noora_safiran_daily_date",
      ];
      if (clearAccount) {
        allKeys.push(PLAYER_STORAGE_KEY, "noora_safiran_name");
      }
      for (const k of allKeys) {
        window.localStorage.removeItem(k);
      }
    } catch {}
  }, []);

  const resetProgressStateToStageOne = useCallback(() => {
    setCompletedIds([]);
    setUtopiaGems(0);
    setBestWave(0);
    setBestScore(0);
    setClaimedQuranVerses(0);
    setSelectedDeck(["torch"]);
    setSelectedSeasonIdx(0);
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
    const today = getTodayDateKey();
    dailyDateRef.current = today;
    dailyUsedRef.current = 0;
    unsyncedPlaySecondsRef.current = 0;
    setTodayDateKey(today);
    setDailyUsageDate(today);
    setDailyUsedSeconds(0);
  }, []);

  const handleEnterAsGuest = () => {
    activePlayerIdRef.current = null;
    setLogoutNotice("");
    setAuthError("");
    setRegisteredPlayer(null);
    setIsGuestMode(true);
    hydrateLocalGuestState();
    try {
      window.localStorage.setItem(GUEST_MODE_KEY, "1");
    } catch {}
    playTone("place");
    const alreadyGuided = window.localStorage.getItem(SAGE_GUIDED_KEY) === "1";
    if (!alreadyGuided) {
      setIsNewUserSession(true);
      setWelcomeIdx(0);
      setPhase("welcome_steps");
    } else {
      setPhase("hub");
    }
  };

  const handleOpenAuthFromGuest = () => {
    setIsGuestMode(false);
    setAuthError("");
    try {
      window.localStorage.removeItem(GUEST_MODE_KEY);
    } catch {}
  };

  const handleLogoutAccount = () => {
    const closingPlayerId = registeredPlayer?.id;
    activePlayerIdRef.current = null;

    if (closingPlayerId) {
      void fetch("/api/safiran/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId: closingPlayerId,
          saveState: {
            utopiaGems,
            heroLevels,
            buildingLevels,
            bestWave,
            bestScore,
            completedIds,
            selectedDeck,
            claimedQuranVerses,
          },
          bestWave,
          bestScore,
          utopiaLevel: totalCityLevel,
          addPlayedSeconds: 0,
        }),
      }).catch(() => {});
    }

    stateHydratedRef.current = false;
    clearAllSafiranLocalStorage(true);
    resetProgressStateToStageOne();

    setRegisteredPlayer(null);
    setIsGuestMode(false);
    setRegNameInput("");
    setUsernameInput("");
    setPasswordInput("");
    setAuthError("");
    setLogoutNotice("✓ با موفقیت از حساب خارج شدید؛ می‌توانید با حساب دیگری وارد شوید یا به‌عنوان مهمان ادامه دهید.");
    setPhase("hub");
  };

  const toggleHeroInDeck = (key: HeroKey) => {
    if (!unlockedHeroKeys.includes(key)) return;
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
    const nextTotalCity = Object.values(nextLevels).reduce((acc, v) => acc + (v || 0), 0);
    setUtopiaGems(nextGems);
    setBuildingLevels(nextLevels);
    playTone("upgrade");

    try {
      window.localStorage.setItem("noora_utopia_gems", String(nextGems));
      window.localStorage.setItem("noora_utopia_buildings", JSON.stringify(nextLevels));
    } catch {}

    if (registeredPlayer?.id) {
      void syncScoreToSupabase({
        playerId: registeredPlayer.id,
        waveReached: bestWave,
        score: 0,
        utopiaLevel: nextTotalCity,
        mode: "upgrade",
      });
    }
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
    if (isDailyLimitReached) {
      setQuotaEndedAlert(true);
      return;
    }
    if (!testMode && selectedDeck.length < Math.min(4, unlockedHeroKeys.length)) {
      setShowDeckPicker(true);
      return;
    }
    safiranAudio.unlock();
    safiranMusic.setMood("battle");
    if (!muted) {
      safiranMusic.setMuted(false);
      safiranMusic.unlockAndStart();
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
      markBabaDanaGuided();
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

      if (registeredPlayer?.id) {
        void syncScoreToSupabase({
          playerId: registeredPlayer.id,
          waveReached: result.waveReached,
          score: result.score,
          utopiaLevel: totalCityLevel,
          mode: gameMode,
        });
      }
    },
    [bestWave, bestScore, utopiaGems, markBabaDanaGuided, registeredPlayer?.id, syncScoreToSupabase, totalCityLevel, gameMode]
  );

  const seasons = useMemo(() => Array.from(new Set(SAFIRAN_MISSIONS.map((m) => m.season))), []);

  const maxUnlockedStageId = useMemo(() => {
    let maxId = 1;
    for (const m of SAFIRAN_MISSIONS) {
      if (m.id === 1 || completedIds.includes(m.id - 1)) {
        maxId = Math.max(maxId, m.id);
      } else {
        break;
      }
    }
    return maxId;
  }, [completedIds]);

  const unlockedHeroKeys = useMemo(
    () =>
      testMode
        ? ALL_HERO_CARDS.map((h) => h.key)
        : ALL_HERO_CARDS.filter((h) => h.unlockMission <= maxUnlockedStageId).map(
            (h) => h.key
          ),
    [testMode, maxUnlockedStageId]
  );

  // هنگام برگشت از حالت تست به حالت معمولی، فقط نیروهای آزادشده در ترکیب باقی می‌مانند
  useEffect(() => {
    if (testMode || !stateHydratedRef.current) return;
    setSelectedDeck((prev) => {
      const valid = prev.filter((k) => unlockedHeroKeys.includes(k));
      if (valid.length === prev.length && valid.length > 0) return prev;
      const fallback = valid.length > 0 ? valid.slice(0, 4) : unlockedHeroKeys.slice(0, 4);
      return fallback.length > 0 ? fallback : ["torch"];
    });
  }, [testMode, unlockedHeroKeys]);

  useEffect(() => {
    setSelectedDeck((prev) => {
      const valid = prev.filter((k) => unlockedHeroKeys.includes(k));
      const next = [...valid];
      for (const k of unlockedHeroKeys) {
        if (next.length >= 4) break;
        if (!next.includes(k)) next.push(k);
      }
      if (next.length === 0) next.push("torch");
      if (next.length === prev.length && next.every((v, idx) => v === prev[idx])) {
        return prev;
      }
      try {
        window.localStorage.setItem("noora_safiran_deck", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [unlockedHeroKeys]);

  const nextUnlockedMission = useMemo(() => {
    return (
      SAFIRAN_MISSIONS.find(
        (m) => (m.id === 1 || completedIds.includes(m.id - 1)) && !completedIds.includes(m.id)
      ) ||
      SAFIRAN_MISSIONS.find((m) => m.id === maxUnlockedStageId) ||
      SAFIRAN_MISSIONS[0]
    );
  }, [completedIds, maxUnlockedStageId]);

  useEffect(() => {
    const idx = seasons.indexOf(nextUnlockedMission.season);
    if (idx >= 0) setSelectedSeasonIdx(idx);
  }, [nextUnlockedMission.season, seasons]);
  const currentSeasonName = seasons[selectedSeasonIdx] || seasons[0];
  const visibleMissions = useMemo(
    () => SAFIRAN_MISSIONS.filter((m) => m.season === currentSeasonName),
    [currentSeasonName]
  );

  const startStoryMission = (mission: MissionConfig) => {
    const isUnlocked = testMode || mission.id === 0 || mission.id === 1 || completedIds.includes(mission.id - 1);
    if (!isUnlocked) return;
    if (isDailyLimitReached) {
      setQuotaEndedAlert(true);
      return;
    }
    if (!testMode && selectedDeck.length < Math.min(4, unlockedHeroKeys.length)) {
      setShowDeckPicker(true);
      return;
    }
    safiranAudio.unlock();
    safiranMusic.setMood("battle");
    if (!muted) {
      safiranMusic.setMuted(false);
      safiranMusic.unlockAndStart();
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
      markBabaDanaGuided();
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

      if (registeredPlayer?.id) {
        void syncScoreToSupabase({
          playerId: registeredPlayer.id,
          waveReached: Math.max(bestWave, activeMission.id),
          score: finalTotal,
          utopiaLevel: totalCityLevel,
          mode: "story",
        });
      }
      setPhase("dossier");
    },
    [activeMission.id, markBabaDanaGuided, registeredPlayer?.id, syncScoreToSupabase, bestWave, totalCityLevel]
  );

  const handleCommitStoryWin = useCallback(
    (finalTotal: number) => {
      setScore(finalTotal);
      markBabaDanaGuided();
      const isTut = activeMission.id === 0;
      const alreadyDone = completedIds.includes(activeMission.id);
      if (isTut) {
        try {
          window.localStorage.setItem(TUTORIAL_STAGE_DONE_KEY, "1");
        } catch {}
      }
      const bonusGems = isTut ? 20 : 35;
      if (!isTut || !alreadyDone) {
        setUtopiaGems((g) => {
          const ng = g + bonusGems;
          try {
            window.localStorage.setItem("noora_utopia_gems", String(ng));
          } catch {}
          return ng;
        });
      }
      setCompletedIds((prev) => {
        const updated = prev.includes(activeMission.id) ? prev : [...prev, activeMission.id];
        try {
          window.localStorage.setItem("noora_safiran_completed", JSON.stringify(updated));
        } catch {}
        return updated;
      });
      if (!isTut && registeredPlayer?.id) {
        void syncScoreToSupabase({
          playerId: registeredPlayer.id,
          waveReached: Math.max(bestWave, activeMission.id),
          score: finalTotal,
          utopiaLevel: totalCityLevel,
          mode: "story",
        });
      }
    },
    [activeMission.id, completedIds, markBabaDanaGuided, registeredPlayer?.id, syncScoreToSupabase, bestWave, totalCityLevel]
  );

  const handleVictoryNavigate = (target: "next" | "dossier" | "hub", finalTotal: number) => {
    setScore(finalTotal);
    if (target === "dossier") {
      setPhase("dossier");
      return;
    }
    if (target === "hub") {
      setActiveTab("story");
      setPhase("hub");
      return;
    }
    if (isDailyLimitReached) {
      setQuotaEndedAlert(true);
      setPhase("hub");
      return;
    }
    const nextStage =
      activeMission.id === 0
        ? SAFIRAN_MISSIONS[0]
        : SAFIRAN_MISSIONS.find((m) => m.id === activeMission.id + 1);
    if (nextStage) {
      safiranAudio.unlock();
      safiranMusic.setMood("battle");
      if (!muted) {
        safiranMusic.setMuted(false);
        safiranMusic.unlockAndStart();
      }
      setGameMode("story");
      setActiveMission(nextStage);
      setScore(0);
      setSelectedOption(null);
      setQuizAnswered(false);
      setPhase("playing");
      playTone("upgrade");
    } else {
      setActiveTab("story");
      setPhase("hub");
    }
  };

  const handleBattleDeckChange = useCallback((nextDeck: HeroKey[]) => {
    if (!Array.isArray(nextDeck) || nextDeck.length === 0) return;
    const clamped = nextDeck.slice(0, 4);
    setSelectedDeck(clamped);
    try {
      window.localStorage.setItem("noora_safiran_deck", JSON.stringify(clamped));
    } catch {}
  }, []);

  const handleShareRecord = async () => {
    const pName = registeredPlayer?.fullName || "سفیر نور";
    const text = `🏙️ من (${pName}) توی بازی «سفیران عهد» اپلیکیشن نورا تا موج ${PERSIAN_DIGITS(bestWave)} رفتم! می‌تونی رکوردم رو بزنی؟ 👇`;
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

  if (appCheckStatus === "checking") {
    return (
      <div dir="rtl" className="flex min-h-[100dvh] items-center justify-center bg-[#090215] text-amber-300">
        <p className="text-sm font-black animate-pulse">در حال آماده‌سازی قرارگاه سفیران...</p>
      </div>
    );
  }

  // قفل ورود: فقط از طریق فایل نصبی اپلیکیشن (APK)
  if (appCheckStatus === "not_installed") {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-b from-[#090215] via-[#170933] to-[#090215] px-4 py-8 text-slate-100"
      >
        <div className="w-full max-w-md rounded-3xl border-2 border-amber-400/50 bg-[#140a2a]/95 p-6 text-center shadow-2xl space-y-5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-400/45 bg-amber-500/15 text-4xl shadow-lg">
            📲
          </div>

          <div className="space-y-2">
            <span className="inline-block rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-[11px] font-black text-rose-200">
              محدودیت نسخه وب و مرورگر
            </span>
            <h1 className="text-lg sm:text-xl font-black text-amber-300">
              برای بازی کردن باید اپلیکیشن نورا را نصب کنید
            </h1>
            <p className="text-xs sm:text-sm font-bold leading-7 text-slate-200/90">
              اجرای بازی <strong className="text-amber-300">«سفیران عهد»</strong> و ذخیره پیشرفت حساب کاربری فقط از طریق فایل نصبی اندروید (APK) امکان‌پذیر است.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <a
              href="/api/download-apk"
              download="Noora-Hasanabad.apk"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-amber-400 to-amber-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg transition active:scale-95"
            >
              <span>📥</span>
              <span>دانلود مستقیم فایل نصبی (APK)</span>
            </a>

            <Link
              href="/download"
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/15"
            >
              <span>📖</span>
              <span>راهنمای نصب اپلیکیشن روی گوشی</span>
            </Link>

            <Link
              href="/"
              className="inline-block pt-2 text-xs font-bold text-purple-300 hover:text-amber-300"
            >
              → بازگشت به صفحه اصلی سامانه
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // صفحه ساخت حساب کاربری یا ورود با نام کاربری و رمز عبور + توضیح قانون ۳۰ دقیقه روزانه
  if (!registeredPlayer && !isGuestMode) {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-b from-sky-200 via-sky-50 to-emerald-50 px-4 py-6 text-slate-800"
      >
        <div className="w-full max-w-sm rounded-3xl border border-white/80 bg-white/95 p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 transition hover:bg-slate-200"
            >
              → بازگشت
            </Link>
          </div>

          <div className="text-center space-y-2">
            <div className="mx-auto flex justify-center">
              <SageAvatarSvg talking={false} size={64} />
            </div>
            <h1 className="text-lg font-black text-slate-900">سفیران عهد</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-800">
              <span>⏳</span>
              <span>حداکثر ۳۰ دقیقه در روز</span>
            </span>
          </div>

          {logoutNotice && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-bold text-emerald-800">
              {logoutNotice}
            </div>
          )}

          <button
            type="button"
            onClick={handleEnterAsGuest}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-sky-500 to-cyan-600 py-3 text-xs font-black text-white shadow-md transition active:scale-95"
          >
            <span>🎮</span>
            <span>{hasGuestProgress ? "ادامه به‌عنوان مهمان" : "ورود مهمان"}</span>
          </button>

          {hasGuestProgress && (
            <p className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-1.5 text-center text-[10.5px] font-bold leading-5 text-amber-800">
              حالت مهمان قابل ریست نیست؛ می‌توانید همین پیشرفت فعلی را ادامه دهید یا وارد حساب شوید.
            </p>
          )}

          <div className="flex items-center gap-2">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-bold text-slate-400">یا</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setAuthError("");
              }}
              className={`rounded-xl py-2 text-xs font-black transition ${
                authMode === "register"
                  ? "bg-amber-400 text-slate-950 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              ساخت حساب
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
              }}
              className={`rounded-xl py-2 text-xs font-black transition ${
                authMode === "login"
                  ? "bg-emerald-500 text-white shadow-xs"
                  : "text-slate-600"
              }`}
            >
              ورود
            </button>
          </div>

          <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-2.5">
            {authMode === "register" && (
              <input
                type="text"
                required
                value={regNameInput}
                onChange={(e) => setRegNameInput(e.target.value)}
                placeholder="نام و نام خانوادگی (فارسی)"
                aria-label="نام و نام خانوادگی"
                maxLength={40}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none"
              />
            )}

            <input
              type="text"
              dir="ltr"
              required
              autoCapitalize="none"
              autoCorrect="off"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="نام کاربری"
              aria-label="نام کاربری"
              maxLength={24}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 text-left text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none"
            />

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                dir="ltr"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="رمز عبور"
                aria-label="رمز عبور"
                maxLength={64}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/90 px-3.5 py-2.5 pl-10 text-left text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="نمایش رمز عبور"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-800"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-600 py-3 text-sm font-black text-white shadow-md transition active:scale-95 disabled:opacity-60"
            >
              {authLoading
                ? "..."
                : authMode === "register"
                ? "ثبت‌نام و شروع"
                : "ورود"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const remainingPct = Math.max(0, Math.min(100, Math.round((remainingSeconds / DAILY_LIMIT_SECONDS) * 100)));

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-[100dvh] overflow-x-hidden bg-gradient-to-b from-sky-300 via-sky-100 to-emerald-100 text-slate-800 antialiased pb-20"
    >
      {phase !== "playing" && (
        <div className="mx-auto w-full max-w-lg px-3 pt-3 space-y-3">
          {/* نوار بالای ساده و تمیز */}
          <header className="flex items-center justify-between gap-2 rounded-2xl border-2 border-white bg-white/95 px-2.5 py-2 shadow-sm">
            <Link
              href="/"
              onClick={() => safiranMusic.stop()}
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
                  setHubSageTopicKey(currentSageSectionKey);
                  setHubSageShowMenu(true);
                  setHubSageMinimized(false);
                }}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-amber-300 bg-amber-100 px-2 text-[11px] font-black text-amber-950 shadow-2xs active:scale-95"
                title="راهنمای بابا دانا"
              >
                <span>{"👴"}</span>
                <span>{"راهنما"}</span>
              </button>

              <button
                type="button"
                data-audio-control="true"
                onClick={() => setMuted((m) => !m)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-xs"
                title="صدا"
              >
                {muted ? "🔇" : "🔊"}
              </button>
            </div>
          </header>

          {/* خوش‌آمدگویی و توضیح قانون ۳۰ دقیقه‌ای بابا دانا (یک‌باره) */}
          {phase === "welcome_steps" && (
            <div className="space-y-2.5">
              <DialogueStageCard
                inlineMode
                sceneKey={`welcome_${welcomeIdx}`}
                badge={WELCOME_SCENES[welcomeIdx].badge}
                title={`${WELCOME_SCENES[welcomeIdx].icon} ${WELCOME_SCENES[welcomeIdx].title}`}
                tip={WELCOME_SCENES[welcomeIdx].tip}
                message=""
                dialogueLines={WELCOME_SCENES[welcomeIdx].lines}
                topSlot={
                  <div className="flex items-center justify-center gap-1.5 pb-1">
                    {WELCOME_SCENES.map((sc, idx) => (
                      <span
                        key={sc.id}
                        className={`h-2 rounded-full transition-all ${
                          idx === welcomeIdx
                            ? "w-7 bg-amber-500"
                            : idx < welcomeIdx
                            ? "w-2 bg-emerald-500"
                            : "w-2 bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                }
                secondaryLabel={welcomeIdx > 0 ? "► پرده قبل" : "رد کردن"}
                onSecondary={() => {
                  if (welcomeIdx > 0) {
                    playTone("place");
                    setWelcomeIdx((i) => Math.max(0, i - 1));
                  } else {
                    markBabaDanaGuided();
                    setPhase("hub");
                  }
                }}
                actionLabel={
                  welcomeIdx < WELCOME_SCENES.length - 1
                    ? "پرده بعد ◄"
                    : "بزن بریم قرارگاه! ◄"
                }
                onAction={() => {
                  if (welcomeIdx < WELCOME_SCENES.length - 1) {
                    playTone("place");
                    setWelcomeIdx((i) => i + 1);
                  } else {
                    markBabaDanaGuided();
                    setPhase("hub");
                  }
                }}
              />
              {welcomeIdx > 0 && welcomeIdx < WELCOME_SCENES.length - 1 && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      markBabaDanaGuided();
                      setPhase("hub");
                    }}
                    className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-slate-600 shadow-2xs"
                  >
                    {"بقیه‌شو بعداً ببینم، ورود به قرارگاه"}
                  </button>
                </div>
              )}
            </div>
          )}

          {phase === "hub" && (
            <div className="space-y-3">
              {/* سوییچ حالت تست (باز بودن تمام مراحل و نیروها بدون محدودیت زمان) و حالت معمولی */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2 shadow-sm ${
                  testMode
                    ? "border-violet-300 bg-violet-50 text-violet-950"
                    : "border-emerald-300 bg-emerald-50 text-emerald-950"
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-black">
                    {testMode ? "🧪 حالت تست فعال است" : "🎮 حالت معمولی فعال است"}
                  </span>
                  <span className="block text-[9.5px] font-bold opacity-80">
                    {testMode
                      ? "تمام ۱۶ مرحله و ۷ نیرو باز است • بدون محدودیت زمان روزانه"
                      : "قفل ترتیبی مراحل، نیروها و سهمیه ۳۰ دقیقه‌ای فعال است"}
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-xl bg-white/90 p-0.5 border border-black/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleTestMode(true)}
                    className={`rounded-lg px-2.5 py-1 text-[10.5px] font-black transition ${
                      testMode
                        ? "bg-violet-600 text-white shadow-2xs"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {"🧪 تست"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleTestMode(false)}
                    className={`rounded-lg px-2.5 py-1 text-[10.5px] font-black transition ${
                      !testMode
                        ? "bg-emerald-600 text-white shadow-2xs"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {"🎮 معمولی"}
                  </button>
                </div>
              </div>
              {/* اعلان اتمام سهمیه ۳۰ دقیقه‌ای امروز */}
              {quotaEndedAlert && (
                <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-3.5 text-right shadow-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-900">
                      ⏳ آفرین قهرمان! زمان امروزت کامل شد و همه‌چیزت ذخیره است
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuotaEndedAlert(false)}
                      className="text-xs font-black text-rose-700"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="text-[11px] font-bold leading-5 text-rose-800">
                    {registeredPlayer ? "تمام امتیازها و ارتقاهای شما در حساب کاربری ذخیره شد. فردا دوباره ۳۰ دقیقه سهمیه جدید خواهید داشت!" : "تمام امتیازها و ارتقاهای شما روی گوشی ذخیره شد. فردا دوباره ۳۰ دقیقه سهمیه جدید خواهید داشت!"}
                  </p>
                </div>
              )}

              {/* دکمه مرحله صفر: آموزش تصویری کامل با بابا دانا و مهدیار */}
              <button
                type="button"
                onClick={() => startStoryMission(TUTORIAL_MISSION)}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-right shadow-sm transition active:scale-[0.99] ${
                  completedIds.includes(0)
                    ? "border-emerald-200 bg-emerald-50/95 text-emerald-950"
                    : "border-amber-300 bg-gradient-to-l from-amber-100 via-yellow-50 to-emerald-50 text-slate-900 ring-2 ring-amber-200/70"
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-xs font-black">
                    {completedIds.includes(0) ? "🎓 مرحله صفر: مرور آموزش تصویری" : "🎓 مرحله صفر: آموزش کامل با بابا دانا و مهدیار"}
                  </span>
                  <span className="block text-[10px] font-bold opacity-80">
                    {"تمام نکته‌های بازی با تصویر + تمرین عملی آسان"}
                  </span>
                </div>
                <span className="shrink-0 rounded-xl bg-amber-400 px-2.5 py-1 text-[10.5px] font-black text-slate-950 shadow-2xs">
                  {completedIds.includes(0) ? "مرور" : "شروع ◄"}
                </span>
              </button>

              {/* کارت اصلی لابی بازی + تایمر سهمیه روزانه در صفحه اصلی بازی */}
              <div className="rounded-3xl border-2 border-white bg-white/95 p-4 shadow-xl space-y-3.5">
                <div className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-l from-sky-500 via-cyan-500 to-teal-500 p-3.5 text-white shadow-md">
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black">
                      {"🕌 قرارگاه منتظران • سطح "} {PERSIAN_DIGITS(totalCityLevel)}
                    </span>
                    <h1 className="mt-1 text-lg font-black tracking-tight">
                      {"سفیران عهد"}
                    </h1>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] font-bold text-sky-100">
                      {registeredPlayer ? (
                        <>
                          <span className="truncate">{registeredPlayer.fullName} (@{registeredPlayer.username})</span>
                          <button
                            type="button"
                            onClick={handleLogoutAccount}
                            className="shrink-0 rounded-lg bg-black/25 px-2 py-0.5 text-[10px] font-black text-amber-200 hover:bg-black/40"
                          >
                            خروج از حساب
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="truncate">بازیکن مهمان</span>
                          <button
                            type="button"
                            onClick={handleOpenAuthFromGuest}
                            className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow-2xs hover:bg-amber-300"
                          >
                            ورود / ثبت‌نام
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 rounded-2xl bg-white/20 px-3.5 py-1.5 text-center backdrop-blur-xs">
                    <span className="block text-[9.5px] font-bold text-amber-100">{"مرحله بازشده"}</span>
                    <span className="text-lg font-black text-amber-300 tabular-nums">
                      {PERSIAN_DIGITS(maxUnlockedStageId)}/{PERSIAN_DIGITS(SAFIRAN_MISSIONS.length)}
                    </span>
                  </div>
                </div>

                {/* تایمر سهمیه ۳۰ دقیقه روزانه — قرار گرفته در صفحه اصلی بازی (لابی) */}
                <div
                  className={`rounded-2xl border px-3.5 py-2.5 space-y-1.5 ${
                    isDailyLimitReached
                      ? "border-rose-300 bg-rose-50"
                      : remainingSeconds <= 300
                      ? "border-amber-300 bg-amber-50"
                      : "border-emerald-300 bg-emerald-50/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="block text-xs font-black text-slate-900">
                        ⏱️ زمان باقی‌مانده بازی امروز
                      </span>
                      <span className="block text-[10px] font-bold text-slate-600">
                        سهمیه روزانه ۳۰ دقیقه • ذخیره خودکار در حساب شما
                      </span>
                    </div>
                    <div
                      dir="ltr"
                      className={`rounded-xl px-3 py-1 text-base font-black tabular-nums shadow-2xs ${
                        isDailyLimitReached
                          ? "bg-rose-600 text-white"
                          : remainingSeconds <= 300
                          ? "bg-amber-400 text-slate-950"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      {formatTimerPersian(remainingSeconds)}
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isDailyLimitReached
                          ? "bg-rose-500"
                          : remainingSeconds <= 300
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${remainingPct}%` }}
                    />
                  </div>
                </div>

                {/* ترکیب ۴ قهرمان */}
                <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800">
                      {`🃏 نیروهای دفاعی آزادشده (${PERSIAN_DIGITS(unlockedHeroKeys.length)} از ${PERSIAN_DIGITS(ALL_HERO_CARDS.length)})`}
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
                        const isHeroUnlocked = unlockedHeroKeys.includes(hero.key);
                        const isPicked = isHeroUnlocked && selectedDeck.includes(hero.key);
                        const hLvl = heroLevels[hero.key] || 1;
                        const isMaxLvl = hLvl >= 5;
                        const upCost = 25 * hLvl;
                        const canUp = isHeroUnlocked && !isMaxLvl && utopiaGems >= upCost;
                        return (
                          <div key={hero.key} className="flex flex-col gap-1">
                            <button
                              type="button"
                              disabled={!isHeroUnlocked}
                              onClick={() => toggleHeroInDeck(hero.key)}
                              className={`flex flex-col items-center rounded-xl border-2 p-1 text-center transition ${
                                !isHeroUnlocked
                                  ? "border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed"
                                  : isPicked
                                  ? "border-emerald-500 bg-emerald-50"
                                  : "border-slate-200 bg-white opacity-80"
                              }`}
                            >
                              <div className="scale-75 -my-1">
                                <DefenderSvg type={hero.key} level={Math.min(3, hLvl)} />
                              </div>
                              <span className="text-[9.5px] font-black text-slate-900 truncate max-w-full">
                                {hero.name}
                              </span>
                              <span
                                className={`text-[8.5px] font-bold ${
                                  isHeroUnlocked ? "text-emerald-700" : "text-slate-500"
                                }`}
                              >
                                {isHeroUnlocked
                                  ? `سطح ${PERSIAN_DIGITS(hLvl)}`
                                  : `🔒 مرحله ${PERSIAN_DIGITS(hero.unlockMission)}`}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={!canUp}
                              onClick={() => handleUpgradeHero(hero.key)}
                              className={`rounded-lg py-0.5 text-[8.5px] font-black transition ${
                                !isHeroUnlocked
                                  ? "bg-slate-200 text-slate-400"
                                  : isMaxLvl
                                  ? "bg-amber-100 text-amber-800"
                                  : canUp
                                  ? "bg-amber-400 text-slate-950 shadow-2xs active:scale-95"
                                  : "bg-slate-200 text-slate-500 opacity-60"
                              }`}
                            >
                              {!isHeroUnlocked
                                ? "قفل"
                                : isMaxLvl
                                ? "🌟 مکس"
                                : `⬆️ ✨${PERSIAN_DIGITS(upCost)}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* دو دکمه اصلی شروع بازی */}
                {isDailyLimitReached ? (
                  <div className="rounded-2xl bg-slate-200 py-3.5 px-3 text-center text-xs font-black text-slate-600">
                    🔒 سهمیه ۳۰ دقیقه‌ای امروز تمام شد • فردا برگرد!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!testMode && selectedDeck.length < Math.min(4, unlockedHeroKeys.length)}
                      onClick={() => startStoryMission(nextUnlockedMission)}
                      className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 py-3.5 px-2 text-slate-950 shadow-lg transition active:scale-95"
                    >
                      <span className="text-xl">{"⚔️"}</span>
                      <span className="mt-0.5 text-sm font-black">
                        {`شروع مرحله ${PERSIAN_DIGITS(nextUnlockedMission.id)}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!testMode && selectedDeck.length < Math.min(4, unlockedHeroKeys.length)}
                      onClick={() => startEndlessBattle("daily")}
                      className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-500 to-teal-600 py-3.5 px-2 text-white shadow-lg transition active:scale-95"
                    >
                      <span className="text-xl">{"⚡"}</span>
                      <span className="mt-0.5 text-sm font-black">{"چالش امروز"}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* کادر سیر پیشرفت بازی در لابی */}
              {(() => {
                const doneCount = SAFIRAN_MISSIONS.filter((m) => completedIds.includes(m.id)).length;
                const totalStages = SAFIRAN_MISSIONS.length;
                const overallPct = Math.round((doneCount / Math.max(1, totalStages)) * 100);
                const allCleared = doneCount >= totalStages;

                return (
                  <div className="rounded-3xl border-2 border-white bg-white/95 p-3.5 shadow-sm space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900">
                        {"🗺️ سیر پیشرفت بازی"}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10.5px] font-black text-amber-950 tabular-nums">
                        {allCleared
                          ? `تکمیل شد (${PERSIAN_DIGITS(overallPct)}٪)`
                          : `مرحله ${PERSIAN_DIGITS(maxUnlockedStageId)} از ${PERSIAN_DIGITS(totalStages)} • ${PERSIAN_DIGITS(overallPct)}٪`}
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${overallPct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {seasons.map((season, sIdx) => {
                        const seasonMissions = SAFIRAN_MISSIONS.filter((m) => m.season === season);
                        const seasonDone = seasonMissions.every((m) => completedIds.includes(m.id));
                        const seasonCurrent = seasonMissions.some((m) => m.id === nextUnlockedMission.id);
                        return (
                          <button
                            key={season}
                            type="button"
                            onClick={() => {
                              setSelectedSeasonIdx(sIdx);
                              setActiveTab("story");
                            }}
                            className={`rounded-xl border p-1.5 text-center transition ${
                              seasonCurrent
                                ? "border-amber-400 bg-amber-50/90"
                                : seasonDone
                                ? "border-emerald-300 bg-emerald-50/70"
                                : "border-slate-200 bg-slate-50/80"
                            }`}
                          >
                            <span className="block text-[9.5px] font-black text-slate-700">
                              {`فصل ${PERSIAN_DIGITS(sIdx + 1)}`}
                            </span>
                            <div className="mt-1 flex items-center justify-center gap-0.5">
                              {seasonMissions.map((m) => {
                                const isDone = completedIds.includes(m.id);
                                const isNow = !allCleared && m.id === nextUnlockedMission.id;
                                return (
                                  <span
                                    key={m.id}
                                    className={`flex h-4 w-4 items-center justify-center rounded-md text-[8px] font-black ${
                                      isDone
                                        ? "bg-emerald-500 text-white"
                                        : isNow
                                        ? "bg-amber-400 text-slate-950 ring-2 ring-amber-300"
                                        : "bg-slate-200 text-slate-500"
                                    }`}
                                  >
                                    {isDone ? "✓" : isNow ? PERSIAN_DIGITS(m.id) : "🔒"}
                                  </span>
                                );
                              })}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-xl bg-sky-50 px-2.5 py-1.5 text-[10.5px] font-bold text-sky-950">
                      <span className="truncate">
                        {allCleared
                          ? "🎉 تمام ۱۶ مرحله با موفقیت فتح شد!"
                          : `موقعیت فعلی: مرحله ${PERSIAN_DIGITS(nextUnlockedMission.id)} — ${nextUnlockedMission.title}`}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* ۴ تب ساده پایین */}
              <div className="grid grid-cols-4 gap-1 rounded-2xl border-2 border-white bg-white/90 p-1 shadow-xs">
                {[
                  { id: "story", label: "📜 مراحل" },
                  { id: "utopia", label: "🏙️ شهر" },
                  { id: "counters", label: "⚔️ راهنما" },
                  { id: "leaderboard", label: "🏆 رتبه‌ها" },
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

              {/* محتوای تب شهر */}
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

              {/* محتوای تب راهنما */}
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

              {/* محتوای تب رده‌بندی واقعی (برتر هفته، ماه، کلی) */}
              {activeTab === "leaderboard" && (
                <div className="rounded-3xl border border-white bg-white/95 p-3.5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-xs font-black text-slate-900 truncate">
                        👤 {registeredPlayer ? registeredPlayer.fullName : "بازیکن مهمان"}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700">
                        {myRankEntry
                          ? `رتبه شما: ${PERSIAN_DIGITS(myRankEntry.rank)} • امتیاز: ${PERSIAN_DIGITS(myRankEntry.score)}`
                          : `بهترین موج: ${PERSIAN_DIGITS(bestWave)}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void fetchLeaderboard(leaderboardPeriod, registeredPlayer?.id)}
                        className="rounded-xl bg-sky-100 px-2.5 py-2 text-xs font-black text-sky-900"
                        title="به‌روزرسانی"
                      >
                        {loadingLeaderboard ? "..." : "🔄"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareRecord()}
                        className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-black text-amber-900"
                      >
                        {copiedShare ? "کپی شد ✓" : "📤"}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
                    {[
                      { id: "weekly", label: "📅 برتر هفته" },
                      { id: "monthly", label: "🗓️ برتر ماه" },
                      { id: "all", label: "👑 برتر کلی" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setLeaderboardPeriod(p.id as LeaderboardPeriod)}
                        className={`rounded-xl py-2 text-[11px] font-black transition ${
                          leaderboardPeriod === p.id
                            ? "bg-amber-400 text-slate-950 shadow-2xs"
                            : "text-slate-600"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {leaderboardError ? (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-bold text-rose-800">
                      {leaderboardError}
                    </div>
                  ) : loadingLeaderboard ? (
                    <div className="py-6 text-center text-xs font-bold text-slate-500 animate-pulse">
                      در حال دریافت رده‌بندی از سرور...
                    </div>
                  ) : leaderboardEntries.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 p-4 text-center text-xs font-bold text-slate-600">
                      هنوز رکوردی در این بازه ثبت نشده است. اولین نفر باشید!
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                      {leaderboardEntries.map((entry) => (
                        <div
                          key={entry.id}
                          className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                            entry.isPlayer
                              ? "border border-amber-400 bg-amber-100 font-black"
                              : "bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-[11px] font-black shadow-2xs">
                              {entry.rank === 1
                                ? "🥇"
                                : entry.rank === 2
                                ? "🥈"
                                : entry.rank === 3
                                ? "🥉"
                                : PERSIAN_DIGITS(entry.rank)}
                            </span>
                            <div className="min-w-0">
                              <span className="block truncate font-black text-slate-900">
                                {entry.name} {entry.isPlayer ? "(شما)" : ""}
                              </span>
                              <span className="block text-[10px] font-bold text-slate-500">
                                موج {PERSIAN_DIGITS(entry.bestWave)} • شهر سطح {PERSIAN_DIGITS(entry.utopiaLevel)}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 font-black text-orange-600 tabular-nums">
                            {PERSIAN_DIGITS(entry.score)} امتیاز
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* محتوای تب مراحل (تمام مراحل قفل به‌جز مرحله ۱؛ با برد هر مرحله بعدی باز می‌شود) */}
              {activeTab === "story" && (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-1 rounded-2xl bg-white/90 p-1">
                    {seasons.map((season, idx) => {
                      const firstMission = SAFIRAN_MISSIONS.find((item) => item.season === season);
                      const seasonUnlocked =
                        !firstMission ||
                        firstMission.id === 1 ||
                        completedIds.includes(firstMission.id - 1);

                      return (
                        <button
                          key={season}
                          type="button"
                          onClick={() => setSelectedSeasonIdx(idx)}
                          className={`rounded-xl py-1.5 text-[11px] font-black transition ${
                            selectedSeasonIdx === idx
                              ? "bg-amber-400 text-slate-950 shadow-2xs"
                              : seasonUnlocked
                              ? "text-slate-700"
                              : "text-slate-400"
                          }`}
                        >
                          {seasonUnlocked
                            ? `فصل ${PERSIAN_DIGITS(idx + 1)}`
                            : `🔒 فصل ${PERSIAN_DIGITS(idx + 1)}`}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    {visibleMissions.map((m) => {
                      const isDone = completedIds.includes(m.id);
                      const isUnlocked = testMode || m.id === 1 || completedIds.includes(m.id - 1);
                      const unlockedDefenderCard = ALL_HERO_CARDS.find((h) => h.unlockMission === m.id);
                      const unlockedEnemyName = STAGE_ENEMY_UNLOCKS[m.id];

                      return (
                        <div
                          key={m.id}
                          className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 shadow-2xs transition ${
                            !isUnlocked
                              ? "border-slate-200/80 bg-slate-100/90 opacity-75"
                              : isDone
                              ? "border-emerald-200 bg-white/95"
                              : "border-amber-300 bg-white"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                                !isUnlocked
                                  ? "bg-slate-200 text-slate-500"
                                  : isDone
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-400 text-slate-950"
                              }`}
                            >
                              {!isUnlocked ? "🔒" : isDone ? "✓" : PERSIAN_DIGITS(m.id)}
                            </span>
                            <div className="min-w-0">
                              <span
                                className={`block truncate text-xs font-black ${
                                  isUnlocked ? "text-slate-900" : "text-slate-500"
                                }`}
                              >
                                {m.title}
                              </span>
                              <span className="block truncate text-[10px] font-bold text-slate-500">
                                {!isUnlocked
                                  ? `قفل • ابتدا مرحله ${PERSIAN_DIGITS(m.id - 1)} را کامل کنید`
                                  : m.subtitle}
                              </span>
                              {(unlockedDefenderCard || unlockedEnemyName) && (
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  {unlockedDefenderCard && (
                                    <span className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[9px] font-black text-emerald-800">
                                      {isUnlocked ? "✨" : "🔒"} نیروی دفاعی: {unlockedDefenderCard.name}
                                    </span>
                                  )}
                                  {unlockedEnemyName && (
                                    <span className="rounded-md bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[9px] font-black text-rose-800">
                                      {isUnlocked ? "👾" : "🔒"} نیروی هجومی: {unlockedEnemyName}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!isUnlocked || isDailyLimitReached}
                            onClick={() => startStoryMission(m)}
                            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                              !isUnlocked
                                ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                                : isDailyLimitReached
                                ? "bg-slate-200 text-slate-400"
                                : isDone
                                ? "bg-emerald-100 text-emerald-900 active:scale-95"
                                : "bg-amber-400 text-slate-950 shadow-2xs active:scale-95"
                            }`}
                          >
                            {!isUnlocked
                              ? "🔒 قفل"
                              : isDailyLimitReached
                              ? "پایان سهمیه"
                              : isDone
                              ? "تکرار"
                              : "شروع ◄"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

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

              <div className="rounded-2xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800">
                {registeredPlayer ? `✓ پیشرفت بازی و امتیاز شما در حساب «${registeredPlayer.username}» ذخیره شد` : "✓ پیشرفت بازی و سکه‌های شما روی همین گوشی ذخیره شد"}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("leaderboard");
                    setPhase("hub");
                  }}
                  className="rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950"
                >
                  {"🏆 مشاهده رده‌بندی"}
                </button>
                <button
                  type="button"
                  disabled={isDailyLimitReached}
                  onClick={() => startEndlessBattle(gameMode === "daily" ? "daily" : "endless")}
                  className="rounded-2xl bg-sky-100 py-3 text-xs font-black text-sky-900 disabled:opacity-50"
                >
                  {isDailyLimitReached ? "پایان سهمیه امروز" : "🔄 دوباره"}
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
              {(() => {
                const nextStage = SAFIRAN_MISSIONS.find((m) => m.id === activeMission.id + 1);
                if (!nextStage) {
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("story");
                        setPhase("hub");
                      }}
                      className="w-full rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950"
                    >
                      {"🎉 پایان تمام مراحل • برگشت به لابی"}
                    </button>
                  );
                }
                return (
                  <div className="space-y-2 pt-1">
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-center text-[11px] font-black text-amber-900">
                      {`🔓 مرحله ${PERSIAN_DIGITS(nextStage.id)} («${nextStage.title}») باز شد!`}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isDailyLimitReached}
                        onClick={() => startStoryMission(nextStage)}
                        className="rounded-2xl bg-emerald-500 py-3 text-xs font-black text-white shadow active:scale-95 disabled:opacity-50"
                      >
                        {isDailyLimitReached
                          ? "پایان سهمیه امروز"
                          : `مرحله بعد (${PERSIAN_DIGITS(nextStage.id)}) ◄`}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("story");
                          setPhase("hub");
                        }}
                        className="rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950"
                      >
                        {"فهرست مراحل"}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {phase === "gameover" && (
            <div className="rounded-3xl border-2 border-white bg-white p-5 text-center shadow-xl space-y-4">
              <h2 className="text-base font-black text-slate-900">{"دشمن‌ها به خیمه رسیدن!"}</h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isDailyLimitReached}
                  onClick={() => startStoryMission(activeMission)}
                  className="rounded-2xl bg-amber-400 py-3 text-xs font-black text-slate-950 disabled:opacity-50"
                >
                  {isDailyLimitReached ? "پایان سهمیه امروز" : "تلاش دوباره"}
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
          {/* راهنمای دیالوگ‌محور و تایپی مهدیار و بابا دانا در کل قرارگاه و پایان‌ها */}
          {phase !== "welcome_steps" && (() => {
            const activeGuideKey = hubSageTopicKey || currentSageSectionKey;
            const guide = HUB_SECTION_DIALOGUES[activeGuideKey] || HUB_SECTION_DIALOGUES.hub_intro;
            const closeAndMark = () => {
              markSageSectionSeen(activeGuideKey);
              setHubSageShowMenu(false);
              setHubSageTopicKey(null);
              setHubSageMinimized(true);
            };
            const showTipAction =
              activeGuideKey === "hub_intro" && !isDailyLimitReached
                ? {
                    label: utopiaGems >= 30 ? "بریم تب شهر ◄" : `شروع مرحله ${PERSIAN_DIGITS(nextUnlockedMission.id)} ◄`,
                    run: () => {
                      closeAndMark();
                      if (utopiaGems >= 30) {
                        setActiveTab("utopia");
                      } else {
                        startStoryMission(nextUnlockedMission);
                      }
                    },
                  }
                : null;

            return (
              <SageGuideOverlay
                compact
                backdrop={!hubSageMinimized}
                minimized={hubSageMinimized}
                minimizedLabel="بابا دانا"
                sceneKey={hubSageShowMenu ? "hub_menu" : `hub_${activeGuideKey}`}
                dialogueLines={hubSageShowMenu ? undefined : guide.lines}
                speaker="baba"
                mood="welcome"
                onRestore={() => {
                  setHubSageTopicKey(currentSageSectionKey);
                  setHubSageShowMenu(false);
                  setHubSageMinimized(false);
                }}
                onDismiss={closeAndMark}
                badge={hubSageShowMenu ? "فهرست گفت‌وگوها" : guide.badge}
                title={hubSageShowMenu ? "📚 کدوم بخش یادت رفت؟" : `${guide.icon} ${guide.title}`}
                message={
                  hubSageShowMenu
                    ? "هر بخشی که می‌خوای رو بزن تا مهدیار و من دوباره خیلی ساده برات توضیح بدیم!"
                    : guide.text
                }
                tip={hubSageShowMenu ? undefined : guide.tip}
                actionLabel={hubSageShowMenu ? "بستن ◄" : showTipAction ? showTipAction.label : "فهمیدم! ◄"}
                onAction={hubSageShowMenu ? closeAndMark : showTipAction ? showTipAction.run : closeAndMark}
                secondaryLabel={hubSageShowMenu ? "► برگشت" : "📚 همه آموزش‌ها"}
                onSecondary={() => setHubSageShowMenu((v) => !v)}
                extraContent={
                  hubSageShowMenu ? (
                    <div className="space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-2">
                      <div className="grid grid-cols-2 gap-1">
                        {HUB_GUIDE_MENU_KEYS.map((mk) => {
                          const item = HUB_SECTION_DIALOGUES[mk];
                          if (!item) return null;
                          const selected = activeGuideKey === mk;
                          return (
                            <button
                              key={mk}
                              type="button"
                              onClick={() => {
                                setHubSageTopicKey(mk);
                                setHubSageShowMenu(false);
                              }}
                              className={`rounded-xl border px-2 py-1.5 text-right text-[10px] font-black transition ${
                                selected
                                  ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                                  : "border-white bg-white text-slate-700 hover:bg-amber-100"
                              }`}
                            >
                              {item.icon} {item.menuLabel}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setHubSageShowMenu(false);
                          setHubSageMinimized(true);
                          setWelcomeIdx(0);
                          setPhase("welcome_steps");
                        }}
                        className="w-full rounded-xl bg-amber-400 py-1.5 text-[10.5px] font-black text-slate-950 shadow-2xs active:scale-95"
                      >
                        {"🎭 دیدن دوباره داستان ۴ پرده‌ای مهدیار و بابا دانا"}
                      </button>
                    </div>
                  ) : null
                }
              />
            );
          })()}
        </div>
      )}

      {/* صفحه خود بازی: بدون نمایش تایمر مزاحم در صفحه نبرد */}
      {phase === "playing" && (
        <div className="fixed inset-0 z-50 h-[100dvh] w-screen overflow-hidden bg-[#090215]">
          <SafiranBattleField
            key={`${gameMode}_${activeMission.id}`}
            mission={activeMission}
            initialScore={score}
            isFirstTime={isNewUserSession}
            playTone={playTone}
            onWin={handleStoryWin}
            onLose={handleBattleLose}
            onExit={handleBattleExit}
            gameMode={gameMode}
            cityModifiers={cityModifiers}
            dailyChallenge={dailyChallenge}
            playerBestWave={bestWave}
            selectedDeck={selectedDeck}
            heroLevels={heroLevels}
            onEndlessEnd={handleEndlessEnd}
            testMode={testMode}
            onCommitStoryWin={handleCommitStoryWin}
            onVictoryNavigate={handleVictoryNavigate}
            onDeckChange={handleBattleDeckChange}
            tutorialDone={completedIds.includes(0)}
          />
          {inOvertimeGrace && (
            <div
              dir="rtl"
              className="pointer-events-none fixed top-12 sm:top-2.5 left-1/2 -translate-x-1/2 z-[58] flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-[#0b1326]/90 px-3 py-1 text-[10.5px] sm:text-[11px] font-black text-amber-200 shadow-lg backdrop-blur-xs whitespace-nowrap"
            >
              <span>{"⏳"}</span>
              <span>
                {gameMode === "story"
                  ? "آخرین مرحله امروز • فرصت اتمام:"
                  : "وقت اضافه برای اتمام موج:"}
              </span>
              <span className="tabular-nums text-white">{formatGraceClock(graceSecondsLeft)}</span>
            </div>
          )}
        </div>
      )}
      {phase !== "playing" && <AudioSettingsControl muted={muted} onToggleMute={() => setMuted((m) => !m)} />}
    </div>
  );
}

