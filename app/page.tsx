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

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F051D]";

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
        icon: "📖",
      },
      {
        label: "سهم تلاوت شما",
        value: stats ? PERSIAN_DIGITS(stats.myAssigned) : "—",
        icon: "✨",
      },
      {
        label: "ختم‌های کامل‌شده",
        value: stats ? PERSIAN_DIGITS(stats.completedKhatms) : "—",
        icon: "🌙",
      },
      {
        label: "آیات باقی‌مانده",
        value: stats ? PERSIAN_DIGITS(stats.remaining) : "—",
        icon: "⏳",
      },
    ],
    [stats],
  );

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen overflow-x-hidden bg-[#0F051D] text-white antialiased selection:bg-purple-500 selection:text-white"
    >
      {/* پس‌زمینه کهکشانی با گرادیانت‌های نورانی متحرک */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[650px] bg-[radial-gradient(ellipse_at_top,_rgba(147,51,234,0.35),_transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-40 -z-10 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-96 -z-10 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl"
      />

      {/* هدر اپلیکیشن */}
      <header className="px-5 pb-8 pt-10 text-center sm:pb-12 sm:pt-16">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-600/40 to-indigo-900/60 p-3.5 text-3xl shadow-[0_15px_35px_rgba(147,51,234,0.3)] backdrop-blur-xl">
          📖
        </div>

        <p className="mb-2 text-xs font-semibold tracking-wider text-purple-300 uppercase">
          سامانه هوشمند ختم قرآن
        </p>

        <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
          Quran Khatm App
        </h1>

        <p className="mt-2.5 text-xs font-medium text-purple-200/80 sm:text-sm">
          پایگاه بسیج شهیدان • حسن‌آباد خالصه
        </p>
      </header>

      {/* بخش اصلی با حالت اسکرول محور و کارت‌های سه بعدی */}
      <main className="mx-auto max-w-2xl space-y-8 px-4 pb-20 sm:space-y-12 sm:px-6">
        {/* کارت سه‌بعدی نمایش آیه */}
        <section aria-labelledby="verse-heading">
          <div className="relative overflow-hidden rounded-[32px] border border-purple-500/25 bg-gradient-to-b from-purple-900/40 to-[#170b2c]/80 p-6 shadow-[0_25px_60px_-15px_rgba(93,52,208,0.4)] backdrop-blur-2xl sm:p-10">
            {/* نوار نورانی بالای کارت */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-purple-400 to-transparent" />

            <h2
              id="verse-heading"
              className="mb-6 text-center text-xs font-bold tracking-widest text-purple-300 uppercase"
            >
              ✦ آیه اختصاص‌یافته به شما ✦
            </h2>

            {loadingVerse && !verse ? (
              <div
                role="status"
                className="py-24 text-center text-sm font-medium text-purple-200 animate-pulse"
              >
                در حال دریافت آیه از بارگاه الهی…
              </div>
            ) : verse ? (
              <div
                aria-busy={loadingVerse}
                className={`transition-opacity duration-300 ${
                  loadingVerse ? "opacity-50" : "opacity-100"
                }`}
              >
                {/* نشان سوره و آیه */}
                <div className="mb-7 flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold">
                  <span className="rounded-full border border-purple-500/30 bg-purple-950/60 px-4 py-1.5 text-purple-200 shadow-inner">
                    سوره مبارکه {currentSurahName}
                  </span>

                  <span className="rounded-full border border-amber-500/30 bg-amber-950/40 px-4 py-1.5 text-amber-300 shadow-inner">
                    آیه {PERSIAN_DIGITS(verse.ayah_number)}
                  </span>
                </div>

                {/* کادر سه‌بعدی متن عربی */}
                <div className="mx-auto rounded-2xl border border-white/10 bg-black/30 px-5 py-9 shadow-[inset_0_2px_15px_rgba(0,0,0,0.5)] sm:px-10 sm:py-12">
                  <p
                    lang="ar"
                    dir="rtl"
                    className="text-center text-[1.8rem] leading-[2.6] text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.2)] sm:text-[2.6rem] sm:leading-[2.5]"
                    style={{ fontFamily: ARABIC_FONT }}
                  >
                    {verse.arabic_text}
                    <span
                      aria-hidden="true"
                      className="mr-2.5 inline-block text-xl text-amber-400 sm:text-2xl"
                    >
                      ﴿{PERSIAN_DIGITS(verse.ayah_number)}﴾
                    </span>
                  </p>
                </div>

                <div className="my-7 flex items-center justify-center gap-3 text-purple-400/60" aria-hidden="true">
                  <span className="h-px w-16 bg-gradient-to-l from-purple-500/50 to-transparent" />
                  <span className="h-1.5 w-1.5 rotate-45 bg-purple-400" />
                  <span className="h-px w-16 bg-gradient-to-r from-purple-500/50 to-transparent" />
                </div>

                {/* ترجمه فارسی */}
                <div className="mx-auto max-w-xl px-2">
                  <p className="text-center text-base font-medium leading-[2.15] text-purple-100 sm:text-lg sm:leading-[2.2]">
                    {verse.translation ||
                      "ترجمه این آیه هنوز به سامانه اضافه نشده است."}
                  </p>
                  {verse.translation && (
                    <p className="mt-3 text-center text-xs text-purple-300/60">
                      ترجمه استاد محسن قرائتی
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-sm text-purple-300">
                هنوز آیه‌ای دریافت نشده است.
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mt-6 rounded-2xl border border-red-500/30 bg-red-950/50 p-3.5 text-center text-xs font-medium text-red-200"
              >
                {error}
              </p>
            )}

            {/* دکمه اکشن سه‌بعدی و جذاب (مشابه دکمه Get Started در تصویر) */}
            <div className="mt-8 flex justify-center sm:mt-10">
              <button
                type="button"
                onClick={() => void getNextVerse()}
                disabled={loadingVerse}
                className={`group relative inline-flex min-h-[54px] w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 px-8 py-4 text-base font-black text-slate-950 shadow-[0_15px_30px_rgba(251,191,36,0.35)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_20px_40px_rgba(251,191,36,0.5)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:min-w-[240px] ${focusRing}`}
              >
                <span className="relative z-10 flex items-center gap-2">
                  {loadingVerse ? "در حال دریافت…" : "آیه بعدی (Next Verse)"}
                  <span className="transition-transform group-hover:-translate-x-1">←</span>
                </span>
                <div className="absolute inset-0 bg-white/20 opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            </div>

            <p className="mt-6 text-center text-[11px] leading-5 text-purple-300/50">
              با دریافت هر آیه، سهم تلاوت شما در سامانه ثبت می‌گردد.
            </p>
          </div>
        </section>

        {/* بخش کارت‌های آمار سه بعدی (گرید مدرن) */}
        <section aria-labelledby="stats-heading">
          <div className="mb-5 text-center sm:mb-6">
            <h2
              id="stats-heading"
              className="text-xl font-extrabold text-white sm:text-2xl"
            >
              وضعیت ختم قرآن
            </h2>
            <p className="mt-1.5 text-xs text-purple-300/70 sm:text-sm">
              گزارش زنده مشارکت همگانی در پایگاه شهیدان
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
            {statsCards.map((stat) => (
              <div
                key={stat.label}
                className="group relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-950/50 to-[#120722]/80 p-4 text-center shadow-xl backdrop-blur-xl transition-transform duration-300 hover:-translate-y-1 sm:p-5"
              >
                <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-purple-500/30 bg-purple-900/40 text-xl shadow-inner sm:mb-3.5 sm:h-12 sm:w-12 sm:text-2xl">
                  {stat.icon}
                </div>

                <div className="text-2xl font-black tabular-nums text-white drop-shadow sm:text-3xl">
                  {stat.value}
                </div>

                <div className="mt-1.5 text-xs font-medium leading-5 text-purple-200/70 sm:text-sm">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* کارت پیشرفت ختم */}
          <div className="mt-4 overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-950/50 to-[#120722]/80 p-5 shadow-xl backdrop-blur-xl sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-white sm:text-base">
                  پیشرفت ختم جاری
                </h3>

                <p className="mt-1 text-xs text-purple-300/60">
                  مسیر تکمیل ختم قرآن کریم
                  {stats?.khatmNumber
                    ? ` ـ ختم شماره ${PERSIAN_DIGITS(stats.khatmNumber)}`
                    : ""}
                </p>
              </div>

              <span className="rounded-full border border-amber-500/30 bg-amber-950/50 px-4 py-1.5 text-xs font-black text-amber-300 shadow-inner sm:text-sm">
                {stats ? `${PERSIAN_DIGITS(progress)}٪` : "—"}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="پیشرفت ختم جاری"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-3 w-full overflow-hidden rounded-full bg-purple-950/80 p-0.5 border border-purple-500/30"
            >
              <div
                className="h-full rounded-full bg-gradient-to-l from-purple-400 via-indigo-500 to-amber-400 shadow-[0_0_15px_rgba(147,51,234,0.7)] transition-[width] duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>

            {stats && (
              <p className="mt-3 text-xs text-purple-300/70">
                {PERSIAN_DIGITS(stats.currentKhatmAssigned)} آیه از{" "}
                {PERSIAN_DIGITS(TOTAL_VERSES)} آیه ثبت شده است
              </p>
            )}
          </div>
        </section>
      </main>

      {/* پابرگ */}
      <footer className="border-t border-purple-500/20 bg-[#090211]/80 px-4 py-8 text-center backdrop-blur-xl sm:py-10">
        <p className="text-sm font-bold text-white">
          پایگاه بسیج شهیدان
        </p>

        <p className="mt-1 text-xs text-purple-300/70">
          حسن‌آباد خالصه
        </p>

        <p className="mt-4 text-xs leading-6 text-purple-300/40">
          طراحی‌شده با الهام از رابط کاربری مدرن قرآن کریم
        </p>
      </footer>
    </div>
  );
}