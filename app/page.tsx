"use client";

import { useBackHandler } from "@/lib/back-navigation";
import { isStandaloneOrNativeApp } from "@/lib/native-env";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import NooraLogo from "@/components/NooraLogo";
import AppNotificationSettings from "@/components/AppNotificationSettings";

type StatsResponse = {
  khatmNumber?: number;
  currentKhatmAssigned: number;
  myAssigned: number;
  completedKhatms: number;
  progressPercent: number;
};

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const BAGH_STARS = [
  { id: 1, top: "8%", left: "12%", size: 15, speed: 0.18, opacity: 0.75 },
  { id: 2, top: "18%", left: "84%", size: 12, speed: 0.26, opacity: 0.6 },
  { id: 3, top: "34%", left: "20%", size: 18, speed: 0.14, opacity: 0.8 },
  { id: 4, top: "52%", left: "86%", size: 14, speed: 0.22, opacity: 0.7 },
  { id: 5, top: "70%", left: "14%", size: 16, speed: 0.25, opacity: 0.65 },
  { id: 6, top: "85%", left: "78%", size: 18, speed: 0.16, opacity: 0.75 },
];

function MartyrDogTagMini() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-gradient-to-b from-slate-200/20 to-slate-400/10 px-1.5 py-0.5 shadow-inner"
      title="پلاک یادمان شهدا"
    >
      <svg
        viewBox="0 0 44 28"
        className="h-4 w-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="dogTagSteel" x1="4" y1="4" x2="36" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id="dogTagRim" x1="4" y1="4" x2="36" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        {/* زنجیر پلاک */}
        <path
          d="M35 14C39 14 42 10.5 42 7C42 3.5 39 2 36 3.5"
          stroke="#E2E8F0"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeDasharray="1.8 1.8"
        />
        {/* بدنه فلزی پلاک */}
        <rect
          x="2"
          y="4"
          width="33"
          height="20"
          rx="6"
          fill="url(#dogTagSteel)"
          stroke="url(#dogTagRim)"
          strokeWidth="1.4"
        />
        {/* شیار کناری پلاک */}
        <path d="M2 12.2H4.3V15.8H2" fill="#0F172A" />
        {/* سوراخ حلقه زنجیر */}
        <circle cx="30.5" cy="14" r="2" fill="#0F172A" stroke="#F59E0B" strokeWidth="0.9" />
        {/* خطوط حک‌شده روی پلاک */}
        <line x1="8" y1="10.5" x2="24" y2="10.5" stroke="#1E293B" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="10" y1="14.5" x2="24" y2="14.5" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="12" y1="18.2" x2="22" y2="18.2" stroke="#991B1B" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

const FEATURE_CARDS = [
  {
    href: "/tilawat",
    icon: "📖",
    title: "قرآن کریم (متن کامل)",
    subtitle: "۱۱۴ سوره و ۳۰ جزء با صوت و ترجمه",
    border: "border-emerald-500/35",
    gradient: "from-emerald-950/60 to-[#0B1D2E]",
    accent: "text-emerald-500",
    hasDogTag: false,
  },
  {
    href: "/dua",
    icon: "🤲",
    title: "ادعیه و زیارات منتخب",
    subtitle: "عاشورا، کمیل، توسل، عهد و...",
    border: "border-amber-500/35",
    gradient: "from-amber-950/55 to-[#0B1D2E]",
    accent: "text-amber-500",
    hasDogTag: false,
  },
  {
    href: "/awqat",
    icon: "🗓️",
    title: "تقویم و اوقات",
    subtitle: "مناسبت‌ها و اذان شهر",
    border: "border-sky-400/35",
    gradient: "from-[#06131E]/60 to-[#0B1D2E]",
    accent: "text-sky-300",
    hasDogTag: false,
  },
  {
    href: "/ibadat",
    icon: "📿",
    title: "ذکرشمار",
    subtitle: "تسبیحات حضرت زهرا (س) و صلوات",
    border: "border-amber-500/35",
    gradient: "from-[#06131E]/65 to-[#0B1D2E]",
    accent: "text-amber-500",
    hasDogTag: false,
  },
  {
    href: "/shohada",
    icon: "🌷",
    title: "یادمان ۱۴ شهید",
    subtitle: "زندگینامه، پلاک و وصیت‌نامه",
    border: "border-amber-500/35",
    gradient: "from-[#0B1D2E]/60 to-[#0B1D2E]",
    accent: "text-amber-500",
    hasDogTag: true,
  },
  {
    href: "/sadaghah",
    icon: "💚",
    title: "صدقه و نذورات",
    subtitle: "پرداخت آنلاین خیرات",
    border: "border-emerald-500/35",
    gradient: "from-teal-950/60 to-[#0B1D2E]",
    accent: "text-emerald-500",
    hasDogTag: false,
  },
];

