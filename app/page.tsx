"use client";
import NooraLogo from "@/components/NooraLogo";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getTodayCalendarInfo, type TodayCalendarInfo } from "@/lib/occasions";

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

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const APP_MODULES = [
  {
    href: "/tilawat",
    title: "قرآن و مصحف کامل",
    subtitle: "سوره، صفحه، جزء و حزب",
    icon: "📖",
    border: "border-amber-400/35",
    bg: "from-amber-950/45 to-[#160b2e]",
  },
  {
    href: "/awqat",
    title: "تقویم و اوقات شرعی",
    subtitle: "مناسبت‌ها، اذان و تاریخ",
    icon: "🕌",
    border: "border-sky-400/35",
    bg: "from-sky-950/45 to-[#160b2e]",
  },
  {
    href: "/dua",
    title: "مفاتیح و ادعیه",
    subtitle: "عاشورا، کمیل، توسل و حدیث کساء",
    icon: "🤲",
    border: "border-emerald-400/35",
    bg: "from-emerald-950/45 to-[#160b2e]",
  },
  {
    href: "/ibadat",
    title: "ذکرشمار همراه",
    subtitle: "صلوات، تسبیحات و ذکر دلخواه",
    icon: "📿",
    border: "border-cyan-400/35",
    bg: "from-cyan-950/45 to-[#160b2e]",
  },
  {
    href: "/shohada",
    title: "یادمان ۱۴ شهید",
    subtitle: "زندگی‌نامه و وصیت‌نامه",
    icon: "🌷",
    border: "border-rose-400/35",
    bg: "from-rose-950/45 to-[#160b2e]",
  },
  {
    href: "/sadaghah",
    title: "پرداخت صدقه",
    subtitle: "پویش همدلی حسن‌آباد خالصه",
    icon: "💚",
    border: "border-teal-400/35",
    bg: "from-teal-950/45 to-[#160b2e]",
  },
];

