"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  const [fontScale, setFontScale] = useState<"normal" | "large">("normal");
  const [autoScrollSpeed, setAutoScrollSpeed] = useState<0 | 1 | 2>(0);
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
        className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-12"
      >
        <header className="border-b border-emerald-400/25 bg-[#0e0521] px-4 py-4 lg:py-6">
          <div className="mx-auto max-w-2xl lg:max-w-6xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Link
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-black text-purple-200 hover:text-white"
                href="/"
              >
                <span>→</span>
                <span>بازگشت به خانه</span>
              </Link>

              <h1 className="text-base sm:text-lg lg:text-2xl font-black text-emerald-300">
                🤲 مفاتیح و ادعیه برگزیده
              </h1>

              <span className="rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-[11px] lg:text-xs font-black text-amber-200">
                🎙️ نوای استاد سماواتی
              </span>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="🔍 جستجو در بین ۷ دعا (عاشورا، توسل، کمیل، حدیث کساء، کوفه، فرج)..."
                  className="w-full rounded-2xl border border-emerald-400/35 bg-[#1a0d36] px-4 py-2.5 lg:py-3 text-xs sm:text-sm font-bold text-white placeholder:text-purple-300/50 outline-none focus:border-emerald-400"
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

              <div className="flex gap-1.5 overflow-x-auto pb-0.5 shrink-0">
                {DUA_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-black transition ${
                      selectedCategory === cat.id
                        ? "border-emerald-400 bg-emerald-500/25 text-emerald-200"
                        : "border-white/10 bg-black/40 text-purple-200/75 hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-2xl lg:max-w-6xl px-4 pt-5 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 lg:gap-4">
          {filteredDuas.length === 0 ? (
            <div className="col-span-full rounded-3xl border border-white/10 bg-[#140a2a] p-8 text-center text-xs font-bold text-purple-200">
              دعا یا زیارتی با این عنوان یافت نشد.
            </div>
          ) : (
            filteredDuas.map((dua) => (
              <button
                key={dua.id}
                type="button"
                onClick={() => void openDuaReader(dua)}
                className="group flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-gradient-to-bl from-[#1a0d38] to-[#110724] p-4 lg:p-5 text-right shadow-md transition hover:border-emerald-400/55 hover:scale-[1.015] active:scale-[0.98]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                      {dua.badge}
                    </span>
                    <span className="text-[11px] font-black text-emerald-300 group-hover:-translate-x-1 transition">
                      قرائت و صوت ←
                    </span>
                  </div>
                  <h2 className="text-sm lg:text-base font-black text-white group-hover:text-emerald-300 transition">
                    {dua.title}
                  </h2>
                  <p className="line-clamp-1 text-[11px] lg:text-xs text-purple-200/70">
                    {dua.recommendedTime}
                  </p>
                </div>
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
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-16"
    >
      <header className="lg:hidden border-b border-emerald-400/25 bg-[#0e0521] px-4 py-3">
        <div className="mx-auto max-w-2xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setAutoScrollSpeed(0);
                setView("index");
              }}
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-black text-emerald-200"
            >
              ☰ فهرست ادعیه
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowTranslation((prev) => !prev)}
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold ${
                  showTranslation
                    ? "border-emerald-400/60 bg-emerald-950/70 text-emerald-200"
                    : "border-white/15 bg-white/5 text-purple-200"
                }`}
              >
                {showTranslation ? "ترجمه ✓" : "ترجمه"}
              </button>

              <button
                type="button"
                onClick={() =>
                  setFontScale((prev) => (prev === "normal" ? "large" : "normal"))
                }
                className="rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-200"
              >
                {fontScale === "normal" ? "خط درشت +" : "خط معمولی -"}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/45 px-3 py-2 text-[11px]">
            <span className="font-bold text-purple-200/85">📜 حرکت خودکار متن:</span>
            <div className="flex items-center gap-1.5">
              {[
                { speed: 0 as const, label: "توقف" },
                { speed: 1 as const, label: "ملایم" },
                { speed: 2 as const, label: "متوسط" },
              ].map((opt) => (
                <button
                  key={opt.speed}
                  type="button"
                  onClick={() => setAutoScrollSpeed(opt.speed)}
                  className={`rounded-lg px-2.5 py-1 font-black ${
                    autoScrollSpeed === opt.speed
                      ? "bg-amber-500 text-white"
                      : "bg-white/5 text-purple-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl lg:max-w-6xl px-4 pt-4 sm:px-6 lg:pt-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-b from-[#180c33] to-[#110724] p-4 lg:p-5 shadow-lg space-y-4">
              <div className="hidden lg:flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setAutoScrollSpeed(0);
                    setView("index");
                  }}
                  className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-black text-emerald-200 hover:bg-emerald-500/25 transition"
                >
                  ☰ بازگشت به فهرست ادعیه
                </button>
                <span className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-black text-amber-300">
                  {activeDua.badge}
                </span>
              </div>

              <div className="text-center lg:text-right">
                <h1 className="text-lg lg:text-xl font-black text-amber-300 leading-snug">
                  {activeDua.title}
                </h1>
                <p className="mt-1 text-[11px] lg:text-xs text-purple-200/75">
                  {activeDua.recommendedTime}
                </p>
              </div>

              {activeDua.audioUrl && (
                <div className="rounded-2xl border border-sky-400/35 bg-black/50 p-3 space-y-2">
                  <div className="text-[11px] font-extrabold text-sky-200">
                    🎙️ پخش صوتی با نوای {activeDua.id === "kisa" || activeDua.id === "faraj" ? "علی فانی" : "استاد سماواتی"}
                  </div>
                  <audio
                    key={activeDua.id}
                    controls
                    preload="none"
                    src={activeDua.audioUrl}
                    className="h-9 w-full rounded-lg"
                  />
                </div>
              )}

              <div className="hidden lg:block space-y-3 border-t border-white/10 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTranslation((prev) => !prev)}
                    className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                      showTranslation
                        ? "border-emerald-400/60 bg-emerald-950/70 text-emerald-200"
                        : "border-white/15 bg-white/5 text-purple-200"
                    }`}
                  >
                    {showTranslation ? "نمایش ترجمه ✓" : "نمایش ترجمه"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFontScale((prev) => (prev === "normal" ? "large" : "normal"))
                    }
                    className="rounded-xl border border-amber-400/35 bg-amber-500/15 py-2 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25 transition"
                  >
                    {fontScale === "normal" ? "بزرگ‌نمایی خط +" : "اندازه معمولی -"}
                  </button>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/45 p-3 space-y-2">
                  <div className="text-[11px] font-bold text-purple-200/85">
                    📜 حرکت خودکار متن هنگام تلاوت:
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { speed: 0 as const, label: "توقف" },
                      { speed: 1 as const, label: "ملایم" },
                      { speed: 2 as const, label: "متوسط" },
                    ].map((opt) => (
                      <button
                        key={opt.speed}
                        type="button"
                        onClick={() => setAutoScrollSpeed(opt.speed)}
                        className={`rounded-lg py-1.5 text-xs font-black transition ${
                          autoScrollSpeed === opt.speed
                            ? "bg-amber-500 text-white"
                            : "bg-white/5 text-purple-200 hover:bg-white/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-8">
            {loadingDua ? (
              <div className="py-16 text-center rounded-3xl border border-white/10 bg-[#140a2a]/60">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-dashed border-emerald-400 border-t-amber-400" />
                <p className="mt-3 text-xs font-bold text-purple-200">
                  در حال بارگذاری متن کامل دعا...
                </p>
              </div>
            ) : loadError ? (
              <div className="rounded-2xl border border-red-500/40 bg-red-950/60 p-4 text-center text-xs text-red-200">
                {loadError}
              </div>
            ) : activeDua.sections.length === 0 ? (
              <div className="rounded-2xl border border-amber-400/30 bg-[#140a2a] p-6 text-center text-xs text-amber-200">
                فایل JSON متن این دعا در مسیر <code dir="ltr">data/duas/{activeDua.id}.json</code> آماده دریافت متن است.
              </div>
            ) : (
              <div className="space-y-4">
                {activeDua.sections.map((sec, idx) => {
                  const currentCount = sectionCounts[idx] || 0;
                  const target = sec.repeatTarget || 0;
                  const isDone = target > 0 && currentCount >= target;

                  return (
                    <article
                      key={idx}
                      className="rounded-3xl border border-white/10 bg-[#140a2a]/95 p-4 sm:p-5 lg:p-6 shadow-xl space-y-3.5"
                    >
                      <p
                        lang="ar"
                        dir="rtl"
                        className={`text-right text-white leading-[2.6] ${
                          fontScale === "large"
                            ? "text-2xl sm:text-3xl lg:text-[32px]"
                            : "text-xl sm:text-2xl lg:text-[26px]"
                        }`}
                        style={{ fontFamily: ARABIC_FONT }}
                      >
                        {sec.arabic}
                      </p>

                      {showTranslation && (
                        <p className="border-t border-white/10 pt-3 text-right text-xs sm:text-sm lg:text-base leading-7 lg:leading-8 text-purple-100/90">
                          {sec.persian}
                        </p>
                      )}

                      {target > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-black/50 p-3">
                          <div className="text-[11px] lg:text-xs font-bold text-amber-200">
                            {sec.repeatLabel}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSectionCount(idx, target)}
                              className={`rounded-xl px-4 py-2 text-xs font-black transition active:scale-95 ${
                                isDone
                                  ? "bg-emerald-600 text-white"
                                  : "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow"
                              }`}
                            >
                              {isDone ? "✓ تکمیل شد" : "شمارش +۱"} ({PERSIAN_DIGITS(currentCount)} /{" "}
                              {PERSIAN_DIGITS(target)})
                            </button>

                            {currentCount > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSectionCounts((prev) => ({ ...prev, [idx]: 0 }))
                                }
                                className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-[11px] font-bold text-purple-200"
                              >
                                ↻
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
          </div>
        </div>
      </main>
    </div>
  );
}