function PulsingQuranRahle() {
  return (
    <Link
      href="/khatm"
      aria-label="ورود به ختم همگانی قرآن"
      className="group relative mx-auto flex flex-col items-center justify-center py-1 select-none focus:outline-none"
    >
      <span
        aria-hidden="true"
        className="absolute h-24 w-24 rounded-full bg-amber-500/20 blur-xl animate-pulse"
      />
      <span
        aria-hidden="true"
        className="absolute h-20 w-20 rounded-full border border-amber-500/35 animate-ping [animation-duration:2.8s]"
      />

      <div className="relative flex h-20 w-24 items-center justify-center rounded-2xl border border-amber-500/45 bg-gradient-to-b from-amber-500/20 via-[#06131E]/45 to-amber-500/20 shadow-[0_0_26px_rgba(251,191,36,0.35)] backdrop-blur-sm transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
        <span className="absolute -top-1 right-2.5 h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping [animation-duration:2s]" />
        <span className="absolute -bottom-1 left-3.5 h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping [animation-duration:2.5s]" />

        <svg
          viewBox="0 0 120 104"
          className="h-16 w-20 drop-shadow-[0_4px_10px_rgba(251,191,36,0.45)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="rahleWood" x1="20" y1="54" x2="100" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="50%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id="pageGlow" x1="18" y1="22" x2="102" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="50%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <linearGradient id="coverGold" x1="14" y1="26" x2="106" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          <path
            d="M60 6L62.2 13.8L70 16L62.2 18.2L60 26L57.8 18.2L50 16L57.8 13.8L60 6Z"
            fill="#F59E0B"
            className="animate-pulse"
          />

          <path
            d="M28 56L84 94C86.5 95.7 90 94.5 91 91.7L93 86L35 49L28 56Z"
            fill="url(#rahleWood)"
            stroke="#FCD34D"
            strokeWidth="1.2"
          />
          <path
            d="M92 56L36 94C33.5 95.7 30 94.5 29 91.7L27 86L85 49L92 56Z"
            fill="url(#rahleWood)"
            stroke="#FCD34D"
            strokeWidth="1.2"
          />

          <path
            d="M15 34C29 31 46 35 60 44C74 35 91 31 105 34L101 63C88 60 73 63 60 70C47 63 32 60 19 63L15 34Z"
            fill="url(#coverGold)"
          />

          <path
            d="M19 30C33 27 48 31 60 40V66C48 58 33 55 21 58L19 30Z"
            fill="url(#pageGlow)"
            stroke="#F59E0B"
            strokeWidth="1.2"
          />
          <path
            d="M101 30C87 27 72 31 60 40V66C72 58 87 55 99 58L101 30Z"
            fill="url(#pageGlow)"
            stroke="#F59E0B"
            strokeWidth="1.2"
          />

          <path d="M27 37C36 36 45 38 53 43" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M27 43C36 42 45 44 53 49" stroke="#B45309" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
          <path d="M93 37C84 36 75 38 67 43" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M93 43C84 42 75 44 67 49" stroke="#B45309" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />

          <line x1="60" y1="40" x2="60" y2="68" stroke="#92400E" strokeWidth="1.8" />
        </svg>
      </div>

      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-500 transition group-hover:bg-amber-500/25">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping" />
        <span>لمس قرآن برای دریافت آیه</span>
      </span>
    </Link>
  );
}

