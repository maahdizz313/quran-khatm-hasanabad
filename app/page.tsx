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

type HistoryRow = {
  id: number;
  assigned_at: string;
  khatms: { khatm_number: number } | null;
  verses: {
    global_number: number;
    surah_number: number;
    ayah_number: number;
    arabic_text: string;
    translation: string | null;
    tafsir: string | null;
  } | null;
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
  '"Amiri Quran", "Scheherazade New", "Noto Naskh Arabic", "Traditional Arabic", serif';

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
      <span className="h-px w-14 bg-gradient-to-l from-[#b8934a]/50 to-transparent" />
      <span className="h-1.5 w-1.5 rotate-45 bg-[#b8934a]/70" />
      <span className="h-px w-14 bg-gradient-to-r from-[#b8934a]/50 to-transparent" />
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
    <div className="mb-6 text-center sm:mb-8">
      <h2
        id={id}
        className="text-xl font-extrabold text-emerald-950 sm:text-2xl"
      >
        {children}
      </h2>

      {subtitle && (
        <p className="mt-2 text-sm leading-7 text-slate-500">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export default function HomePage() {
  const [verse, setVerse] = useState<ApiVerse | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);

  const [loadingVerse, setLoadingVerse] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [error, setError] = useState("");
  const [showTafsir, setShowTafsir] = useState(false);

  // جلوگیری از اجرای دوباره درخواست اولیه در React Strict Mode
  const initialRequestStarted = useRef(false);

  // جلوگیری از ارسال هم‌زمان چند درخواست تخصیص آیه
  const requestInProgress = useRef(false);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);

    try {
      const response = await fetch("/api/verses/history", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "دریافت سابقه ناموفق بود.");
      }

      setHistory(
        Array.isArray(result.verses) ? result.verses : [],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت سابقه آیات",
      );
    } finally {
      setLoadingHistory(false);
    }
  }, []);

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
      // در صورت خطا، آمار با خط تیره نمایش داده می‌شود.
    }
  }, []);

  // دریافت آیه بعدی
  const getNextVerse = useCallback(async () => {
    // اگر درخواست دیگری در حال اجراست، درخواست جدید نفرست.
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

      await Promise.all([
        loadHistory(),
        loadStats(),
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت آیه",
      );
    } finally {
      // آزاد کردن قفل برای درخواست بعدی
      requestInProgress.current = false;
      setLoadingVerse(false);
    }
  }, [loadHistory, loadStats]);

  // دریافت اولین آیه هنگام ورود به صفحه
  useEffect(() => {
    if (initialRequestStarted.current) return;

    initialRequestStarted.current = true;

    void getNextVerse();

    // این درخواست فقط یک‌بار هنگام ورود به صفحه اجرا می‌شود.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const historyCount = history.length;

  const progress = stats?.progressPercent ?? 0;

  const currentSurahName = verse
    ? SURAH_NAMES[verse.surah_number] ||
      `شماره ${verse.surah_number}`
    : "";

  const statsCards = useMemo(
    () => [
      {
        label: "آیات اختصاص‌یافته در ختم جاری",
        value: stats
          ? PERSIAN_DIGITS(stats.currentKhatmAssigned)
          : "—",
        icon: "۞",
      },
      {
        label: "آیات اختصاص‌یافته به این دستگاه",
        value: stats
          ? PERSIAN_DIGITS(stats.myAssigned)
          : PERSIAN_DIGITS(historyCount),
        icon: "✦",
      },
      {
        label: "ختم‌های کامل‌شده",
        value: stats
          ? PERSIAN_DIGITS(stats.completedKhatms)
          : "—",
        icon: "☾",
      },
      {
        label: "آیات باقی‌مانده",
        value: stats
          ? PERSIAN_DIGITS(stats.remaining)
          : "—",
        icon: "◈",
      },
    ],
    [stats, historyCount],
  );

  const currentTafsir = verse?.tafsir?.trim();

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative isolate min-h-screen overflow-hidden bg-[#fbf9f3] text-slate-800 antialiased"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_at_top,_rgba(5,150,105,0.12),_transparent_70%)]"
      />

      <header className="px-4 pb-9 pt-10 text-center sm:pb-12 sm:pt-14">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#b8934a]/30 bg-white p-3.5 text-[#b8934a]">
          <Ornament />
        </div>

        <p className="mb-2 text-sm font-medium text-emerald-700">
          همراهی در مسیر نور
        </p>

        <h1 className="text-[1.65rem] font-black leading-tight text-emerald-950 sm:text-4xl">
          ختم آیه‌ای قرآن کریم
        </h1>

        <p className="mt-3 text-sm font-medium text-[#8a6d2f]">
          حسن‌آباد خالصه
        </p>
      </header>

      <main className="mx-auto max-w-4xl space-y-14 px-4 pb-20 sm:space-y-20">

        {/* بخش نمایش آیه */}
        <section aria-labelledby="verse-heading">
          <div className="overflow-hidden rounded-[28px] border border-emerald-900/10 bg-white shadow-[0_20px_60px_-32px_rgba(6,78,59,0.35)] sm:rounded-[32px]">
            <div className="h-1 bg-gradient-to-l from-emerald-800 via-[#c9a55c] to-emerald-800" />

            <div className="px-4 py-8 sm:px-12 sm:py-12">
              <h2
                id="verse-heading"
                className="mb-7 text-center text-sm font-bold text-emerald-800"
              >
                آیه اختصاص‌یافته به شما
              </h2>

              {loadingVerse && !verse ? (
                <div
                  role="status"
                  className="py-20 text-center text-emerald-800"
                >
                  در حال دریافت آیه از قرآن کریم…
                </div>
              ) : verse ? (
                <div
                  aria-busy={loadingVerse}
                  className={`transition-opacity duration-300 ${
                    loadingVerse
                      ? "opacity-50"
                      : "opacity-100"
                  }`}
                >
                  <div className="mb-7 flex items-center justify-center gap-2.5 text-sm font-bold">
                    <span className="rounded-full bg-emerald-50 px-4 py-1.5 text-emerald-800">
                      سوره {currentSurahName}
                    </span>

                    <span className="rounded-full border border-[#b8934a]/35 px-4 py-1.5 text-[#7a5f26]">
                      آیه {PERSIAN_DIGITS(verse.ayah_number)}
                    </span>
                  </div>

                  <div className="mx-auto max-w-3xl rounded-3xl bg-[#f4faf6] px-4 py-9 sm:px-10 sm:py-14">
                    <p
                      lang="ar"
                      dir="rtl"
                      className="text-balance text-center text-[1.75rem] leading-[2.6] text-emerald-950 sm:text-[2.75rem] sm:leading-[2.5]"
                      style={{ fontFamily: ARABIC_FONT }}
                    >
                      {verse.arabic_text}
                    </p>
                  </div>

                  <div className="my-8">
                    <Divider />
                  </div>

                  <p className="mx-auto max-w-xl text-center text-base font-medium leading-9 text-slate-600 sm:text-lg sm:leading-10">
                    {verse.translation ||
                      "ترجمه این آیه هنوز به سامانه اضافه نشده است."}
                  </p>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-500">
                  هنوز آیه‌ای دریافت نشده است.
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-6 rounded-2xl bg-red-50 p-3.5 text-center text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  disabled={!verse}
                  onClick={() =>
                    setShowTafsir((value) => !value)
                  }
                  aria-expanded={showTafsir}
                  className={`rounded-2xl border border-emerald-800/20 bg-white px-7 py-3.5 text-base font-bold text-emerald-800 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                >
                  {showTafsir
                    ? "بستن تفسیر"
                    : "مشاهده تفسیر"}
                </button>

                <button
                  type="button"
                  onClick={() => void getNextVerse()}
                  disabled={loadingVerse}
                  className={`group inline-flex items-center justify-center gap-3 rounded-2xl bg-emerald-700 px-10 py-3.5 text-base font-extrabold text-white shadow-[0_12px_28px_-12px_rgba(4,120,87,0.8)] transition hover:bg-emerald-800 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none ${focusRing}`}
                >
                  {loadingVerse
                    ? "در حال دریافت…"
                    : "آیه بعدی"}

                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 transition-transform group-hover:-translate-x-1 motion-reduce:transition-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
              </div>

              {showTafsir && (
                <div className="mt-6 rounded-2xl border border-[#b8934a]/25 bg-[#fdf8ec] p-5 text-sm leading-8 text-amber-950">
                  {currentTafsir ||
                    "متن تفسیر هنوز در پایگاه داده ثبت نشده است."}
                </div>
              )}

              <p className="mt-7 text-center text-xs leading-6 text-slate-400">
                با دریافت هر آیه، آن آیه به سابقه اختصاص‌یافته‌های این دستگاه اضافه می‌شود.
              </p>
            </div>
          </div>
        </section>

        {/* بخش آمار */}
        <section aria-labelledby="stats-heading">
          <SectionTitle
            id="stats-heading"
            subtitle="گزارشی از همراهی و مشارکت در ختم قرآن"
          >
            وضعیت ختم
          </SectionTitle>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {statsCards.map((stat) => (
              <div
                key={stat.label}
                className="rounded-3xl border border-emerald-900/10 bg-white p-4 text-center sm:p-6"
              >
                <div
                  className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-700"
                  aria-hidden="true"
                >
                  {stat.icon}
                </div>

                <div className="text-2xl font-black tabular-nums text-emerald-900 sm:text-3xl">
                  {stat.value}
                </div>

                <div className="mt-2 text-xs font-medium leading-6 text-slate-500 sm:text-sm">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-3xl border border-emerald-900/10 bg-white p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-emerald-950">
                  پیشرفت ختم جاری
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  مسیر تکمیل ختم قرآن کریم
                  {stats?.khatmNumber
                    ? ` ـ ختم شماره ${PERSIAN_DIGITS(stats.khatmNumber)}`
                    : ""}
                </p>
              </div>

              <span className="rounded-full bg-[#fdf8ec] px-4 py-1.5 text-sm font-black text-[#7a5f26]">
                {stats
                  ? `${PERSIAN_DIGITS(progress)}٪`
                  : "—"}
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
              <p className="mt-3 text-xs text-slate-400">
                {PERSIAN_DIGITS(stats.currentKhatmAssigned)} آیه از{" "}
                {PERSIAN_DIGITS(TOTAL_VERSES)} آیه
              </p>
            )}
          </div>
        </section>

        {/* بخش تاریخچه */}
        <section aria-labelledby="history-heading">
          <SectionTitle
            id="history-heading"
            subtitle="فهرست آیاتی که به این دستگاه اختصاص یافته‌اند"
          >
            آیات اختصاص‌یافته به من
          </SectionTitle>

          {loadingHistory ? (
            <div
              role="status"
              className="rounded-3xl bg-white px-6 py-10 text-center text-slate-500"
            >
              در حال دریافت سابقه…
            </div>
          ) : history.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-emerald-800/20 bg-white/70 px-6 py-12 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                <Ornament />
              </div>

              <p className="font-bold text-emerald-950">
                هنوز آیه‌ای برای این دستگاه ثبت نشده است
              </p>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
                پس از دریافت آیه، سابقه آن در این قسمت نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-emerald-900/10 overflow-hidden rounded-3xl border border-emerald-900/10 bg-white">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800">
                      سوره{" "}
                      {item.verses
                        ? SURAH_NAMES[item.verses.surah_number] ||
                          PERSIAN_DIGITS(item.verses.surah_number)
                        : "—"}{" "}
                      ـ آیه{" "}
                      {item.verses
                        ? PERSIAN_DIGITS(item.verses.ayah_number)
                        : "—"}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      ختم شماره{" "}
                      {PERSIAN_DIGITS(
                        item.khatms?.khatm_number ?? "—",
                      )}{" "}
                      ـ شماره ترتیبی{" "}
                      {item.verses
                        ? PERSIAN_DIGITS(item.verses.global_number)
                        : "—"}
                    </p>

                    {item.verses && (
                      <p
                        lang="ar"
                        dir="rtl"
                        className="mt-2 truncate text-lg text-emerald-900/70"
                        style={{ fontFamily: ARABIC_FONT }}
                      >
                        {item.verses.arabic_text}
                      </p>
                    )}
                  </div>

                  <span className="self-start rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 sm:self-center">
                    {new Date(item.assigned_at).toLocaleDateString(
                      "fa-IR",
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* پابرگ */}
      <footer className="border-t border-emerald-900/10 bg-white/60 px-4 py-9 text-center">
        <div className="mb-5">
          <Divider />
        </div>

        <p className="text-sm font-semibold text-emerald-900">
          پایگاه بسیج شهیدان
        </p>

        <p className="mt-2 text-xs text-slate-400">
          حسن‌آباد خالصه
        </p>

        <p className="mt-4 text-xs leading-6 text-slate-400">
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