"use client";

import { useBackHandler } from "@/lib/back-navigation";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { HIZB_STARTS, JUZ_STARTS, PAGE_STARTS } from "@/lib/quran-divisions";
import { useReaderPrefs } from "@/lib/reader-settings";
import { applyLiveReaderFontVars } from "@/lib/reader-settings";
import ReaderSettingsPanel from "@/components/ReaderSettingsPanel";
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

let localQuranVersesCache: ApiVerse[] | null = null;
let localQuranIndexCache: Map<string, number> | null = null;

function findDivisionNumber(startGlobals: number[], globalNum: number): number {
  let res = 1;
  for (let i = 0; i < startGlobals.length; i++) {
    if (globalNum >= startGlobals[i]) res = i + 1;
    else break;
  }
  return res;
}

async function loadVersesFromStaticBundle(
  currentMode: NavMode,
  params: { surah: number; page: number; juz: number; hizb: number }
): Promise<ApiVerse[]> {
  if (!localQuranVersesCache || !localQuranIndexCache) {
    const res = await fetch("/offline-data/quran.json");
    if (!res.ok) throw new Error("فایل آفلاین قرآن یافت نشد.");
    const raw = await res.json();
    const rawList: ApiVerse[] = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.verses)
      ? raw.verses
      : [];

    const sorted = [...rawList].sort((a, b) => a.global_number - b.global_number);
    const map = new Map<string, number>();
    sorted.forEach((v, idx) => {
      map.set(`${v.surah_number}:${v.ayah_number}`, idx);
    });

    const toGlobals = (starts: [number, number][]) =>
      starts.map(([s, a]) => sorted[map.get(`${s}:${a}`) ?? 0]?.global_number ?? 1);

    const pageGlobals = toGlobals(PAGE_STARTS);
    const juzGlobals = toGlobals(JUZ_STARTS);
    const hizbGlobals = toGlobals(HIZB_STARTS);

    localQuranVersesCache = sorted.map((v) => ({
      ...v,
      page: v.page || findDivisionNumber(pageGlobals, v.global_number),
      juz: v.juz || findDivisionNumber(juzGlobals, v.global_number),
      hizb: v.hizb || findDivisionNumber(hizbGlobals, v.global_number),
    }));
    localQuranIndexCache = map;
  }

  const verses = localQuranVersesCache;
  const indexMap = localQuranIndexCache;

  const sliceByStarts = (starts: [number, number][], num: number): ApiVerse[] => {
    const safe = Math.max(1, Math.min(starts.length, num));
    const [sS, sA] = starts[safe - 1];
    const startIdx = indexMap.get(`${sS}:${sA}`) ?? 0;
    let endIdx = verses.length;
    if (safe < starts.length) {
      const [eS, eA] = starts[safe];
      endIdx = indexMap.get(`${eS}:${eA}`) ?? verses.length;
    }
    return verses.slice(startIdx, endIdx);
  };

  if (currentMode === "page") return sliceByStarts(PAGE_STARTS, params.page);
  if (currentMode === "juz") return sliceByStarts(JUZ_STARTS, params.juz);
  if (currentMode === "hizb") return sliceByStarts(HIZB_STARTS, params.hizb);
  return verses.filter((v) => v.surah_number === params.surah);
}

