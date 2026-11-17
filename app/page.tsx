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

const ARABIC_FONT =
  '"Amiri Quran", "Scheherazade New", "Traditional Arabic", "Noto Naskh Arabic", serif';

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

export default function HomePage() {
  const [verse, setVerse] = useState<ApiVerse | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const [loadingVerse, setLoadingVerse] = useState(true);
  const [error, setError] = useState("");

  const initialRequestStarted = useRef(false);
  const requestInProgress = useRef(false);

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

  const getNextVerse = useCallback(async () => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setLoadingVerse(true);
    setError("");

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

  useEffect(() => {
    if (initialRequestStarted.current) return;
    initialRequestStarted.current = true;
    void getNextVerse();
  }, [getNextVerse]);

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

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-pink-500 selection:text-white pb-16"
    >
      {/* پس‌زمینه کهکشانی عمیق با نورهای نئونی متحرک */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-gradient-to-b from-purple-600/30 via-indigo-600/20 to-transparent blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-[40%] -left-40 w-96 h-96 bg-fuchsia-600/20 blur-[140px] pointer-events-none -z-10" />
      <div className="absolute top-[60%] -right-40 w-96 h-96 bg-cyan-600/15 blur-[140px] pointer-events-none -z-10" />

      {/* هدر اپلیکیشن با استیکر سه‌بعدی */}
      <header className="px-4 pt-10 pb-8 text-center sm:pt-14 sm:pb-12">
        <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-tr from-purple-700 via-indigo-600 to-pink-500 p-1 shadow-[0_15px_35px_rgba(168,85,247,0.4)]">
          <div className="flex h-full w-full items-center justify-center rounded-[26px] bg-[#120724] text-4xl shadow-inner">
            📖
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-950/80 border border-purple-500/30 text-purple-300 text-xs font-bold mb-3 shadow-sm">
          <span>✨</span>
          <span>پایگاه بسیج شهیدان حسن‌آباد خالصه</span>
        </div>

        <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl drop-shadow-md">
          Quran Khatm App
        </h1>
        <p className="mt-2 text-sm text-purple-300/80 font-medium">
          هر روز یک آیه، سهمی در نور قرآن کریم
        </p>
      </header>

      {/* بدنه اصلی با چیدمان کارت‌های شیشه‌ای و اسکرول نرم */}
      <main className="mx-auto max-w-xl space-y-8 px-4 sm:px-6">
        {/* کارت سه‌بعدی اصلی آیه */}
        <section className="relative group">
          <div className="absolute -inset-1 rounded-[36px] bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 opacity-40 blur-lg transition duration-500 group-hover:opacity-75" />
          
          <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#140a2a]/90 p-6 shadow-2xl backdrop-blur-2xl sm:p-10">
            {/* استیکر گوشه کارت */}
            <div className="absolute top-5 left-5 text-2xl opacity-80 animate-bounce">
              🕌
            </div>

            <div className="mb-6 text-center">
              <span className="text-xs font-extrabold tracking-widest text-pink-400 uppercase">
                ✦ آیه اختصاص‌یافته به شما ✦
              </span>
            </div>

            {loadingVerse && !verse ? (
              <div className="py-24 text-center text-sm font-medium text-purple-300 animate-pulse">
                در حال دریافت آیه از سرور...
              </div>
            ) : verse ? (
              <div>
                {/* نشانگر سوره و آیه */}
                <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                  <span className="rounded-2xl border border-purple-500/30 bg-purple-900/50 px-4 py-2 text-purple-200 shadow-sm backdrop-blur-md">
                    سوره مبارکه {currentSurahName}
                  </span>
                  <span className="rounded-2xl border border-pink-500/30 bg-pink-950/40 px-4 py-2 text-pink-300 shadow-sm backdrop-blur-md">
                    آیه {PERSIAN_DIGITS(verse.ayah_number)}
                  </span>
                </div>

                {/* کادر متن عربی */}
                <div className="mx-auto my-4 rounded-3xl border border-white/10 bg-black/40 px-6 py-8 shadow-inner sm:px-8 sm:py-10">
                  <p
                    lang="ar"
                    dir="rtl"
                    className="text-center text-[1.85rem] leading-[2.65] text-white drop-shadow-[0_2px_12px_rgba(255,255,255,0.25)] sm:text-[2.6rem] sm:leading-[2.5]"
                    style={{ fontFamily: ARABIC_FONT }}
                  >
                    {verse.arabic_text}
                    <span className="mr-3 inline-block text-xl text-pink-400 sm:text-2xl">
                      ﴿{PERSIAN_DIGITS(verse.ayah_number)}﴾
                    </span>
                  </p>
                </div>

                {/* خط جداکننده زیبا */}
                <div className="my-6 flex items-center justify-center gap-3 text-pink-500/60" aria-hidden="true">
                  <span className="h-px w-14 bg-gradient-to-l from-pink-500/50 to-transparent" />
                  <span className="h-2 w-2 rotate-45 bg-pink-400 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                  <span className="h-px w-14 bg-gradient-to-r from-pink-500/50 to-transparent" />
                </div>

                {/* ترجمه فارسی */}
                <div className="mx-auto max-w-lg px-2">
                  <p className="text-center text-base font-medium leading-[2.2] text-purple-100 sm:text-lg sm:leading-[2.3]">
                    {verse.translation || "ترجمه این آیه هنوز ثبت نشده است."}
                  </p>
                  {verse.translation && (
                    <p className="mt-3 text-center text-xs text-purple-400/70 font-semibold">
                      ترجمه استاد محسن قرائتی
                    </p>
                  )}
                </div>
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

            {/* دکمه اکشن سه‌بعدی و جذاب */}
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => void getNextVerse()}
                disabled={loadingVerse}
                className="group relative inline-flex min-h-[56px] w-full max-w-xs items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 px-8 py-4 text-base font-black text-white shadow-[0_10px_30px_rgba(236,72,153,0.5)] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_15px_40px_rgba(236,72,153,0.7)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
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
        </section>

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

          {/* نوار پیشرفت */}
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
                className="h-full rounded-full bg-gradient-to-l from-pink-500 via-purple-500 to-indigo-500 shadow-[0_0_15px_rgba(236,72,153,0.8)] transition-all duration-700"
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

      {/* پاورقی ساده */}
      <footer className="mt-12 text-center text-xs text-purple-400/50">
        <p className="font-bold text-purple-300">پایگاه بسیج شهیدان • حسن‌آباد خالصه</p>
        <p className="mt-1">طراحی‌شده با رابط کاربری مدرن کهکشانی</p>
      </footer>
    </div>
  );
}