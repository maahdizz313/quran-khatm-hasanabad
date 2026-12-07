"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import NooraLogo from "@/components/NooraLogo";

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
  String(value).replace(/\d/g, (digit) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"[Number(digit)]);

const BAGH_STARS = [
  { id: 1, top: "8%", left: "12%", size: 15, speed: 0.18, opacity: 0.75 },
  { id: 2, top: "18%", left: "84%", size: 12, speed: 0.26, opacity: 0.6 },
  { id: 3, top: "34%", left: "20%", size: 18, speed: 0.14, opacity: 0.8 },
  { id: 4, top: "52%", left: "86%", size: 14, speed: 0.22, opacity: 0.7 },
  { id: 5, top: "70%", left: "14%", size: 16, speed: 0.25, opacity: 0.65 },
  { id: 6, top: "85%", left: "78%", size: 18, speed: 0.16, opacity: 0.75 },
];

const FEATURE_CARDS = [
  {
    href: "/tilawat",
    icon: "\uD83D\uDCD6",
    title: "\u0645\u0635\u062D\u0641 \u06A9\u0627\u0645\u0644 \u0642\u0631\u0622\u0646",
    subtitle: "\u06F3\u06F0 \u062C\u0632\u0621 \u0628\u0627 \u0635\u0648\u062A \u0648 \u062A\u0631\u062C\u0645\u0647",
    border: "border-emerald-400/35",
    gradient: "from-emerald-950/60 to-[#230e45]",
    accent: "text-emerald-300",
  },
  {
    href: "/dua",
    icon: "\uD83E\uDD32",
    title: "\u0645\u0641\u0627\u062A\u06CC\u062D \u0648 \u0627\u062F\u0639\u06CC\u0647",
    subtitle: "\u062F\u0639\u0627 \u0648 \u0632\u06CC\u0627\u0631\u062A \u0628\u0627 \u0635\u0648\u062A",
    border: "border-amber-400/35",
    gradient: "from-amber-950/55 to-[#230e45]",
    accent: "text-amber-300",
  },
  {
    href: "/awqat",
    icon: "\uD83D\uDDD3\uFE0F",
    title: "\u062A\u0642\u0648\u06CC\u0645 \u0648 \u0627\u0648\u0642\u0627\u062A",
    subtitle: "\u0645\u0646\u0627\u0633\u0628\u062A\u200C\u0647\u0627 \u0648 \u0627\u0630\u0627\u0646 \u0634\u0647\u0631",
    border: "border-sky-400/35",
    gradient: "from-sky-950/60 to-[#230e45]",
    accent: "text-sky-300",
  },
  {
    href: "/ibadat",
    icon: "\uD83D\uDCFF",
    title: "\u0630\u06A9\u0631\u0634\u0645\u0627\u0631 \u0648 \u0631\u06A9\u0639\u062A\u200C\u0634\u0645\u0627\u0631",
    subtitle: "\u062A\u0633\u0628\u06CC\u062D\u0627\u062A \u0648 \u0631\u06A9\u0639\u0627\u062A \u0646\u0645\u0627\u0632",
    border: "border-purple-400/35",
    gradient: "from-purple-950/65 to-[#230e45]",
    accent: "text-purple-300",
  },
  {
    href: "/shohada",
    icon: "\uD83C\uDF37",
    title: "\u06CC\u0627\u062F\u0645\u0627\u0646 \u06F1\u06F4 \u0634\u0647\u06CC\u062F",
    subtitle: "\u0632\u0646\u062F\u06AF\u06CC\u0646\u0627\u0645\u0647 \u0648 \u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647",
    border: "border-rose-400/35",
    gradient: "from-rose-950/60 to-[#230e45]",
    accent: "text-rose-300",
  },
  {
    href: "/sadaghah",
    icon: "\uD83D\uDC9A",
    title: "\u0635\u062F\u0642\u0647 \u0648 \u0646\u0630\u0648\u0631\u0627\u062A",
    subtitle: "\u067E\u0631\u062F\u0627\u062E\u062A \u0622\u0646\u0644\u0627\u06CC\u0646 \u062E\u06CC\u0631\u0627\u062A",
    border: "border-teal-400/35",
    gradient: "from-teal-950/60 to-[#230e45]",
    accent: "text-teal-300",
  },
];

function PulsingQuranRahle() {
  return (
    <Link
      href="/khatm"
      aria-label={"\u0648\u0631\u0648\u062F \u0628\u0647 \u062E\u062A\u0645 \u0647\u0645\u06AF\u0627\u0646\u06CC \u0642\u0631\u0622\u0646"}
      className="group relative mx-auto flex flex-col items-center justify-center py-1 select-none focus:outline-none"
    >
      <span
        aria-hidden="true"
        className="absolute h-24 w-24 rounded-full bg-amber-400/20 blur-xl animate-pulse"
      />
      <span
        aria-hidden="true"
        className="absolute h-20 w-20 rounded-full border border-amber-300/35 animate-ping [animation-duration:2.8s]"
      />

      <div className="relative flex h-20 w-24 items-center justify-center rounded-2xl border border-amber-300/45 bg-gradient-to-b from-amber-500/20 via-purple-900/45 to-amber-600/20 shadow-[0_0_26px_rgba(251,191,36,0.35)] backdrop-blur-sm transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
        <span className="absolute -top-1 right-2.5 h-1.5 w-1.5 rounded-full bg-amber-200 animate-ping [animation-duration:2s]" />
        <span className="absolute -bottom-1 left-3.5 h-1.5 w-1.5 rounded-full bg-amber-300 animate-ping [animation-duration:2.5s]" />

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
              <stop offset="100%" stopColor="#FDE68A" />
            </linearGradient>
            <linearGradient id="coverGold" x1="14" y1="26" x2="106" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>

          <path
            d="M60 6L62.2 13.8L70 16L62.2 18.2L60 26L57.8 18.2L50 16L57.8 13.8L60 6Z"
            fill="#FDE68A"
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

          <path d="M27 37C36 36 45 38 53 43" stroke="#D97706" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M27 43C36 42 45 44 53 49" stroke="#B45309" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
          <path d="M93 37C84 36 75 38 67 43" stroke="#D97706" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M93 43C84 42 75 44 67 49" stroke="#B45309" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />

          <line x1="60" y1="40" x2="60" y2="68" stroke="#92400E" strokeWidth="1.8" />
        </svg>
      </div>

      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-200 transition group-hover:bg-amber-500/25">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-ping" />
        <span>{"\u0644\u0645\u0633 \u0645\u0635\u062D\u0641 \u0628\u0631\u0627\u06CC \u062F\u0631\u06CC\u0627\u0641\u062A \u0622\u06CC\u0647"}</span>
      </span>
    </Link>
  );
}

export default function HomePage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [scrollY, setScrollY] = useState<number>(0);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [showFarewell, setShowFarewell] = useState<boolean>(false);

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
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      setIsStandalone(standalone);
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
      className="relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-pink-500 selection:text-white pb-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-24 -right-20 h-64 w-64 rounded-full bg-amber-500/10 blur-2xl" />
        <div className="absolute top-1/3 -left-20 h-72 w-72 rounded-full bg-purple-600/15 blur-2xl" />
        <div className="absolute bottom-10 right-1/4 h-64 w-64 rounded-full bg-pink-600/10 blur-2xl" />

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
                fill="#FDE68A"
              />
            </svg>
          );
        })}
      </div>

      <div className="relative z-10 mx-auto max-w-xl lg:max-w-6xl px-3 pt-2.5 sm:pt-4 sm:px-6 lg:px-8 lg:pt-6 space-y-3 lg:space-y-6">
        {/* هدر فشرده موبایل */}
        <header className="lg:hidden flex items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-[#120729]/90 px-3 py-2 shadow-md backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-500/20 to-purple-600/25">
              <NooraLogo className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xs font-black text-white leading-tight">
                {"\u0633\u0627\u0645\u0627\u0646\u0647 \u0641\u0631\u0647\u0646\u06AF\u06CC \u0646\u0648\u0631\u0627"}
              </h1>
              <p className="truncate text-[10px] font-bold text-amber-300/90">
                {"\u067E\u0627\u06CC\u06AF\u0627\u0647 \u0628\u0633\u06CC\u062C \u0634\u0647\u06CC\u062F\u0627\u0646 \u062D\u0633\u0646\u200C\u0622\u0628\u0627\u062F \u062E\u0627\u0644\u0635\u0647"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {!isStandalone && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-black text-amber-200 transition hover:border-amber-300 hover:text-white active:scale-95"
              >
                <span>{"\uD83D\uDCF2"}</span>
                <span>{"\u0646\u0635\u0628"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFarewell(true)}
              aria-label="خروج از سامانه"
              className="inline-flex items-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[10px] font-black text-rose-200 transition hover:border-rose-300 hover:bg-rose-500/25 hover:text-white active:scale-95"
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

        {/* نوار دکمه خروج در نمای دسکتاپ */}
        <div className="hidden lg:flex items-center justify-end">
          <button
            type="button"
            onClick={() => setShowFarewell(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-black text-rose-200 transition hover:border-rose-300 hover:bg-rose-500/25 hover:text-white active:scale-95"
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
          <section className="lg:col-span-5 relative overflow-hidden rounded-3xl border-2 border-amber-400/50 bg-gradient-to-br from-[#25104d]/95 via-[#170933]/95 to-[#230e45]/95 px-4 py-3.5 sm:p-5 shadow-[0_10px_30px_rgba(236,72,153,0.2)] flex flex-col items-center text-center space-y-2">
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                {"\u0622\u06CC\u0647 \u0628\u0647 \u0622\u06CC\u0647 \u062A\u0627 \u0622\u0633\u0645\u0627\u0646"}
              </h2>
              <p className="text-[10px] sm:text-[11px] font-medium text-purple-200/80">
                {"\u0628\u0647 \u0646\u06CC\u0627\u0628\u062A \u0627\u0632 \u06F1\u06F4 \u0634\u0647\u06CC\u062F \u062D\u0633\u0646\u200C\u0622\u0628\u0627\u062F \u062E\u0627\u0644\u0635\u0647"}
              </p>
            </div>

            <PulsingQuranRahle />

            <div className="w-full space-y-1.5 pt-0.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/55 border border-white/15 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-amber-400 via-pink-500 to-purple-500 transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex items-center justify-between px-0.5 text-[10px] sm:text-[11px] font-bold text-purple-200/85">
                <span>
                  {stats?.khatmNumber
                    ? `\u062E\u062A\u0645 ${PERSIAN_DIGITS(stats.khatmNumber)}`
                    : "\u062E\u062A\u0645 \u062C\u0627\u0631\u06CC"}{" "}
                  <strong className="text-amber-300 tabular-nums">
                    ({PERSIAN_DIGITS(progress)}{"\u066A"})
                  </strong>
                </span>

                <span>
                  {"\u0633\u0647\u0645 \u0634\u0645\u0627:"}{" "}
                  <strong className="text-white tabular-nums">
                    {stats?.myAssigned != null ? PERSIAN_DIGITS(stats.myAssigned) : "\u2014"}
                  </strong>
                </span>

                <span>
                  {"\u062E\u062A\u0645 \u06A9\u0627\u0645\u0644:"}{" "}
                  <strong className="text-emerald-300 tabular-nums">
                    {stats?.completedKhatms != null ? PERSIAN_DIGITS(stats.completedKhatms) : "\u2014"}
                  </strong>
                </span>
              </div>
            </div>
          </section>

          {/* بخش‌های ۶ گانه فشرده و خلوت */}
          <section className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs sm:text-sm font-black text-amber-200">
                {"\u0628\u062E\u0634\u200C\u0647\u0627\u06CC \u0633\u0627\u0645\u0627\u0646\u0647"}
              </h2>
              <a
                href="https://eitaa.com/hasanabadchekhabar"
                target="_blank"
                rel="noreferrer"
                className="md:hidden inline-flex items-center gap-1 rounded-full border border-orange-400/35 bg-orange-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-orange-200"
              >
                <span>{"\uD83D\uDCE2"}</span>
                <span>{"\u06A9\u0627\u0646\u0627\u0644 \u0627\u06CC\u062A\u0627"}</span>
              </a>
            </div>

            {/* بنر ویژه بازی رقابتی سفیران صبح */}
            <Link
              href="/safiran"
              className="group relative flex items-center justify-between overflow-hidden rounded-2xl border-2 border-amber-400/50 bg-gradient-to-l from-amber-500/25 via-purple-900/60 to-emerald-950/50 px-3.5 py-2.5 shadow-[0_6px_20px_rgba(251,191,36,0.18)] transition hover:scale-[1.01] active:scale-98"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/50 bg-amber-500/20 text-xl shadow-inner group-hover:scale-110 transition-transform">
                  🚀
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-xs sm:text-sm font-black text-amber-200">
                      {"پاسداران خیمه: عملیات فجر"}
                    </h3>
                    <span className="rounded-full bg-emerald-500/25 border border-emerald-400/40 px-1.5 py-0.2 text-[9px] font-black text-emerald-300">
                      {"جدید"}
                    </span>
                  </div>
                  <p className="truncate text-[10px] font-bold text-purple-100/80">
                    {"بازی استراتژیک دفاع از خیمه نور • ویژه نوجوانان"}
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-xl bg-amber-500/20 border border-amber-300/40 px-2.5 py-1 text-[10px] font-black text-amber-200 group-hover:bg-amber-400 group-hover:text-black transition">
                {"ورود به بازی ←"}
              </span>
            </Link>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              {FEATURE_CARDS.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className={`group flex flex-col justify-between rounded-2xl border ${card.border} bg-gradient-to-br ${card.gradient} px-3 py-2.5 sm:p-3.5 shadow-sm transition hover:scale-[1.02] active:scale-98`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg sm:text-xl">{card.icon}</span>
                    <span className={`text-[10px] font-black ${card.accent} opacity-75 group-hover:opacity-100`}>
                      {"\u2190"}
                    </span>
                  </div>

                  <div className="mt-1.5">
                    <h3 className="text-xs sm:text-sm font-black text-white leading-tight">
                      {card.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-purple-100/75">
                      {card.subtitle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <footer className="pt-1 text-center text-[10px] text-purple-300/55">
          {"\u067E\u0627\u06CC\u06AF\u0627\u0647 \u0628\u0633\u06CC\u062C \u0634\u0647\u06CC\u062F\u0627\u0646 \u062D\u0633\u0646\u200C\u0622\u0628\u0627\u062F \u062E\u0627\u0644\u0635\u0647 \u2022 \u0645\u062A\u0646 \u0642\u0631\u0622\u0646:"}{" "}
          <a
            href="https://tanzil.net"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-pink-400 underline"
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
            className="w-full max-w-sm rounded-[28px] border border-amber-400/35 bg-[#140a2a] p-6 text-center shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-white">{"\u0646\u0635\u0628 \u0631\u0648\u06CC \u0635\u0641\u062D\u0647 \u0627\u0635\u0644\u06CC \u06AF\u0648\u0634\u06CC \u06CC\u0627 \u062F\u0633\u06A9\u062A\u0627\u067E"}</h3>
            <p className="text-xs leading-6 text-purple-200/85">
              {"\u062F\u0631 \u0645\u0646\u0648\u06CC \u0645\u0631\u0648\u0631\u06AF\u0631 \u062E\u0648\u062F \u06AF\u0632\u06CC\u0646\u0647"} <strong className="text-amber-300">Add to Home Screen</strong> {"\u06CC\u0627"} <strong className="text-amber-300">Install App</strong> {"\u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0627\u067E\u0644\u06CC\u06A9\u06CC\u0634\u0646 \u0628\u062F\u0648\u0646 \u0646\u06CC\u0627\u0632 \u0628\u0647 \u062F\u0627\u0646\u0644\u0648\u062F \u0646\u0635\u0628 \u0634\u0648\u062F."}
            </p>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.origin);
                setCopiedLink(true);
              }}
              className="w-full rounded-xl border border-amber-400/40 bg-amber-500/20 py-2.5 text-xs font-extrabold text-amber-200"
            >
              {copiedLink ? "\u2713 \u0644\u06CC\u0646\u06A9 \u06A9\u067E\u06CC \u0634\u062F!" : "\uD83D\uDCCB \u06A9\u067E\u06CC \u0622\u062F\u0631\u0633 \u0633\u0627\u06CC\u062A"}
            </button>
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-2.5 text-xs font-black text-white"
            >
              {"\u0628\u0633\u062A\u0646"}
            </button>
          </div>
        </div>
      )}
      {showFarewell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070112]/95 p-5 backdrop-blur-xl animate-page-enter">
          <div className="w-full max-w-sm rounded-[32px] border border-amber-400/35 bg-gradient-to-b from-[#1a0d38] via-[#120729] to-[#0c041c] p-7 text-center shadow-[0_0_50px_rgba(251,191,36,0.2)] space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 shadow-inner">
              <NooraLogo className="h-10 w-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-black text-amber-300">
                سپاس از همراهی نورانی شما
              </h2>
              <p className="text-xs sm:text-sm font-bold leading-7 text-purple-100/90">
                تلاوت‌ها، اذکار و عبادات شما مقبول درگاه حق باشد. به امید دیدار مجدد در پناه قرآن و اهل‌بیت (ع).
              </p>
              <p className="pt-1 text-xs font-black text-emerald-300">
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
                className="w-full rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-xs sm:text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
              >
                بازگشت به سامانه نورا
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}