export default function HomePage() {
  const [calendarInfo, setCalendarInfo] = useState<TodayCalendarInfo | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      const result = await response.json();
      if (response.ok && result.success) {
        setStats(result.stats);
      }
    } catch {}
  }, []);

  useEffect(() => {
    setCalendarInfo(getTodayCalendarInfo(new Date()));
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      setIsStandalone(standalone);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
  }, []);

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

  const statsSummary = useMemo(
    () => [
      { label: "آیات ختم جاری", value: stats ? PERSIAN_DIGITS(stats.currentKhatmAssigned) : "—" },
      { label: "سهم تلاوت شما", value: stats ? PERSIAN_DIGITS(stats.myAssigned) : "—" },
      { label: "ختم‌های کامل‌شده", value: stats ? PERSIAN_DIGITS(stats.completedKhatms) : "—" },
    ],
    [stats]
  );

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased selection:bg-pink-500 selection:text-white pb-10"
    >
      <div className="mx-auto max-w-xl lg:max-w-6xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-7 space-y-6 lg:space-y-8">
        {/* نوار هدر مینیمال و ریسپانسیو */}
        <header className="lg:hidden flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#120729]/80 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 lg:h-12 lg:w-12 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-xl lg:text-2xl shadow">
              🕌
            </span>
            <div>
              <div className="text-sm lg:text-lg font-black text-white">
                آیه به آیه تا آسمان
              </div>
              <div className="text-[11px] lg:text-xs font-bold text-amber-300/90">
                پایگاه بسیج شهیدان حسن‌آباد خالصه
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-3">
            {calendarInfo && (
              <Link
                href="/awqat"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-purple-200 transition hover:border-amber-400/50 hover:text-white"
              >
                <span>🗓️</span>
                <span>{calendarInfo.persianFullText}</span>
              </Link>
            )}

            <a
              href="https://eitaa.com/hasanabadchekhabar"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-orange-400/35 bg-orange-500/15 px-3.5 py-2 text-xs font-black text-orange-200 transition hover:border-orange-300 hover:text-white"
            >
              <span>📢</span>
              <span>کانال ایتا پایگاه</span>
            </a>

            {!isStandalone && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-black text-amber-200 transition hover:border-amber-300 hover:text-white active:scale-95"
              >
                <span>📲</span>
                <span>نصب برنامه</span>
              </button>
            )}
          </div>
        </header>

        {/* چیدمان دو ستونه در دسکتاپ و تک‌ستونه در موبایل */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* ستون اول (۵ ستون در دسکتاپ): کارت محوری ختم همگانی قرآن */}
          <section className="lg:col-span-5 relative overflow-hidden rounded-[30px] border-2 border-amber-400/50 bg-gradient-to-br from-[#25104d] via-[#170933] to-[#230e45] p-5 sm:p-6 lg:p-7 shadow-[0_12px_40px_rgba(236,72,153,0.22)] space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/20 px-3 py-0.5 text-[11px] font-black text-amber-200">
                  <span>✨</span>
                  <span>پویش اصلی پایگاه • یا صاحب‌الزمان (عج)</span>
                </span>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  ختم همگانی قرآن کریم
                </h1>
                <p className="text-xs font-medium text-purple-200/85">
                  به نیابت از ۱۴ شهید والامقام حسن‌آباد خالصه
                </p>
              </div>

              <div className="shrink-0 rounded-2xl border border-pink-400/40 bg-pink-500/15 px-3.5 py-2 text-center">
                <div className="text-xs font-black text-amber-300">
                  {stats?.khatmNumber ? `ختم ${PERSIAN_DIGITS(stats.khatmNumber)}` : "ختم جاری"}
                </div>
                <div className="mt-0.5 text-base font-black text-white tabular-nums">
                  {PERSIAN_DIGITS(progress)}٪
                </div>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-black/55 border border-white/15 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-amber-400 via-pink-500 to-purple-500 transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                {statsSummary.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/15 bg-black/40 py-3 px-2 shadow-inner"
                  >
                    <div className="text-base sm:text-lg font-black text-amber-300 tabular-nums">
                      {item.value}
                    </div>
                    <div className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-purple-100/85">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Link
              href="/khatm"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 py-4 text-sm sm:text-base font-black text-white shadow-[0_8px_25px_rgba(236,72,153,0.4)] transition hover:opacity-95 active:scale-[0.98]"
            >
              <span>دریافت سهم آیه و ورود به ختم همگانی</span>
              <span>🌟</span>
            </Link>
          </section>

          {/* ستون دوم (۷ ستون در دسکتاپ): بخش‌ها و خدمات کاربردی */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm lg:text-base font-black text-amber-200">
                بخش‌ها و خدمات کاربردی سامانه جامع
              </h2>
              <a
                href="https://eitaa.com/hasanabadchekhabar"
                target="_blank"
                rel="noreferrer"
                className="md:hidden text-[11px] font-extrabold text-orange-300 hover:underline"
              >
                📢 کانال ایتا پایگاه ←
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-2 gap-3 lg:gap-4">
              {APP_MODULES.map((mod) => (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className={`group flex items-center gap-3.5 lg:gap-4 rounded-2xl border ${mod.border} bg-gradient-to-l ${mod.bg} p-4 lg:p-5 text-right shadow-lg transition hover:scale-[1.015] hover:border-amber-400/60 active:scale-[0.98]`}
                >
                  <span className="flex h-12 w-12 lg:h-14 lg:w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/35 text-2xl lg:text-3xl transition group-hover:scale-105">
                    {mod.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs sm:text-sm lg:text-base font-black text-white group-hover:text-amber-200 transition">
                      {mod.title}
                    </div>
                    <div className="mt-1 truncate text-[11px] lg:text-xs text-purple-200/75">
                      {mod.subtitle}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* بنر تقویم امروز مخصوص نمای دسکتاپ */}
            {calendarInfo && (
              <Link
                href="/awqat"
                className="hidden lg:flex items-center justify-between rounded-2xl border border-purple-400/25 bg-[#140a2a]/90 px-5 py-4 transition hover:border-amber-400/45"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📅</span>
                  <div>
                    <div className="text-xs font-black text-white">
                      {calendarInfo.persianFullText} • {calendarInfo.hijriFullText}
                    </div>
                    <div className="mt-0.5 text-[11px] text-purple-200/75">
                      {calendarInfo.occasionText
                        ? `مناسبت روز: ${calendarInfo.occasionText}`
                        : "مشاهده جدول کامل اوقات شرعی و مناسبت‌های تقویم"}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-black text-amber-300">
                  مشاهده تقویم و اوقات شرعی ←
                </span>
              </Link>
            )}
          </section>
        </div>

        {/* فوتر */}
        <footer className="pt-2 text-center text-[11px] lg:text-xs text-purple-300/60">
          پایگاه بسیج شهیدان حسن‌آباد خالصه • متن قرآن از پایگاه{" "}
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

      {/* مودال راهنمای نصب PWA */}
      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] border border-amber-400/35 bg-[#140a2a] p-6 text-center shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-white">نصب روی صفحه اصلی گوشی یا دسکتاپ</h3>
            <p className="text-xs leading-6 text-purple-200/85">
              در منوی مرورگر خود گزینه <strong className="text-amber-300">Add to Home Screen</strong> یا <strong className="text-amber-300">Install App</strong> را انتخاب کنید تا اپلیکیشن بدون نیاز به دانلود نصب شود.
            </p>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.origin);
                setCopiedLink(true);
              }}
              className="w-full rounded-xl border border-amber-400/40 bg-amber-500/20 py-2.5 text-xs font-extrabold text-amber-200"
            >
              {copiedLink ? "✓ لینک کپی شد!" : "📋 کپی آدرس سایت"}
            </button>
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-2.5 text-xs font-black text-white"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
