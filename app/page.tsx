"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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

const TOTAL_VERSES = 6236;

// لینک درگاه پرداخت (آدرس درگاه پرداخت زرین‌پال، آیدی‌پی یا بانک خود را اینجا بگذارید)
const PAYMENT_GATEWAY_URL = "https://zarinp.al/YOUR_GATEWAY_ID";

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

const FLOATING_GEMS = [
  { id: 1, top: "3%", left: "5%", size: 30, type: "ruby", speedY: -0.2, speedX: 0.06, rotateDir: 1, baseRot: 18 },
  { id: 2, top: "5%", right: "6%", size: 34, type: "diamond", speedY: -0.26, speedX: -0.07, rotateDir: -1, baseRot: -22 },
  { id: 3, top: "17%", left: "2%", size: 22, type: "amethyst", speedY: -0.14, speedX: 0.04, rotateDir: 1, baseRot: 42 },
  { id: 4, top: "21%", right: "2.5%", size: 26, type: "ruby", speedY: -0.22, speedX: -0.05, rotateDir: -1, baseRot: 12 },
  { id: 5, top: "37%", left: "1%", size: 32, type: "diamond", speedY: -0.28, speedX: 0.08, rotateDir: 1, baseRot: -30 },
  { id: 6, top: "43%", right: "1%", size: 28, type: "amethyst", speedY: -0.17, speedX: -0.06, rotateDir: -1, baseRot: 28 },
  { id: 7, top: "61%", left: "3%", size: 26, type: "ruby", speedY: -0.23, speedX: 0.05, rotateDir: -1, baseRot: -16 },
  { id: 8, top: "65%", right: "3.5%", size: 32, type: "diamond", speedY: -0.27, speedX: -0.08, rotateDir: 1, baseRot: 34 },
  { id: 9, top: "81%", left: "6%", size: 28, type: "amethyst", speedY: -0.18, speedX: 0.04, rotateDir: 1, baseRot: -24 },
  { id: 10, top: "84%", right: "7%", size: 24, type: "ruby", speedY: -0.21, speedX: -0.05, rotateDir: -1, baseRot: 20 },
  { id: 11, top: "10%", left: "23%", size: 18, type: "diamond", speedY: -0.15, speedX: 0.03, rotateDir: 1, baseRot: 45 },
  { id: 12, top: "11%", right: "24%", size: 19, type: "ruby", speedY: -0.18, speedX: -0.03, rotateDir: -1, baseRot: -45 },
  { id: 13, top: "90%", left: "27%", size: 20, type: "diamond", speedY: -0.22, speedX: 0.04, rotateDir: 1, baseRot: 22 },
  { id: 14, top: "91%", right: "25%", size: 22, type: "amethyst", speedY: -0.24, speedX: -0.04, rotateDir: -1, baseRot: -14 },
];

const QUICK_AMOUNTS = [10000, 20000, 50000, 100000];

function QuranIllustration() {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      className="h-20 w-20 drop-shadow-[0_10px_20px_rgba(236,72,153,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rehlGrad" x1="20" y1="68" x2="100" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id="coverGrad" x1="14" y1="30" x2="106" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id="pageLeft" x1="18" y1="26" x2="60" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9D5FF" />
        </linearGradient>
        <linearGradient id="pageRight" x1="102" y1="26" x2="60" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3E8FF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>

      {/* رحل قرآن */}
      <path d="M28 102L60 74L92 102H78L60 86L42 102H28Z" fill="url(#rehlGrad)" />
      <path d="M20 68L60 84L100 68L95 76L60 90L25 76L20 68Z" fill="#B45309" />

      {/* جلد زیرین قرآن */}
      <path d="M14 34C32 30 48 34 60 44C72 34 88 30 106 34L102 74C86 70 72 74 60 82C48 74 34 70 18 74L14 34Z" fill="url(#coverGrad)" />

      {/* صفحات گشوده قرآن */}
      <path d="M18 28C34 24 48 28 60 39V76C48 67 34 64 20 68L18 28Z" fill="url(#pageLeft)" />
      <path d="M102 28C86 24 72 28 60 39V76C72 67 86 64 100 68L102 28Z" fill="url(#pageRight)" />

      {/* خطوط تذهیب و سطور نورانی روی صفحات */}
      <path d="M26 39C36 37 45 39 53 45" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      <path d="M26 48C36 46 45 48 53 54" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
      <path d="M26 57C36 55 45 57 53 63" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />

      <path d="M94 39C84 37 75 39 67 45" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      <path d="M94 48C84 46 75 48 67 54" stroke="#9333EA" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
      <path d="M94 57C84 55 75 57 67 63" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />

      {/* ستاره نورانی بالای مصحف */}
      <path d="M60 10L62.2 15.8L68 18L62.2 20.2L60 26L57.8 20.2L52 18L57.8 15.8L60 10Z" fill="#FDE047" />
    </svg>
  );
}

