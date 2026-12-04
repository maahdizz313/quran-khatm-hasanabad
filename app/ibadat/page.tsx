"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const DHIKR_PRESETS = [
  {
    id: "salawat",
    title: "صلوات بر محمد و آل محمد (ص)",
    text: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَ آلِ مُحَمَّدٍ وَ عَجِّلْ فَرَجَهُمْ",
    defaultTarget: 100,
  },
  {
    id: "akbar",
    title: "تسبیحات حضرت زهرا (س) - الله اکبر",
    text: "اللَّهُ أَكْبَرُ",
    defaultTarget: 34,
  },
  {
    id: "hamd",
    title: "تسبیحات حضرت زهرا (س) - الحمدلله",
    text: "الْحَمْدُ لِلَّهِ",
    defaultTarget: 33,
  },
  {
    id: "subhan",
    title: "تسبیحات حضرت زهرا (س) - سبحان الله",
    text: "سُبْحَانَ اللَّهِ",
    defaultTarget: 33,
  },
  {
    id: "yunusiyah",
    title: "ذکر یونسیه (گشایش در کارها)",
    text: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    defaultTarget: 100,
  },
  {
    id: "mahdi",
    title: "یاد امام زمان (عج)",
    text: "يَا صَاحِبَ الزَّمَانِ أَدْرِكْنِي",
    defaultTarget: 100,
  },
  {
    id: "astaghfir",
    title: "استغفار روزانه",
    text: "أَسْتَغْفِرُ اللَّهَ رَبِّي وَ أَتُوبُ إِلَيْهِ",
    defaultTarget: 70,
  },
  {
    id: "custom",
    title: "✍️ نوشتن ذکر دلخواه من...",
    text: "",
    defaultTarget: 100,
  },
];

const QUICK_TARGETS = [33, 34, 70, 100, 1000];

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.5);
    });
  } catch {}
}

