"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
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

export default function KhatmPage() {
  const [verseHistory, setVerseHistory] = useState<ApiVerse[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [stats, setStats] = useState<Stats | null>(null);

  const [loadingVerse, setLoadingVerse] = useState(true);
  const [error, setError] = useState("");
  const [isOffline, setIsOffline] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlayingTranslation, setIsPlayingTranslation] = useState(false);

  const requestInProgress = useRef(false);
  const hasInitialized = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const translationAudioRef = useRef<HTMLAudioElement | null>(null);
  const [audioNotice, setAudioNotice] = useState<string>("");
  const audioNoticeTimerRef = useRef<number | null>(null);
  const audioPlaySeqRef = useRef<number>(0);

  const showAudioNotice = useCallback((msg: string) => {
    setAudioNotice(msg);
    if (audioNoticeTimerRef.current !== null) {
      window.clearTimeout(audioNoticeTimerRef.current);
    }
    audioNoticeTimerRef.current = window.setTimeout(() => {
      setAudioNotice("");
      audioNoticeTimerRef.current = null;
    }, 4500);
  }, []);

  const audioToastNode = audioNotice ? (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-[90] flex w-[92%] max-w-sm -translate-x-1/2 items-center justify-between gap-2.5 rounded-2xl border border-amber-300/60 bg-slate-950/95 px-4 py-2.5 text-right text-xs font-extrabold text-amber-100 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-sm"
    >
      <span className="leading-5">{audioNotice}</span>
      <button
        type="button"
        onClick={() => setAudioNotice("")}
        aria-label="بستن پیام"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[11px] font-black text-amber-200 transition hover:bg-white/20"
      >
        {"✕"}
      </button>
    </div>
  ) : null;

  const verse = currentIndex >= 0 ? verseHistory[currentIndex] ?? null : null;
  const canGoBack = currentIndex > 0;
  const isViewingPrevious = currentIndex >= 0 && currentIndex < verseHistory.length - 1;

  const loadStats = useCallback(async () => {
    try {
      const response = await fetch("/api/stats", { cache: "no-store" });
      const result = await response.json();
      if (response.ok && result.success) {
        setStats(result.stats);
      }
    } catch {}
  }, []);

  const stopAllAudios = useCallback(() => {
    audioPlaySeqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      if (audioRef.current.readyState > 0) {
        try {
          audioRef.current.currentTime = 0;
        } catch {}
      }
    }
    if (translationAudioRef.current) {
      translationAudioRef.current.pause();
      if (translationAudioRef.current.readyState > 0) {
        try {
          translationAudioRef.current.currentTime = 0;
        } catch {}
      }
    }
    setIsPlaying(false);
    setIsPlayingTranslation(false);
  }, []);

  useEffect(() => {
    return () => {
      audioPlaySeqRef.current += 1;
      if (audioNoticeTimerRef.current !== null) {
        window.clearTimeout(audioNoticeTimerRef.current);
      }
      if (audioRef.current) {
        audioRef.current.onerror = null;
        audioRef.current.onended = null;
        audioRef.current.pause();
      }
      if (translationAudioRef.current) {
        translationAudioRef.current.onerror = null;
        translationAudioRef.current.onended = null;
        translationAudioRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    stopAllAudios();
  }, [verse, stopAllAudios]);

  const getNextVerse = useCallback(async () => {
    if (requestInProgress.current) return;

    if (currentIndex < verseHistory.length - 1) {
      setError("");
      setShowTranslation(false);
      setCurrentIndex((prev) => prev + 1);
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

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    void loadStats();

    const initSession = async () => {
      requestInProgress.current = true;
      setLoadingVerse(true);
      setError("");
      setShowTranslation(false);

      try {
        const [historyRes, nextRes] = await Promise.all([
          fetch("/api/verses/history", { cache: "no-store" }).catch(() => null),
          fetch("/api/verses/next", { method: "POST", cache: "no-store" }),
        ]);

        let pastVerses: ApiVerse[] = [];
        if (historyRes && historyRes.ok) {
          const historyData = await historyRes.json().catch(() => null);
          if (historyData?.success && Array.isArray(historyData.verses)) {
            pastVerses = historyData.verses;
          }
        }

        const nextData = await nextRes.json();
        if (!nextRes.ok || !nextData.success || !nextData.verse) {
          throw new Error(nextData.message || "دریافت آیه جدید ناموفق بود.");
        }

        const newVerse = nextData.verse as ApiVerse;
        const alreadyInHistory =
          pastVerses.length > 0 &&
          pastVerses[pastVerses.length - 1].assignment_id === newVerse.assignment_id;

        const combined = alreadyInHistory ? pastVerses : [...pastVerses, newVerse];
        setVerseHistory(combined);
        setCurrentIndex(combined.length - 1);
        setTimeout(() => void loadStats(), 250);
      } catch (err) {
        setError(err instanceof Error ? err.message : "خطا در دریافت آیه");
      } finally {
        requestInProgress.current = false;
        setLoadingVerse(false);
      }
    };

    void initSession();
  }, [loadStats, getNextVerse]);

  const toggleAudio = () => {
    if (!verse) return;
    if (isPlaying) {
      audioPlaySeqRef.current += 1;
      if (audioRef.current) audioRef.current.pause();
      setIsPlaying(false);
      setAudioNotice("");
      return;
    }

    if (translationAudioRef.current && isPlayingTranslation) {
      translationAudioRef.current.pause();
      setIsPlayingTranslation(false);
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      audioPlaySeqRef.current += 1;
      if (audioRef.current) audioRef.current.pause();
      setIsPlaying(false);
      showAudioNotice("برای پخش صوت تلاوت قرآن، اتصال اینترنت را برقرار کنید.");
      return;
    }

    const surahStr = String(verse.surah_number).padStart(3, "0");
    const ayahStr = String(verse.ayah_number).padStart(3, "0");
    const audioUrl = `https://everyayah.com/data/Parhizgar_48kbps/${surahStr}${ayahStr}.mp3`;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "none";
    }

    const el = audioRef.current;
    const seq = ++audioPlaySeqRef.current;
    setAudioNotice("");

    el.onended = () => {
      if (seq !== audioPlaySeqRef.current) return;
      setIsPlaying(false);
    };
    el.onerror = () => {
      if (seq !== audioPlaySeqRef.current) return;
      setIsPlaying(false);
      const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
      showAudioNotice(
        offlineNow
          ? "اتصال اینترنت قطع است؛ پخش صوت متوقف شد."
          : "پخش صوتی تلاوت در حال حاضر در دسترس نیست."
      );
    };

    try {
      if (el.src !== audioUrl || el.error) {
        el.src = audioUrl;
        el.load();
      }
      el.play()
        .then(() => {
          if (seq !== audioPlaySeqRef.current) return;
          setIsPlaying(true);
        })
        .catch((err: unknown) => {
          if (seq !== audioPlaySeqRef.current) return;
          const errName =
            err && typeof err === "object" && "name" in err
              ? String((err as { name?: unknown }).name)
              : "";
          if (errName === "AbortError") return;
          setIsPlaying(false);
          const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
          showAudioNotice(
            offlineNow
              ? "برای پخش صوت تلاوت قرآن، اتصال اینترنت را برقرار کنید."
              : "پخش صوتی تلاوت در حال حاضر در دسترس نیست."
          );
        });
    } catch {
      if (seq !== audioPlaySeqRef.current) return;
      setIsPlaying(false);
      showAudioNotice("پخش صوتی تلاوت در حال حاضر در دسترس نیست.");
    }
  };

  const toggleTranslationAudio = () => {
    if (!verse) return;
    if (isPlayingTranslation) {
      audioPlaySeqRef.current += 1;
      if (translationAudioRef.current) translationAudioRef.current.pause();
      setIsPlayingTranslation(false);
      setAudioNotice("");
      return;
    }

    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      audioPlaySeqRef.current += 1;
      if (translationAudioRef.current) translationAudioRef.current.pause();
      setIsPlayingTranslation(false);
      showAudioNotice("برای پخش صوت ترجمه، اتصال اینترنت را برقرار کنید.");
      return;
    }

    const surahStr = String(verse.surah_number).padStart(3, "0");
    const ayahStr = String(verse.ayah_number).padStart(3, "0");
    const translationAudioUrl = `https://everyayah.com/data/translations/Fooladvand_Hedayatfar_40Kbps/${surahStr}${ayahStr}.mp3`;

    if (!translationAudioRef.current) {
      translationAudioRef.current = new Audio();
      translationAudioRef.current.preload = "none";
    }

    const el = translationAudioRef.current;
    const seq = ++audioPlaySeqRef.current;
    setAudioNotice("");

    el.onended = () => {
      if (seq !== audioPlaySeqRef.current) return;
      setIsPlayingTranslation(false);
    };
    el.onerror = () => {
      if (seq !== audioPlaySeqRef.current) return;
      setIsPlayingTranslation(false);
      const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
      showAudioNotice(
        offlineNow
          ? "اتصال اینترنت قطع است؛ پخش صوت ترجمه متوقف شد."
          : "صوت ترجمه در حال حاضر در دسترس نیست."
      );
    };

    try {
      if (el.src !== translationAudioUrl || el.error) {
        el.src = translationAudioUrl;
        el.load();
      }
      el.play()
        .then(() => {
          if (seq !== audioPlaySeqRef.current) return;
          setIsPlayingTranslation(true);
        })
        .catch((err: unknown) => {
          if (seq !== audioPlaySeqRef.current) return;
          const errName =
            err && typeof err === "object" && "name" in err
              ? String((err as { name?: unknown }).name)
              : "";
          if (errName === "AbortError") return;
          setIsPlayingTranslation(false);
          const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
          showAudioNotice(
            offlineNow
              ? "برای پخش صوت ترجمه، اتصال اینترنت را برقرار کنید."
              : "صوت ترجمه در حال حاضر در دسترس نیست."
          );
        });
    } catch {
      if (seq !== audioPlaySeqRef.current) return;
      setIsPlayingTranslation(false);
      showAudioNotice("صوت ترجمه در حال حاضر در دسترس نیست.");
    }
  };

  const progress = stats?.progressPercent ?? 0;
  const currentSurahName = verse ? SURAH_NAMES[verse.surah_number] || "" : "";

  const statsSummary = useMemo(
    () => [
      { label: "آیات ختم جاری", value: stats ? PERSIAN_DIGITS(stats.currentKhatmAssigned) : "—" },
      { label: "سهم شما", value: stats ? PERSIAN_DIGITS(stats.myAssigned) : "—" },
      { label: "ختم‌های کامل", value: stats ? PERSIAN_DIGITS(stats.completedKhatms) : "—" },
    ],
    [stats]
  );

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#06131E] text-slate-100 antialiased pb-10"
    >
      <div className="mx-auto max-w-xl lg:max-w-5xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6 space-y-5">
        {/* نوار بالا */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-black text-slate-200 transition hover:border-amber-500/50 hover:text-white"
          >
            <span>→</span>
            <span>بازگشت به خانه</span>
          </Link>

          <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold text-amber-100">
            🌟 ختم همگانی قرآن کریم
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* کارت آمار ختم */}
        <section className="lg:col-span-4 rounded-3xl border border-amber-500/35 bg-gradient-to-br from-[#0B1D2E] to-[#06131E] p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base sm:text-lg font-black text-white">
                {stats?.khatmNumber
                  ? `ختم همگانی شماره ${PERSIAN_DIGITS(stats.khatmNumber)}`
                  : "ختم همگانی قرآن کریم"}
              </h1>
              <p className="text-[11px] text-slate-200/80">
                به نیابت از ۱۴ شهید حسن‌آباد خالصه
              </p>
            </div>
            <span className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-black text-amber-500 tabular-nums">
              {PERSIAN_DIGITS(progress)}٪
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50 border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-l from-amber-500 via-amber-500 to-amber-500 transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            {statsSummary.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-black/35 py-2 px-1"
              >
                <div className="text-sm sm:text-base font-black text-amber-500 tabular-nums">
                  {item.value}
                </div>
                <div className="text-[10px] font-bold text-slate-200/75">{item.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* کارت آیه سهم کاربر */}
        <section className="lg:col-span-8 rounded-[30px] border border-amber-500/35 bg-[#06131E]/95 p-5 sm:p-6 lg:p-8 shadow-2xl space-y-5">
          <div className="text-center">
            <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold text-amber-100">
              {isViewingPrevious ? "مشاهده آیه قبلی شما" : "آیه اختصاص‌یافته به شما"}
            </span>
          </div>

          {loadingVerse ? (
            <div className="py-12 text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-dashed border-amber-500 border-t-amber-500" />
              <p className="mt-3 text-xs font-bold text-slate-200">
                در حال دریافت آیه نورانی...
              </p>
            </div>
          ) : verse ? (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 text-xs font-bold">
                <span className="rounded-xl border border-amber-500/35 bg-[#06131E]/55 px-3.5 py-1.5 text-slate-100">
                  سوره مبارکه {currentSurahName}
                </span>
                <span className="rounded-xl border border-amber-500/35 bg-amber-950/55 px-3.5 py-1.5 text-amber-500">
                  آیه {PERSIAN_DIGITS(verse.ayah_number)}
                </span>
              </div>

              <div className="rounded-2xl border border-white/15 bg-black/60 px-4 py-6">
                <p
                  lang="ar"
                  dir="rtl"
                  className="text-center text-2xl sm:text-3xl leading-[2.6] text-white"
                  style={{ fontFamily: ARABIC_FONT }}
                >
                  {verse.arabic_text}{" "}
                  <span className="text-lg text-amber-500">
                    ﴿{PERSIAN_DIGITS(verse.ayah_number)}﴾
                  </span>
                </p>
              </div>

              <div className="flex gap-2">
                {canGoBack && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTranslation(false);
                      setCurrentIndex((prev) => prev - 1);
                    }}
                    className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 text-xs font-black text-slate-100 hover:bg-white/15"
                  >
                    → قبلی
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void getNextVerse()}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-500 to-emerald-500 py-3.5 text-xs sm:text-sm font-black text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
                >
                  {isViewingPrevious ? "بازگشت به ادامه تلاوت ←" : "ثبت و دریافت آیه بعدی ✨"}
                </button>
              </div>

              <AiTafsirPanel
                surahNumber={verse.surah_number}
                ayahNumber={verse.ayah_number}
                globalNumber={verse.global_number}
                surahName={currentSurahName}
                arabicText={verse.arabic_text}
                translation={verse.translation}
                renderTrigger={(toggleTafsir, isTafsirOpen) => (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTranslation((prev) => !prev)}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                        showTranslation
                          ? "border-amber-500/70 bg-[#0B1D2E]/70 text-white"
                          : "border-amber-500/30 bg-[#06131E]/70 text-slate-200"
                      }`}
                    >
                      ترجمه {showTranslation ? "▲" : "▼"}
                    </button>

                    <button
                      type="button"
                      onClick={toggleTafsir}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                        isTafsirOpen
                          ? "border-emerald-500/80 bg-cyan-950/80 text-white"
                          : "border-emerald-500/35 bg-cyan-950/60 text-emerald-500"
                      }`}
                    >
                      تدبر ✨
                    </button>

                    <button
                      type="button"
                      onClick={toggleAudio}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                        isPlaying
                          ? "border-emerald-500/70 bg-emerald-900/85 text-emerald-100"
                          : "border-sky-400/30 bg-[#06131E]/75 text-sky-200"
                      }`}
                    >
                      {isPlaying ? "توقف ⏸️" : "تلاوت 🎧"}
                    </button>
                  </div>
                )}
              >
                {showTranslation && (
                  <div className="mt-3 rounded-2xl border border-amber-500/25 bg-[#06131E]/65 p-3.5 text-center space-y-2.5">
                    <p className="text-xs sm:text-sm leading-7 text-slate-100">
                      {verse.translation || "ترجمه ثبت نشده است."}
                    </p>
                    <button
                      type="button"
                      onClick={toggleTranslationAudio}
                      className="rounded-xl border border-amber-500/35 bg-[#0B1D2E]/60 px-3.5 py-1.5 text-xs font-bold text-amber-100"
                    >
                      {isPlayingTranslation ? "توقف صوت ترجمه ⏸️" : "پخش صوت ترجمه 🔊"}
                    </button>
                  </div>
                )}
              </AiTafsirPanel>
            </div>
          ) : null}

          {error && (
            <p className="rounded-xl border border-red-500/40 bg-[#0B1D2E]/60 p-2.5 text-center text-xs text-red-200">
              {error}
            </p>
          )}
        </section>
        </div>
      </div>
    
      {audioToastNode}
    </div>
  );
}