function RealisticGem({ type, size, uid }: { type: string; size: number; uid: number }) {
  if (type === "ruby") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        style={{
          filter:
            "drop-shadow(0 12px 14px rgba(0, 0, 0, 0.8)) drop-shadow(0 0 12px rgba(244, 63, 94, 0.65))",
        }}
      >
        <defs>
          <linearGradient id={`rubyBase-${uid}`} x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF4D8D" />
            <stop offset="45%" stopColor="#BE123C" />
            <stop offset="100%" stopColor="#4C0519" />
          </linearGradient>
          <linearGradient id={`rubyTop-${uid}`} x1="18" y1="8" x2="44" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FDA4AF" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id={`rubyShade-${uid}`} x1="32" y1="24" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#881337" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#1F020B" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <polygon points="32,4 54,18 58,42 32,60 6,42 10,18" fill={`url(#rubyBase-${uid})`} />
        <polygon points="32,4 54,18 58,42 32,60 42,36 42,20" fill={`url(#rubyShade-${uid})`} />
        <polygon points="32,4 10,18 22,20 32,14" fill={`url(#rubyTop-${uid})`} />
        <polygon points="32,14 42,20 42,36 32,46 22,36 22,20" fill="rgba(255, 228, 230, 0.16)" />
        <polygon points="22,36 32,46 32,60 6,42" fill="rgba(251, 113, 133, 0.28)" />
        <polygon points="15,17 21,15 18,22" fill="#FFFFFF" opacity="0.9" />
      </svg>
    );
  }

  if (type === "amethyst") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        style={{
          filter:
            "drop-shadow(0 12px 14px rgba(0, 0, 0, 0.8)) drop-shadow(0 0 12px rgba(192, 132, 252, 0.65))",
        }}
      >
        <defs>
          <linearGradient id={`ameBase-${uid}`} x1="12" y1="4" x2="52" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0ABFC" />
            <stop offset="45%" stopColor="#7E22CE" />
            <stop offset="100%" stopColor="#2E1065" />
          </linearGradient>
          <linearGradient id={`ameHighlight-${uid}`} x1="12" y1="8" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#E9D5FF" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <polygon points="32,3 52,24 44,58 20,58 12,24" fill={`url(#ameBase-${uid})`} />
        <polygon points="32,3 52,24 44,58 32,46 38,24" fill="rgba(18, 4, 44, 0.65)" />
        <polygon points="32,3 12,24 26,24" fill={`url(#ameHighlight-${uid})`} />
        <polygon points="26,24 38,24 32,46" fill="rgba(245, 208, 254, 0.25)" />
        <polygon points="18,21 24,16 22,24" fill="#FFFFFF" opacity="0.88" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      style={{
        filter:
          "drop-shadow(0 14px 16px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 14px rgba(56, 189, 248, 0.7))",
      }}
    >
      <defs>
        <linearGradient id={`diaBody-${uid}`} x1="8" y1="10" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="35%" stopColor="#38BDF8" />
          <stop offset="75%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
        <linearGradient id={`diaCrown-${uid}`} x1="16" y1="10" x2="48" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={`diaDarkFacet-${uid}`} x1="32" y1="24" x2="58" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <polygon points="18,10 46,10 60,24 32,56 4,24" fill={`url(#diaBody-${uid})`} />
      <polygon points="18,10 46,10 41,24 23,24" fill={`url(#diaCrown-${uid})`} />
      <polygon points="18,10 23,24 4,24" fill="rgba(255, 255, 255, 0.65)" />
      <polygon points="46,10 60,24 41,24" fill="rgba(14, 116, 144, 0.55)" />
      <polygon points="41,24 60,24 32,56" fill={`url(#diaDarkFacet-${uid})`} />
      <polygon points="23,24 41,24 32,56" fill="rgba(186, 230, 253, 0.35)" />
      <polygon points="20,13 28,13 24,19" fill="#FFFFFF" opacity="0.95" />
    </svg>
  );
}

