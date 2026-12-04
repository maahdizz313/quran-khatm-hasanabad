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
  page: number;
  juz: number;
  hizb: number;
};

type NavMode = "surah" | "page" | "juz" | "hizb";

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

const SURAH_VERSE_COUNTS = [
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

function normalizeArabicPersian(text: string): string {
  return text
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .trim();
}

export default function TilawatPage() {
  const [view, setView] = useState<"index" | "reader">("index");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pageInput, setPageInput] = useState<string>("");
  const [juzInput, setJuzInput] = useState<string>("");
  const [hizbInput, setHizbInput] = useState<string>("");

  const parseNumberInput = (val: string, min: number, max: number): number | null => {
    const normalized = val
      .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[^\d]/g, "");
    const num = Number(normalized);
    if (!normalized || Number.isNaN(num) || num < min || num > max) return null;
    return num;
  };

  const [mode, setMode] = useState<NavMode>("surah");
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [targetAyah, setTargetAyah] = useState<number>(1);
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [selectedJuz, setSelectedJuz] = useState<number>(1);
  const [selectedHizb, setSelectedHizb] = useState<number>(1);

  // موقعیت زنده کاربر هنگام اسکرول
  const [livePosition, setLivePosition] = useState<{
    surah: number;
    ayah: number;
    page: number;
    juz: number;
    hizb: number;
  }>({ surah: 1, ayah: 1, page: 1, juz: 1, hizb: 1 });

  const [verses, setVerses] = useState<ApiVerse[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [showTranslations, setShowTranslations] = useState<boolean>(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [playingGlobalId, setPlayingGlobalId] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingGlobalId(null);
  }, []);

  const loadContent = useCallback(
    async (
      currentMode: NavMode,
      params: { surah: number; page: number; juz: number; hizb: number },
      scrollToAyah?: number
    ) => {
      stopAudio();
      setView("reader");
      setLoading(true);
      setError("");

      let query = "";
      if (currentMode === "page") query = `mode=page&page=${params.page}`;
      else if (currentMode === "juz") query = `mode=juz&juz=${params.juz}`;
      else if (currentMode === "hizb") query = `mode=hizb&hizb=${params.hizb}`;
      else query = `mode=surah&surah=${params.surah}`;

      try {
        const res = await fetch(`/api/verses/custom?${query}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || "خطا در دریافت آیات.");
        }
        const loaded: ApiVerse[] = data.verses || [];
        setVerses(loaded);

        if (loaded.length > 0) {
          const first = loaded[0];
          setLivePosition({
            surah: first.surah_number,
            ayah: first.ayah_number,
            page: first.page,
            juz: first.juz,
            hizb: first.hizb,
          });
          setSelectedSurah(first.surah_number);
          setSelectedPage(first.page);
          setSelectedJuz(first.juz);
          setSelectedHizb(first.hizb);
          setTargetAyah(scrollToAyah || first.ayah_number);
        }

        setTimeout(() => {
          if (scrollToAyah && currentMode === "surah") {
            const el = document.getElementById(`ayah-${params.surah}-${scrollToAyah}`);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
              return;
            }
          }
          window.scrollTo({ top: 0, behavior: "smooth" });
        }, 120);
      } catch (err) {
        setError(err instanceof Error ? err.message : "خطا در بارگذاری");
      } finally {
        setLoading(false);
      }
    },
    [stopAudio]
  );

  // ردیابی زنده اسکرول برای تشخیص اینکه کاربر الان در کدام صفحه، جزء، حزب و آیه است
  useEffect(() => {
    if (view !== "reader" || verses.length === 0) return;

    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const elements = document.querySelectorAll<HTMLElement>("[data-verse-meta]");
        const headerOffset = 220;
        let activeEl: HTMLElement | null = null;

        const atBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;

        if (atBottom && elements.length > 0) {
          activeEl = elements[elements.length - 1];
        } else {
          for (let i = 0; i < elements.length; i++) {
            const rect = elements[i].getBoundingClientRect();
            if (rect.top <= headerOffset) {
              activeEl = elements[i];
            } else {
              if (!activeEl) activeEl = elements[i];
              break;
            }
          }
        }

        if (activeEl) {
          const s = Number(activeEl.dataset.surah);
          const a = Number(activeEl.dataset.ayah);
          const p = Number(activeEl.dataset.page);
          const j = Number(activeEl.dataset.juz);
          const h = Number(activeEl.dataset.hizb);

          setLivePosition((prev) => {
            if (
              prev.surah === s &&
              prev.ayah === a &&
              prev.page === p &&
              prev.juz === j &&
              prev.hizb === h
            ) {
              return prev;
            }
            return { surah: s, ayah: a, page: p, juz: j, hizb: h };
          });
        }
        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [view, verses]);

  const toggleVerseAudio = (v: ApiVerse) => {
    const surahStr = String(v.surah_number).padStart(3, "0");
    const ayahStr = String(v.ayah_number).padStart(3, "0");
    const url = `https://everyayah.com/data/Parhizgar_48kbps/${surahStr}${ayahStr}.mp3`;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.onended = () => setPlayingGlobalId(null);
      audioRef.current.onerror = () => {
        setPlayingGlobalId(null);
        setError("پخش صوتی این آیه در دسترس نیست.");
      };
    }

    if (playingGlobalId === v.global_number) {
      audioRef.current.pause();
      setPlayingGlobalId(null);
    } else {
      setError("");
      audioRef.current.src = url;
      audioRef.current
        .play()
        .then(() => setPlayingGlobalId(v.global_number))
        .catch(() => {
          setPlayingGlobalId(null);
          setError("پخش صوتی این آیه در دسترس نیست.");
        });
    }
  };

  const scrollToSpecificAyah = (ayahNum: number) => {
    setTargetAyah(ayahNum);
    const el = document.getElementById(`ayah-${selectedSurah}-${ayahNum}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = normalizeArabicPersian(searchQuery);
    const all = SURAH_NAMES.slice(1).map((name, idx) => ({
      number: idx + 1,
      name,
      ayahCount: SURAH_VERSE_COUNTS[idx + 1] || 0,
    }));
    if (!q) return all;
    return all.filter(
      (s) =>
        normalizeArabicPersian(s.name).includes(q) ||
        String(s.number) === q ||
        PERSIAN_DIGITS(s.number) === q
    );
  }, [searchQuery]);

  // نمای اول: فهرست ۱۱۴ سوره + باکس جستجو و دسترسی سریع به صفحه/جزء/حزب
  if (view === "index") {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-10"
      >
        {/* هدر ثابت فهرست سوره‌ها */}
        <header className="sticky top-0 z-30 border-b border-amber-400/25 bg-[#0e0521]/95 px-4 py-3 shadow-[0_8px_25px_rgba(0,0,0,0.75)] backdrop-blur-xl">
          <div className="mx-auto max-w-2xl lg:max-w-5xl space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-black text-purple-200 hover:text-white"
              >
                <span>→</span>
                <span>بازگشت به خانه</span>
              </Link>

              <h1 className="text-sm sm:text-base font-black text-amber-300">
                📖 قرآن کریم (۱۱۴ سوره)
              </h1>

              <button
                type="button"
                onClick={() =>
                  void loadContent("page", {
                    surah: 1,
                    page: 1,
                    juz: 1,
                    hizb: 1,
                  })
                }
                className="rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-black text-amber-200 hover:bg-amber-500/25"
              >
                مصحف صفحه‌ای
              </button>
            </div>

            {/* باکس جستجوی سوره */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 جستجوی نام یا شماره سوره (مثلاً: یس، واقعه، بقره، ۳۶)..."
                className="w-full rounded-2xl border border-amber-400/35 bg-[#1a0d36] px-4 py-2.5 text-xs sm:text-sm font-bold text-white placeholder:text-purple-300/50 outline-none focus:border-amber-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-purple-300 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>

            {/* دسترسی سریع به صفحه، جزء و حزب از همان صفحه اول */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const p = parseNumberInput(pageInput, 1, 604);
                  if (p) {
                    setMode("page");
                    void loadContent("page", { surah: 1, page: p, juz: 1, hizb: 1 });
                  }
                }}
                className="flex items-center overflow-hidden rounded-xl border border-amber-400/30 bg-black/55 focus-within:border-amber-400"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  placeholder={"\u0635\u0641\u062D\u0647 (\u06F1-\u06F6\u06F0\u06F4)"}
                  className="w-full min-w-0 bg-transparent px-2 py-2 text-center text-[11px] font-black text-amber-200 placeholder:text-amber-200/55 outline-none"
                />
                {parseNumberInput(pageInput, 1, 604) && (
                  <button
                    type="submit"
                    className="shrink-0 bg-amber-500/25 px-2 py-2 text-[10px] font-black text-amber-200 hover:bg-amber-500/40"
                  >
                    {"\u2190"}
                  </button>
                )}
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const j = parseNumberInput(juzInput, 1, 30);
                  if (j) {
                    setMode("juz");
                    void loadContent("juz", { surah: 1, page: 1, juz: j, hizb: 1 });
                  }
                }}
                className="flex items-center overflow-hidden rounded-xl border border-cyan-400/30 bg-black/55 focus-within:border-cyan-400"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={juzInput}
                  onChange={(e) => setJuzInput(e.target.value)}
                  placeholder={"\u062C\u0632\u0621 (\u06F1-\u06F3\u06F0)"}
                  className="w-full min-w-0 bg-transparent px-2 py-2 text-center text-[11px] font-black text-cyan-200 placeholder:text-cyan-200/55 outline-none"
                />
                {parseNumberInput(juzInput, 1, 30) && (
                  <button
                    type="submit"
                    className="shrink-0 bg-cyan-500/25 px-2 py-2 text-[10px] font-black text-cyan-200 hover:bg-cyan-500/40"
                  >
                    {"\u2190"}
                  </button>
                )}
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const h = parseNumberInput(hizbInput, 1, 120);
                  if (h) {
                    setMode("hizb");
                    void loadContent("hizb", { surah: 1, page: 1, juz: 1, hizb: h });
                  }
                }}
                className="flex items-center overflow-hidden rounded-xl border border-pink-400/30 bg-black/55 focus-within:border-pink-400"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={hizbInput}
                  onChange={(e) => setHizbInput(e.target.value)}
                  placeholder={"\u062D\u0632\u0628 (\u06F1-\u06F1\u06F2\u06F0)"}
                  className="w-full min-w-0 bg-transparent px-2 py-2 text-center text-[11px] font-black text-pink-200 placeholder:text-pink-200/55 outline-none"
                />
                {parseNumberInput(hizbInput, 1, 120) && (
                  <button
                    type="submit"
                    className="shrink-0 bg-pink-500/25 px-2 py-2 text-[10px] font-black text-pink-200 hover:bg-pink-500/40"
                  >
                    {"\u2190"}
                  </button>
                )}
              </form>
            </div>
          </div>
        </header>

        {/* لیست ۱۱۴ سوره قرآن */}
        <main className="mx-auto max-w-2xl lg:max-w-5xl px-4 pt-4 sm:px-6">
          {filteredSurahs.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#140a2a] p-8 text-center text-xs font-bold text-purple-200">
              سوره‌ای با این نام یافت نشد.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {filteredSurahs.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => {
                    setMode("surah");
                    void loadContent("surah", {
                      surah: s.number,
                      page: 1,
                      juz: 1,
                      hizb: 1,
                    });
                  }}
                  className="group flex items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-l from-[#180c33] to-[#110724] p-3.5 text-right shadow-md transition hover:border-amber-400/55 hover:scale-[1.01] active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-xs font-black text-amber-300 tabular-nums">
                      {PERSIAN_DIGITS(s.number)}
                    </span>
                    <div>
                      <div className="text-sm font-black text-white group-hover:text-amber-300 transition">
                        سوره مبارکه {s.name}
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold text-purple-300/70">
                        {PERSIAN_DIGITS(s.ayahCount)} آیه
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-black text-amber-300/75 group-hover:text-amber-300">
                    تلاوت ←
                  </span>
                </button>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  // نمای دوم: صفحه مطالعه با نوار کنترل ثابت بالا (سوره، آیه، صفحه، جزء، حزب) + تشخیص زنده صفحه
  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-12"
    >
      {/* دکمه شناور جمع‌وجور در گوشه بالا برای باز کردن کشوی انتخابگر */}
      <div className="fixed top-3 left-3 z-40">
        <button
          type="button"
          onClick={() => setIsDrawerOpen((prev) => !prev)}
          className="flex items-center gap-1.5 rounded-full border border-amber-400/55 bg-[#130829]/90 px-3.5 py-2 text-[11px] font-black text-amber-200 shadow-[0_6px_20px_rgba(0,0,0,0.85)] backdrop-blur-xl transition hover:border-amber-300 active:scale-95"
        >
          <span>ص {PERSIAN_DIGITS(livePosition.page)}</span>
          <span className="text-white/30">•</span>
          <span>آیه {PERSIAN_DIGITS(livePosition.ayah)}</span>
          <span className="text-amber-400">{isDrawerOpen ? "▲" : "▼"}</span>
        </button>
      </div>

      {/* پنجره کشویی انتخاب سوره، آیه، صفحه، جزء و حزب (بازشونده با کلیک) */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm"
          onClick={() => setIsDrawerOpen(false)}
        >
          <div
            className="mx-auto max-w-2xl lg:max-w-5xl rounded-b-3xl border-b border-amber-400/40 bg-[#120726] p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-amber-300">
                🧭 ناوبری سریع مصحف (سوره {SURAH_NAMES[livePosition.surah]})
              </span>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-black text-purple-200 hover:text-white"
              >
                بستن ✕
              </button>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <select
                value={livePosition.surah}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  setMode("surah");
                  setIsDrawerOpen(false);
                  void loadContent("surah", {
                    surah: s,
                    page: selectedPage,
                    juz: selectedJuz,
                    hizb: selectedHizb,
                  });
                }}
                aria-label="انتخاب سوره"
                className="col-span-7 rounded-xl border border-white/15 bg-[#1a0d36] px-2.5 py-2 text-xs font-black text-white outline-none focus:border-amber-400"
              >
                {SURAH_NAMES.slice(1).map((name, idx) => (
                  <option key={idx + 1} value={idx + 1}>
                    {PERSIAN_DIGITS(idx + 1)}. سوره {name}
                  </option>
                ))}
              </select>

              <select
                value={livePosition.ayah}
                onChange={(e) => {
                  const a = Number(e.target.value);
                  setIsDrawerOpen(false);
                  if (mode === "surah") {
                    scrollToSpecificAyah(a);
                  } else {
                    setMode("surah");
                    void loadContent(
                      "surah",
                      {
                        surah: livePosition.surah,
                        page: selectedPage,
                        juz: selectedJuz,
                        hizb: selectedHizb,
                      },
                      a
                    );
                  }
                }}
                aria-label="انتخاب شماره آیه"
                className="col-span-5 rounded-xl border border-pink-400/35 bg-[#1a0d36] px-2 py-2 text-xs font-black text-pink-200 outline-none focus:border-pink-400"
              >
                {Array.from(
                  { length: SURAH_VERSE_COUNTS[livePosition.surah] || 1 },
                  (_, i) => i + 1
                ).map((a) => (
                  <option key={a} value={a}>
                    آیه {PERSIAN_DIGITS(a)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={livePosition.page}
                onChange={(e) => {
                  const p = Number(e.target.value);
                  setMode("page");
                  setIsDrawerOpen(false);
                  void loadContent("page", {
                    surah: selectedSurah,
                    page: p,
                    juz: selectedJuz,
                    hizb: selectedHizb,
                  });
                }}
                aria-label="انتخاب شماره صفحه"
                className="rounded-xl border border-amber-400/35 bg-[#1a0d36] px-2 py-2 text-xs font-black text-amber-200 outline-none focus:border-amber-400"
              >
                {Array.from({ length: 604 }, (_, i) => i + 1).map((p) => (
                  <option key={p} value={p}>
                    صفحه {PERSIAN_DIGITS(p)}
                  </option>
                ))}
              </select>

              <select
                value={livePosition.juz}
                onChange={(e) => {
                  const j = Number(e.target.value);
                  setMode("juz");
                  setIsDrawerOpen(false);
                  void loadContent("juz", {
                    surah: selectedSurah,
                    page: selectedPage,
                    juz: j,
                    hizb: selectedHizb,
                  });
                }}
                aria-label="انتخاب شماره جزء"
                className="rounded-xl border border-cyan-400/35 bg-[#1a0d36] px-2 py-2 text-xs font-black text-cyan-200 outline-none focus:border-cyan-400"
              >
                {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                  <option key={j} value={j}>
                    جزء {PERSIAN_DIGITS(j)}
                  </option>
                ))}
              </select>

              <select
                value={livePosition.hizb}
                onChange={(e) => {
                  const h = Number(e.target.value);
                  setMode("hizb");
                  setIsDrawerOpen(false);
                  void loadContent("hizb", {
                    surah: selectedSurah,
                    page: selectedPage,
                    juz: selectedJuz,
                    hizb: h,
                  });
                }}
                aria-label="انتخاب شماره حزب"
                className="rounded-xl border border-purple-400/35 bg-[#1a0d36] px-2 py-2 text-xs font-black text-purple-200 outline-none focus:border-purple-400"
              >
                {Array.from({ length: 120 }, (_, i) => i + 1).map((h) => (
                  <option key={h} value={h}>
                    حزب {PERSIAN_DIGITS(h)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* نوار بالای غیرثابت (با اسکرول به بالا می‌رود) */}
      <header className="border-b border-amber-400/20 bg-[#0e0521] px-3 py-3">
        <div className="mx-auto max-w-2xl lg:max-w-5xl flex items-center justify-between gap-2 pl-28">
          <button
            type="button"
            onClick={() => {
              stopAudio();
              setView("index");
            }}
            className="shrink-0 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-200 hover:bg-amber-500/25"
          >
            ☰ فهرست سوره‌ها
          </button>

          <button
            type="button"
            onClick={() => setShowTranslations((prev) => !prev)}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
              showTranslations
                ? "border-emerald-400/50 bg-emerald-950/70 text-emerald-200"
                : "border-white/15 bg-white/5 text-purple-200"
            }`}
          >
            {showTranslations ? "ترجمه ✓" : "ترجمه"}
          </button>
        </div>
      </header>

      {/* محتوای آیات با نشانگرهای پایان صفحه، حزب و جزء */}
      <main className="mx-auto max-w-2xl lg:max-w-5xl px-4 pt-4 sm:px-6 space-y-4">
        {loading ? (
          <div className="py-16 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-dashed border-amber-400 border-t-pink-500" />
            <p className="mt-3 text-xs font-bold text-purple-200">
              در حال بارگذاری آیات نورانی...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/40 bg-red-950/60 p-4 text-center text-xs text-red-200">
            {error}
          </div>
        ) : (
          <div className="space-y-3.5">
            {verses.map((v, index) => {
              const surahName = SURAH_NAMES[v.surah_number] || "";
              const isNewSurah =
                index === 0 || verses[index - 1].surah_number !== v.surah_number;
              const nextVerse = verses[index + 1];

              // بررسی اتمام صفحه، حزب یا جزء بعد از این آیه
              const pageEnded = !nextVerse || nextVerse.page !== v.page;
              const hizbEnded = !nextVerse || nextVerse.hizb !== v.hizb;
              const juzEnded = !nextVerse || nextVerse.juz !== v.juz;

              const isPlayingThis = playingGlobalId === v.global_number;

              return (
                <div key={v.global_number} className="space-y-3">
                  {isNewSurah && (
                    <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-950/50 via-[#1b0d38] to-amber-950/50 py-2.5 px-4 text-center shadow-md">
                      <span className="text-sm sm:text-base font-black text-amber-300">
                        ۞ سوره مبارکه {surahName} ۞
                      </span>
                    </div>
                  )}

                  <article
                    id={`ayah-${v.surah_number}-${v.ayah_number}`}
                    data-verse-meta="true"
                    data-surah={v.surah_number}
                    data-ayah={v.ayah_number}
                    data-page={v.page}
                    data-juz={v.juz}
                    data-hizb={v.hizb}
                    className="scroll-mt-44 rounded-3xl border border-white/10 bg-[#140a2a]/90 p-4 sm:p-5 shadow-lg space-y-3"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-purple-300/80">
                      <span>
                        سوره {surahName} • آیه {PERSIAN_DIGITS(v.ayah_number)}{" "}
                        <span className="text-amber-300/80">
                          (ص {PERSIAN_DIGITS(v.page)})
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleVerseAudio(v)}
                        className={`rounded-xl border px-2.5 py-1 text-[11px] font-extrabold transition ${
                          isPlayingThis
                            ? "border-emerald-400 bg-emerald-900/80 text-emerald-100"
                            : "border-sky-400/30 bg-sky-950/60 text-sky-200 hover:border-sky-300"
                        }`}
                      >
                        {isPlayingThis ? "توقف ⏸️" : "تلاوت 🎧"}
                      </button>
                    </div>

                    <p
                      lang="ar"
                      dir="rtl"
                      className="text-right text-2xl sm:text-3xl leading-[2.5] text-white"
                      style={{ fontFamily: ARABIC_FONT }}
                    >
                      {v.arabic_text}{" "}
                      <span className="text-lg text-amber-400">
                        ﴿{PERSIAN_DIGITS(v.ayah_number)}﴾
                      </span>
                    </p>

                    {showTranslations && v.translation && (
                      <p className="border-t border-white/10 pt-2.5 text-right text-xs sm:text-sm leading-7 text-purple-100/90">
                        {v.translation}
                      </p>
                    )}

                    <AiTafsirPanel
                      surahNumber={v.surah_number}
                      ayahNumber={v.ayah_number}
                      globalNumber={v.global_number}
                      surahName={surahName}
                      arabicText={v.arabic_text}
                      translation={v.translation}
                      renderTrigger={(toggleTafsir, isTafsirOpen) => (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={toggleTafsir}
                            className={`rounded-xl border px-3 py-1 text-[11px] font-extrabold transition ${
                              isTafsirOpen
                                ? "border-cyan-400 bg-cyan-950 text-white"
                                : "border-cyan-400/35 bg-cyan-950/50 text-cyan-200 hover:border-cyan-300"
                            }`}
                          >
                            تدبر و تفسیر نور ✨
                          </button>
                        </div>
                      )}
                    />
                  </article>

                  {/* نشانگر پایان جزء، حزب یا صفحه */}
                  {(juzEnded || hizbEnded || pageEnded) && (
                    <div className="space-y-1.5 py-1">
                      {juzEnded && (
                        <div className="flex items-center gap-2 rounded-2xl border border-cyan-400/45 bg-cyan-950/55 px-4 py-2 text-center text-xs font-black text-cyan-200 shadow">
                          <span className="h-px flex-1 bg-cyan-400/35" />
                          <span>📗 پایان جزء {PERSIAN_DIGITS(v.juz)} قرآن کریم</span>
                          <span className="h-px flex-1 bg-cyan-400/35" />
                        </div>
                      )}

                      {hizbEnded && !juzEnded && (
                        <div className="flex items-center gap-2 rounded-2xl border border-purple-400/40 bg-purple-950/55 px-4 py-1.5 text-center text-[11px] font-black text-purple-200">
                          <span className="h-px flex-1 bg-purple-400/35" />
                          <span>🔖 پایان حزب {PERSIAN_DIGITS(v.hizb)}</span>
                          <span className="h-px flex-1 bg-purple-400/35" />
                        </div>
                      )}

                      {pageEnded && (
                        <div className="flex items-center gap-2 px-2 py-1 text-[11px] font-extrabold text-amber-300/90">
                          <span className="h-px flex-1 bg-amber-400/30" />
                          <span>📄 پایان صفحه {PERSIAN_DIGITS(v.page)}</span>
                          <span className="h-px flex-1 bg-amber-400/30" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* دکمه‌های پایین صفحه برای رفتن به بخش بعدی یا بازگشت به فهرست */}
            <div className="flex items-center justify-between gap-2.5 pt-3">
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setView("index");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="flex-1 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-black text-purple-200 hover:bg-white/10"
              >
                ☰ بازگشت به فهرست سوره‌ها
              </button>

              {mode === "page" && livePosition.page < 604 && (
                <button
                  type="button"
                  onClick={() =>
                    void loadContent("page", {
                      surah: selectedSurah,
                      page: livePosition.page + 1,
                      juz: selectedJuz,
                      hizb: selectedHizb,
                    })
                  }
                  className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-xs font-black text-white shadow-lg"
                >
                  صفحه بعدی ({PERSIAN_DIGITS(livePosition.page + 1)}) ←
                </button>
              )}

              {mode === "juz" && livePosition.juz < 30 && (
                <button
                  type="button"
                  onClick={() =>
                    void loadContent("juz", {
                      surah: selectedSurah,
                      page: selectedPage,
                      juz: livePosition.juz + 1,
                      hizb: selectedHizb,
                    })
                  }
                  className="flex-1 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 py-3 text-xs font-black text-white shadow-lg"
                >
                  جزء بعدی ({PERSIAN_DIGITS(livePosition.juz + 1)}) ←
                </button>
              )}

              {mode === "hizb" && livePosition.hizb < 120 && (
                <button
                  type="button"
                  onClick={() =>
                    void loadContent("hizb", {
                      surah: selectedSurah,
                      page: selectedPage,
                      juz: selectedJuz,
                      hizb: livePosition.hizb + 1,
                    })
                  }
                  className="flex-1 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-600 py-3 text-xs font-black text-white shadow-lg"
                >
                  حزب بعدی ({PERSIAN_DIGITS(livePosition.hizb + 1)}) ←
                </button>
              )}

              {mode === "surah" && livePosition.surah < 114 && (
                <button
                  type="button"
                  onClick={() =>
                    void loadContent("surah", {
                      surah: livePosition.surah + 1,
                      page: selectedPage,
                      juz: selectedJuz,
                      hizb: selectedHizb,
                    })
                  }
                  className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-xs font-black text-white shadow-lg"
                >
                  سوره بعدی ({SURAH_NAMES[livePosition.surah + 1]}) ←
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}