export default function HomePage() {
  const [showNotifSettings, setShowNotifSettings] = useState(false);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [scrollY, setScrollY] = useState<number>(0);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showFarewell, setShowFarewell] = useState<boolean>(false);

  useBackHandler(showInstallGuide, () => setShowInstallGuide(false), 20);
  useBackHandler(showFarewell, () => setShowFarewell(false), 20);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setStats(data.stats ?? data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadStats();

    if (typeof window !== "undefined") {
      setIsStandalone(isStandaloneOrNativeApp());
    }

    const handleScroll = () => {
      setScrollY(window.scrollY || 0);
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, [loadStats]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") setDeferredPrompt(null);
    } else {
      setCopiedLink(false);
      setShowInstallGuide(true);
    }
  };

  const progress = stats?.progressPercent ?? 0;

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen overflow-x-hidden bg-[#06131E] text-slate-100 antialiased selection:bg-amber-500 selection:text-white pb-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-24 -right-20 h-64 w-64 rounded-full bg-amber-500/10 blur-2xl" />
        <div className="absolute top-1/3 -left-20 h-72 w-72 rounded-full bg-emerald-500/15 blur-2xl" />
        <div className="absolute bottom-10 right-1/4 h-64 w-64 rounded-full bg-amber-500/10 blur-2xl" />

        {BAGH_STARS.map((star) => {
          const offsetY = -(scrollY * star.speed);
          return (
            <svg
              key={star.id}
              viewBox="0 0 24 24"
              className="absolute transition-transform duration-75 ease-out"
              style={{
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                opacity: star.opacity,
                transform: `translate3d(0, ${offsetY}px, 0) rotate(${star.id * 15}deg)`,
              }}
            >
              <path
                d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z"
                fill="#F59E0B"
              />
            </svg>
          );
        })}
      </div>

      <div className="relative z-10 mx-auto max-w-xl lg:max-w-6xl px-3 pt-2.5 sm:pt-4 sm:px-6 lg:px-8 lg:pt-6 space-y-3 lg:space-y-6">
        {/* هدر فشرده موبایل */}
        <header className="lg:hidden flex items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-[#0B1D2E]/90 px-3 py-2 shadow-md backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 flex h-8 w-8 items-center justify-center rounded-xl border border-amber-500/45 bg-gradient-to-br from-amber-500/20 to-emerald-500/25">
              <NooraLogo className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xs font-black text-white leading-tight">
                سامانه فرهنگی نورا
              </h1>
              <p className="truncate text-[10px] font-bold text-amber-500/90">
                پایگاه بسیج شهیدان حسن‌آباد خالصه
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {!isStandalone && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-black text-amber-500 transition hover:border-amber-500 hover:text-white active:scale-95"
              >
                <span>📲</span>
                <span>نصب</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFarewell(true)}
              aria-label="خروج از سامانه"
              className="inline-flex items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 text-[10px] font-black text-amber-500 transition hover:border-amber-500 hover:bg-amber-500/25 hover:text-white active:scale-95"
            >
              <span>خروج</span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </header>

        {/* Quick access to top calendar bar settings & test */}
        <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-[#0B1D2E]/85 px-3 py-2 shadow-sm backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
            <span className="truncate text-[11px] font-bold text-slate-200">
              {"نوار تقویم و اوقات شرعی بالای گوشی"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowNotifSettings(true)}
            className="shrink-0 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-[11px] font-black text-amber-500 transition hover:bg-amber-500/25 active:scale-95"
          >
            {"تنظیمات و تست"}
          </button>
        </div>

        {/* نوار دکمه خروج در نمای دسکتاپ */}
        <div className="hidden lg:flex items-center justify-end">
          <button
            type="button"
            onClick={() => setShowFarewell(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-500 transition hover:border-amber-500 hover:bg-amber-500/25 hover:text-white active:scale-95"
          >
            <span>خروج از سامانه</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-7 items-start">
          {/* کارت فشرده و خلوت ختم همگانی */}
          <section className="lg:col-span-5 relative overflow-hidden rounded-3xl border-2 border-amber-500/50 bg-gradient-to-br from-[#0B1D2E]/95 via-[#06131E]/95 to-[#0B1D2E]/95 px-4 py-3.5 sm:p-5 shadow-[0_10px_30px_rgba(236,72,153,0.2)] flex flex-col items-center text-center space-y-2">
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                آیه به آیه تا آسمان
              </h2>
              <p className="text-[10px] sm:text-[11px] font-medium text-slate-200/80">
                به نیابت از ۱۴ شهید حسن‌آباد خالصه
              </p>
            </div>

            <PulsingQuranRahle />

            <div className="w-full space-y-1.5 pt-0.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/55 border border-white/15 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-amber-500 via-amber-500 to-amber-500 transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex items-center justify-between px-0.5 text-[10px] sm:text-[11px] font-bold text-slate-200/85">
                <span>
                  {stats?.khatmNumber
                    ? `ختم ${PERSIAN_DIGITS(stats.khatmNumber)}`
                    : "ختم جاری"}{" "}
                  <strong className="text-amber-500 tabular-nums">
                    ({PERSIAN_DIGITS(progress)}٪)
                  </strong>
                </span>

                <span>
                  سهم شما:{" "}
                  <strong className="text-white tabular-nums">
                    {stats?.myAssigned != null ? PERSIAN_DIGITS(stats.myAssigned) : "—"}
                  </strong>
                </span>

                <span>
                  ختم کامل:{" "}
                  <strong className="text-emerald-500 tabular-nums">
                    {stats?.completedKhatms != null ? PERSIAN_DIGITS(stats.completedKhatms) : "—"}
                  </strong>
                </span>
              </div>
            </div>
          </section>

          {/* بخش‌های ۶ گانه فشرده و خلوت */}
          <section className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs sm:text-sm font-black text-amber-500">
                بخش‌های سامانه
              </h2>
              <a
                href="https://eitaa.com/hasanabadchekhabar"
                target="_blank"
                rel="noreferrer"
                className="md:hidden inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-500"
              >
                <span>📢</span>
                <span>کانال ایتا</span>
              </a>
            </div>

            {/* بنر ویژه بازی رقابتی سفیران صبح */}
            <Link
              href="/safiran"
              className="group relative flex items-center justify-between overflow-hidden rounded-2xl border-2 border-amber-500/50 bg-gradient-to-l from-amber-500/25 via-[#06131E]/60 to-emerald-950/50 px-3.5 py-2.5 shadow-[0_6px_20px_rgba(251,191,36,0.18)] transition hover:scale-[1.01] active:scale-98"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/50 bg-amber-500/20 text-xl shadow-inner group-hover:scale-110 transition-transform">
                  🚀
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-xs sm:text-sm font-black text-amber-500">
                      پاسداران خیمه: عملیات فجر
                    </h3>
                    <span className="rounded-full bg-emerald-500/25 border border-emerald-500/40 px-1.5 py-0.2 text-[9px] font-black text-emerald-500">
                      جدید
                    </span>
                  </div>
                  <p className="truncate text-[10px] font-bold text-slate-100/80">
                    بازی استراتژیک دفاع از خیمه نور • ویژه نوجوانان
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-xl bg-amber-500/20 border border-amber-500/40 px-2.5 py-1 text-[10px] font-black text-amber-500 group-hover:bg-amber-500 group-hover:text-black transition">
                ورود به بازی ←
              </span>
            </Link>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              {FEATURE_CARDS.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className={`group flex flex-col justify-between rounded-2xl border ${card.border} bg-gradient-to-br ${card.gradient} px-3 py-2.5 sm:p-3.5 shadow-sm transition hover:scale-[1.02] active:scale-98`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg sm:text-xl">{card.icon}</span>
                      {card.hasDogTag && <MartyrDogTagMini />}
                    </div>
                    <span className={`text-[10px] font-black ${card.accent} opacity-75 group-hover:opacity-100`}>
                      ←
                    </span>
                  </div>

                  <div className="mt-1.5">
                    <h3 className="text-xs sm:text-sm font-black text-white leading-tight">
                      {card.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-slate-100/75">
                      {card.subtitle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <footer className="pt-1 text-center text-[10px] text-amber-500/55">
          پایگاه بسیج شهیدان حسن‌آباد خالصه • متن قرآن:{" "}
          <a
            href="https://tanzil.net"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-amber-500 underline"
          >
            Tanzil
          </a>
        </footer>
      </div>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] border border-amber-500/35 bg-[#06131E] p-6 text-center shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-white">نصب روی صفحه اصلی گوشی یا دسکتاپ</h3>
            <p className="text-xs leading-6 text-slate-200/85">
              در منوی مرورگر خود گزینه <strong className="text-amber-500">Add to Home Screen</strong> یا <strong className="text-amber-500">Install App</strong> را انتخاب کنید تا اپلیکیشن بدون نیاز به دانلود نصب شود.
            </p>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.origin);
                setCopiedLink(true);
              }}
              className="w-full rounded-xl border border-amber-500/40 bg-amber-500/20 py-2.5 text-xs font-extrabold text-amber-500"
            >
              {copiedLink ? "✓ لینک کپی شد!" : "📋 کپی آدرس سایت"}
            </button>
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-500 py-2.5 text-xs font-black text-white"
            >
              بستن
            </button>
          </div>
        </div>
      )}
      {showFarewell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06131E]/95 p-5 backdrop-blur-xl animate-page-enter">
          <div className="w-full max-w-sm rounded-[32px] border border-amber-500/35 bg-gradient-to-b from-[#0B1D2E] via-[#0B1D2E] to-[#06131E] p-7 text-center shadow-[0_0_50px_rgba(251,191,36,0.2)] space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15 shadow-inner">
              <NooraLogo className="h-10 w-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-black text-amber-500">
                سپاس از همراهی نورانی شما
              </h2>
              <p className="text-xs sm:text-sm font-bold leading-7 text-slate-100/90">
                تلاوت‌ها، اذکار و عبادات شما مقبول درگاه حق باشد. به امید دیدار مجدد در پناه قرآن و اهل‌بیت (ع).
              </p>
              <p className="pt-1 text-xs font-black text-emerald-500">
                التماس دعا • خدانگهدار
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() => {
                  try {
                    window.close();
                  } catch {
                    // ignore
                  }
                  setShowFarewell(false);
                }}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-amber-500 py-3 text-xs sm:text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
              >
                بازگشت به سامانه نورا
              </button>
            </div>
          </div>
        </div>
      )}
      {showNotifSettings && (
        <div
          dir="rtl"
          onClick={() => setShowNotifSettings(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl"
          >
            <AppNotificationSettings
              embedded
              onClose={() => setShowNotifSettings(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
