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

  // تنظیمات مطالعه
  const [showTranslation, setShowTranslation] = useState<boolean>(true);
  const [fontScale, setFontScale] = useState<"normal" | "large">("normal");
  const [autoScrollSpeed, setAutoScrollSpeed] = useState<0 | 1 | 2>(0); // 0: خاموش، 1: ملایم، 2: متوسط
  const [sectionCounts, setSectionCounts] = useState<Record<number, number>>({});

  // اجرای اسکرول خودکار (مناسب مراسم‌ها و قرائت دسته‌جمعی)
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

  const openDuaReader = (dua: DuaItem) => {
    setActiveDua(dua);
    setSectionCounts({});
    setAutoScrollSpeed(0);
    setView("reader");
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  // نمای اول: فهرست دسته‌بندی‌شده ادعیه + باکس جستجو
  if (view === "index") {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-10"
      >
        <header className="border-b border-emerald-400/25 bg-[#0e0521] px-4 py-3.5">
          <div className="mx-auto max-w-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Link className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-black text-purple-200 hover:text-white" href="/">
                <span>→</span>
                <span>بازگشت به خانه</span>
              </Link>

              <h1 className="text-sm sm:text-base font-black text-emerald-300">
                🤲 مفاتیح و ادعیه برگزیده
              </h1>

              <span className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-black text-emerald-200">
                {PERSIAN_DIGITS(DUAS_LIST.length)} دعا
              </span>
            </div>

            {/* باکس جستجوی دعا */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="🔍 جستجوی دعا یا زیارت (مثلاً: عاشورا، عهد، توسل، کمیل)..."
                className="w-full rounded-2xl border border-emerald-400/35 bg-[#1a0d36] px-4 py-2.5 text-xs sm:text-sm font-bold text-white placeholder:text-purple-300/50 outline-none focus:border-emerald-400"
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

            {/* فیلتر دسته‌بندی */}
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {DUA_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-xl border px-3 py-1.5 text-[11px] font-black transition ${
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
        </header>

        {/* فهرست دعاها */}
        <main className="mx-auto max-w-2xl px-4 pt-4 sm:px-6 space-y-2.5">
          {filteredDuas.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#140a2a] p-8 text-center text-xs font-bold text-purple-200">
              دعا یا زیارتی با این عنوان یافت نشد.
            </div>
          ) : (
            filteredDuas.map((dua) => (
              <button
                key={dua.id}
                type="button"
                onClick={() => openDuaReader(dua)}
                className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-gradient-to-l from-[#180c33] to-[#110724] p-4 text-right shadow-md transition hover:border-emerald-400/55 hover:scale-[1.01] active:scale-[0.98]"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-300">
                      {dua.badge}
                    </span>
                    <h2 className="truncate text-sm font-black text-white group-hover:text-emerald-300 transition">
                      {dua.title}
                    </h2>
                  </div>
                  <p className="truncate text-[11px] text-purple-200/70">
                    {dua.recommendedTime}
                  </p>
                </div>

                <span className="shrink-0 text-xs font-black text-emerald-300">
                  قرائت ←
                </span>
              </button>
            ))
          )}
        </main>
      </div>
    );
  }

  // نمای دوم: صفحه مطالعه دعا با اسکرول خودکار و شمارشگر داخلی
  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-14"
    >
      {/* نوار کنترل بالای صفحه مطالعه (غیرثابت، حرکت همراه اسکرول) */}
      <header className="border-b border-emerald-400/25 bg-[#0e0521] px-4 py-3">
        <div className="mx-auto max-w-2xl space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setAutoScrollSpeed(0);
                setView("index");
              }}
              className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-black text-emerald-200 hover:bg-emerald-500/25"
            >
              ☰ فهرست ادعیه
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowTranslation((prev) => !prev)}
                className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition ${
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

          {/* نوار اسکرول خودکار برای مراسم‌ها و مطالعه بدون دخالت دست */}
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
                  className={`rounded-lg px-2.5 py-1 font-black transition ${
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
      </header>

      {/* متن دعا */}
      <main className="mx-auto max-w-2xl px-4 pt-4 sm:px-6 space-y-4">
        <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-b from-[#180c33] to-[#110724] p-4 text-center shadow-lg space-y-3">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-amber-300">
              {activeDua.title}
            </h1>
            <p className="mt-1 text-[11px] text-purple-200/75">
              {activeDua.recommendedTime}
            </p>
          </div>

          {activeDua.audioUrl && (
            <div className="rounded-2xl border border-sky-400/30 bg-black/45 p-2.5">
              <div className="mb-1.5 text-[11px] font-bold text-sky-200">
                🎧 پخش صوتی دعا (استریم آنلاین)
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
        </div>

        <div className="space-y-4">
          {activeDua.sections.map((sec, idx) => {
            const currentCount = sectionCounts[idx] || 0;
            const target = sec.repeatTarget || 0;
            const isDone = target > 0 && currentCount >= target;

            return (
              <article
                key={idx}
                className="rounded-3xl border border-white/10 bg-[#140a2a]/95 p-4 sm:p-5 shadow-xl space-y-3.5"
              >
                <p
                  lang="ar"
                  dir="rtl"
                  className={`text-right text-white leading-[2.6] ${
                    fontScale === "large" ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
                  }`}
                  style={{ fontFamily: ARABIC_FONT }}
                >
                  {sec.arabic}
                </p>

                {showTranslation && (
                  <p className="border-t border-white/10 pt-3 text-right text-xs sm:text-sm leading-7 text-purple-100/90">
                    {sec.persian}
                  </p>
                )}

                {/* شمارشگر لمسی داخلی برای بخش‌های تکراری (مثل ۱۰۰ لعن و ۱۰۰ سلام عاشورا) */}
                {target > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-black/50 p-3">
                    <div className="text-[11px] font-bold text-amber-200">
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
      </main>
    </div>
  );
}

