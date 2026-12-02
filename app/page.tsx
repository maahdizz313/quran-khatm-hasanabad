"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getTodayCalendarInfo, type TodayCalendarInfo } from "@/lib/occasions";
import AiTafsirPanel from "@/components/AiTafsirPanel";

type ApiVerse = {
  assignment_id: number;
  khatm_id: number;
  khatm_number: number;
  verse_id: number;
  global_number: number;
  surah_number: number;
  ayah_number: number;
  arabic_text: string;
  translation: string | null;
};

type Stats = {
  currentKhatmAssigned: number;
  myAssigned: number;
  completedKhatms: number;
  remaining: number;
  progressPercent: number;
  khatmNumber: number | null;
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const TOTAL_VERSES = 6236;
const CHARITY_CARD_NUMBER = "5029087000546633";
const CHARITY_CARD_FORMATTED = "۵۰۲۹ - ۰۸۷۰ - ۰۰۵۴ - ۶۶۳۳";
const CHARITY_CARD_OWNER = "خیریه شهیدان";

const ARABIC_FONT =
  '"QuranLocalFont", "Amiri Quran", "Scheherazade New", "Traditional Arabic", serif';

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const SURAH_NAMES = [
  "",
  "الفاتحه", "البقره", "آل‌عمران", "النساء", "المائده",
  "الأنعام", "الأعراف", "الأنفال", "التوبه", "یونس",
  "هود", "یوسف", "الرعد", "ابراهیم", "الحجر",
  "النحل", "الإسراء", "الکهف", "مریم", "طه",
  "الأنبیاء", "الحج", "المؤمنون", "النور", "الفرقان",
  "الشعراء", "النمل", "القصص", "العنکبوت", "الروم",
  "لقمان", "السجده", "الأحزاب", "سبأ", "فاطر",
  "یس", "الصافات", "ص", "الزمر", "غافر",
  "فصلت", "الشوری", "الزخرف", "الدخان", "الجاثیه",
  "الأحقاف", "محمد", "الفتح", "الحجرات", "ق",
  "الذاریات", "الطور", "النجم", "القمر", "الرحمن",
  "الواقعه", "الحدید", "المجادله", "الحشر", "الممتحنه",
  "الصف", "الجمعه", "المنافقون", "التغابن", "الطلاق",
  "التحریم", "الملک", "القلم", "الحاقه", "المعارج",
  "نوح", "الجن", "المزمل", "المدثر", "القیامه",
  "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس",
  "التکویر", "الإنفطار", "المطففین", "الإنشقاق", "البروج",
  "الطارق", "الأعلی", "الغاشیه", "الفجر", "البلد",
  "الشمس", "اللیل", "الضحی", "الشرح", "التین",
  "العلق", "القدر", "البینه", "الزلزله", "العادیات",
  "القارعه", "التکاثر", "العصر", "الهمزه", "الفیل",
  "قریش", "الماعون", "الکوثر", "الکافرون", "النصر",
  "المسد", "الإخلاص", "الفلق", "الناس",
];

const STARS = Array.from({ length: 85 }).map((_, i) => {
  const centerBias = Math.sin(i * 11.7) * Math.cos(i * 19.3);
  const leftPos = 50 + centerBias * 38;
  return {
    id: `star-${i}`,
    left: `${leftPos}vw`,
    top: `${(i * 29.5) % 155}vh`,
    size: (i % 2) + 1.5,
    speed: ((i % 3) + 1) * 0.13,
    opacity: ((i * 9) % 50) / 100 + 0.35,
  };
});

const FLOATING_GOLD_STARS = [
  { id: 1, top: "6%", left: "8%", size: 22, speedY: -0.14, speedX: 0.03, rotateDir: 1, baseRot: 12 },
  { id: 2, top: "8%", right: "10%", size: 26, speedY: -0.18, speedX: -0.04, rotateDir: -1, baseRot: -18 },
  { id: 3, top: "28%", left: "5%", size: 18, speedY: -0.12, speedX: 0.03, rotateDir: 1, baseRot: 28 },
  { id: 4, top: "32%", right: "6%", size: 20, speedY: -0.15, speedX: -0.03, rotateDir: -1, baseRot: 10 },
  { id: 5, top: "66%", left: "7%", size: 20, speedY: -0.15, speedX: 0.03, rotateDir: -1, baseRot: -14 },
  { id: 6, top: "70%", right: "8%", size: 24, speedY: -0.18, speedX: -0.04, rotateDir: 1, baseRot: 22 },
  { id: 7, top: "88%", left: "12%", size: 18, speedY: -0.13, speedX: 0.03, rotateDir: 1, baseRot: -20 },
  { id: 8, top: "90%", right: "12%", size: 18, speedY: -0.14, speedX: -0.03, rotateDir: -1, baseRot: 16 },
];

function QuranIllustration({ className = "h-20 w-20" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rehlGrad" x1="20" y1="68" x2="100" y2="105" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#F59E0B" /><stop offset="50%" stopColor="#D97706" /><stop offset="100%" stopColor="#78350F" /></linearGradient>
        <linearGradient id="coverGrad" x1="14" y1="30" x2="106" y2="82" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#A855F7" /><stop offset="100%" stopColor="#4C1D95" /></linearGradient>
        <linearGradient id="pageLeft" x1="18" y1="26" x2="60" y2="74" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#FFFFFF" /><stop offset="100%" stopColor="#E9D5FF" /></linearGradient>
        <linearGradient id="pageRight" x1="102" y1="26" x2="60" y2="74" gradientUnits="userSpaceOnUse"><stop offset="0%" stopColor="#F3E8FF" /><stop offset="100%" stopColor="#DDD6FE" /></linearGradient>
      </defs>
      <path d="M28 102L60 74L92 102H78L60 86L42 102H28Z" fill="url(#rehlGrad)" />
      <path d="M20 68L60 84L100 68L95 76L60 90L25 76L20 68Z" fill="#B45309" />
      <path d="M14 34C32 30 48 34 60 44C72 34 88 30 106 34L102 74C86 70 72 74 60 82C48 74 34 70 18 74L14 34Z" fill="url(#coverGrad)" />
      <path d="M18 28C34 24 48 28 60 39V76C48 67 34 64 20 68L18 28Z" fill="url(#pageLeft)" />
      <path d="M102 28C86 24 72 28 60 39V76C72 67 86 64 100 68L102 28Z" fill="url(#pageRight)" />
      <path d="M26 39C36 37 45 39 53 45" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      <path d="M26 48C36 46 45 48 53 54" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
      <path d="M26 57C36 55 45 57 53 63" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
      <path d="M94 39C84 37 75 39 67 45" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      <path d="M94 48C84 46 75 48 67 54" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
      <path d="M94 57C84 55 75 57 67 63" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
      <path d="M60 10L62.2 15.8L68 18L62.2 20.2L60 26L57.8 20.2L52 18L57.8 15.8L60 10Z" fill="#FDE047" />
    </svg>
  );
}

function TulipIllustration({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tulipPetalCenter" x1="32" y1="8" x2="32" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <linearGradient id="tulipPetalSide" x1="16" y1="14" x2="48" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id="tulipStem" x1="32" y1="36" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
      </defs>
      <path d="M32 52C24 49 18 42 18 35C24 38 29 44 32 50Z" fill="#10B981" />
      <path d="M32 50C40 47 46 40 46 33C40 36 35 42 32 48Z" fill="#059669" />
      <path d="M32 36V56" stroke="url(#tulipStem)" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M32 8C26 16 24 26 27 36H37C40 26 38 16 32 8Z" fill="url(#tulipPetalCenter)" />
      <path d="M21 15C19 24 22 34 29 37C28 28 25 20 21 15Z" fill="url(#tulipPetalSide)" />
      <path d="M43 15C45 24 42 34 35 37C36 28 39 20 43 15Z" fill="url(#tulipPetalSide)" />
      <path d="M32 2L33.2 5.2L36.5 6.5L33.2 7.8L32 11L30.8 7.8L27.5 6.5L30.8 5.2L32 2Z" fill="#FDE047" />
    </svg>
  );
}

function SadaghahIllustration({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="boxSideLeft" x1="10" y1="28" x2="26" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <linearGradient id="boxFrontRight" x1="26" y1="24" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="55%" stopColor="#047857" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id="roofLeft" x1="12" y1="16" x2="36" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="coinGold" x1="34" y1="6" x2="46" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      <path d="M12 31L26 36V54L12 48V31Z" fill="url(#boxSideLeft)" />
      <path d="M13 36L25 40.5M13 41L25 45.5M13 46L25 50.5" stroke="#022C22" strokeWidth="1" opacity="0.45" />

      <path d="M26 36L40 20L53 33V50L26 54V36Z" fill="url(#boxFrontRight)" />

      <path d="M31 32H48M29 37H50" stroke="#022C22" strokeWidth="1.1" opacity="0.4" />
      <path d="M35 28V32M40 25V32M45 28V32M33 32V37M38 32V37M43 32V37M48 32V37" stroke="#022C22" strokeWidth="1.1" opacity="0.4" />

      <path d="M9 30L25 16L40 20L26 36L9 30Z" fill="url(#roofLeft)" />
      <path d="M14 26L28 31M18 22.5L32 27.5M22 19L36 24" stroke="#064E3B" strokeWidth="1.2" opacity="0.55" />
      <path d="M17 23L32 18M21 28L36 22" stroke="#064E3B" strokeWidth="1" opacity="0.4" />

      <path d="M40 20L55 33.5L53 35.5L40 23.5L26 37.5L24.5 36L40 20Z" fill="#6EE7B7" opacity="0.85" />

      <rect x="35.5" y="25.5" width="9" height="2.4" rx="1.2" fill="#022C22" />
      <rect x="35.5" y="27.5" width="9" height="1" rx="0.5" fill="#6EE7B7" opacity="0.7" />

      <circle cx="40" cy="12" r="5.2" fill="url(#coinGold)" />
      <circle cx="40" cy="12" r="3.6" stroke="#FEF9C3" strokeWidth="0.9" opacity="0.75" />
      <path d="M40 9.8V14.2M37.8 12H42.2" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />

      <path d="M48 7L48.9 9.1L51 10L48.9 10.9L48 13L47.1 10.9L45 10L47.1 9.1L48 7Z" fill="#FDE047" />
    </svg>
  );
}

function GoldenFourPointStar({ size, uid }: { size: number; uid: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`goldStarGrad-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="55%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <path
        d="M16 2L19.6 12.4L30 16L19.6 19.6L16 30L12.4 19.6L2 16L12.4 12.4L16 2Z"
        fill={`url(#goldStarGrad-${uid})`}
      />
    </svg>
  );
}

export default function HomePage() {
  const [calendarInfo, setCalendarInfo] = useState<TodayCalendarInfo | null>(null);

  const [verseHistory, setVerseHistory] = useState<ApiVerse[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);

  const verse = currentIndex >= 0 ? verseHistory[currentIndex] ?? null : null;
  const canGoBack = currentIndex > 0;
  const isViewingPrevious = currentIndex >= 0 && currentIndex < verseHistory.length - 1;

  const [stats, setStats] = useState<Stats | null>(null);

  const [showQuran, setShowQuran] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [showSadaghah, setShowSadaghah] = useState(false);

  const [loadingVerse, setLoadingVerse] = useState(false);
  const [error, setError] = useState("");
  const [showTranslation, setShowTranslation] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlayingTranslation, setIsPlayingTranslation] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  const [copiedCard, setCopiedCard] = useState(false);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isExited, setIsExited] = useState(false);

  const requestInProgress = useRef(false);
  const hasInitializedUserSession = useRef(false);
  const sadaghahSectionRef = useRef<HTMLElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const translationAudioRef = useRef<HTMLAudioElement | null>(null);
  const verseCardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setCalendarInfo(getTodayCalendarInfo(new Date()));
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      setIsStandalone(standalone);

      const ua = navigator.userAgent || "";
      const inApp = /Eitaa|Telegram|Rubika|Bale|Instagram|FBAN|FBAV|wv/i.test(ua);
      setIsInAppBrowser(inApp);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowInstallGuide(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
    }
    if (translationAudioRef.current) {
      translationAudioRef.current.pause();
      translationAudioRef.current.currentTime = 0;
      setIsPlayingTranslation(false);
    }
  }, [verse]);

  const loadStats = useCallback(async () => {
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      const result = await response.json();
      if (response.ok && result.success) {
        setStats(result.stats);
      }
    } catch {}
  }, []);

  const scrollToVerseTop = () => {
    if (verseCardRef.current) {
      verseCardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handlePreviousVerse = () => {
    if (currentIndex <= 0) return;
    setError("");
    setShowTranslation(false);
    setCurrentIndex((prev) => prev - 1);
    scrollToVerseTop();
  };

  const getNextVerse = useCallback(async () => {
    if (requestInProgress.current) return;

    if (currentIndex < verseHistory.length - 1) {
      setError("");
      setShowTranslation(false);
      setCurrentIndex((prev) => prev + 1);
      scrollToVerseTop();
      return;
    }

    requestInProgress.current = true;
    setLoadingVerse(true);
    setError("");
    setShowTranslation(false);

    try {
      const response = await fetch("/api/verses/next", {
        method: "POST",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.verse) {
        throw new Error(result.message || "دریافت آیه بعدی ناموفق بود.");
      }
      const nextVerse = result.verse as ApiVerse;
      setVerseHistory((prev) => {
        const updated = [...prev, nextVerse];
        setCurrentIndex(updated.length - 1);
        return updated;
      });
      setTimeout(() => void loadStats(), 250);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت آیه");
    } finally {
      requestInProgress.current = false;
      setLoadingVerse(false);
    }
  }, [currentIndex, verseHistory.length, loadStats]);

  // بررسی هوشمند کاربر هنگام زدن دکمه تلاوت قرآن:
  // ۱. اگر کاربر سابقه قبلی دارد -> خوش‌آمدگویی رد می‌شود، سابقه در تاریخچه ذخیره می‌شود و بلافاصله آیه جدید دریافت می‌شود.
  // ۲. اگر کاربر اولین بار است وارد می‌شود -> صفحه خوش‌آمدگویی نمایش داده می‌شود.
  const initializeQuranForUser = useCallback(async () => {
    if (hasInitializedUserSession.current) return;
    hasInitializedUserSession.current = true;
    setLoadingVerse(true);

    try {
      const res = await fetch("/api/verses/history", { cache: "no-store" });
      const data = await res.json();
      const pastVerses: ApiVerse[] =
        res.ok && data.success && Array.isArray(data.verses) ? data.verses : [];

      if (pastVerses.length > 0) {
        // کاربر قبلاً بوده: بدون نمایش خوش‌آمدگویی، درجا آیه جدید را دریافت کن
        setShowWelcome(false);
        setVerseHistory(pastVerses);
        setCurrentIndex(pastVerses.length - 1);
        setLoadingVerse(false);
        void getNextVerse();
      } else {
        // اولین ورود کاربر: صفحه خوش‌آمدگویی نمایش داده شود
        setShowWelcome(true);
        setLoadingVerse(false);
      }
    } catch {
      setShowWelcome(true);
      setLoadingVerse(false);
    }
  }, [getNextVerse]);

  const handleToggleQuranSection = () => {
    if (showQuran) {
      setShowQuran(false);
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      if (translationAudioRef.current) {
        translationAudioRef.current.pause();
        setIsPlayingTranslation(false);
      }
      return;
    }

    setShowQuran(true);
    void loadStats();
    void initializeQuranForUser();
    setTimeout(() => {
      verseCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 120);
  };

  const handleStartKhatm = () => {
    setShowWelcome(false);
    void getNextVerse();
  };

  const handleToggleSadaghahSection = () => {
    const nextState = !showSadaghah;
    setShowSadaghah(nextState);
    if (nextState) {
      setTimeout(() => {
        sadaghahSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 120);
    }
  };

  const handleCopyCardNumber = async () => {
    try {
      await navigator.clipboard.writeText(CHARITY_CARD_NUMBER);
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 3000);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = CHARITY_CARD_NUMBER;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 3000);
    }
  };

  const handleAddToHomeScreen = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } else {
      setCopiedLink(false);
      setShowInstallGuide(true);
    }
  };

  const handleCopySiteUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    } catch {}
  };

  const handleConfirmExit = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (translationAudioRef.current) {
      translationAudioRef.current.pause();
      translationAudioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setIsPlayingTranslation(false);
    setShowExitConfirm(false);

    try {
      window.open("", "_self");
      window.close();
    } catch {}

    setIsExited(true);
  };

  const toggleAudio = () => {
    if (!verse) return;

    if (translationAudioRef.current && isPlayingTranslation) {
      translationAudioRef.current.pause();
      setIsPlayingTranslation(false);
    }

    const surahStr = String(verse.surah_number).padStart(3, "0");
    const ayahStr = String(verse.ayah_number).padStart(3, "0");
    const audioUrl = `https://everyayah.com/data/Parhizgar_48kbps/${surahStr}${ayahStr}.mp3`;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => setIsPlaying(false);
      audioRef.current.onerror = () => {
        setIsPlaying(false);
        setError("در حال حاضر پخش صوتی در دسترس نیست؛ تلاوت متنی فعال است.");
      };
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setError("");
      if (audioRef.current.src !== audioUrl) {
        audioRef.current.src = audioUrl;
      }
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
          setError("در حال حاضر پخش صوتی در دسترس نیست؛ تلاوت متنی فعال است.");
        });
    }
  };

  const toggleTranslationAudio = () => {
    if (!verse) return;

    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    const surahStr = String(verse.surah_number).padStart(3, "0");
    const ayahStr = String(verse.ayah_number).padStart(3, "0");
    const translationAudioUrl = `https://everyayah.com/data/translations/Fooladvand_Hedayatfar_40Kbps/${surahStr}${ayahStr}.mp3`;

    if (!translationAudioRef.current) {
      translationAudioRef.current = new Audio();
      translationAudioRef.current.onended = () => setIsPlayingTranslation(false);
      translationAudioRef.current.onerror = () => {
        setIsPlayingTranslation(false);
        setError("در حال حاضر صوت ترجمه در دسترس نیست؛ متن ترجمه در زیر قابل مطالعه است.");
      };
    }

    if (isPlayingTranslation) {
      translationAudioRef.current.pause();
      setIsPlayingTranslation(false);
    } else {
      setError("");
      if (translationAudioRef.current.src !== translationAudioUrl) {
        translationAudioRef.current.src = translationAudioUrl;
      }
      translationAudioRef.current
        .play()
        .then(() => {
          setIsPlayingTranslation(true);
        })
        .catch(() => {
          setIsPlayingTranslation(false);
          setError("در حال حاضر صوت ترجمه در دسترس نیست؛ متن ترجمه در زیر قابل مطالعه است.");
        });
    }
  };

  const progress = stats?.progressPercent ?? 0;
  const currentSurahName = verse ? SURAH_NAMES[verse.surah_number] || `شماره ${verse.surah_number}` : "";
  const displayedTranslation = verse?.translation || "";

  const statsCards = useMemo(
    () => [
      { label: "آیات ختم جاری", value: stats ? PERSIAN_DIGITS(stats.currentKhatmAssigned) : "—", badge: "📖" },
      { label: "سهم تلاوت شما", value: stats ? PERSIAN_DIGITS(stats.myAssigned) : "—", badge: "⭐" },
      { label: "ختم‌های کامل‌شده", value: stats ? PERSIAN_DIGITS(stats.completedKhatms) : "—", badge: "🌙" },
      { label: "آیات باقی‌مانده", value: stats ? PERSIAN_DIGITS(stats.remaining) : "—", badge: "✨" },
    ],
    [stats]
  );

  if (isExited) {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="flex min-h-screen flex-col items-center justify-center bg-[#090215] p-6 text-center text-slate-100"
      >
        <div className="w-full max-w-sm rounded-[32px] border border-white/15 bg-[#140a2a]/95 p-8 shadow-2xl">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border border-purple-400/30 bg-purple-950/60">
            <QuranIllustration className="h-14 w-14" />
          </div>
          <h2 className="text-xl font-black text-white">از برنامه خارج شدید</h2>
          <p className="mt-2.5 text-xs leading-6 text-purple-200/80">
            تلاوت‌های شما با موفقیت در سامانه ثبت شده است. اجرکم عندالله 🤲
          </p>
          <p className="mt-4 text-[11px] text-purple-300/60">
            می‌توانید این صفحه را ببندید یا مجدداً وارد شوید.
          </p>
          <button
            type="button"
            onClick={() => {
              setIsExited(false);
              setShowQuran(false);
              setShowSadaghah(false);
            }}
            className="mt-6 w-full rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 py-3 text-xs font-black text-white shadow-lg transition hover:opacity-95"
          >
            ورود مجدد به پویش ✨
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-pink-500 selection:text-white pb-8"
    >
      {/* آسمان پرستاره */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {STARS.map((star) => (
          <div
            key={star.id}
            className="absolute rounded-full bg-white"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity,
              transform: `translate3d(0, ${-(scrollY * star.speed)}px, 0)`,
              willChange: "transform",
            }}
          />
        ))}
      </div>

      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-gradient-to-b from-purple-600/25 via-indigo-600/15 to-transparent blur-[100px] pointer-events-none" />

      <div className="relative z-10">
        {/* نوار ابزار مدرن بالای صفحه */}
        <nav className="mx-auto flex max-w-xl items-center justify-between gap-2.5 px-4 pt-3 sm:px-6">
          {!isStandalone ? (
            <button
              type="button"
              onClick={() => void handleAddToHomeScreen()}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-purple-900/50 to-pink-600/25 px-3 py-2 text-xs font-black text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.2)] backdrop-blur-xl transition-all duration-300 hover:scale-[1.03] hover:border-amber-300/80 active:scale-[0.97]"
            >
              <span className="relative z-10 flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-sm">
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="2" width="14" height="20" rx="3" />
                  <path d="M12 18h.01" />
                  <path d="M12 7v6m0 0-2.5-2.5M12 13l2.5-2.5" />
                </svg>
              </span>
              <span className="relative z-10 tracking-wide">افزودن به صفحه اصلی</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-950/60 px-3 py-1.5 text-[11px] font-extrabold text-emerald-200 shadow-sm backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>نسخه اپلیکیشن فعال</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-xl border border-rose-400/35 bg-gradient-to-r from-rose-950/70 via-purple-950/60 to-rose-900/40 px-3 py-2 text-xs font-black text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.18)] backdrop-blur-xl transition-all duration-300 hover:scale-[1.03] hover:border-rose-400/80 hover:text-white active:scale-[0.97]"
          >
            <span className="relative z-10">خروج</span>
            <span className="relative z-10 flex h-5 w-5 items-center justify-center rounded-md bg-rose-500/20 text-rose-300 transition-transform duration-300 group-hover:bg-rose-500 group-hover:text-white">
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </span>
          </button>
        </nav>

        <header className="px-4 pt-3 pb-4 text-center sm:pt-4 sm:pb-5">
          {/* کتیبه نورانی سلام به ساحت امام زمان (عج) */}
          <div className="mb-2.5 flex justify-center">
            <div className="relative inline-flex w-full max-w-[335px] sm:max-w-[380px] items-center justify-center gap-2 rounded-full border border-amber-300/35 bg-gradient-to-r from-purple-950/75 via-indigo-950/85 to-purple-950/75 px-4 py-1.5 shadow-[0_0_20px_rgba(251,191,36,0.18)] backdrop-blur-md">
              <span className="text-xs text-amber-300/90">✦</span>
              <p
                lang="ar"
                dir="rtl"
                className="bg-gradient-to-l from-amber-200 via-yellow-100 to-amber-300 bg-clip-text text-lg font-bold tracking-wide text-transparent drop-shadow-[0_2px_10px_rgba(251,191,36,0.35)] sm:text-xl"
                style={{ fontFamily: ARABIC_FONT }}
              >
                السَّلَامُ عَلَيْكَ يَا بَقِيَّةَ اللَّه
              </p>
              <span className="text-xs text-amber-300/90">✦</span>
            </div>
          </div>

          {/* باکس تقویم روزانه */}
          {calendarInfo && (
            <div className="mx-auto mb-4 w-full max-w-[335px] sm:max-w-[380px] overflow-hidden rounded-2xl border border-purple-400/30 bg-gradient-to-b from-[#1a0d36]/95 to-[#120724]/95 p-3 text-center shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-xl">
              <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-black text-white">
                <span className="text-sm sm:text-base">🗓️</span>
                <span>{calendarInfo.persianFullText}</span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] font-extrabold">
                <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 py-1.5 px-2 text-amber-200 shadow-inner">
                  {calendarInfo.hijriFullText}
                </div>
                <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 py-1.5 px-2 text-sky-200 shadow-inner">
                  {calendarInfo.gregorianFullText}
                </div>
              </div>

              {calendarInfo.occasionText && (
                <div className="mt-2 rounded-xl border border-pink-400/35 bg-gradient-to-r from-purple-950/80 via-pink-950/50 to-purple-950/80 px-2.5 py-1.5 text-[11px] font-extrabold text-pink-200 shadow-sm">
                  <span>✨ مناسبت روز: </span>
                  <span className="text-white">{calendarInfo.occasionText}</span>
                </div>
              )}

              {calendarInfo.martyrEvents.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {calendarInfo.martyrEvents.map((ev) => {
                    const isBirth = ev.type === "birth";
                    const targetUrl = `/shohada?martyr=${ev.martyr.id}`;
                    return (
                      <Link
                        key={`${ev.martyr.id}-${ev.type}`}
                        href={targetUrl}
                        className={`group flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-right transition-all duration-300 hover:scale-[1.01] active:scale-[0.98] ${
                          isBirth
                            ? "border-amber-400/60 bg-gradient-to-l from-amber-500/25 via-purple-950/80 to-amber-500/15 text-amber-100"
                            : "border-rose-400/60 bg-gradient-to-l from-rose-600/25 via-purple-950/80 to-rose-500/15 text-rose-100"
                        }`}
                      >
                        <div className="flex items-start gap-1.5 text-[11px] font-extrabold leading-4">
                          <span className="text-xs">🌷</span>
                          <span>
                            امروز سالروز {isBirth ? "ولادت" : "شهادت"}{" "}
                            <span className="text-amber-300 underline decoration-amber-300/60 underline-offset-2">
                              «{ev.martyr.name}»
                            </span>{" "}
                            است. برای شادی روح مطهرش صلوات 🤲
                          </span>
                        </div>
                        <span className="shrink-0 text-xs font-black text-amber-300 transition-transform duration-300 group-hover:-translate-x-1">
                          ←
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ردیف ۳ تایی متقارن */}
          <div className="mx-auto mb-3.5 flex max-w-sm items-center justify-center gap-3 sm:gap-4">
            <Link
              href="/shohada"
              className="group relative flex h-22 w-22 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-3xl bg-gradient-to-tr from-amber-600 via-rose-500 to-amber-300 p-[2px] shadow-[0_0_20px_rgba(245,158,11,0.28)] transition-all duration-300 hover:scale-105 active:scale-95"
            >
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-[22px] bg-[#120724] px-1 shadow-inner">
                <TulipIllustration className="h-9 w-9 sm:h-10 sm:w-10 transition-transform duration-300 group-hover:scale-110" />
                <span className="text-[11px] font-black text-amber-200 group-hover:text-white transition-colors">
                  یادمان شهدا
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleToggleQuranSection}
              aria-expanded={showQuran}
              className={`group relative flex h-22 w-22 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-3xl bg-gradient-to-tr from-purple-700 via-indigo-600 to-pink-500 p-[2px] transition-all duration-300 hover:scale-105 active:scale-95 ${
                showQuran
                  ? "shadow-[0_0_30px_rgba(236,72,153,0.65)] scale-[1.03]"
                  : "shadow-[0_0_20px_rgba(168,85,247,0.35)]"
              }`}
            >
              <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-[22px] bg-[#120724] px-1 shadow-inner">
                <QuranIllustration className="h-10 w-10 sm:h-12 sm:w-12 transition-transform duration-300 group-hover:scale-110" />
                <span className="text-[11px] font-black text-pink-200 group-hover:text-white transition-colors">
                  {showQuran ? "بستن قرآن" : "تلاوت قرآن"}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleToggleSadaghahSection}
              aria-expanded={showSadaghah}
              className={`group relative flex h-22 w-22 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-3xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-amber-300 p-[2px] transition-all duration-300 hover:scale-105 active:scale-95 ${
                showSadaghah
                  ? "shadow-[0_0_30px_rgba(16,185,129,0.65)] scale-[1.03]"
                  : "shadow-[0_0_20px_rgba(16,185,129,0.28)]"
              }`}
            >
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-[22px] bg-[#120724] px-1 shadow-inner">
                <SadaghahIllustration className="h-9 w-9 sm:h-10 sm:w-10 transition-transform duration-300 group-hover:scale-110" />
                <span className="text-[11px] font-black text-emerald-200 group-hover:text-white transition-colors">
                  {showSadaghah ? "بستن صدقه" : "پرداخت صدقه"}
                </span>
              </div>
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-purple-950/80 border border-purple-500/30 text-purple-200 text-[11px] font-bold mb-2 shadow-sm">
            <span>✨</span>
            <span>
              پایگاه بسیج شهیدان{" "}
              <span className="bg-gradient-to-l from-amber-200 via-yellow-300 to-amber-400 bg-clip-text font-black text-transparent">
                حسن‌آباد خالصه
              </span>
            </span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl drop-shadow-md">
            آیه به آیه تا آسمان
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-purple-300/80 font-medium">
            پویش ختم آیه‌ای قرآن کریم
          </p>
        </header>

        <main className="mx-auto max-w-xl px-4 sm:px-6">
          {/* ۱. بخش کشویی فید تلاوت قرآن + وضعیت ختم قرآن */}
          <div
            style={{
              display: "grid",
              gridTemplateRows: showQuran ? "1fr" : "0fr",
              opacity: showQuran ? 1 : 0,
              marginBottom: showQuran ? "1.25rem" : "0px",
              transform: showQuran ? "translateY(0) scale(1)" : "translateY(-14px) scale(0.97)",
              transition: "all 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className={showQuran ? "" : "pointer-events-none"}
          >
            <div className="overflow-hidden p-1 space-y-5">
              <section ref={verseCardRef} className="relative group scroll-mt-4">
                <div className="absolute -inset-1 rounded-[32px] bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 opacity-35 blur-lg transition duration-500 group-hover:opacity-70" />
                <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-[#140a2a]/95 p-5 shadow-2xl sm:p-8">
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    {FLOATING_GOLD_STARS.map((star) => {
                      const translateY = scrollY * star.speedY;
                      const translateX = Math.sin(scrollY * 0.006 + star.id) * 8 + scrollY * star.speedX;
                      const rotate = star.baseRot + scrollY * 0.08 * star.rotateDir;
                      return (
                        <div
                          key={star.id}
                          style={{
                            top: star.top,
                            left: star.left,
                            right: star.right,
                            transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotate}deg)`,
                            willChange: "transform",
                          }}
                          className="absolute opacity-75"
                        >
                          <GoldenFourPointStar size={star.size} uid={star.id} />
                        </div>
                      );
                    })}
                  </div>

                  {showWelcome && !loadingVerse ? (
                    <div className="relative z-10 text-center">
                      <div className="mb-2 flex justify-end">
                        <button
                          type="button"
                          onClick={handleToggleQuranSection}
                          title="بستن بخش قرآن"
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xs font-bold text-purple-200 transition hover:border-pink-400/50 hover:bg-pink-500/20 hover:text-white"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="mx-auto mb-3.5 flex h-20 w-20 items-center justify-center rounded-3xl border border-purple-400/30 bg-gradient-to-br from-purple-700/35 via-indigo-900/50 to-pink-600/25 shadow-inner">
                        <QuranIllustration className="h-14 w-14" />
                      </div>

                      <h2 className="text-lg font-black text-white sm:text-2xl">
                        به پویش ختم همگانی قرآن خوش آمدید
                      </h2>
                      <p className="mt-2 text-xs leading-6 text-purple-100/90 sm:text-sm sm:leading-7">
                        در این سامانه، قرآن کریم به صورت <span className="font-extrabold text-pink-300">آیه به آیه</span> میان علاقه‌مندان توزیع می‌شود تا همگی در ثواب یک ختم کامل قرآن کریم شریک شویم.
                      </p>

                      <div className="mt-3.5 rounded-2xl border border-purple-500/25 bg-black/35 p-3.5 text-right text-xs leading-6 text-purple-200/85 space-y-1.5">
                        <p className="flex items-center gap-2"><span className="text-pink-400">✦</span><span>با زدن دکمه زیر، یک آیه از قرآن کریم به نام شما ثبت و نمایش داده می‌شود.</span></p>
                        <p className="flex items-center gap-2"><span className="text-pink-400">✦</span><span>امکان پخش تلاوت صوتی، ترجمه و تدبر هوشمند در آیه فراهم است.</span></p>
                      </div>

                      <div className="mt-5 flex justify-center">
                        <button
                          type="button"
                          onClick={handleStartKhatm}
                          className="group relative flex w-full max-w-xs items-center justify-center hover:scale-[1.03] active:scale-[0.97] transition-all duration-300"
                        >
                          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 opacity-50 blur-lg transition duration-500 group-hover:opacity-100 animate-pulse" />
                          <div className="relative flex min-h-[50px] w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 px-6 py-3 text-sm sm:text-base font-black text-white shadow-xl border border-white/10">
                            <span className="relative z-10 flex items-center gap-2 drop-shadow-md">
                              شروع تلاوت و دریافت آیه 🌟
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-10">
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span className="w-8" />
                        <span className="text-xs font-extrabold tracking-wide text-pink-400 text-center">
                          {isViewingPrevious
                            ? "✦ در حال مشاهده آیه قبلی از تاریخچه ✦"
                            : "✦ آیه جدید اختصاص‌یافته به شما ✦"}
                        </span>
                        <button
                          type="button"
                          onClick={handleToggleQuranSection}
                          title="بستن بخش قرآن"
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xs font-bold text-purple-200 transition hover:border-pink-400/50 hover:bg-pink-500/20 hover:text-white"
                        >
                          ✕
                        </button>
                      </div>

                      {loadingVerse ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <div className="relative flex h-24 w-24 items-center justify-center">
                            <div className="absolute inset-0 animate-spin rounded-full border-2 border-dashed border-pink-400/70 border-t-amber-300 border-r-purple-400" />
                            <div className="animate-[spin_5s_linear_infinite]"><QuranIllustration className="h-16 w-16" /></div>
                          </div>
                          <p className="mt-4 text-xs sm:text-sm font-bold text-purple-200 animate-pulse">در حال دریافت آیه نورانی جدید از کلام وحی...</p>
                        </div>
                      ) : verse ? (
                        <div>
                          {/* نام سوره و شماره آیه */}
                          <div className="mb-3.5 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                            <span className="rounded-xl border border-purple-500/30 bg-purple-900/60 px-3.5 py-1.5 text-purple-200 shadow-sm">سوره مبارکه {currentSurahName}</span>
                            <span className="rounded-xl border border-pink-500/30 bg-pink-950/50 px-3.5 py-1.5 text-pink-300 shadow-sm">آیه {PERSIAN_DIGITS(verse.ayah_number)}</span>
                          </div>

                          {/* متن عربی آیه */}
                          <div className="relative mx-auto my-3 rounded-2xl border border-white/15 bg-black/55 px-5 py-6 shadow-inner sm:px-7 sm:py-8">
                            <p lang="ar" dir="rtl" className="text-center text-[1.8rem] leading-[2.6] text-white sm:text-[2.45rem] sm:leading-[2.45]" style={{ fontFamily: ARABIC_FONT }}>
                              {verse.arabic_text}
                              <span className="mr-3 inline-block text-xl text-pink-400 sm:text-2xl">﴿{PERSIAN_DIGITS(verse.ayah_number)}﴾</span>
                            </p>
                          </div>

                          {/* ردیف اول زیر آیه: دکمه دم دست «دریافت آیه بعدی» */}
                          <div className="mt-4 flex flex-col items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void getNextVerse()}
                              disabled={loadingVerse}
                              className="group relative flex w-full items-center justify-center hover:scale-[1.02] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 transition-all duration-300"
                            >
                              <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 opacity-55 blur-md transition duration-500 group-hover:opacity-100" />
                              <div className="relative flex min-h-[48px] w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 px-6 py-3 text-sm sm:text-base font-black text-white shadow-xl border border-white/15">
                                <span className="relative z-10 flex items-center gap-2 drop-shadow-md">
                                  {isViewingPrevious ? (
                                    <>بازگشت به ادامه تلاوت <span>←</span></>
                                  ) : (
                                    <>دریافت آیه بعدی <span>✨</span></>
                                  )}
                                </span>
                              </div>
                            </button>

                            {canGoBack && (
                              <button
                                type="button"
                                onClick={handlePreviousVerse}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-bold text-purple-200/85 transition hover:border-purple-400/40 hover:bg-white/10 hover:text-white active:scale-95"
                              >
                                <span>→</span>
                                <span>بازگشت به آیه قبلی</span>
                              </button>
                            )}
                          </div>

                          {/* ردیف دوم زیر آیه: ترجمه + تدبر + پخش تلاوت در یک خط مرتب */}
                          <AiTafsirPanel
                            surahNumber={verse.surah_number}
                            ayahNumber={verse.ayah_number}
                            globalNumber={verse.global_number}
                            surahName={currentSurahName}
                            arabicText={verse.arabic_text}
                            translation={verse.translation}
                            renderTrigger={(toggleTafsir, isTafsirOpen) => (
                              <div className="mt-3.5 grid grid-cols-3 gap-2">
                                {/* ۱. دکمه ترجمه */}
                                <button
                                  type="button"
                                  onClick={() => setShowTranslation((prev) => !prev)}
                                  aria-expanded={showTranslation}
                                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] sm:text-xs font-extrabold shadow-sm transition-all duration-200 active:scale-[0.97] ${
                                    showTranslation
                                      ? "border-pink-400/70 bg-pink-950/70 text-white"
                                      : "border-purple-400/30 bg-purple-950/75 text-purple-200 hover:border-pink-400/50 hover:text-white"
                                  }`}
                                >
                                  <span>ترجمه</span>
                                  <span
                                    style={{
                                      transform: showTranslation ? "rotate(180deg)" : "rotate(0deg)",
                                      transition: "transform 0.35s ease",
                                    }}
                                    className="inline-block text-[9px] text-pink-400"
                                  >
                                    ▼
                                  </span>
                                </button>

                                {/* ۲. دکمه تدبر */}
                                <button
                                  type="button"
                                  onClick={toggleTafsir}
                                  aria-expanded={isTafsirOpen}
                                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] sm:text-xs font-extrabold shadow-sm transition-all duration-200 active:scale-[0.97] ${
                                    isTafsirOpen
                                      ? "border-cyan-400/80 bg-cyan-950/80 text-white shadow-[0_0_15px_rgba(34,211,238,0.25)]"
                                      : "border-cyan-400/35 bg-gradient-to-r from-cyan-950/70 to-indigo-950/70 text-cyan-200 hover:border-cyan-300/70 hover:text-white"
                                  }`}
                                >
                                  <span>تدبر</span>
                                  <span className="text-xs">✨</span>
                                </button>

                                {/* ۳. دکمه پخش تلاوت */}
                                <button
                                  type="button"
                                  onClick={toggleAudio}
                                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] sm:text-xs font-extrabold shadow-sm transition-all duration-200 active:scale-[0.97] ${
                                    isPlaying
                                      ? "border-emerald-400/70 bg-emerald-900/85 text-emerald-100"
                                      : "border-sky-400/30 bg-sky-950/75 text-sky-200 hover:border-sky-400/60 hover:text-white"
                                  }`}
                                >
                                  <span>{isPlaying ? "توقف" : "پخش تلاوت"}</span>
                                  <span className="text-xs">{isPlaying ? "⏸️" : "🎧"}</span>
                                </button>
                              </div>
                            )}
                          >
                            {/* کادر کشویی ترجمه آیه */}
                            <div
                              style={{
                                display: "grid",
                                gridTemplateRows: showTranslation ? "1fr" : "0fr",
                                opacity: showTranslation ? 1 : 0,
                                marginTop: showTranslation ? "0.75rem" : "0px",
                                transform: showTranslation ? "translateY(0) scale(1)" : "translateY(-8px) scale(0.98)",
                                transition: "all 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
                              }}
                              className={showTranslation ? "" : "pointer-events-none"}
                            >
                              <div className="overflow-hidden">
                                <div className="rounded-2xl border border-purple-500/25 bg-purple-950/65 p-4 shadow-inner">
                                  <p className="text-center text-sm sm:text-base font-medium leading-[2.1] text-purple-100">
                                    {displayedTranslation || "ترجمه این آیه هنوز ثبت نشده است."}
                                  </p>

                                  <div className="mt-3 flex justify-center">
                                    <button
                                      type="button"
                                      onClick={toggleTranslationAudio}
                                      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-1.5 text-xs font-bold shadow-sm transition-all duration-300 active:scale-[0.97] ${
                                        isPlayingTranslation
                                          ? "border-amber-400/70 bg-amber-900/80 text-amber-100"
                                          : "border-pink-400/35 bg-pink-950/60 text-pink-200 hover:border-pink-400/60 hover:text-white"
                                      }`}
                                    >
                                      <span>{isPlayingTranslation ? "توقف صوت ترجمه" : "پخش صوتی ترجمه"}</span>
                                      <span className="text-sm">{isPlayingTranslation ? "⏸️" : "🔊"}</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </AiTafsirPanel>
                        </div>
                      ) : (
                        <div className="py-10 text-center text-sm text-purple-300">در حال آماده‌سازی آیه...</div>
                      )}

                      {error && <p className="mt-4 rounded-2xl bg-red-950/60 border border-red-500/40 p-3 text-center text-xs font-medium text-red-200">{error}</p>}

                      <p className="mt-4 text-center text-[11px] text-purple-300/50">با دریافت هر آیه، سهم تلاوت شما ثبت می‌شود.</p>
                    </div>
                  )}
                </div>
              </section>

              {/* بخش وضعیت ختم قرآن */}
              <section className="space-y-3">
                <div className="text-center">
                  <h2 className="text-base font-black text-white sm:text-lg">وضعیت ختم قرآن</h2>
                  <p className="text-[11px] text-purple-300/70 mt-0.5">گزارش مشارکت همگانی در پایگاه</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {statsCards.map((stat) => (
                    <div key={stat.label} className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#130a24]/90 p-3 text-center shadow-lg transition-transform duration-300 hover:scale-[1.02]">
                      <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-purple-900/40 border border-purple-500/20 text-base shadow-inner">{stat.badge}</div>
                      <div className="text-xl font-black text-white tabular-nums">{stat.value}</div>
                      <div className="mt-0.5 text-[11px] font-medium text-purple-200/70">{stat.label}</div>
                    </div>
                  ))}
                </div>
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#130a24]/90 p-4 shadow-xl">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <h3 className="text-xs sm:text-sm font-extrabold text-white">پیشرفت ختم جاری</h3>
                      <p className="text-[11px] text-purple-300/60 mt-0.5">{stats?.khatmNumber ? `ختم شماره ${PERSIAN_DIGITS(stats.khatmNumber)}` : "مسیر تکمیل ختم"}</p>
                    </div>
                    <span className="rounded-full bg-pink-950/60 border border-pink-500/30 px-3 py-0.5 text-xs font-black text-pink-300">{stats ? `${PERSIAN_DIGITS(progress)}٪` : "—"}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50 p-0.5 border border-white/10">
                    <div className="h-full rounded-full bg-gradient-to-l from-pink-500 via-purple-500 to-indigo-500 transition-all duration-700" style={{ width: `${progress}%` }} />
                  </div>
                  {stats && <p className="mt-2 text-[11px] text-purple-300/60 text-center">{PERSIAN_DIGITS(stats.currentKhatmAssigned)} آیه از {PERSIAN_DIGITS(TOTAL_VERSES)} آیه ثبت شده است</p>}
                </div>
              </section>
            </div>
          </div>

          {/* ۲. بخش کشویی فید پرداخت صدقه */}
          <div
            style={{
              display: "grid",
              gridTemplateRows: showSadaghah ? "1fr" : "0fr",
              opacity: showSadaghah ? 1 : 0,
              marginBottom: showSadaghah ? "1.25rem" : "0px",
              transform: showSadaghah ? "translateY(0) scale(1)" : "translateY(-14px) scale(0.97)",
              transition: "all 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className={showSadaghah ? "" : "pointer-events-none"}
          >
            <div className="overflow-hidden p-1">
              <section
                ref={sadaghahSectionRef}
                className="overflow-hidden rounded-[24px] border border-emerald-500/35 bg-gradient-to-br from-[#102422]/95 via-[#130a24]/95 to-[#140a2a]/95 p-4 shadow-2xl sm:p-5 scroll-mt-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-right">
                    <div className="inline-flex items-center gap-2 text-sm font-black text-emerald-300">
                      <span>💚</span><span>بخش پرداخت صدقه</span>
                    </div>
                    <p className="mt-1 text-xs leading-6 text-purple-100/85">
                      صدقات شما عزیزان به صورت مستقیم صرف دستگیری از نیازمندان{" "}
                      <span className="bg-gradient-to-l from-amber-200 via-yellow-300 to-amber-400 bg-clip-text font-black text-transparent">
                        حسن‌آباد خالصه
                      </span>{" "}
                      می‌شود.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleSadaghahSection}
                    title="بستن کادر صدقه"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-950/60 text-xs font-bold text-emerald-200 transition hover:border-emerald-300 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="mt-3 border-t border-white/10 pt-3.5 space-y-3">
                  <div className="relative overflow-hidden rounded-2xl border border-emerald-400/40 bg-gradient-to-br from-emerald-950/90 via-[#0d2226] to-[#160b2e] p-4 shadow-2xl">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-extrabold text-emerald-200">
                        <span>💳</span>
                        <span>واریز کارت به کارت</span>
                      </span>
                      <span className="font-bold text-amber-300/95">
                        به نام: {CHARITY_CARD_OWNER}
                      </span>
                    </div>

                    <div className="my-3 rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-center shadow-inner">
                      <span
                        dir="ltr"
                        className="block font-mono text-base sm:text-lg font-black tracking-widest text-white select-all"
                      >
                        {CHARITY_CARD_FORMATTED}
                      </span>
                      <span
                        dir="ltr"
                        className="mt-0.5 block font-mono text-[11px] text-emerald-300/75 select-all"
                      >
                        {CHARITY_CARD_NUMBER}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyCardNumber()}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-black shadow-lg transition-all duration-300 active:scale-[0.98] ${
                        copiedCard
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-400 hover:to-teal-500"
                      }`}
                    >
                      {copiedCard ? (
                        <span>✓ شماره کارت کپی شد!</span>
                      ) : (
                        <span>📋 کپی شماره کارت</span>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-amber-400/25 bg-amber-950/20 px-3.5 py-2 text-xs">
                    <span className="font-bold text-purple-200/85">درگاه پرداخت آنلاین:</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                      <span>در حال تکمیل شدن...</span>
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </main>

        {/* فوتر پایین صفحه */}
        <footer className="mt-5 mb-4 px-4">
          <div className="mx-auto flex w-full max-w-md flex-col gap-2.5 mb-4">
            <a
              href="https://eitaa.com/hasanabadchekhabar"
              target="_blank"
              rel="noreferrer"
              className="group relative flex min-h-[70px] w-full items-center gap-3.5 overflow-hidden rounded-2xl border border-[#E36E08]/50 bg-gradient-to-r from-[#E36E08]/20 via-purple-950/60 to-[#E36E08]/15 px-3.5 py-2.5 shadow-[0_0_18px_rgba(227,110,8,0.18)] backdrop-blur-md transition-all duration-300 hover:scale-[1.015] hover:border-[#E36E08]/85"
            >
              <img
                src="/eitaa.webp"
                alt="لوگوی ایتا"
                className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-md transition-transform duration-300 group-hover:scale-105"
              />

              <div className="flex flex-1 flex-col text-right">
                <span className="text-xs sm:text-sm font-black text-white leading-snug">
                  کانال ایتا: حسن آباد چه خبر؟
                </span>
                <span className="mt-0.5 text-[11px] font-bold text-orange-300/90">
                  عضویت در کانال رسمی پایگاه
                </span>
              </div>

              <span className="shrink-0 text-orange-300 transition-transform duration-300 group-hover:-translate-x-1">
                ←
              </span>
            </a>
          </div>

          <div className="text-center">
            <p className="font-extrabold text-purple-300 text-xs sm:text-sm mb-1">
              پایگاه بسیج شهیدان •{" "}
              <span className="bg-gradient-to-l from-amber-200 via-yellow-300 to-amber-400 bg-clip-text font-black text-transparent">
                حسن‌آباد خالصه
              </span>
            </p>
            <p className="text-[11px] text-purple-400/60">
              متن عربی قرآن از پایگاه{" "}
              <a
                href="https://tanzil.net"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-pink-400 underline underline-offset-4 hover:text-pink-300"
              >
                Tanzil
              </a>{" "}
              دریافت شده است.
            </p>
          </div>
        </footer>
      </div>

      {/* پنجره راهنمای افزودن به صفحه اصلی */}
      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-[28px] border border-amber-400/35 bg-[#140a2a] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-3xl border border-purple-400/30 bg-gradient-to-br from-purple-700/40 to-indigo-950 shadow-inner">
              <QuranIllustration className="h-14 w-14" />
            </div>

            <h3 className="text-lg font-black text-white">افزودن به صفحه اصلی گوشی</h3>

            {isInAppBrowser ? (
              <div className="mt-3 space-y-2.5 rounded-2xl border border-orange-400/30 bg-orange-950/30 p-4 text-right text-xs leading-6 text-orange-100">
                <p className="font-extrabold text-amber-300">
                  شما لینک را داخل پیام‌رسان باز کرده‌اید:
                </p>
                <p>
                  ۱. ابتدا از منوی سه‌نقطه بالای صفحه گزینه <strong className="text-white">«باز کردن در مرورگر»</strong> را بزنید (یا لینک زیر را کپی و در کروم/سافاری باز کنید).
                </p>
                <p>
                  ۲. سپس در مرورگر روی دکمه <strong className="text-amber-200">«افزودن به صفحه اصلی»</strong> بزنید تا با آیکون قرآن ثبت شود.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 rounded-2xl border border-white/10 bg-black/40 p-4 text-right text-xs leading-6 text-purple-100">
                <p className="flex items-start gap-2">
                  <span className="font-black text-amber-300">۱.</span>
                  <span>در منوی پایین یا بالای مرورگر، دکمه <strong className="text-white">اشتراک‌گذاری (Share ⬆️)</strong> یا <strong className="text-white">سه‌نقطه (⋮)</strong> را بزنید.</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-black text-amber-300">۲.</span>
                  <span>گزینه <strong className="text-amber-200">Add to Home Screen (افزودن به صفحه اصلی)</strong> را انتخاب کنید.</span>
                </p>
                <p className="flex items-start gap-2">
                  <span className="font-black text-amber-300">۳.</span>
                  <span>در بالا روی <strong className="text-emerald-300">Add (افزودن)</strong> بزنید تا با آیکون قرآن ثبت شود.</span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleCopySiteUrl()}
              className="mt-4 w-full rounded-2xl border border-amber-400/40 bg-amber-500/20 py-2.5 text-center text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/30 active:scale-[0.98]"
            >
              {copiedLink ? "✓ لینک سایت کپی شد!" : "📋 کپی لینک سایت"}
            </button>

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-2.5 w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-xs font-black text-white shadow-lg transition hover:opacity-95"
            >
              متوجه شدم ✨
            </button>
          </div>
        </div>
      )}

      {/* پنجره تأیید خروج و بستن کامل برنامه */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="w-full max-w-xs rounded-[28px] border border-rose-500/35 bg-[#140a2a] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-950/70 border border-rose-500/30 text-2xl">
              🚪
            </div>
            <h3 className="text-base font-black text-white">بستن و خروج از برنامه</h3>
            <p className="mt-2 text-xs leading-6 text-purple-200/80">
              آیا مایل به خروج و بستن برنامه هستید؟
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={handleConfirmExit}
                className="flex-1 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 py-2.5 text-xs font-black text-white shadow-md transition hover:opacity-95"
              >
                بله، خروج
              </button>
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 rounded-2xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-purple-200 transition hover:bg-white/10"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}