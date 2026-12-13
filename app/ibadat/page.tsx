"use client";

import { useBackHandler } from "@/lib/back-navigation";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const NORMALIZE_DIGITS = (raw: string) =>
  raw
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\d]/g, "");

type DhikrPreset = {
  id: string;
  shortLabel: string;
  text: string;
  defaultTarget: number;
};

// ساختار آماده برای اتصال آینده به جدول Supabase (مثلاً dhikr_history)
export type DhikrHistoryRecord = {
  id: string;
  presetId: string;
  title: string;
  arabicText: string;
  targetCount: number;
  completedAt: string;
};

const DHIKR_PRESETS: DhikrPreset[] = [
  {
    id: "akbar",
    shortLabel: "۳۴ الله اکبر",
    text: "اللَّهُ أَكْبَرُ",
    defaultTarget: 34,
  },
  {
    id: "hamd",
    shortLabel: "۳۳ الحمدلله",
    text: "الْحَمْدُ لِلَّهِ",
    defaultTarget: 33,
  },
  {
    id: "subhan",
    shortLabel: "۳۳ سبحان الله",
    text: "سُبْحَانَ اللَّهِ",
    defaultTarget: 33,
  },
  {
    id: "salawat",
    shortLabel: "۱۰۰ صلوات",
    text: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَ آلِ مُحَمَّدٍ",
    defaultTarget: 100,
  },
  {
    id: "yunusiyah",
    shortLabel: "۱۰۰ یونسیه",
    text: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    defaultTarget: 100,
  },
  {
    id: "custom",
    shortLabel: "ذکر دلخواه",
    text: "",
    defaultTarget: 100,
  },
];

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + idx * 0.13 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.13 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.13);
      osc.stop(ctx.currentTime + idx * 0.13 + 0.5);
    });
  } catch {
    // ignore audio errors
  }
}

