"use client";

import { useBackHandler } from "@/lib/back-navigation";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useReaderPrefs } from "@/lib/reader-settings";
import { applyLiveReaderFontVars } from "@/lib/reader-settings";
import ReaderSettingsPanel from "@/components/ReaderSettingsPanel";
import {
  DUA_CATEGORIES,
  DUAS_LIST,
  type DuaCategory,
  type DuaItem,
} from "@/lib/duas-data";

const ARABIC_FONT =
  '"QuranLocalFont", "Amiri Quran", "Scheherazade New", "Traditional Arabic", serif';

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export default function DuaPage() {
  const [view, setView] = useState<"index" | "reader">("index");
  const [selectedCategory, setSelectedCategory] = useState<"all" | DuaCategory>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [activeDua, setActiveDua] = useState<DuaItem>(DUAS_LIST[0]);
  const [loadingDua, setLoadingDua] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>("");

  const [showTranslation, setShowTranslation] = useState<boolean>(true);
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

  const [isAudioDrawerOpen, setIsAudioDrawerOpen] = useState<boolean>(false);
  const floatingBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isSettingsOpen && !isAudioDrawerOpen) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (floatingBarRef.current && target && !floatingBarRef.current.contains(target)) {
        setIsSettingsOpen(false);
        setIsAudioDrawerOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [isSettingsOpen, isAudioDrawerOpen]);
  const [autoScrollSpeed, setAutoScrollSpeed] = useState<0 | 1 | 2>(0);

  useBackHandler(isSettingsOpen, () => setIsSettingsOpen(false), 30);
  useBackHandler(isAudioDrawerOpen, () => setIsAudioDrawerOpen(false), 25);
  useBackHandler(
    view === "reader",
    () => {
      setAutoScrollSpeed(0);
      setIsSettingsOpen(false);
      setIsAudioDrawerOpen(false);
      setView("index");
    },
    10
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);

  const formatAudioTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return "۰۰:۰۰";
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${PERSIAN_DIGITS(String(mins).padStart(2, "0"))}:${PERSIAN_DIGITS(String(secs).padStart(2, "0"))}`;
  };

  const toggleDuaAudio = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
        setIsPlayingAudio(true);
      } catch {
        setIsPlayingAudio(false);
      }
    } else {
      el.pause();
      setIsPlayingAudio(false);
    }
  };

  const skipDuaAudio = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    const maxDur = Number.isFinite(el.duration) ? el.duration : 0;
    const nextTime = Math.min(maxDur, Math.max(0, el.currentTime + delta));
    el.currentTime = nextTime;
    setAudioCurrentTime(nextTime);
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("noora_dua_prefs");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.showTranslation === "boolean") setShowTranslation(parsed.showTranslation);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("noora_dua_prefs", JSON.stringify({ showTranslation }));
    } catch {}
  }, [showTranslation]);
  const [sectionCounts, setSectionCounts] = useState<Record<number, number>>({});

  useEffect(() => {
    if (view !== "reader" || autoScrollSpeed === 0) return;

    const intervalMs = autoScrollSpeed === 1 ? 45 : 25;
    const timer = setInterval(() => {
      window.scrollBy({ top: 1, behavior: "auto" });
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 10;
      if (atBottom) {
        setAutoScrollSpeed(0);
    setIsPlayingAudio(false);
    setAudioCurrentTime(0);
    setAudioDuration(0);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [view, autoScrollSpeed]);

  const filteredDuas = useMemo(() => {
    return DUAS_LIST.filter((d) => {
      const matchesCat = selectedCategory === "all" || d.category === selectedCategory;
      const q = searchQuery.trim();
      const matchesSearch =
        !q ||
        d.title.includes(q) ||
        d.subtitle.includes(q) ||
        d.badge.includes(q);
      return matchesCat && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const openDuaReader = async (duaMeta: DuaItem) => {
    setActiveDua(duaMeta);
    setSectionCounts({});
    setAutoScrollSpeed(0);
    setIsPlayingAudio(false);
    setAudioCurrentTime(0);
    setAudioDuration(0);
    setLoadError("");
    setLoadingDua(true);
    setView("reader");
    window.scrollTo({ top: 0, behavior: "smooth" });

    try {
      const res = await fetch(`/api/duas?id=${encodeURIComponent(duaMeta.id)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.dua) {
        throw new Error(data.message || "خطا در بارگذاری متن دعا.");
      }
      setActiveDua({
        ...duaMeta,
        ...data.dua,
        audioUrl: data.dua.audioUrl || duaMeta.audioUrl,
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "خطا در دریافت متن دعا");
    } finally {
      setLoadingDua(false);
    }
  };

  const handleSectionCount = (idx: number, target: number) => {
    setSectionCounts((prev) => {
      const current = prev[idx] || 0;
      const next = current + 1;
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(next === target ? [80, 50, 120] : 20);
      }
      return { ...prev, [idx]: next };
    });
  };

  if (view === "index") {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="min-h-screen bg-[#06131E] text-slate-100 antialiased pb-12"
      >
        <header className="border-b border-emerald-500/20 bg-[#06131E]/95 px-4 py-3 lg:py-4">
          <div className="mx-auto max-w-2xl lg:max-w-5xl space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Link
                className="lg:hidden inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-black text-slate-200 hover:text-white"
                href="/"
              >
                <span>{"\u2192"}</span>
                <span>{"\u062E\u0627\u0646\u0647"}</span>
              </Link>

              <h1 className="text-sm sm:text-base lg:text-xl font-black text-emerald-500">
                {"\uD83E\uDD32 \u0645\u0641\u0627\u062A\u06CC\u062D \u0648 \u0627\u062F\u0639\u06CC\u0647"}
              </h1>

              <span className="lg:hidden w-12" aria-hidden="true" />
            </div>

            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={"\u062C\u0633\u062A\u062C\u0648\u06CC \u062F\u0639\u0627 \u06CC\u0627 \u0632\u06CC\u0627\u0631\u062A..."}
                className="w-full rounded-xl border border-emerald-500/25 bg-[#0B1D2E] px-3.5 py-2 text-xs font-bold text-white placeholder:text-amber-500/45 outline-none focus:border-emerald-500"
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
          </div>
        </header>

        <main className="mx-auto max-w-2xl lg:max-w-5xl px-4 pt-4 sm:px-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {filteredDuas.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-white/10 bg-[#06131E] p-6 text-center text-xs font-bold text-slate-200">
              {"\u062F\u0639\u0627 \u06CC\u0627 \u0632\u06CC\u0627\u0631\u062A\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0639\u0646\u0648\u0627\u0646 \u06CC\u0627\u0641\u062A \u0646\u0634\u062F."}
            </div>
          ) : (
            filteredDuas.map((dua) => (
              <button
                key={dua.id}
                type="button"
                onClick={() => void openDuaReader(dua)}
                className="group flex flex-col justify-between gap-2 rounded-2xl border border-emerald-500/20 bg-gradient-to-b from-[#0B1D2E] to-[#06131E] p-3 text-right shadow-sm transition hover:border-emerald-500/55 hover:bg-[#0B1D2E] active:scale-[0.97]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs">
                    {"\uD83E\uDD32"}
                  </span>
                  <span className="text-[11px] font-black text-emerald-500/75 group-hover:text-emerald-500 group-hover:-translate-x-0.5 transition">
                    {"\u2190"}
                  </span>
                </div>

                <h2 className="text-xs sm:text-[13px] font-black leading-5 text-white group-hover:text-emerald-500 transition">
                  {dua.title.replace(/\s*\(.*?\)\s*/g, "")}
                </h2>
              </button>
            ))
          )}
        </main>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      lang="fa"
      style={{ backgroundColor: readerPrefs.pageBgColor }}
      className="min-h-screen text-slate-100 antialiased pb-16 transition-colors duration-300"
    >
      {/* نوار شناور یکپارچه بالای صفحه دعا: بازگشت | تنظیمات | پلیر صوت کشویی */}
      <div className="fixed top-3 inset-x-0 z-40 px-3 pointer-events-none">
        {activeDua.audioUrl && (
          <audio
            ref={audioRef}
            key={activeDua.id}
            src={activeDua.audioUrl}
            preload="metadata"
            onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
            onTimeUpdate={(e) => setAudioCurrentTime(e.currentTarget.currentTime || 0)}
            onEnded={() => {
              setIsPlayingAudio(false);
              setAudioCurrentTime(0);
            }}
            onPause={() => setIsPlayingAudio(false)}
            onPlay={() => setIsPlayingAudio(true)}
            className="hidden"
          />
        )}

        <div ref={floatingBarRef} className="mx-auto max-w-sm flex flex-col items-center">
          <div className="pointer-events-auto inline-flex items-center rounded-full border border-emerald-500/35 bg-[#06131E]/92 p-1 shadow-[0_8px_28px_rgba(0,0,0,0.88)] backdrop-blur-xl">
            {/* بخش ۱: دکمه بازگشت فقط با آیکون */}
            <button
              type="button"
              aria-label="\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u0641\u0647\u0631\u0633\u062A \u0627\u062F\u0639\u06CC\u0647"
              onClick={() => {
                setAutoScrollSpeed(0);
                setIsSettingsOpen(false);
                setIsAudioDrawerOpen(false);
                setView("index");
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-200 transition hover:bg-white/10 hover:text-emerald-500 active:scale-90"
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

            {/* بخش ۲: دکمه تنظیمات با انیمیشن چرخش چرخ‌دنده */}
            <button
              type="button"
              onClick={() => {
                setIsAudioDrawerOpen(false);
                setIsSettingsOpen((prev) => !prev);
              }}
              aria-expanded={isSettingsOpen}
              className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black transition-all duration-300 active:scale-95 ${
                isSettingsOpen
                  ? "bg-emerald-500/20 text-emerald-500"
                  : "text-slate-100 hover:bg-white/10 hover:text-emerald-500"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-3.5 w-3.5 text-emerald-500 transition-transform duration-500 ease-out ${
                  isSettingsOpen ? "rotate-180 scale-110" : "group-hover:rotate-45"
                }`}
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>{"\u062A\u0646\u0638\u06CC\u0645\u0627\u062A"}</span>
            </button>

            {/* بخش ۳: دکمه کشویی صوت دعا */}
            {activeDua.audioUrl && (
              <>
                <span className="mx-1 h-4 w-px bg-white/15" />

                <button
                  type="button"
                  onClick={() => {
                    setIsSettingsOpen(false);
                    setIsAudioDrawerOpen((prev) => !prev);
                  }}
                  aria-expanded={isAudioDrawerOpen}
                  className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black transition-all duration-300 active:scale-95 ${
                    isAudioDrawerOpen || isPlayingAudio
                      ? "bg-amber-500/20 text-amber-500"
                      : "text-amber-500/90 hover:bg-white/10"
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    {isPlayingAudio && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex h-2 w-2 rounded-full ${
                        isPlayingAudio ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                  </span>
                  <span>{isPlayingAudio ? "\u062F\u0631 \u062D\u0627\u0644 \u067E\u062E\u0634" : "\u0635\u0648\u062A \u062F\u0639\u0627"}</span>
                  <span
                    className={`text-[9px] text-amber-500/80 transition-transform duration-300 ${
                      isAudioDrawerOpen ? "rotate-180" : ""
                    }`}
                  >
                    {"\u25BC"}
                  </span>
                </button>
              </>
            )}
          </div>

          {/* کشوی بازشونده نرم تنظیمات */}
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
                title="تنظیمات نمایش دعا"
                accentTheme="emerald"
                prefs={readerPrefs}
                showTranslation={showTranslation}
                onToggleTranslation={() => setShowTranslation((prev) => !prev)}
                onUpdatePrefs={updateReaderPrefs}
                onApplyPalette={applyReaderPalette}
                onReset={resetReaderPrefs}
                onClose={() => setIsSettingsOpen(false)}
                extraContent={
                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                    <span className="text-xs font-black text-amber-500/90">
                      {"حرکت خودکار"}
                    </span>
                    <div className="flex items-center gap-1">
                      {[
                        { speed: 0 as const, label: "توقف" },
                        { speed: 1 as const, label: "ملایم" },
                        { speed: 2 as const, label: "متوسط" },
                      ].map((opt) => (
                        <button
                          key={opt.speed}
                          type="button"
                          onClick={() => setAutoScrollSpeed(opt.speed)}
                          className={`rounded-lg px-2 py-1 text-[10px] font-black transition ${
                            autoScrollSpeed === opt.speed
                              ? "bg-amber-500 text-white"
                              : "bg-white/5 text-slate-200 hover:bg-white/10"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                }
              />
            </div>
          </div>

          {/* کشوی بازشونده نرم پلیر صوتی زیر کپسول بالا */}
          {activeDua.audioUrl && (
            <div
              aria-hidden={!isAudioDrawerOpen}
              className={`w-full grid transition-all duration-300 ease-out origin-top ${
                isAudioDrawerOpen
                  ? "mt-2 grid-rows-[1fr] opacity-100 translate-y-0 scale-100 pointer-events-auto"
                  : "mt-0 grid-rows-[0fr] opacity-0 -translate-y-2 scale-95 pointer-events-none"
              }`}
            >
              <div className="overflow-hidden">
                <div className="w-full rounded-2xl border border-amber-500/40 bg-[#06131E]/95 p-3.5 shadow-[0_14px_35px_rgba(0,0,0,0.9)] backdrop-blur-xl space-y-2.5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-black text-amber-500">
                      {"\uD83C\uDF99\uFE0F \u0646\u0648\u0627\u06CC"} {activeDua.id === "kisa" || activeDua.id === "faraj" ? "\u0639\u0644\u06CC \u0641\u0627\u0646\u06CC" : "\u0627\u0633\u062A\u0627\u062F \u0633\u0645\u0627\u0648\u0627\u062A\u06CC"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAudioDrawerOpen(false)}
                      className="rounded-lg bg-white/5 px-2 py-0.5 text-[11px] font-black text-slate-200 transition hover:bg-white/15 hover:text-white active:scale-90"
                    >
                      {"\u2715"}
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleDuaAudio()}
                      aria-label={isPlayingAudio ? "\u062A\u0648\u0642\u0641 \u0635\u0648\u062A" : "\u067E\u062E\u0634 \u0635\u0648\u062A"}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300 active:scale-90 ${
                        isPlayingAudio
                          ? "border-emerald-500 bg-gradient-to-tr from-emerald-500 to-emerald-500 text-white shadow-[0_0_16px_rgba(16,185,129,0.45)]"
                          : "border-amber-500/50 bg-gradient-to-tr from-amber-500 to-amber-500 text-white shadow-md hover:brightness-110"
                      }`}
                    >
                      {isPlayingAudio ? (
                        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                          <rect x="6" y="5" width="4" height="14" rx="1.5" />
                          <rect x="14" y="5" width="4" height="14" rx="1.5" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 translate-x-[-1px]">
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                      )}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div dir="ltr" className="flex items-center justify-between text-[10px] font-bold text-slate-200/85 tabular-nums">
                        <span>{formatAudioTime(audioCurrentTime)}</span>
                        <span>{formatAudioTime(audioDuration)}</span>
                      </div>

                      <div dir="ltr" className="relative flex items-center">
                        <input
                          type="range"
                          min={0}
                          max={audioDuration > 0 ? audioDuration : 100}
                          step={0.5}
                          value={audioCurrentTime}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setAudioCurrentTime(val);
                            if (audioRef.current) {
                              audioRef.current.currentTime = val;
                            }
                          }}
                          aria-label="\u0645\u0648\u0642\u0639\u06CC\u062A \u067E\u062E\u0634 \u0635\u0648\u062A"
                          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-amber-500"
                        />
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => skipDuaAudio(15)}
                        title="+\u06F1\u06F5 \u062B\u0627\u0646\u06CC\u0647"
                        className="rounded-xl border border-white/15 bg-white/5 px-2 py-1.5 text-[10px] font-black text-slate-200 transition hover:border-amber-500/50 hover:text-white active:scale-90"
                      >
                        {"+\u06F1\u06F5"}
                      </button>
                      <button
                        type="button"
                        onClick={() => skipDuaAudio(-15)}
                        title="-\u06F1\u06F5 \u062B\u0627\u0646\u06CC\u0647"
                        className="rounded-xl border border-white/15 bg-white/5 px-2 py-1.5 text-[10px] font-black text-slate-200 transition hover:border-amber-500/50 hover:text-white active:scale-90"
                      >
                        {"-\u06F1\u06F5"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* فاصله‌انداز بالای محتوا */}
      <div className="h-14" />

      <main className="mx-auto max-w-2xl lg:max-w-5xl px-3.5 pt-2 sm:px-6 space-y-4">
        {/* کارت عنوان و پخش صوتی دعا */}
        <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-b from-[#0B1D2E] to-[#06131E] p-4 sm:p-5 shadow-lg space-y-3">
          <div className="text-center">
            <h1 className="text-base sm:text-xl font-black text-amber-500 leading-snug">
              {activeDua.title}
            </h1>
            {activeDua.recommendedTime && (
              <p className="mt-1 text-[11px] sm:text-xs text-slate-200/75">
                {activeDua.recommendedTime}
              </p>
            )}
          </div>

          
        </div>

        {/* متن یکپارچه دعا */}
        {loadingDua ? (
          <div className="py-16 text-center rounded-3xl border border-white/10 bg-[#06131E]/60">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-dashed border-emerald-500 border-t-amber-500" />
            <p className="mt-3 text-xs font-bold text-slate-200">
              {"\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u062A\u0646 \u06A9\u0627\u0645\u0644 \u062F\u0639\u0627..."}
            </p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-red-500/40 bg-[#0B1D2E]/60 p-4 text-center text-xs text-red-200">
            {loadError}
          </div>
        ) : activeDua.sections.length === 0 ? (
          <div className="rounded-2xl border border-amber-500/30 bg-[#06131E] p-6 text-center text-xs text-amber-500">
            {"\u0645\u062A\u0646 \u0627\u06CC\u0646 \u062F\u0639\u0627 \u062F\u0631 \u0645\u0633\u06CC\u0631"} <code dir="ltr">data/duas/{activeDua.id}.json</code> {"\u0622\u0645\u0627\u062F\u0647 \u062F\u0631\u06CC\u0627\u0641\u062A \u0627\u0633\u062A."}
          </div>
        ) : (
          <div
            data-reader-surface="true"
            onTouchStart={handleReaderTouchStart}
            onTouchMove={handleReaderTouchMove}
            onTouchEnd={handleReaderTouchEnd}
            style={{
              backgroundColor: readerPrefs.bgColor,
              borderColor: readerPrefs.isLight ? "rgba(120, 80, 20, 0.2)" : "rgba(52, 211, 153, 0.22)",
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
            {activeDua.sections.map((sec, idx) => {
              const currentCount = sectionCounts[idx] || 0;
              const target = sec.repeatTarget || 0;
              const isDone = target > 0 && currentCount >= target;

              return (
                <article key={idx} className="py-4 space-y-2.5">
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
                    {sec.arabic}
                  </p>

                  {showTranslation && sec.persian && (
                    <p
                      className="noora-reader-text text-right"
                      style={{
                        fontSize: `var(--reader-translation-size, ${readerPrefs.translationSize}px)`,
                        lineHeight: 1.85,
                        color: readerPrefs.translationColor,
                      }}
                    >
                      {sec.persian}
                    </p>
                  )}

                  {target > 0 && (
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-black/45 p-2.5">
                      <div className="text-[11px] font-bold text-amber-500">
                        {sec.repeatLabel}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSectionCount(idx, target)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition active:scale-95 ${
                            isDone
                              ? "bg-emerald-500 text-white"
                              : "bg-gradient-to-r from-amber-500 to-amber-500 text-white shadow"
                          }`}
                        >
                          {isDone ? "\u2713 \u062A\u06A9\u0645\u06CC\u0644 \u0634\u062F" : "\u0634\u0645\u0627\u0631\u0634 +\u06F1"} ({PERSIAN_DIGITS(currentCount)} /{" "}
                          {PERSIAN_DIGITS(target)})
                        </button>

                        {currentCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSectionCounts((prev) => ({ ...prev, [idx]: 0 }))
                            }
                            className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-slate-200"
                          >
                            {"\u21BB"}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}