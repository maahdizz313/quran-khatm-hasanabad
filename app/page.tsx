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
  tafsir?: string | null;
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
  'var(--font-scheherazade), var(--font-amiri-quran), "Scheherazade New", "Amiri Quran", "Traditional Arabic", serif';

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
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fbf9f3]";

function Ornament() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-full w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      <path d="M24 3 29 16 42 11 32 22 45 29 31 29 29 44 22 32 10 41 15 27 3 20 18 19Z" />
      <circle cx="24" cy="24" r="5" />
    </svg>
  );
}

function Divider() {
  return (
    <div
      className="flex items-center justify-center gap-3 text-[#b8934a]"
      aria-hidden="true"
    >
      <span className="h-px w-12 bg-gradient-to-l from-[#b8934a]/50 to-transparent sm:w-16" />
      <span className="h-1.5 w-1.5 rotate-45 bg-[#b8934a]/70" />
      <span className="h-px w-12 bg-gradient-to-r from-[#b8934a]/50 to-transparent sm:w-16" />
    </div>
  );
}

function SectionTitle({
  id,
  children,
  subtitle,
}: {
  id?: string;
  children: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <div className="mb-5 text-center sm:mb-8">
      <h2
        id={id}
        className="text-lg font-extrabold text-emerald-950 sm:text-2xl"
      >
        {children}
      </h2>

      {subtitle && (
        <p className="mt-1.5 text-xs leading-6 text-slate-500 sm:mt-2 sm:text-sm sm:leading-7">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default function HomePage() {
  const [verse, setVerse] = useState<ApiVerse | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const [loadingVerse, setLoadingVerse] = useState(true);
  const [error, setError] = useState("");
  const [showTafsir, setShowTafsir] = useState(false);

  const initialRequestStarted = useRef(false);
  const requestInProgress = useRef(false);
  const tafsirRef = useRef<HTMLDivElement | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const response = await fetch("/api/stats", {
        cache: "no-store",
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setStats(result.stats);
      }
    } catch {
      // خطای دریافت آمار با خط تیره مدیریت می‌شود
    }
  }, []);

  const getNextVerse = useCallback(async () => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setLoadingVerse(true);
    setError("");
    setShowTafsir(false);

    try {
      const response = await fetch("/api/verses/next", {
        method: "POST",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.verse) {
        throw new Error(
          result.message || "دریافت آیه بعدی ناموفق بود.",
        );
      }

      setVerse(result.verse as ApiVerse);
      void loadStats();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت آیه",
      );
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

  const handleToggleTafsir = () => {
    setShowTafsir((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          tafsirRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }, 80);
      }
      return next;
    });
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
        icon: "۞",
      },
      {
        label: "سهم تلاوت شما",
        value: stats ? PERSIAN_DIGITS(stats.myAssigned) : "—",
        icon: "✦",
      },
      {
        label: "ختم‌های کامل‌شده",
        value: stats ? PERSIAN_DIGITS(stats.completedKhatms) : "—",
        icon: "☾",
      },
      {
        label: "آیات باقی‌مانده",
        value: stats ? PERSIAN_DIGITS(stats.remaining) : "—",
        icon: "◈",
      },
    ],
    [stats],
  );

  const currentTafsir = verse?.tafsir?.trim();

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative isolate min-h-screen overflow-x-hidden bg-[#fbf9f3] text-slate-800 antialiased"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[440px] bg-[radial-gradient(ellipse_at_top,_rgba(5,150,105,0.13),_transparent_70%)] sm:h-[520px]"
      />

      <header className="px-4 pb-6 pt-7 text-center sm:pb-11 sm:pt-13">
        <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#b8934a]/30 bg-white p-3 text-[#b8934a] shadow-xs sm:mb-5 sm:h-14 sm:w-14 sm:p-3.5">
          <Ornament />
        </div>

        <p className="mb-1.5 text-xs font-semibold text-emerald-700 sm:mb-2 sm:text-sm">
          همراهی در مسیر نور
        </p>

        <h1 className="text-2xl font-black leading-tight text-emerald-950 sm:text-4xl">
          ختم آیه‌ای قرآن کریم
        </h1>

        <p className="mt-2 text-xs font-semibold text-[#8a6d2f] sm:mt-3 sm:text-sm">
          پایگاه بسیج شهیدان • حسن‌آباد خالصه
        </p>
      </header>

      <main className="mx-auto max-w-3xl space-y-10 px-3.5 pb-16 sm:space-y-16 sm:px-5 sm:pb-20">
        {/* کارت اصلی نمایش آیه */}
        <section aria-labelledby="verse-heading">
          <div className="overflow-hidden rounded-3xl border border-emerald-900/10 bg-white shadow-[0_18px_50px_-28px_rgba(6,78,59,0.35)] sm:rounded-[32px]">
            <div className="h-1.5 bg-gradient-to-l from-emerald-800 via-[#c9a55c] to-emerald-800" />

            <div className="px-4 py-6 sm:px-10 sm:py-11">
              <h2
                id="verse-heading"
                className="mb-4 text-center text-xs font-bold text-emerald-800 sm:mb-6 sm:text-sm"
              >
                آیه اختصاص‌یافته به شما
              </h2>

              {loadingVerse && !verse ? (
                <div
                  role="status"
                  className="py-16 text-center text-sm font-medium text-emerald-800 sm:py-20 sm:text-base"
                >
                  در حال دریافت آیه از قرآن کریم…
                </div>
              ) : verse ? (
                <div
                  aria-busy={loadingVerse}
                  className={`transition-opacity duration-200 ${
                    loadingVerse ? "opacity-50" : "opacity-100"
                  }`}
                >
                  {/* نشان سوره و آیه */}
                  <div className="mb-5 flex flex-wrap items-center justify-center gap-2 text-xs font-bold sm:mb-7 sm:gap-2.5 sm:text-sm">
                    <span className="rounded-full bg-emerald-50 px-3.5 py-1.5 text-emerald-800 sm:px-4">
                      سوره مبارکه {currentSurahName}
                    </span>

                    <span className="rounded-full border border-[#b8934a]/35 bg-[#fdfbf6] px-3.5 py-1.5 text-[#7a5f26] sm:px-4">
                      آیه {PERSIAN_DIGITS(verse.ayah_number)}
                    </span>
                  </div>

                  {/* کادر متن عربی آیه */}
                  <div className="mx-auto rounded-2xl border border-emerald-900/5 bg-[#f4faf6] px-4 py-7 sm:rounded-3xl sm:px-9 sm:py-12">
                    <p
                      lang="ar"
                      dir="rtl"
                      className="text-center text-[1.65rem] leading-[2.45] text-emerald-950 sm:text-[2.5rem] sm:leading-[2.4]"
                      style={{ fontFamily: ARABIC_FONT }}
                    >
                      {verse.arabic_text}
                      <span
                        aria-hidden="true"
                        className="mr-2 inline-block text-xl text-[#8a6d2f] sm:text-2xl"
                      >
                        ﴿{PERSIAN_DIGITS(verse.ayah_number)}﴾
                      </span>
                    </p>
                  </div>

                  <div className="my-5 sm:my-7">
                    <Divider />
                  </div>

                  {/* ترجمه فارسی */}
                  <div className="mx-auto max-w-2xl px-1">
                    <p className="text-center text-[0.95rem] font-medium leading-[2.05] text-slate-700 sm:text-lg sm:leading-[2.15]">
                      {verse.translation ||
                        "ترجمه این آیه هنوز به سامانه اضافه نشده است."}
                    </p>
                    {verse.translation && (
                      <p className="mt-2 text-center text-[11px] text-slate-400">
                        ترجمه حجت‌الاسلام محسن قرائتی
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">
                  هنوز آیه‌ای دریافت نشده است.
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-5 rounded-2xl bg-red-50 p-3 text-center text-xs font-medium text-red-700 sm:text-sm"
                >
                  {error}
                </p>
              )}

              {/* دکمه‌های عملیاتی بهینه برای لمس در موبایل */}
              <div className="mt-7 flex flex-col-reverse gap-2.5 sm:mt-9 sm:flex-row sm:justify-center sm:gap-3.5">
                <button
                  type="button"
                  disabled={!verse}
                  onClick={handleToggleTafsir}
                  aria-expanded={showTafsir}
                  className={`min-h-[50px] w-full rounded-2xl border border-emerald-800/20 bg-white px-6 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50 active:bg-emerald-100/60 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-7 sm:text-base ${focusRing}`}
                >
                  {showTafsir ? "بستن تفسیر" : "مشاهده تفسیر"}
                </button>

                <button
                  type="button"
                  onClick={() => void getNextVerse()}
                  disabled={loadingVerse}
                  className={`group inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-700 px-8 py-3.5 text-base font-extrabold text-white shadow-[0_12px_28px_-12px_rgba(4,120,87,0.85)] transition hover:bg-emerald-800 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none sm:w-auto sm:px-10 ${focusRing}`}
                >
                  <span>{loadingVerse ? "در حال دریافت…" : "آیه بعدی"}</span>

                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 transition-transform group-hover:-translate-x-1 motion-reduce:transition-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
              </div>

              {/* کادر بازشونده تفسیر */}
              {showTafsir && (
                <div
                  ref={tafsirRef}
                  className="mt-5 rounded-2xl border border-[#b8934a]/30 bg-[#fdf8ec] p-4 text-right text-sm leading-[2.05] text-amber-950 sm:mt-6 sm:p-6 sm:text-[0.95rem]"
                >
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[#7a5f26]">
                    <span>◈</span>
                    <span>تفسیر و بیان آیه</span>
                  </div>
                  <p>
                    {currentTafsir ||
                      "متن تفسیر هنوز در پایگاه داده ثبت نشده است."}
                  </p>
                </div>
              )}

              <p className="mt-6 text-center text-[11px] leading-5 text-slate-400 sm:mt-7 sm:text-xs">
                با دریافت هر آیه، سهم تلاوت شما به‌صورت خودکار ثبت می‌شود.
              </p>
            </div>
          </div>
        </section>

        {/* بخش آمار */}
        <section aria-labelledby="stats-heading">
          <SectionTitle
            id="stats-heading"
            subtitle="گزارش لحظه‌ای مشارکت همگانی در ختم قرآن"
          >
            وضعیت ختم
          </SectionTitle>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {statsCards.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-emerald-900/10 bg-white p-3.5 text-center sm:rounded-3xl sm:p-5"
              >
                <div
                  className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700 sm:mb-3 sm:h-10 sm:w-10 sm:text-xl"
                  aria-hidden="true"
                >
                  {stat.icon}
                </div>

                <div className="text-xl font-black tabular-nums text-emerald-900 sm:text-3xl">
                  {stat.value}
                </div>

                <div className="mt-1.5 text-[11px] font-medium leading-5 text-slate-500 sm:mt-2 sm:text-sm">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-2xl border border-emerald-900/10 bg-white p-4 sm:mt-4 sm:rounded-3xl sm:p-7">
            <div className="mb-3.5 flex items-center justify-between gap-3 sm:mb-4">
              <div>
                <h3 className="text-sm font-extrabold text-emerald-950 sm:text-base">
                  پیشرفت ختم جاری
                </h3>

                <p className="mt-0.5 text-[11px] text-slate-400 sm:mt-1 sm:text-xs">
                  مسیر تکمیل ختم قرآن کریم
                  {stats?.khatmNumber
                    ? ` ـ ختم شماره ${PERSIAN_DIGITS(stats.khatmNumber)}`
                    : ""}
                </p>
              </div>

              <span className="rounded-full bg-[#fdf8ec] px-3.5 py-1 text-xs font-black text-[#7a5f26] sm:px-4 sm:py-1.5 sm:text-sm">
                {stats ? `${PERSIAN_DIGITS(progress)}٪` : "—"}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="پیشرفت ختم جاری"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-50"
            >
              <div
                className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-emerald-700 transition-[width] duration-700 motion-reduce:transition-none"
                style={{ width: `${progress}%` }}
              />
            </div>

            {stats && (
              <p className="mt-2.5 text-[11px] text-slate-400 sm:mt-3 sm:text-xs">
                {PERSIAN_DIGITS(stats.currentKhatmAssigned)} آیه از{" "}
                {PERSIAN_DIGITS(TOTAL_VERSES)} آیه
              </p>
            )}
          </div>
        </section>
      </main>

      {/* پابرگ */}
      <footer className="border-t border-emerald-900/10 bg-white/60 px-4 py-8 text-center sm:py-9">
        <div className="mb-4 sm:mb-5">
          <Divider />
        </div>

        <p className="text-sm font-bold text-emerald-900">
          پایگاه بسیج شهیدان
        </p>

        <p className="mt-1.5 text-xs text-slate-400">
          حسن‌آباد خالصه
        </p>

        <p className="mt-3.5 text-[11px] leading-6 text-slate-400 sm:mt-4 sm:text-xs">
          متن عربی قرآن از پایگاه{" "}
          <a
            href="https://tanzil.net"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-emerald-700 underline underline-offset-4"
          >
            Tanzil
          </a>{" "}
          دریافت شده است.
        </p>
      </footer>
    </div>
  );
}