export default function HomePage() {
  const [verse, setVerse] = useState<ApiVerse | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  // وضعیت صفحه خوش‌آمدگویی اولیه
  const [showWelcome, setShowWelcome] = useState(true);

  const [loadingVerse, setLoadingVerse] = useState(false);
  const [error, setError] = useState("");
  const [showTranslation, setShowTranslation] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  // وضعیت بخش پرداخت صدقه
  const [showSadaghah, setShowSadaghah] = useState(false);
  const [sadaghahAmount, setSadaghahAmount] = useState("20000");
  const [isCustomAmount, setIsCustomAmount] = useState(false);
  const [sadaghahError, setSadaghahError] = useState("");

  const requestInProgress = useRef(false);
  const sadaghahInputRef = useRef<HTMLInputElement>(null);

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

  const loadStats = useCallback(async () => {
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      const result = await response.json();
      if (response.ok && result.success) {
        setStats(result.stats);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const getNextVerse = useCallback(async () => {
    if (requestInProgress.current) return;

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

      setVerse(result.verse as ApiVerse);
      void loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت آیه");
    } finally {
      requestInProgress.current = false;
      setLoadingVerse(false);
    }
  }, [loadStats]);

  const handleStartKhatm = () => {
    setShowWelcome(false);
    if (!verse) {
      void getNextVerse();
    }
  };

  const handleSadaghahSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSadaghahError("");

    const numericAmount = Number(sadaghahAmount.replace(/[^\d]/g, ""));
    if (!numericAmount || numericAmount < 1000) {
      setSadaghahError("لطفاً مبلغی حداقل ۱,۰۰۰ تومان وارد کنید.");
      return;
    }

    const gatewayUrl = `${PAYMENT_GATEWAY_URL}?amount=${numericAmount}`;
    window.open(gatewayUrl, "_blank", "noopener,noreferrer");
  };

  const progress = stats?.progressPercent ?? 0;

  const currentSurahName = verse
    ? SURAH_NAMES[verse.surah_number] || `شماره ${verse.surah_number}`
    : "";

  const statsCards = useMemo(
    () => [
      {
        label: "آیات ختم جاری",
        value: stats ? PERSIAN_DIGITS(stats.currentKhatmAssigned) : "—",
        badge: "📖",
      },
      {
        label: "سهم تلاوت شما",
        value: stats ? PERSIAN_DIGITS(stats.myAssigned) : "—",
        badge: "⭐",
      },
      {
        label: "ختم‌های کامل‌شده",
        value: stats ? PERSIAN_DIGITS(stats.completedKhatms) : "—",
        badge: "🌙",
      },
      {
        label: "آیات باقی‌مانده",
        value: stats ? PERSIAN_DIGITS(stats.remaining) : "—",
        badge: "✨",
      },
    ],
    [stats],
  );

  const nextButtonClass =
    "group relative inline-flex min-h-[56px] w-full max-w-xs items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 px-8 py-4 text-base font-black text-white shadow-lg transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60";

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-pink-500 selection:text-white pb-16"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-b from-purple-600/30 via-indigo-600/20 to-transparent blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-[40%] -left-40 w-96 h-96 bg-fuchsia-600/20 blur-[140px] pointer-events-none -z-10" />
      <div className="absolute top-[60%] -right-40 w-96 h-96 bg-cyan-600/15 blur-[140px] pointer-events-none -z-10" />

      {/* هدر اپلیکیشن */}
      <header className="px-4 pt-10 pb-8 text-center sm:pt-14 sm:pb-12">
        <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-tr from-purple-700 via-indigo-600 to-pink-500 p-1 shadow-xl">
          <div className="flex h-full w-full items-center justify-center rounded-[26px] bg-[#120724] text-4xl shadow-inner">
            📖
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-950/80 border border-purple-500/30 text-purple-300 text-xs font-bold mb-3 shadow-sm">
          <span>✨</span>
          <span>پایگاه بسیج شهیدان حسن‌آباد خالصه</span>
        </div>

        <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl drop-shadow-md">
          ختم آیه‌ای قرآن کریم
        </h1>
        <p className="mt-2.5 text-sm text-purple-300/80 font-medium">
          هر روز یک آیه، سهمی در نور قرآن کریم
        </p>
      </header>

      <main className="mx-auto max-w-xl space-y-8 px-4 sm:px-6">
        {showWelcome ? (
          /* صفحه خوش‌آمدگویی اولیه با تصویر قرآن کریم */
          <section className="relative group">
            <div className="absolute -inset-1 rounded-[36px] bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 opacity-50 blur-lg transition duration-500 group-hover:opacity-80" />

            <div className="relative overflow-hidden rounded-[32px] border border-white/15 bg-[#140a2a]/95 p-7 text-center shadow-2xl backdrop-blur-2xl sm:p-10">
              {/* جواهرات تزئینی گوشه‌ها */}
              <div aria-hidden="true" className="pointer-events-none absolute top-4 left-5 opacity-90">
                <RealisticGem type="diamond" size={28} uid={101} />
              </div>
              <div aria-hidden="true" className="pointer-events-none absolute top-5 right-5 opacity-90">
                <RealisticGem type="ruby" size={26} uid={102} />
              </div>

              {/* تصویر قرآن کریم روی رحل */}
              <div className="mx-auto mb-5 flex h-28 w-28 items-center justify-center rounded-3xl border border-purple-400/30 bg-gradient-to-br from-purple-700/35 via-indigo-900/50 to-pink-600/25 shadow-inner">
                <QuranIllustration />
              </div>

              <h2 className="text-2xl font-black text-white sm:text-3xl">
                به پویش ختم همگانی قرآن خوش آمدید
              </h2>

              <p className="mt-4 text-sm leading-7 text-purple-100/90 sm:text-base sm:leading-8">
                در این سامانه، قرآن کریم به صورت{" "}
                <span className="font-extrabold text-pink-300">آیه به آیه</span> میان
                علاقه‌مندان توزیع می‌شود تا همگی در ثواب یک ختم کامل قرآن کریم شریک شویم.
              </p>

              <div className="mt-5 rounded-2xl border border-purple-500/25 bg-black/35 p-4 text-right text-xs leading-6 text-purple-200/85 space-y-2 sm:text-sm">
                <p className="flex items-center gap-2">
                  <span className="text-pink-400">✦</span>
                  <span>با زدن دکمه زیر، یک آیه از قرآن کریم به نام شما ثبت و نمایش داده می‌شود.</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-pink-400">✦</span>
                  <span>در صورت تمایل می‌توانید ترجمه روان آیه را نیز مطالعه کنید و آیات بیشتری تلاوت نمایید.</span>
                </p>
              </div>

              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={handleStartKhatm}
                  className={nextButtonClass}
                >
                  <span className="relative z-10 flex items-center gap-2">
                    دریافت آیه قرآن ✨
                  </span>
                  <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              </div>
            </div>
          </section>
        ) : (
          /* بخش اصلی تلاوت آیه و صدقه پس از ورود */
          <>
            {/* کارت سه‌بعدی اصلی آیه */}
            <section className="relative group" style={{ perspective: "1000px" }}>
              <div className="absolute -inset-1 rounded-[36px] bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 opacity-40 blur-lg transition duration-500 group-hover:opacity-75" />

              <div className="relative overflow-hidden rounded-[32px] border border-white/15 bg-[#140a2a]/90 p-6 shadow-2xl backdrop-blur-2xl sm:p-10">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                  {FLOATING_GEMS.map((gem) => {
                    const translateY = scrollY * gem.speedY;
                    const translateX = Math.sin(scrollY * 0.008 + gem.id) * 14 + scrollY * gem.speedX;
                    const rotate = gem.baseRot + scrollY * 0.2 * gem.rotateDir;
                    const scale = 1 + Math.sin(scrollY * 0.01 + gem.id) * 0.12;

                    return (
                      <div
                        key={gem.id}
                        style={{
                          top: gem.top,
                          left: gem.left,
                          right: gem.right,
                          transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotate}deg) scale(${scale})`,
                          willChange: "transform",
                        }}
                        className="absolute opacity-95 transition-transform duration-75 ease-out"
                      >
                        <RealisticGem type={gem.type} size={gem.size} uid={gem.id} />
                      </div>
                    );
                  })}
                </div>

                <div className="relative z-10">
                  <div className="mb-6 text-center">
                    <span className="text-xs font-extrabold tracking-wide text-pink-400">
                      ✦ آیه اختصاص‌یافته به شما ✦
                    </span>
                  </div>

                  {loadingVerse && !verse ? (
                    <div className="py-24 text-center text-sm font-medium text-purple-300 animate-pulse">
                      در حال دریافت آیه از سرور...
                    </div>
                  ) : verse ? (
                    <div>
                      <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                        <span className="rounded-2xl border border-purple-500/30 bg-purple-900/60 px-4 py-2 text-purple-200 shadow-sm backdrop-blur-md">
                          سوره مبارکه {currentSurahName}
                        </span>
                        <span className="rounded-2xl border border-pink-500/30 bg-pink-950/50 px-4 py-2 text-pink-300 shadow-sm backdrop-blur-md">
                          آیه {PERSIAN_DIGITS(verse.ayah_number)}
                        </span>
                      </div>

                      <div className="relative mx-auto my-4 rounded-3xl border border-white/15 bg-black/55 px-6 py-8 shadow-inner backdrop-blur-md sm:px-8 sm:py-10">
                        <p
                          lang="ar"
                          dir="rtl"
                          className="text-center text-[1.9rem] leading-[2.7] text-white sm:text-[2.65rem] sm:leading-[2.55]"
                          style={{ fontFamily: ARABIC_FONT }}
                        >
                          {verse.arabic_text}
                          <span className="mr-3 inline-block text-xl text-pink-400 sm:text-2xl">
                            ﴿{PERSIAN_DIGITS(verse.ayah_number)}﴾
                          </span>
                        </p>
                      </div>

                      <div className="mt-6 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setShowTranslation((prev) => !prev)}
                          aria-expanded={showTranslation}
                          className="inline-flex items-center gap-2 rounded-2xl border border-purple-400/30 bg-purple-950/80 px-5 py-2.5 text-xs font-bold text-purple-200 shadow-md backdrop-blur-md transition-all hover:border-pink-400/50 hover:bg-purple-900/90 hover:text-white active:scale-[0.98]"
                        >
                          <span>{showTranslation ? "بستن ترجمه" : "مشاهده ترجمه آیه"}</span>
                          <span className="text-pink-400">{showTranslation ? "▲" : "▼"}</span>
                        </button>
                      </div>

                      {showTranslation && (
                        <div className="mt-5 rounded-3xl border border-purple-500/25 bg-purple-950/65 p-5 shadow-inner backdrop-blur-md">
                          <p className="text-center text-base font-medium leading-[2.2] text-purple-100 sm:text-lg sm:leading-[2.3]">
                            {verse.translation || "ترجمه این آیه هنوز ثبت نشده است."}
                          </p>
                          {verse.translation && (
                            <p className="mt-2.5 text-center text-xs font-semibold text-pink-300/80">
                              ترجمه استاد محسن قرائتی
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-sm text-purple-300">
                      آیه‌ای یافت نشد.
                    </div>
                  )}

                  {error && (
                    <p className="mt-6 rounded-2xl bg-red-950/60 border border-red-500/40 p-3.5 text-center text-xs font-medium text-red-200">
                      {error}
                    </p>
                  )}

                  <div className="mt-7 flex justify-center">
                    <button
                      type="button"
                      onClick={() => void getNextVerse()}
                      disabled={loadingVerse}
                      className={nextButtonClass}
                    >
                      <span className="relative z-10 flex items-center gap-2">
                        {loadingVerse ? "در حال دریافت…" : "دریافت آیه بعدی ✨"}
                      </span>
                      <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  </div>

                  <p className="mt-5 text-center text-[11px] text-purple-300/50">
                    با دریافت هر آیه، سهم تلاوت شما ثبت می‌شود.
                  </p>
                </div>
              </div>
            </section>

            {/* بخش پرداخت صدقه */}
            <section className="overflow-hidden rounded-[28px] border border-emerald-500/25 bg-gradient-to-br from-[#102422]/85 via-[#130a24]/90 to-[#140a2a]/90 p-5 shadow-xl backdrop-blur-xl sm:p-6">
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div className="text-center sm:text-right">
                  <div className="inline-flex items-center gap-2 text-sm font-black text-emerald-300 sm:text-base">
                    <span>💚</span>
                    <span>بخش پرداخت صدقه</span>
                  </div>
                  <p className="mt-1 text-xs text-purple-200/70">
                    صدقه دفع بلا و ذخیره آخرت؛ آنلاین و مستقیم
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowSadaghah((prev) => !prev);
                    setSadaghahError("");
                  }}
                  aria-expanded={showSadaghah}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-600/20 px-5 py-2.5 text-xs font-black text-emerald-200 shadow-md transition-all hover:scale-[1.03] hover:bg-emerald-500/30 hover:text-white active:scale-[0.98]"
                >
                  <span>{showSadaghah ? "بستن کادر صدقه" : "پرداخت صدقه"}</span>
                  <span>{showSadaghah ? "▲" : "◄"}</span>
                </button>
              </div>

              {showSadaghah && (
                <form
                  onSubmit={handleSadaghahSubmit}
                  className="mt-5 border-t border-white/10 pt-5 space-y-4"
                >
                  {/* دکمه‌های انتخاب سریع مبلغ + دکمه وارد کردن مبلغ دلخواه */}
                  <div className="space-y-2">
                    <span className="block text-xs font-bold text-purple-200">
                      انتخاب مبلغ صدقه:
                    </span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {QUICK_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setIsCustomAmount(false);
                            setSadaghahAmount(String(amt));
                            setSadaghahError("");
                          }}
                          className={`rounded-xl border py-2.5 text-xs font-bold transition-all ${
                            !isCustomAmount && Number(sadaghahAmount) === amt
                              ? "border-emerald-400 bg-emerald-500/30 text-white shadow-sm"
                              : "border-white/10 bg-white/5 text-purple-200 hover:border-emerald-400/40"
                          }`}
                        >
                          {PERSIAN_DIGITS(amt / 1000)} هزار تومان
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomAmount(true);
                        setSadaghahAmount("");
                        setSadaghahError("");
                        setTimeout(() => sadaghahInputRef.current?.focus(), 50);
                      }}
                      className={`w-full rounded-xl border py-2.5 text-xs font-extrabold transition-all ${
                        isCustomAmount
                          ? "border-emerald-400 bg-emerald-500/30 text-white shadow-sm"
                          : "border-white/15 bg-white/5 text-emerald-200 hover:border-emerald-400/50 hover:bg-emerald-500/10"
                      }`}
                    >
                      ✏️ وارد کردن مبلغ دلخواه
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="sadaghah-input"
                      className="mb-2 block text-xs font-bold text-purple-200"
                    >
                      {isCustomAmount ? "مبلغ دلخواه خود را وارد کنید (تومان):" : "مبلغ انتخاب‌شده (قابل ویرایش):"}
                    </label>

                    <div className="relative">
                      <input
                        ref={sadaghahInputRef}
                        id="sadaghah-input"
                        type="text"
                        inputMode="numeric"
                        value={sadaghahAmount}
                        onChange={(e) => {
                          const cleanVal = e.target.value.replace(/[^\d]/g, "");
                          setSadaghahAmount(cleanVal);
                          setIsCustomAmount(true);
                        }}
                        placeholder="مثلاً 35000"
                        className="w-full rounded-2xl border border-emerald-500/35 bg-black/50 px-4 py-3.5 text-center text-lg font-black tracking-wider text-white placeholder-purple-400/40 focus:border-emerald-400 focus:outline-none"
                      />
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-300/80">
                        تومان
                      </span>
                    </div>

                    {sadaghahAmount && Number(sadaghahAmount) > 0 && (
                      <p className="mt-1.5 text-center text-xs font-semibold text-emerald-300">
                        معادل: {PERSIAN_DIGITS(Number(sadaghahAmount).toLocaleString("en-US"))} تومان
                      </p>
                    )}
                  </div>

                  {sadaghahError && (
                    <p className="rounded-xl bg-red-950/60 border border-red-500/40 p-2.5 text-center text-xs text-red-200">
                      {sadaghahError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-3.5 text-sm font-black text-white shadow-lg transition-all hover:scale-[1.02] hover:from-emerald-400 hover:to-teal-500 active:scale-[0.98]"
                  >
                    <span>اتصال به درگاه پرداخت</span>
                    <span>💳</span>
                  </button>
                </form>
              )}
            </section>
          </>
        )}

        {/* کارت‌های آمار و پیشرفت سه‌بعدی */}
        <section className="space-y-4">
          <div className="text-center">
            <h2 className="text-lg font-black text-white sm:text-xl">وضعیت ختم قرآن</h2>
            <p className="text-xs text-purple-300/70 mt-1">گزارش مشارکت همگانی در پایگاه</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {statsCards.map((stat) => (
              <div
                key={stat.label}
                className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#130a24]/80 p-4 text-center shadow-lg backdrop-blur-xl transition-transform duration-300 hover:scale-[1.02]"
              >
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-900/40 border border-purple-500/20 text-lg shadow-inner">
                  {stat.badge}
                </div>
                <div className="text-2xl font-black text-white tabular-nums">
                  {stat.value}
                </div>
                <div className="mt-1 text-xs font-medium text-purple-200/70">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#130a24]/80 p-5 shadow-xl backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-white">پیشرفت ختم جاری</h3>
                <p className="text-[11px] text-purple-300/60 mt-0.5">
                  {stats?.khatmNumber ? `ختم شماره ${PERSIAN_DIGITS(stats.khatmNumber)}` : "مسیر تکمیل ختم"}
                </p>
              </div>
              <span className="rounded-full bg-pink-950/60 border border-pink-500/30 px-3.5 py-1 text-xs font-black text-pink-300">
                {stats ? `${PERSIAN_DIGITS(progress)}٪` : "—"}
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-black/50 p-0.5 border border-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-l from-pink-500 via-purple-500 to-indigo-500 transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>

            {stats && (
              <p className="mt-2.5 text-[11px] text-purple-300/60 text-center">
                {PERSIAN_DIGITS(stats.currentKhatmAssigned)} آیه از {PERSIAN_DIGITS(TOTAL_VERSES)} آیه ثبت شده است
              </p>
            )}
          </div>
        </section>
      </main>

      {/* پاورقی با لوگوی بزرگ‌تر ایتا */}
      <footer className="mt-12 text-center text-xs text-purple-400/60 px-4">
        <p className="font-bold text-purple-300">پایگاه بسیج شهیدان • حسن‌آباد خالصه</p>

        <div className="my-5 flex justify-center">
          <a
            href="https://eitaa.com/hasanabadchekhabar"
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-3.5 rounded-2xl border border-[#E36E08]/40 bg-gradient-to-r from-[#E36E08]/20 via-amber-500/10 to-purple-900/30 px-6 py-3 text-sm font-extrabold text-orange-200 shadow-lg backdrop-blur-md transition-all duration-300 hover:scale-[1.03] hover:border-[#E36E08] hover:text-white"
          >
            <img
              src="/eitaa.webp"
              alt="لوگوی ایتا"
              className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-md transition-transform group-hover:scale-105"
            />
            <span>کانال ایتا: حسن‌آباد خبر</span>
          </a>
        </div>

        <p className="mt-2">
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
      </footer>
    </div>
  );
}