export default function IbadatPage() {
  const [selectedId, setSelectedId] = useState<string>("salawat");
  const [customDhikrText, setCustomDhikrText] = useState<string>("یا قاضی الحاجات");
  const [targetCount, setTargetCount] = useState<number>(100);
  const [count, setCount] = useState<number>(0);
  const [goalReachedBanner, setGoalReachedBanner] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const selectedPreset = useMemo(
    () => DHIKR_PRESETS.find((d) => d.id === selectedId) || DHIKR_PRESETS[0],
    [selectedId]
  );

  const activeDhikrText =
    selectedId === "custom" ? customDhikrText.trim() || "ذکر دلخواه شما" : selectedPreset.text;

  const safeTarget = Math.max(1, targetCount || 1);
  const progressPercent = Math.min(100, Math.round((count / safeTarget) * 100));

  const handleIncrement = () => {
    const nextVal = count + 1;
    setCount(nextVal);

    if (nextVal === safeTarget) {
      setGoalReachedBanner(true);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([120, 70, 120, 70, 220]);
      }
      if (soundEnabled) {
        playCompletionChime();
      }
    } else {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(22);
      }
    }
  };

  const handleReset = () => {
    setCount(0);
    setGoalReachedBanner(false);
  };

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-10"
    >
      <div className="mx-auto max-w-lg lg:max-w-5xl px-4 pt-4 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-black text-purple-200 transition hover:border-cyan-400/50 hover:text-white"
          >
            <span>→</span>
            <span>بازگشت به خانه</span>
          </Link>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition ${
              soundEnabled
                ? "border-emerald-400/45 bg-emerald-950/60 text-emerald-200"
                : "border-white/15 bg-white/5 text-purple-300"
            }`}
          >
            {soundEnabled ? "🔔 زنگ اتمام روشن" : "🔕 بی‌صدا"}
          </button>
        </div>

        <header className="text-center space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-white">📿 ذکرشمار همراه</h1>
          <p className="text-xs text-purple-300/80">
            ذکر و تعداد دلخواه را تنظیم کنید؛ هنگام اتمام به شما اطلاع داده می‌شود
          </p>
        </header>

        <section className="rounded-[28px] border border-purple-400/30 bg-[#140a2a]/95 p-5 shadow-2xl space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-amber-300">
              ۱. انتخاب ذکر (یا نوشتن ذکر دلخواه):
            </label>
            <select
              value={selectedId}
              onChange={(e) => {
                const newId = e.target.value;
                setSelectedId(newId);
                const found = DHIKR_PRESETS.find((d) => d.id === newId);
                if (found) setTargetCount(found.defaultTarget);
                setCount(0);
                setGoalReachedBanner(false);
              }}
              className="w-full rounded-2xl border border-white/15 bg-[#1a0d36] px-3.5 py-2.5 text-xs sm:text-sm font-black text-white outline-none focus:border-amber-400"
            >
              {DHIKR_PRESETS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>

            {selectedId === "custom" && (
              <input
                type="text"
                value={customDhikrText}
                onChange={(e) => setCustomDhikrText(e.target.value)}
                placeholder="متن ذکر خاص خود را اینجا بنویسید..."
                className="w-full rounded-2xl border border-amber-400/40 bg-black/50 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-amber-100 placeholder:text-purple-300/45 outline-none focus:border-amber-400"
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-amber-300">
              ۲. تعیین تعداد هدف:
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_TARGETS.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    setTargetCount(num);
                    setGoalReachedBanner(count >= num);
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                    targetCount === num
                      ? "border-amber-400 bg-amber-500/25 text-amber-200"
                      : "border-white/10 bg-black/40 text-purple-200 hover:border-white/25"
                  }`}
                >
                  {PERSIAN_DIGITS(num)}
                </button>
              ))}

              <input
                type="number"
                min={1}
                max={100000}
                value={targetCount}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setTargetCount(val);
                  setGoalReachedBanner(count >= val);
                }}
                aria-label="تعداد دلخواه ذکر"
                className="w-24 rounded-xl border border-pink-400/40 bg-black/50 px-2.5 py-1.5 text-center text-xs font-black text-white outline-none focus:border-pink-400"
              />
            </div>
          </div>

          {goalReachedBanner && (
            <div className="rounded-2xl border border-emerald-400/60 bg-gradient-to-r from-emerald-950/90 via-teal-950/90 to-emerald-950/90 p-3.5 text-center shadow-lg space-y-1 animate-pulse">
              <div className="text-sm font-black text-emerald-200">
                🎉 قبول باشد! به هدف {PERSIAN_DIGITS(safeTarget)} ذکر رسیدید
              </div>
              <p className="text-[11px] text-emerald-100/85">
                می‌توانید شمارش را ادامه دهید یا برای دور جدید صفر کنید.
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-amber-400/25 bg-black/45 px-4 py-4 text-center">
            <p
              lang="ar"
              dir="rtl"
              className="text-xl sm:text-2xl font-bold leading-loose text-amber-200"
            >
              {activeDhikrText}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold text-purple-200/85">
              <span>
                شمارش: {PERSIAN_DIGITS(count)} از {PERSIAN_DIGITS(safeTarget)}
              </span>
              <span>{PERSIAN_DIGITS(progressPercent)}٪</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50 border border-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  count >= safeTarget
                    ? "bg-gradient-to-l from-emerald-400 to-teal-500"
                    : "bg-gradient-to-l from-amber-400 via-pink-500 to-purple-500"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex justify-center py-1">
            <button
              type="button"
              onClick={handleIncrement}
              className={`group relative flex h-44 w-44 flex-col items-center justify-center rounded-full border-4 transition-all duration-150 active:scale-95 ${
                count >= safeTarget
                  ? "border-emerald-400 bg-gradient-to-b from-emerald-900/75 via-[#132a28] to-[#0b1918] shadow-[0_0_35px_rgba(52,211,153,0.4)]"
                  : "border-amber-400/55 bg-gradient-to-b from-purple-900/80 via-[#1b0e38] to-[#0f0622] shadow-[0_0_35px_rgba(168,85,247,0.35)]"
              }`}
            >
              <span className="text-5xl font-black text-white tabular-nums">
                {PERSIAN_DIGITS(count)}
              </span>
              <span className="mt-2 text-xs font-bold text-amber-300">
                {count >= safeTarget ? "تکمیل شد ✓ (+۱)" : "ضربه بزنید +۱"}
              </span>
            </button>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-purple-200 transition hover:border-rose-400/50 hover:text-rose-200"
            >
              ↻ صفر کردن شمارنده
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