export default function IbadatPage() {
  const [step, setStep] = useState<"setup" | "counting">("setup");

  useBackHandler(step === "counting", () => setStep("setup"), 10);
  const [selectedId, setSelectedId] = useState<string>("akbar");
  const [customDhikrText, setCustomDhikrText] = useState<string>("");
  const [targetInput, setTargetInput] = useState<string>("34");
  const [count, setCount] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [history, setHistory] = useState<DhikrHistoryRecord[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("noora_dhikr_history");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const saveCompletedDhikr = (record: DhikrHistoryRecord) => {
    // این تابع بعداً مستقیماً به Supabase (جدول سابقه اذکار کاربر) متصل می‌شود
    setHistory((prev) => {
      const next = [record, ...prev].slice(0, 30);
      try {
        window.localStorage.setItem("noora_dhikr_history", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const selectedPreset = useMemo(
    () => DHIKR_PRESETS.find((d) => d.id === selectedId) || DHIKR_PRESETS[0],
    [selectedId]
  );

  const safeTarget = useMemo(() => {
    const parsed = Number(NORMALIZE_DIGITS(targetInput));
    return parsed >= 1 ? Math.min(1000000, parsed) : 1;
  }, [targetInput]);

  const activeTitle =
    selectedId === "custom"
      ? customDhikrText.trim() || "ذکر دلخواه"
      : selectedPreset.shortLabel.replace(/^[\d۰-۹]+\s+/, "");

  const activeDhikrText =
    selectedId === "custom" ? customDhikrText.trim() || "ذکر دلخواه شما" : selectedPreset.text;

  const isCompleted = count >= safeTarget;
  const progressPercent = Math.min(100, Math.round((count / safeTarget) * 100));

  const handleSelectPreset = (preset: DhikrPreset) => {
    setSelectedId(preset.id);
    setTargetInput(String(preset.defaultTarget));
  };

  const handleStartSession = (e: React.FormEvent) => {
    e.preventDefault();
    setCount(0);
    setStep("counting");
  };

  const handleTapZone = () => {
    if (count >= safeTarget) return;

    const nextVal = count + 1;
    setCount(nextVal);

    if (nextVal === safeTarget) {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([130, 60, 130, 60, 240]);
      }
      if (soundEnabled) {
        playCompletionChime();
      }
      saveCompletedDhikr({
        id: `${Date.now()}`,
        presetId: selectedId,
        title: activeTitle,
        arabicText: activeDhikrText,
        targetCount: safeTarget,
        completedAt: new Date().toISOString(),
      });
    } else if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(18);
    }
  };

  // مرحله ۲: صفحه تمام‌صفحه و متمرکز شمارش (بدون نمایش سایر اذکار)
  if (step === "counting") {
    return (
      <div
        dir="rtl"
        lang="fa"
        className="min-h-[100dvh] flex flex-col bg-[#090215] text-slate-100 antialiased select-none pb-20"
      >
        {/* نوار شناور مینیمال بالای صفحه ذکر */}
        <div className="mx-auto w-full max-w-lg px-3.5 pt-3 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setStep("setup")}
            aria-label="تغییر ذکر یا تعداد"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#140a2a] px-3 py-1.5 text-[11px] font-black text-purple-200 transition hover:border-amber-400/50 hover:text-amber-200 active:scale-95"
          >
            <span>→</span>
            <span>تغییر ذکر</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label="تغییر وضعیت زنگ"
              className={`rounded-full border px-2.5 py-1.5 text-[11px] font-black transition active:scale-95 ${
                soundEnabled
                  ? "border-emerald-400/40 bg-emerald-950/60 text-emerald-200"
                  : "border-white/15 bg-white/5 text-purple-300"
              }`}
            >
              {soundEnabled ? "🔔" : "🔕"}
            </button>

            <button
              type="button"
              onClick={() => setCount(0)}
              className="rounded-full border border-white/15 bg-[#140a2a] px-3 py-1.5 text-[11px] font-black text-rose-200 transition hover:border-rose-400/50 active:scale-95"
            >
              ↻ صفر کردن
            </button>
          </div>
        </div>

        {/* کل فضای صفحه برای لمس و تمرکز روی همان ذکر انتخاب‌شده */}
        <div className="mx-auto w-full max-w-lg flex-1 flex flex-col px-3.5 pt-3">
          <button
            type="button"
            onClick={handleTapZone}
            disabled={isCompleted}
            aria-label={isCompleted ? "ذکر تکمیل شد" : "ثبت یک ذکر"}
            className={`flex-1 w-full rounded-[32px] border-2 p-6 flex flex-col items-center justify-between transition-all duration-200 ${
              isCompleted
                ? "cursor-default border-emerald-400/75 bg-gradient-to-b from-emerald-950/80 via-[#102624] to-[#0a1817] shadow-[0_0_35px_rgba(16,185,129,0.28)]"
                : "cursor-pointer border-purple-400/35 bg-gradient-to-b from-[#1a0d38] via-[#130829] to-[#0d051d] shadow-[0_0_30px_rgba(168,85,247,0.22)] active:scale-[0.985] active:border-amber-400/70"
            }`}
          >
            {/* نوار پیشرفت بالا */}
            <div className="w-full space-y-2">
              <div className="flex items-center justify-between text-xs font-black">
                <span className={isCompleted ? "text-emerald-300" : "text-purple-200/85"}>
                  {PERSIAN_DIGITS(count)} از {PERSIAN_DIGITS(safeTarget)}
                </span>
                <span className={isCompleted ? "text-emerald-300" : "text-amber-300"}>
                  {PERSIAN_DIGITS(progressPercent)}٪
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50 border border-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isCompleted
                      ? "bg-gradient-to-l from-emerald-400 to-teal-400"
                      : "bg-gradient-to-l from-amber-400 via-pink-500 to-purple-500"
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* متن ذکر انتخابی + شمارنده بزرگ در مرکز صفحه */}
            <div className="my-auto py-4 text-center space-y-6 w-full">
              <p
                lang="ar"
                dir="rtl"
                className="break-words text-2xl sm:text-3xl font-bold leading-relaxed text-amber-200 px-2"
              >
                {activeDhikrText}
              </p>

              <div className="space-y-1.5">
                <div
                  className={`text-7xl sm:text-8xl font-black tabular-nums tracking-tight ${
                    isCompleted ? "text-emerald-300" : "text-white"
                  }`}
                >
                  {PERSIAN_DIGITS(count)}
                </div>
                <div
                  className={`text-xs sm:text-sm font-black ${
                    isCompleted ? "text-emerald-200" : "text-amber-300/90"
                  }`}
                >
                  {isCompleted
                    ? "✓ به تعداد هدف رسیدید (ثبت متوقف شد)"
                    : "برای ثبت ذکر، هر جای صفحه را لمس کنید"}
                </div>
              </div>
            </div>

            <div className="h-2" />
          </button>
        </div>
      </div>
    );
  }

  // مرحله ۱: انتخاب ذکر، تعیین تعداد هدف و مشاهده سابقه اذکار
  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-24"
    >
      <div className="mx-auto w-full max-w-lg px-3.5 pt-3.5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            aria-label="بازگشت به خانه"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-purple-200 transition hover:border-amber-400/50 hover:text-amber-200 active:scale-90"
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
          </Link>

          <h1 className="text-sm sm:text-base font-black text-amber-300">📿 ذکرشمار همراه</h1>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-black transition active:scale-95 ${
              soundEnabled
                ? "border-emerald-400/45 bg-emerald-950/60 text-emerald-200"
                : "border-white/15 bg-white/5 text-purple-300"
            }`}
          >
            {soundEnabled ? "🔔 زنگ روشن" : "🔕 بی‌صدا"}
          </button>
        </div>

        <form
          onSubmit={handleStartSession}
          className="rounded-3xl border border-purple-400/25 bg-[#140a2a]/95 p-4 shadow-xl space-y-4"
        >
          <div className="space-y-2">
            <label className="block text-xs font-black text-amber-300">
              ۱. ذکر مورد نظر را انتخاب کنید:
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {DHIKR_PRESETS.map((preset) => {
                const active = selectedId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`truncate rounded-xl border px-2 py-2.5 text-[11px] font-black transition active:scale-95 ${
                      active
                        ? "border-amber-400 bg-amber-500/20 text-amber-200 shadow-sm"
                        : "border-white/10 bg-[#1a0d36] text-purple-200/85 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>

            {selectedId === "custom" ? (
              <input
                type="text"
                required
                value={customDhikrText}
                onChange={(e) => setCustomDhikrText(e.target.value)}
                placeholder="متن ذکر دلخواه خود را بنویسید..."
                className="w-full rounded-xl border border-amber-400/40 bg-black/50 px-3 py-2.5 text-xs font-bold text-amber-100 placeholder:text-purple-300/45 outline-none focus:border-amber-400"
              />
            ) : (
              <div className="rounded-2xl border border-amber-400/20 bg-black/40 px-3 py-3 text-center">
                <p
                  lang="ar"
                  dir="rtl"
                  className="break-words text-base sm:text-lg font-bold leading-relaxed text-amber-200"
                >
                  {selectedPreset.text}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="target-input" className="text-xs font-black text-amber-300">
                ۲. تعداد ذکر را مشخص کنید:
              </label>
              {targetInput && (
                <button
                  type="button"
                  onClick={() => {
                    setTargetInput("");
                    document.getElementById("target-input")?.focus();
                  }}
                  className="text-[11px] font-bold text-purple-300/80 hover:text-amber-200"
                >
                  پاک کردن عدد
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <input
                id="target-input"
                type="tel"
                inputMode="numeric"
                pattern="[0-9۰-۹]*"
                dir="ltr"
                autoComplete="off"
                value={targetInput}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => setTargetInput(NORMALIZE_DIGITS(e.target.value))}
                placeholder="100"
                className="w-full rounded-2xl border border-amber-400/45 bg-black/55 px-4 py-3 text-center text-xl font-black tracking-wider text-amber-200 placeholder:text-purple-300/35 outline-none transition focus:border-amber-300 focus:ring-2 focus:ring-amber-400/20"
              />
            </div>

            {/* دکمه‌های میان‌بر سریع برای انتخاب راحت‌تر */}
            <div className="grid grid-cols-5 gap-1.5 pt-0.5">
              {[33, 34, 70, 100, 1000].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setTargetInput(String(num))}
                  className={`rounded-xl border py-1.5 text-[11px] font-black transition active:scale-95 ${
                    targetInput === String(num)
                      ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                      : "border-white/10 bg-black/35 text-purple-200/80 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {PERSIAN_DIGITS(num)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!targetInput}
            className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none"
          >
            {targetInput
              ? `شروع ذکر (${PERSIAN_DIGITS(safeTarget)} مرتبه) ←`
              : "تعداد ذکر را وارد کنید"}
          </button>
        </form>

        {/* نمایش سابقه اذکار تکمیل‌شده (آماده اتصال به Supabase) */}
        {history.length > 0 && (
          <div className="rounded-3xl border border-white/10 bg-[#120826]/90 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-emerald-300">
                📜 سابقه اذکار اخیر ({PERSIAN_DIGITS(history.length)})
              </span>
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  try {
                    window.localStorage.removeItem("noora_dhikr_history");
                  } catch {
                    // ignore
                  }
                }}
                className="text-[10px] font-bold text-purple-300/70 hover:text-rose-300"
              >
                پاک کردن
              </button>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-[11px]"
                >
                  <span className="truncate font-bold text-purple-100">{item.title}</span>
                  <span className="shrink-0 rounded-lg bg-emerald-500/15 px-2 py-0.5 font-black text-emerald-300">
                    {PERSIAN_DIGITS(item.targetCount)} مرتبه
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}