export default function TilawatPage() {
  const [view, setView] = useState<"index" | "reader">("index");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pageInput, setPageInput] = useState<string>("");
  const [juzInput, setJuzInput] = useState<string>("");
  const [hizbInput, setHizbInput] = useState<string>("");
  const [ayahInput, setAyahInput] = useState<string>("");
  const [quickJumpTab, setQuickJumpTab] = useState<"none" | "page" | "juz" | "hizb">("none");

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
  const { prefs: readerPrefs, updatePrefs: updateReaderPrefs, applyPalette: applyReaderPalette, resetPrefs: resetReaderPrefs } = useReaderPrefs();
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartArabicRef = useRef<number>(26);
  const pinchStartTransRef = useRef<number>(15);
  const pinchLatestRef = useRef<{ arabic: number; trans: number } | null>(null);
  const [pinchBadgeText, setPinchBadgeText] = useState<string>("");

  const handleReaderTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartArabicRef.current = readerPrefs.arabicSize;
      pinchStartTransRef.current = readerPrefs.translationSize;
      pinchLatestRef.current = {
        arabic: readerPrefs.arabicSize,
        trans: readerPrefs.translationSize,
      };
      document.documentElement.setAttribute("data-reader-dragging", "true");
    }
  };

  const handleReaderTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(20, pinchStartDistRef.current);
      const nextArabic = Math.round(Math.min(44, Math.max(18, pinchStartArabicRef.current * ratio)) * 10) / 10;
      const nextTrans = Math.round(Math.min(24, Math.max(12, pinchStartTransRef.current * ratio)) * 10) / 10;
      pinchLatestRef.current = { arabic: nextArabic, trans: nextTrans };
      applyLiveReaderFontVars(nextArabic, nextTrans);
      setPinchBadgeText(
        `اندازه خط: ${String(nextArabic.toFixed(1)).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])}`
      );
    }
  };

  const handleReaderTouchEnd = () => {
    if (pinchStartDistRef.current !== null) {
      pinchStartDistRef.current = null;
      document.documentElement.removeAttribute("data-reader-dragging");
      if (pinchLatestRef.current) {
        updateReaderPrefs({
          arabicSize: pinchLatestRef.current.arabic,
          translationSize: pinchLatestRef.current.trans,
        });
        pinchLatestRef.current = null;
      }
      window.setTimeout(() => setPinchBadgeText(""), 900);
    }
  };


  

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("noora_tilawat_prefs");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.showTranslations === "boolean") setShowTranslations(parsed.showTranslations);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "noora_tilawat_prefs",
        JSON.stringify({ showTranslations })
      );
    } catch {
      // ignore
    }
  }, [showTranslations]);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const floatingBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isSettingsOpen && !isDrawerOpen) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (floatingBarRef.current && target && !floatingBarRef.current.contains(target)) {
        setIsSettingsOpen(false);
        setIsDrawerOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [isSettingsOpen, isDrawerOpen]);
  const [playingGlobalId, setPlayingGlobalId] = useState<number | null>(null);
  const [audioNotice, setAudioNotice] = useState<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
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

  const stopAudio = useCallback(() => {
    audioPlaySeqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      if (audioRef.current.readyState > 0) {
        try {
          audioRef.current.currentTime = 0;
        } catch {}
      }
    }
    setPlayingGlobalId(null);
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
    };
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

  useBackHandler(isSettingsOpen, () => setIsSettingsOpen(false), 30);
  useBackHandler(isDrawerOpen, () => setIsDrawerOpen(false), 25);
  useBackHandler(
    view === "reader",
    () => {
      stopAudio();
      setIsDrawerOpen(false);
      setIsSettingsOpen(false);
      setView("index");
    },
    10
  );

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
        let loaded: ApiVerse[] = [];
        try {
          const ctrl = new AbortController();
          const timeoutId = window.setTimeout(() => ctrl.abort(), 4000);
          const res = await fetch(`/api/verses/custom?${query}`, {
            cache: "no-store",
            signal: ctrl.signal,
          });
          window.clearTimeout(timeoutId);
          if (res.ok) {
            const data = await res.json();
            if (data?.success && Array.isArray(data.verses) && data.verses.length > 0) {
              loaded = data.verses;
            }
          }
        } catch {
          // Fallback to static offline bundle
        }

        if (loaded.length === 0) {
          loaded = await loadVersesFromStaticBundle(currentMode, params);
        }

        if (loaded.length === 0) {
          throw new Error("آیه‌ای برای این بخش یافت نشد.");
        }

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
    if (playingGlobalId === v.global_number) {
      audioPlaySeqRef.current += 1;
      if (audioRef.current) audioRef.current.pause();
      setPlayingGlobalId(null);
      setAudioNotice("");
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      audioPlaySeqRef.current += 1;
      if (audioRef.current) audioRef.current.pause();
      setPlayingGlobalId(null);
      showAudioNotice("برای پخش صوت تلاوت قرآن، اتصال اینترنت را برقرار کنید.");
      return;
    }

    const surahStr = String(v.surah_number).padStart(3, "0");
    const ayahStr = String(v.ayah_number).padStart(3, "0");
    const url = `https://everyayah.com/data/Parhizgar_48kbps/${surahStr}${ayahStr}.mp3`;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "none";
    }

    const el = audioRef.current;
    const seq = ++audioPlaySeqRef.current;
    setAudioNotice("");

    el.onended = () => {
      if (seq !== audioPlaySeqRef.current) return;
      setPlayingGlobalId(null);
    };
    el.onerror = () => {
      if (seq !== audioPlaySeqRef.current) return;
      setPlayingGlobalId(null);
      const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
      showAudioNotice(
        offlineNow
          ? "اتصال اینترنت قطع است؛ پخش صوت متوقف شد."
          : "دریافت صوت این آیه ممکن نشد. اتصال اینترنت را بررسی کنید."
      );
    };

    try {
      el.pause();
      el.src = url;
      el.load();
      el.play()
        .then(() => {
          if (seq !== audioPlaySeqRef.current) return;
          setPlayingGlobalId(v.global_number);
        })
        .catch((err: unknown) => {
          if (seq !== audioPlaySeqRef.current) return;
          const errName =
            err && typeof err === "object" && "name" in err
              ? String((err as { name?: unknown }).name)
              : "";
          if (errName === "AbortError") return;
          setPlayingGlobalId(null);
          const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
          showAudioNotice(
            offlineNow
              ? "برای پخش صوت تلاوت قرآن، اتصال اینترنت را برقرار کنید."
              : "دریافت صوت این آیه ممکن نشد. اتصال اینترنت را بررسی کنید."
          );
        });
    } catch {
      if (seq !== audioPlaySeqRef.current) return;
      setPlayingGlobalId(null);
      showAudioNotice("پخش صوتی این آیه در حال حاضر ممکن نیست.");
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
        className="min-h-screen bg-[#06131E] text-slate-100 antialiased pb-10"
      >
        {/* هدر خلوت و مرتب فهرست سوره‌ها */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06131E]/95 px-4 py-3 backdrop-blur-xl">
          <div className="mx-auto max-w-2xl lg:max-w-5xl space-y-2.5">
            <div className="grid grid-cols-[72px_1fr_72px] items-center">
              <div className="flex justify-start">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-black text-slate-200 hover:text-white transition"
                >
                  <span>{"\u2192"}</span>
                  <span>{"\u062E\u0627\u0646\u0647"}</span>
                </Link>
              </div>

              <h1 className="text-center text-sm sm:text-base font-black text-amber-500">
                {"\u0642\u0631\u0622\u0646 \u06A9\u0631\u06CC\u0645"}
              </h1>

              <div className="flex justify-end">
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
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-black text-amber-500 hover:bg-amber-500/20 transition"
                >
                  {"\u0645\u0635\u062D\u0641"}
                </button>
              </div>
            </div>

            {/* باکس جستجوی ساده و خلوت */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={"\u062C\u0633\u062A\u062C\u0648\u06CC \u0633\u0648\u0631\u0647..."}
                className="w-full rounded-xl border border-white/15 bg-[#0B1D2E] px-3.5 py-2 text-xs sm:text-sm font-bold text-white placeholder:text-amber-500/45 outline-none focus:border-amber-500/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-amber-500 hover:text-white"
                >
                  {"\u2715"}
                </button>
              )}
            </div>

            {/* نوار دسترسی سریع جمع‌وجور (صفحه / جزء / حزب) */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "page", label: "\u0635\u0641\u062D\u0647" },
                    { id: "juz", label: "\u062C\u0632\u0621" },
                    { id: "hizb", label: "\u062D\u0632\u0628" },
                  ] as const
                ).map((tab) => {
                  const active = quickJumpTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setQuickJumpTab((prev) => (prev === tab.id ? "none" : tab.id))
                      }
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        active
                          ? "bg-amber-500/20 text-amber-500 border border-amber-500/40"
                          : "bg-white/5 text-slate-200/75 hover:bg-white/10"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {quickJumpTab === "page" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const p = parseNumberInput(pageInput, 1, 604);
                    if (p) {
                      setMode("page");
                      void loadContent("page", { surah: 1, page: p, juz: 1, hizb: 1 });
                    }
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    placeholder={"\u06F1 \u062A\u0627 \u06F6\u06F0\u06F4"}
                    className="w-20 rounded-lg border border-amber-500/40 bg-black/50 px-2 py-1 text-center text-xs font-black text-amber-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-500/25 px-2.5 py-1 text-[11px] font-black text-amber-500 hover:bg-amber-500/40"
                  >
                    {"\u0628\u0631\u0648"}
                  </button>
                </form>
              )}

              {quickJumpTab === "juz" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const j = parseNumberInput(juzInput, 1, 30);
                    if (j) {
                      setMode("juz");
                      void loadContent("juz", { surah: 1, page: 1, juz: j, hizb: 1 });
                    }
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={juzInput}
                    onChange={(e) => setJuzInput(e.target.value)}
                    placeholder={"\u06F1 \u062A\u0627 \u06F3\u06F0"}
                    className="w-20 rounded-lg border border-amber-500/40 bg-black/50 px-2 py-1 text-center text-xs font-black text-amber-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-500/25 px-2.5 py-1 text-[11px] font-black text-amber-500 hover:bg-amber-500/40"
                  >
                    {"\u0628\u0631\u0648"}
                  </button>
                </form>
              )}

              {quickJumpTab === "hizb" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const h = parseNumberInput(hizbInput, 1, 120);
                    if (h) {
                      setMode("hizb");
                      void loadContent("hizb", { surah: 1, page: 1, juz: 1, hizb: h });
                    }
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={hizbInput}
                    onChange={(e) => setHizbInput(e.target.value)}
                    placeholder={"\u06F1 \u062A\u0627 \u06F1\u06F2\u06F0"}
                    className="w-20 rounded-lg border border-amber-500/40 bg-black/50 px-2 py-1 text-center text-xs font-black text-amber-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-500/25 px-2.5 py-1 text-[11px] font-black text-amber-500 hover:bg-amber-500/40"
                  >
                    {"\u0628\u0631\u0648"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </header>

        {/* لیست ۱۱۴ سوره قرآن */}
        <main className="mx-auto max-w-2xl lg:max-w-5xl px-4 pt-4 sm:px-6">
          {filteredSurahs.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#06131E] p-8 text-center text-xs font-bold text-slate-200">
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
                  className="group flex items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-l from-[#0B1D2E] to-[#06131E] p-3.5 text-right shadow-md transition hover:border-amber-500/55 hover:scale-[1.01] active:scale-[0.98]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/15 text-xs font-black text-amber-500 tabular-nums">
                      {PERSIAN_DIGITS(s.number)}
                    </span>
                    <div>
                      <div className="text-sm font-black text-white group-hover:text-amber-500 transition">
                        سوره مبارکه {s.name}
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold text-amber-500/70">
                        {PERSIAN_DIGITS(s.ayahCount)} آیه
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-black text-amber-500/75 group-hover:text-amber-500">
                    تلاوت ←
                  </span>
                </button>
              ))}
            </div>
          )}
        </main>
      
      {audioToastNode}
    </div>
    );
  }

  // نمای دوم: صفحه مطالعه با نوار کنترل ثابت بالا (سوره، آیه، صفحه، جزء، حزب) + تشخیص زنده صفحه
  return (
    <div
      dir="rtl"
      lang="fa"
      style={{ backgroundColor: readerPrefs.pageBgColor }}
      className="min-h-screen text-slate-100 antialiased pb-12 transition-colors duration-300"
    >
      {/* نوار شناور یکپارچه و تک‌خطی بالای صفحه تلاوت */}
      <div className="fixed top-3 inset-x-0 z-40 px-3 pointer-events-none">
        <div ref={floatingBarRef} className="mx-auto max-w-sm flex flex-col items-center">
          {/* کپسول واحد سه‌بخشی: بازگشت | تنظیمات | انتخاب */}
          <div className="pointer-events-auto inline-flex items-center rounded-full border border-amber-500/35 bg-[#06131E]/92 p-1 shadow-[0_8px_28px_rgba(0,0,0,0.88)] backdrop-blur-xl">
            {/* بخش ۱: دکمه بازگشت فقط با آیکون */}
            <button
              type="button"
              aria-label="\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0641\u0647\u0631\u0633\u062A \u0633\u0648\u0631\u0647\u200C\u0647\u0627"
              onClick={() => {
                stopAudio();
                setIsDrawerOpen(false);
                setIsSettingsOpen(false);
                setView("index");
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-amber-500 active:scale-90"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>

            <span className="mx-1 h-4 w-px bg-white/15" />

            {/* بخش ۲: دکمه تنظیمات با چرخش نرم چرخ‌دنده */}
            <button
              type="button"
              onClick={() => {
                setIsDrawerOpen(false);
                setIsSettingsOpen((prev) => !prev);
              }}
              aria-expanded={isSettingsOpen}
              className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black transition-all duration-300 active:scale-95 ${
                isSettingsOpen
                  ? "bg-amber-500/20 text-amber-500"
                  : "text-slate-100 hover:bg-white/10 hover:text-amber-500"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-3.5 w-3.5 text-amber-500 transition-transform duration-500 ease-out ${
                  isSettingsOpen ? "rotate-180 scale-110" : "group-hover:rotate-45"
                }`}
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>{"\u062A\u0646\u0638\u06CC\u0645\u0627\u062A"}</span>
            </button>

            <span className="mx-1 h-4 w-px bg-white/15" />

            {/* بخش ۳: دکمه انتخاب صفحه و آیه */}
            <button
              type="button"
              onClick={() => {
                setIsSettingsOpen(false);
                setIsDrawerOpen((prev) => !prev);
              }}
              aria-expanded={isDrawerOpen}
              className={`group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-black transition-all duration-300 active:scale-95 ${
                isDrawerOpen
                  ? "bg-amber-500/20 text-amber-500"
                  : "text-amber-500 hover:bg-white/10"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-3.5 w-3.5 text-amber-500 transition-transform duration-500 ease-out ${
                  isDrawerOpen ? "rotate-180 scale-110" : "group-hover:rotate-45"
                }`}
              >
                <circle cx="12" cy="12" r="10" />
                <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
              </svg>
              <span>{"\u0635"} {PERSIAN_DIGITS(livePosition.page)}</span>
              <span className="text-white/30">{"\u2022"}</span>
              <span>{"\u0622\u06CC\u0647"} {PERSIAN_DIGITS(livePosition.ayah)}</span>
              <span
                className={`text-[9px] text-amber-500 transition-transform duration-300 ${
                  isDrawerOpen ? "rotate-180" : ""
                }`}
              >
                {"\u25BC"}
              </span>
            </button>
          </div>

          {/* کشوی بازشونده تنظیمات زیر کپسول */}
          <div
            aria-hidden={!isSettingsOpen}
            className={`w-full grid transition-all duration-300 ease-out origin-top ${
              isSettingsOpen
                ? "mt-2 grid-rows-[1fr] opacity-100 translate-y-0 scale-100 pointer-events-auto"
                : "mt-0 grid-rows-[0fr] opacity-0 -translate-y-2 scale-95 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <ReaderSettingsPanel
                title="تنظیمات نمایش قرآن"
                accentTheme="amber"
                prefs={readerPrefs}
                showTranslation={showTranslations}
                onToggleTranslation={() => setShowTranslations((prev) => !prev)}
                onUpdatePrefs={updateReaderPrefs}
                onApplyPalette={applyReaderPalette}
                onReset={resetReaderPrefs}
                onClose={() => setIsSettingsOpen(false)}
              />
            </div>
          </div>

          {/* کشوی بازشونده ناوبری سریع زیر کپسول */}
          <div
            aria-hidden={!isDrawerOpen}
            className={`w-full grid transition-all duration-300 ease-out origin-top ${
              isDrawerOpen
                ? "mt-2 grid-rows-[1fr] opacity-100 translate-y-0 scale-100 pointer-events-auto"
                : "mt-0 grid-rows-[0fr] opacity-0 -translate-y-2 scale-95 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div className="w-full rounded-2xl border border-amber-500/40 bg-[#06131E]/95 p-3.5 shadow-[0_14px_35px_rgba(0,0,0,0.9)] backdrop-blur-xl space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-black text-amber-500">
                    {"\u0646\u0627\u0648\u0628\u0631\u06CC \u0633\u0631\u06CC\u0639 (\u0633\u0648\u0631\u0647"} {SURAH_NAMES[livePosition.surah]}{")"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsDrawerOpen(false)}
                    className="rounded-lg bg-white/5 px-2 py-0.5 text-[11px] font-black text-slate-200 transition hover:bg-white/15 hover:text-white active:scale-90"
                  >
                    {"\u2715"}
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
                    aria-label="\u0627\u0646\u062A\u062E\u0627\u0628 \u0633\u0648\u0631\u0647"
                    className="col-span-7 rounded-xl border border-white/15 bg-[#0B1D2E] px-2.5 py-2 text-xs font-black text-white outline-none transition focus:border-amber-500"
                  >
                    {SURAH_NAMES.slice(1).map((name, idx) => (
                      <option key={idx + 1} value={idx + 1}>
                        {PERSIAN_DIGITS(idx + 1)}. {"\u0633\u0648\u0631\u0647"} {name}
                      </option>
                    ))}
                  </select>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const maxAyah = SURAH_VERSE_COUNTS[livePosition.surah] || 286;
                      const a = parseNumberInput(ayahInput, 1, maxAyah);
                      if (a) {
                        setAyahInput("");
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
                      }
                    }}
                    className="col-span-5 flex items-center overflow-hidden rounded-xl border border-amber-500/35 bg-[#0B1D2E] transition focus-within:border-amber-500"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={ayahInput}
                      onChange={(e) => setAyahInput(e.target.value)}
                      placeholder={`\u0622\u06CC\u0647 (\u06F1-${PERSIAN_DIGITS(SURAH_VERSE_COUNTS[livePosition.surah] || 1)})`}
                      className="w-full min-w-0 bg-transparent px-2 py-2 text-center text-xs font-black text-amber-100 placeholder:text-amber-100/50 outline-none"
                    />
                    {parseNumberInput(ayahInput, 1, SURAH_VERSE_COUNTS[livePosition.surah] || 286) && (
                      <button
                        type="submit"
                        className="shrink-0 bg-amber-500/25 px-2.5 py-2 text-[11px] font-black text-amber-100 transition hover:bg-amber-500/40 active:scale-90"
                      >
                        {"\u0628\u0631\u0648"}
                      </button>
                    )}
                  </form>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const p = parseNumberInput(pageInput, 1, 604);
                      if (p) {
                        setPageInput("");
                        setMode("page");
                        setIsDrawerOpen(false);
                        void loadContent("page", {
                          surah: selectedSurah,
                          page: p,
                          juz: selectedJuz,
                          hizb: selectedHizb,
                        });
                      }
                    }}
                    className="flex items-center overflow-hidden rounded-xl border border-amber-500/35 bg-[#0B1D2E] transition focus-within:border-amber-500"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={pageInput}
                      onChange={(e) => setPageInput(e.target.value)}
                      placeholder={`\u0635\u0641\u062D\u0647 (${PERSIAN_DIGITS(livePosition.page)})`}
                      className="w-full min-w-0 bg-transparent px-2 py-2 text-center text-xs font-black text-amber-500 placeholder:text-amber-500/55 outline-none"
                    />
                    {parseNumberInput(pageInput, 1, 604) && (
                      <button
                        type="submit"
                        className="shrink-0 bg-amber-500/25 px-2 py-2 text-[10px] font-black text-amber-500 transition hover:bg-amber-500/40 active:scale-90"
                      >
                        {"\u0628\u0631\u0648"}
                      </button>
                    )}
                  </form>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const j = parseNumberInput(juzInput, 1, 30);
                      if (j) {
                        setJuzInput("");
                        setMode("juz");
                        setIsDrawerOpen(false);
                        void loadContent("juz", {
                          surah: selectedSurah,
                          page: selectedPage,
                          juz: j,
                          hizb: selectedHizb,
                        });
                      }
                    }}
                    className="flex items-center overflow-hidden rounded-xl border border-emerald-500/35 bg-[#0B1D2E] transition focus-within:border-emerald-500"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={juzInput}
                      onChange={(e) => setJuzInput(e.target.value)}
                      placeholder={`\u062C\u0632\u0621 (${PERSIAN_DIGITS(livePosition.juz)})`}
                      className="w-full min-w-0 bg-transparent px-2 py-2 text-center text-xs font-black text-emerald-500 placeholder:text-emerald-500/55 outline-none"
                    />
                    {parseNumberInput(juzInput, 1, 30) && (
                      <button
                        type="submit"
                        className="shrink-0 bg-emerald-500/25 px-2 py-2 text-[10px] font-black text-emerald-500 transition hover:bg-emerald-500/40 active:scale-90"
                      >
                        {"\u0628\u0631\u0648"}
                      </button>
                    )}
                  </form>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const h = parseNumberInput(hizbInput, 1, 120);
                      if (h) {
                        setHizbInput("");
                        setMode("hizb");
                        setIsDrawerOpen(false);
                        void loadContent("hizb", {
                          surah: selectedSurah,
                          page: selectedPage,
                          juz: selectedJuz,
                          hizb: h,
                        });
                      }
                    }}
                    className="flex items-center overflow-hidden rounded-xl border border-amber-500/35 bg-[#0B1D2E] transition focus-within:border-amber-500"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={hizbInput}
                      onChange={(e) => setHizbInput(e.target.value)}
                      placeholder={`\u062D\u0632\u0628 (${PERSIAN_DIGITS(livePosition.hizb)})`}
                      className="w-full min-w-0 bg-transparent px-2 py-2 text-center text-xs font-black text-slate-200 placeholder:text-slate-200/55 outline-none"
                    />
                    {parseNumberInput(hizbInput, 1, 120) && (
                      <button
                        type="submit"
                        className="shrink-0 bg-amber-500/25 px-2 py-2 text-[10px] font-black text-slate-200 transition hover:bg-amber-500/40 active:scale-90"
                      >
                        {"\u0628\u0631\u0648"}
                      </button>
                    )}
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* فاصله‌انداز بالای محتوا تا متن سوره زیر دکمه‌های شناور نرود */}
      <div className="h-12" />

      {/* محتوای یکپارچه آیات شبیه مصحف */}
      <main className="mx-auto max-w-2xl lg:max-w-5xl px-3.5 pt-4 sm:px-6 space-y-4">
        {loading ? (
          <div className="py-16 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-dashed border-amber-500 border-t-amber-500" />
            <p className="mt-3 text-xs font-bold text-slate-200">
              {"\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0622\u06CC\u0627\u062A \u0646\u0648\u0631\u0627\u0646\u06CC..."}
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/40 bg-[#0B1D2E]/60 p-4 text-center text-xs text-red-200">
            {error}
          </div>
        ) : (
          <div className="space-y-4">
            <div
              data-reader-surface="true"
            onTouchStart={handleReaderTouchStart}
            onTouchMove={handleReaderTouchMove}
            onTouchEnd={handleReaderTouchEnd}
            style={{
                backgroundColor: readerPrefs.bgColor,
                borderColor: readerPrefs.isLight ? "rgba(120, 80, 20, 0.22)" : "rgba(251, 191, 36, 0.22)",
              }}
              className={`rounded-3xl border px-4 py-2 sm:px-7 sm:py-4 shadow-xl divide-y transition-colors duration-300 ${
                readerPrefs.isLight ? "divide-stone-900/10" : "divide-white/[0.07]"
              }`}
            >
              {pinchBadgeText && (
                <div className="sticky top-16 z-30 mx-auto w-fit rounded-full border border-amber-500/40 bg-[#06131E]/90 px-3.5 py-1 text-xs font-black text-amber-400 shadow-lg backdrop-blur-md">
                  {pinchBadgeText}
                </div>
              )}
              {verses.map((v, index) => {
                const surahName = SURAH_NAMES[v.surah_number] || "";
                const isNewSurah =
                  index === 0 || verses[index - 1].surah_number !== v.surah_number;
                const nextVerse = verses[index + 1];

                const pageEnded = !nextVerse || nextVerse.page !== v.page;
                const hizbEnded = !nextVerse || nextVerse.hizb !== v.hizb;
                const juzEnded = !nextVerse || nextVerse.juz !== v.juz;

                const isPlayingThis = playingGlobalId === v.global_number;

                return (
                  <div key={v.global_number} className="noora-verse-row -mx-2 px-2">
                    {isNewSurah && (
                      <div className="my-3 rounded-2xl border border-amber-500/35 bg-gradient-to-r from-amber-950/45 via-[#0B1D2E] to-amber-950/45 py-2.5 px-4 text-center">
                        <span className="text-sm sm:text-base font-black text-amber-500">
                          {"\u06DE \u0633\u0648\u0631\u0647 \u0645\u0628\u0627\u0631\u06A9\u0647"} {surahName} {"\u06DE"}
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
                      className={`scroll-mt-44 py-4 transition-colors ${
                        isPlayingThis ? "bg-emerald-950/25 -mx-2 px-2 rounded-2xl" : ""
                      }`}
                    >
                      {/* متن عربی آیه با شماره آیه در انتها */}
                      <p
                        lang="ar"
                        dir="rtl"
                        className="noora-reader-text text-right"
                        style={{
                          fontFamily: ARABIC_FONT,
                          fontSize: `var(--reader-arabic-size, ${readerPrefs.arabicSize}px)`,
                          lineHeight: 2.35,
                          color: readerPrefs.arabicColor,
                        }}
                      >
                        {v.arabic_text}{" "}
                        <span
                          className="select-none"
                          style={{
                            fontSize: `var(--reader-arabic-num-size, ${Math.max(15, readerPrefs.arabicSize * 0.72).toFixed(2)}px)`,
                            color: readerPrefs.accentColor,
                          }}
                        >
                          {"\uFD3F"}{PERSIAN_DIGITS(v.ayah_number)}{"\uFD3E"}
                        </span>
                      </p>

                      {/* ترجمه فارسی (در صورت فعال بودن) */}
                      {showTranslations && v.translation && (
                        <p
                          className="noora-reader-text mt-2 text-right"
                          style={{
                            fontSize: `var(--reader-translation-size, ${readerPrefs.translationSize}px)`,
                            lineHeight: 1.85,
                            color: readerPrefs.translationColor,
                          }}
                        >
                          {v.translation}
                        </p>
                      )}

                      {/* نوار بسیار ظریف و خلوت برای پخش صوت و تدبر */}
                      <AiTafsirPanel
                        surahNumber={v.surah_number}
                        ayahNumber={v.ayah_number}
                        globalNumber={v.global_number}
                        surahName={surahName}
                        arabicText={v.arabic_text}
                        translation={v.translation}
                        renderTrigger={(toggleTafsir, isTafsirOpen) => (
                          <div className="mt-2 flex items-center justify-end gap-1.5 opacity-80 hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => toggleVerseAudio(v)}
                              title={isPlayingThis ? "\u062A\u0648\u0642\u0641" : "\u067E\u062E\u0634 \u0635\u0648\u062A"}
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                                isPlayingThis
                                  ? "bg-emerald-500/25 text-emerald-500 border border-emerald-500/40"
                                  : readerPrefs.isLight ? "bg-[#0B1D2E]/[0.06] text-stone-700 hover:bg-[#0B1D2E]/12 hover:text-stone-950" : "bg-white/[0.04] text-slate-200/75 hover:bg-white/10 hover:text-white"
                              }`}
                            >
                              <span>{isPlayingThis ? "\u23F8" : "\uD83D\uDD0A"}</span>
                              <span>{isPlayingThis ? "\u062A\u0648\u0642\u0641" : "\u0635\u0648\u062A"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={toggleTafsir}
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                                isTafsirOpen
                                  ? "bg-emerald-500/25 text-emerald-500 border border-emerald-500/40"
                                  : readerPrefs.isLight ? "bg-amber-900/[0.08] text-amber-900 hover:bg-amber-900/15" : "bg-white/[0.04] text-emerald-500/75 hover:bg-white/10 hover:text-cyan-100"
                              }`}
                            >
                              <span>{"\u2728"}</span>
                              <span>{"\u062A\u062F\u0628\u0631"}</span>
                            </button>
                          </div>
                        )}
                      />
                    </article>

                    {/* نشانگر ظریف پایان جزء، حزب یا صفحه */}
                    {(juzEnded || hizbEnded || pageEnded) && (
                      <div className="space-y-1.5 py-2">
                        {juzEnded && (
                          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-cyan-950/40 px-3 py-1.5 text-center text-[11px] font-black text-emerald-500">
                            <span className="h-px flex-1 bg-emerald-500/30" />
                            <span>{"\u067E\u0627\u06CC\u0627\u0646 \u062C\u0632\u0621"} {PERSIAN_DIGITS(v.juz)}</span>
                            <span className="h-px flex-1 bg-emerald-500/30" />
                          </div>
                        )}

                        {hizbEnded && !juzEnded && (
                          <div className="flex items-center gap-2 px-2 py-1 text-center text-[10px] font-bold text-amber-500/80">
                            <span className="h-px flex-1 bg-amber-500/25" />
                            <span>{"\u067E\u0627\u06CC\u0627\u0646 \u062D\u0632\u0628"} {PERSIAN_DIGITS(v.hizb)}</span>
                            <span className="h-px flex-1 bg-amber-500/25" />
                          </div>
                        )}

                        {pageEnded && (
                          <div className="flex items-center gap-2 px-2 py-1 text-[10px] font-bold text-amber-500/80">
                            <span className="h-px flex-1 bg-amber-500/25" />
                            <span>{"\u0635\u0641\u062D\u0647"} {PERSIAN_DIGITS(v.page)}</span>
                            <span className="h-px flex-1 bg-amber-500/25" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* دکمه‌های پایین صفحه برای رفتن به بخش بعدی یا بازگشت به فهرست */}
            <div className="flex items-center justify-between gap-2.5 pt-3">
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setView("index");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="flex-1 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-black text-slate-200 hover:bg-white/10"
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
                  className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-500 py-3 text-xs font-black text-white shadow-lg"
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
                  className="flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-blue-600 py-3 text-xs font-black text-white shadow-lg"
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
                  className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-500 py-3 text-xs font-black text-white shadow-lg"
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
                  className="flex-1 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-500 py-3 text-xs font-black text-white shadow-lg"
                >
                  سوره بعدی ({SURAH_NAMES[livePosition.surah + 1]}) ←
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    
      {audioToastNode}
    </div>
  );
}



