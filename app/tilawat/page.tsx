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

const SURAH_AYAH_COUNTS = [
  0,
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

function normalizePersian(text: string): string {
  return text
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/یاسین/g, "یس");
}

export default function TilawatPage() {
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [targetAyah, setTargetAyah] = useState<number>(1);

  // وضعیت باز بودن منوی انتخاب سوره (باکس سرچ داخل این منو باز می‌شود)
  const [isSurahDropdownOpen, setIsSurahDropdownOpen] = useState(false);
  const [surahSearchQuery, setSurahSearchQuery] = useState("");

  const [surahVerses, setSurahVerses] = useState<ApiVerse[]>([]);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [error, setError] = useState("");

  const [activeAyah, setActiveAyah] = useState<number | null>(null);
  const [showTranslationMap, setShowTranslationMap] = useState<Record<number, boolean>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlayingTranslation, setIsPlayingTranslation] = useState(false);
  const [playingVerseGlobal, setPlayingVerseGlobal] = useState<number | null>(null);

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const translationAudioRef = useRef<HTMLAudioElement | null>(null);
  const ayahRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsSurahDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isSurahDropdownOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [isSurahDropdownOpen]);

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
      if (translationAudioRef.current) translationAudioRef.current.pause();
    };
  }, []);

  const filteredSurahs = useMemo(() => {
    const all = SURAH_NAMES.slice(1).map((name, idx) => ({ num: idx + 1, name }));
    const q = normalizePersian(surahSearchQuery);
    if (!q) return all;
    const engNum = q.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
    return all.filter(
      (s) => normalizePersian(s.name).includes(q) || String(s.num) === engNum
    );
  }, [surahSearchQuery]);

  const loadCustomSurah = useCallback(async (surahNum: number, focusAyah: number) => {
    setLoadingSurah(true);
    setError("");
    if (audioRef.current) audioRef.current.pause();
    if (translationAudioRef.current) translationAudioRef.current.pause();
    setIsPlaying(false);
    setIsPlayingTranslation(false);
    setPlayingVerseGlobal(null);

    try {
      const response = await fetch(`/api/verses/custom?surah=${surahNum}`, {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.verses)) {
        throw new Error(result.message || "بارگذاری سوره ناموفق بود.");
      }
      setSurahVerses(result.verses);
      setActiveAyah(focusAyah);
      setTimeout(() => {
        const el = ayahRefs.current[focusAyah];
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 150);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در بارگذاری سوره");
    } finally {
      setLoadingSurah(false);
    }
  }, []);

  const playArabicForVerse = (targetVerse: ApiVerse) => {
    if (translationAudioRef.current && isPlayingTranslation) {
      translationAudioRef.current.pause();
      setIsPlayingTranslation(false);
    }

    const surahStr = String(targetVerse.surah_number).padStart(3, "0");
    const ayahStr = String(targetVerse.ayah_number).padStart(3, "0");
    const audioUrl = `https://everyayah.com/data/Parhizgar_48kbps/${surahStr}${ayahStr}.mp3`;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => {
        setIsPlaying(false);
        setPlayingVerseGlobal(null);
      };
      audioRef.current.onerror = () => {
        setIsPlaying(false);
        setPlayingVerseGlobal(null);
        setError("در حال حاضر پخش صوتی در دسترس نیست؛ تلاوت متنی فعال است.");
      };
    }

    const isSamePlaying = isPlaying && playingVerseGlobal === targetVerse.global_number;

    if (isSamePlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      setPlayingVerseGlobal(null);
    } else {
      setError("");
      if (audioRef.current.src !== audioUrl) {
        audioRef.current.src = audioUrl;
      }
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setPlayingVerseGlobal(targetVerse.global_number);
        })
        .catch(() => {
          setIsPlaying(false);
          setPlayingVerseGlobal(null);
          setError("در حال حاضر پخش صوتی در دسترس نیست؛ تلاوت متنی فعال است.");
        });
    }
  };

  const playTranslationForVerse = (targetVerse: ApiVerse) => {
    if (audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    const surahStr = String(targetVerse.surah_number).padStart(3, "0");
    const ayahStr = String(targetVerse.ayah_number).padStart(3, "0");
    const translationAudioUrl = `https://everyayah.com/data/translations/Fooladvand_Hedayatfar_40Kbps/${surahStr}${ayahStr}.mp3`;

    if (!translationAudioRef.current) {
      translationAudioRef.current = new Audio();
      translationAudioRef.current.onended = () => {
        setIsPlayingTranslation(false);
        setPlayingVerseGlobal(null);
      };
      translationAudioRef.current.onerror = () => {
        setIsPlayingTranslation(false);
        setPlayingVerseGlobal(null);
        setError("در حال حاضر صوت ترجمه در دسترس نیست؛ متن ترجمه قابل مطالعه است.");
      };
    }

    const isSamePlaying =
      isPlayingTranslation && playingVerseGlobal === targetVerse.global_number;

    if (isSamePlaying) {
      translationAudioRef.current.pause();
      setIsPlayingTranslation(false);
      setPlayingVerseGlobal(null);
    } else {
      setError("");
      if (translationAudioRef.current.src !== translationAudioUrl) {
        translationAudioRef.current.src = translationAudioUrl;
      }
      translationAudioRef.current
        .play()
        .then(() => {
          setIsPlayingTranslation(true);
          setPlayingVerseGlobal(targetVerse.global_number);
        })
        .catch(() => {
          setIsPlayingTranslation(false);
          setPlayingVerseGlobal(null);
          setError("در حال حاضر صوت ترجمه در دسترس نیست؛ متن ترجمه قابل مطالعه است.");
        });
    }
  };

  const maxAyahForSelectedSurah = SURAH_AYAH_COUNTS[selectedSurah] || 1;

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950 pb-12"
    >
      <div className="mx-auto max-w-2xl px-4 pt-4 sm:px-6">
        {/* نوار بالای صفحه */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-black text-purple-200 transition hover:border-amber-400/50 hover:bg-white/10 hover:text-white"
          >
            <span>→</span>
            <span>بازگشت به صفحه اصلی</span>
          </Link>

          <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-extrabold text-amber-200">
            مصحف تلاوت آزاد
          </span>
        </div>

        {/* عنوان صفحه */}
        <header className="mb-5 text-center">
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            تلاوت سوره و آیه دلخواه
          </h1>
          <p className="mt-1.5 text-xs text-purple-300/80 sm:text-sm">
            سوره و آیه مورد نظر خود را انتخاب کنید؛ این بخش مستقل از ختم همگانی است.
          </p>
        </header>

        {/* باکس انتخاب سوره (با سرچ بازشونده) و شماره آیه */}
        <section className="rounded-[26px] border border-amber-400/35 bg-[#140a2a]/95 p-4 shadow-2xl sm:p-5 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* ۱. انتخابگر سوره که با کلیک روی آن، باکس جستجو باز می‌شود */}
            <div ref={dropdownRef} className="relative">
              <label className="mb-1.5 block text-xs font-bold text-amber-300">
                انتخاب سوره:
              </label>
              <button
                type="button"
                onClick={() => setIsSurahDropdownOpen((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-[#1d0f3d] px-3.5 py-2.5 text-right text-xs sm:text-sm font-black text-white transition hover:border-amber-400/60 focus:border-amber-400"
              >
                <span>
                  {PERSIAN_DIGITS(selectedSurah)}. سوره مبارکه {SURAH_NAMES[selectedSurah]}
                </span>
                <span
                  style={{
                    transform: isSurahDropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.25s ease",
                  }}
                  className="text-[10px] text-amber-300"
                >
                  ▼
                </span>
              </button>

              {isSurahDropdownOpen && (
                <div className="absolute right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-2xl border border-amber-400/45 bg-[#160b2e] shadow-[0_14px_35px_rgba(0,0,0,0.85)]">
                  <div className="border-b border-white/10 p-2.5">
                    <div className="relative">
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={surahSearchQuery}
                        onChange={(e) => setSurahSearchQuery(e.target.value)}
                        placeholder="جستجو: مثلاً یس، بقره، واقعه یا ۳۶..."
                        className="w-full rounded-xl border border-white/15 bg-black/50 py-2 pr-3 pl-8 text-xs font-bold text-white placeholder:text-purple-300/45 outline-none focus:border-amber-400"
                      />
                      {surahSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setSurahSearchQuery("")}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-purple-300 hover:text-white"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-56 overflow-y-auto p-1.5 space-y-1">
                    {filteredSurahs.length > 0 ? (
                      filteredSurahs.map((s) => {
                        const isCurrent = s.num === selectedSurah;
                        return (
                          <button
                            key={s.num}
                            type="button"
                            onClick={() => {
                              setSelectedSurah(s.num);
                              setTargetAyah(1);
                              setIsSurahDropdownOpen(false);
                              setSurahSearchQuery("");
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-right text-xs font-bold transition ${
                              isCurrent
                                ? "bg-amber-500/25 text-amber-200 border border-amber-400/40"
                                : "text-purple-100 hover:bg-white/10"
                            }`}
                          >
                            <span>
                              {PERSIAN_DIGITS(s.num)}. {s.name}
                            </span>
                            <span className="text-[10px] text-purple-300/60">
                              {PERSIAN_DIGITS(SURAH_AYAH_COUNTS[s.num])} آیه
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <p className="py-4 text-center text-xs text-purple-300/60">
                        سوره‌ای با این نام یافت نشد.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ۲. انتخاب شماره آیه */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-amber-300">
                شماره آیه (۱ تا {PERSIAN_DIGITS(maxAyahForSelectedSurah)}):
              </label>
              <select
                value={targetAyah}
                onChange={(e) => setTargetAyah(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-[#1d0f3d] px-3.5 py-2.5 text-xs sm:text-sm font-black text-white outline-none focus:border-amber-400"
              >
                {Array.from({ length: maxAyahForSelectedSurah }).map((_, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    آیه {PERSIAN_DIGITS(idx + 1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadCustomSurah(selectedSurah, targetAyah)}
            className="w-full rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-pink-600 py-3 text-xs sm:text-sm font-black text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
          >
            نمایش و تلاوت سوره {SURAH_NAMES[selectedSurah]} (آیه {PERSIAN_DIGITS(targetAyah)}) 📖
          </button>
        </section>

        {/* نمایش آیات سوره به صورت اسکرولی */}
        <section className="mt-5">
          {loadingSurah ? (
            <div className="flex flex-col items-center justify-center rounded-[26px] border border-white/10 bg-[#140a2a]/85 py-16 text-center">
              <div className="h-12 w-12 animate-spin rounded-full border-2 border-dashed border-amber-400 border-t-pink-500" />
              <p className="mt-4 text-xs sm:text-sm font-bold text-amber-200 animate-pulse">
                در حال بارگذاری سوره مبارکه {SURAH_NAMES[selectedSurah]}...
              </p>
            </div>
          ) : surahVerses.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#140a2a]/90 px-4 py-3">
                <span className="text-sm font-black text-amber-300">
                  سوره مبارکه {SURAH_NAMES[surahVerses[0].surah_number]}
                </span>
                <span className="text-xs font-bold text-purple-300/75">
                  {PERSIAN_DIGITS(surahVerses.length)} آیه • روی هر آیه ضربه بزنید
                </span>
              </div>


              <div className="space-y-3">
                {surahVerses.map((v) => {
                  const isSelected = activeAyah === v.ayah_number;
                  const isTransOpen = Boolean(showTranslationMap[v.ayah_number]);
                  const isThisAudioPlaying =
                    isPlaying && playingVerseGlobal === v.global_number;
                  const isThisTransPlaying =
                    isPlayingTranslation && playingVerseGlobal === v.global_number;

                  return (
                    <div
                      key={v.global_number}
                      ref={(el) => {
                        ayahRefs.current[v.ayah_number] = el;
                      }}
                      onClick={() =>
                        setActiveAyah((prev) =>
                          prev === v.ayah_number ? null : v.ayah_number
                        )
                      }
                      className={`cursor-pointer rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
                        isSelected
                          ? "border-amber-400/80 bg-gradient-to-b from-purple-950/95 to-[#170c33] shadow-[0_0_24px_rgba(245,158,11,0.2)]"
                          : "border-white/10 bg-[#140a2a]/85 hover:border-purple-400/40 hover:bg-[#190d35]"
                      }`}
                    >
                      <p
                        lang="ar"
                        dir="rtl"
                        className="text-right text-[1.6rem] leading-[2.5] text-white sm:text-[2rem]"
                        style={{ fontFamily: ARABIC_FONT }}
                      >
                        {v.arabic_text}{" "}
                        <span className="inline-block text-lg text-amber-400 sm:text-xl">
                          ﴿{PERSIAN_DIGITS(v.ayah_number)}﴾
                        </span>
                      </p>

                      {isSelected && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-3.5 border-t border-white/10 pt-3.5"
                        >
                          <AiTafsirPanel
                            surahNumber={v.surah_number}
                            ayahNumber={v.ayah_number}
                            globalNumber={v.global_number}
                            surahName={SURAH_NAMES[v.surah_number] || ""}
                            arabicText={v.arabic_text}
                            translation={v.translation}
                            renderTrigger={(toggleTafsir, isTafsirOpen) => (
                              <div className="grid grid-cols-3 gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowTranslationMap((prev) => ({
                                      ...prev,
                                      [v.ayah_number]: !prev[v.ayah_number],
                                    }))
                                  }
                                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition ${
                                    isTransOpen
                                      ? "border-pink-400/70 bg-pink-950/75 text-white"
                                      : "border-purple-400/30 bg-purple-950/75 text-purple-200 hover:text-white"
                                  }`}
                                >
                                  <span>ترجمه</span>
                                  <span className="text-[9px] text-pink-400">
                                    {isTransOpen ? "▲" : "▼"}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={toggleTafsir}
                                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition ${
                                    isTafsirOpen
                                      ? "border-cyan-400/80 bg-cyan-950/80 text-white"
                                      : "border-cyan-400/35 bg-cyan-950/60 text-cyan-200 hover:text-white"
                                  }`}
                                >
                                  <span>تدبر</span>
                                  <span>✨</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => playArabicForVerse(v)}
                                  className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-extrabold transition ${
                                    isThisAudioPlaying
                                      ? "border-emerald-400/70 bg-emerald-900/85 text-emerald-100"
                                      : "border-sky-400/30 bg-sky-950/75 text-sky-200 hover:text-white"
                                  }`}
                                >
                                  <span>{isThisAudioPlaying ? "توقف" : "پخش تلاوت"}</span>
                                  <span>{isThisAudioPlaying ? "⏸️" : "🎧"}</span>
                                </button>
                              </div>
                            )}
                          >
                            {isTransOpen && (
                              <div className="mt-3 rounded-xl border border-purple-500/25 bg-purple-950/65 p-3.5 text-right">
                                <p className="text-xs sm:text-sm font-medium leading-[2.1] text-purple-100">
                                  {v.translation || "ترجمه این آیه ثبت نشده است."}
                                </p>
                                <div className="mt-2.5 flex justify-center">
                                  <button
                                    type="button"
                                    onClick={() => playTranslationForVerse(v)}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                                      isThisTransPlaying
                                        ? "border-amber-400/70 bg-amber-900/80 text-amber-100"
                                        : "border-pink-400/35 bg-pink-950/60 text-pink-200"
                                    }`}
                                  >
                                    <span>
                                      {isThisTransPlaying
                                        ? "توقف صوت ترجمه"
                                        : "پخش صوتی ترجمه"}
                                    </span>
                                    <span>{isThisTransPlaying ? "⏸️" : "🔊"}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </AiTafsirPanel>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-[26px] border border-white/10 bg-[#140a2a]/70 p-8 text-center text-xs leading-6 text-purple-200/75">
              برای شروع، روی باکس <strong className="text-amber-300">«انتخاب سوره»</strong> در بالا ضربه بزنید، نام یا شماره سوره (مثلاً <strong className="text-white">یس</strong>) را جستجو و انتخاب کنید و سپس دکمه نمایش را بزنید.
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-2xl bg-red-950/60 border border-red-500/40 p-3 text-center text-xs font-medium text-red-200">
              {error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

