"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MahdyarAvatarSvg, SageAvatarSvg } from "./SageGuideOverlay";
import type { BabaMood, MahdyarMood } from "@/lib/safiran/babaDanaGuide";

export type TutorialStepId =
  | "intro"
  | "collect_orb"
  | "pick_torch"
  | "place_torch"
  | "pick_salawat"
  | "place_salawat"
  | "pick_shield"
  | "place_shield"
  | "upgrade_torch"
  | "tawassul"
  | "earthquake"
  | "finish_fight";

export type TutorialTargetRect = {
  left: number;
  top: number;
  width: number;
  height: number;
  label?: string;
  shape?: "circle" | "rect";
};

type TutLine = {
  speaker: "baba" | "mahdyar";
  mood: BabaMood | MahdyarMood;
  text: string;
};

const STEP_DIALOGUES: Record<Exclude<TutorialStepId, "finish_fight">, { badge: string; lines: TutLine[]; actionHint: string }> = {
  intro: {
    badge: "مرحله صفر • آشنایی",
    actionHint: "شروع تمرین!",
    lines: [
      { speaker: "mahdyar", mood: "excited", text: "سلام قهرمان! قراره من و تو و بابا دانا از «خیمه عهد» دفاع کنیم!" },
      { speaker: "baba", mood: "welcome", text: "اصلاً نگران نباش! هر قدم رو با هم و با اشاره مستقیم روی صفحه انجام می‌دیم تا کامل یاد بگیری." },
    ],
  },
  collect_orb: {
    badge: "قدم ۱ از ۸ • نور انرژی ✨",
    actionHint: "فقط روی نور زرد بزن!",
    lines: [
      { speaker: "mahdyar", mood: "surprised", text: "بابا دانا! یه زولبیای نورانی گرد از آسمون افتاد! اجازه هست گاز بزنم؟" },
      { speaker: "baba", mood: "laugh", text: "نه شکمو، اون نور انرژیه! فقط روی همین نور زرد که نشونش می‌دم بزن تا ۴۰ تا انرژی بگیری." },
    ],
  },
  pick_torch: {
    badge: "قدم ۲ از ۸ • انتخاب «یاد خدا»",
    actionHint: "روی کارت یاد خدا بزن!",
    lines: [
      { speaker: "mahdyar", mood: "excited", text: "آخ جون! انرژیم شد ۴۰ تا! الان چیکار کنم؟" },
      { speaker: "baba", mood: "tip", text: "آفرین! حالا روی کارت «یاد خدا» که روشن شده بزن تا انتخابش کنی." },
    ],
  },
  place_torch: {
    badge: "قدم ۳ از ۸ • کاشتن در زمین",
    actionHint: "روی این خونه سبز بزن!",
    lines: [
      { speaker: "baba", mood: "warm", text: "عالیه! حالا بزن روی همین خونه سبز وسط مسیر تا «یاد خدا» کاشته بشه." },
    ],
  },
  pick_salawat: {
    badge: "قدم ۴ از ۸ • انتخاب «گل صلوات»",
    actionHint: "روی کارت گل صلوات بزن!",
    lines: [
      { speaker: "mahdyar", mood: "curious", text: "اِه! این گل خوشگله مگه دستکش بوکس داره؟" },
      { speaker: "baba", mood: "laugh", text: "نه! «گل صلوات» هم نور می‌سازه هم سرعت نیرویی که کنارشه رو بیشتر می‌کنه. بزن روی کارتش!" },
    ],
  },
  place_salawat: {
    badge: "قدم ۴ از ۸ • کاشتن کنار یاد خدا",
    actionHint: "بکارش پشت یاد خدا!",
    lines: [
      { speaker: "baba", mood: "tip", text: "بذارش درست اینجا پشت «یاد خدا» تا جاش امن باشه و سرعت شلیکش زیاد شه!" },
    ],
  },
  pick_shield: {
    badge: "قدم ۵ از ۸ • انتخاب «سپر صبر»",
    actionHint: "روی کارت سپر صبر بزن!",
    lines: [
      { speaker: "mahdyar", mood: "excited", text: "یه دیوار محکم هم داریم؟" },
      { speaker: "baba", mood: "tip", text: "آره! «سپر صبر»! اگه جلوی یاد خدا باشه، تیرهای یاد خدا ۲ برابر قوی‌تر و آبی می‌شن! بزن روی کارتش." },
    ],
  },
  place_shield: {
    badge: "قدم ۵ از ۸ • کاشتن سپر جلو",
    actionHint: "بکارش جلوی یاد خدا!",
    lines: [
      { speaker: "baba", mood: "warm", text: "بذارش درست روی همین خونه جلوی «یاد خدا» تا مثل دیوار ازش محافظت کنه!" },
    ],
  },
  upgrade_torch: {
    badge: "قدم ۶ از ۸ • ارتقا به سطح ۲ ★۲",
    actionHint: "دوباره روی یاد خدا بزن!",
    lines: [
      { speaker: "mahdyar", mood: "surprised", text: "وای! می‌شه همون نیرو رو قوی‌تر هم کرد؟" },
      { speaker: "baba", mood: "tip", text: "معلومه! دوباره بزن روی همین «یاد خدا» توی زمین تا بره سطح ۲ و تیرهاش حسابی قوی شن!" },
    ],
  },
  tawassul: {
    badge: "قدم ۷ از ۸ • توسل (۵۰٪ شارژ)",
    actionHint: "روی دکمه توسل بزن!",
    lines: [
      { speaker: "mahdyar", mood: "surprised", text: "اِه! اولین دیو اومد! نوار شارژ رسید به ۵۰٪!" },
      { speaker: "baba", mood: "tip", text: "ببین تیر آبی ۲ برابر چطور می‌زنتش! حالا روی دکمه «🕌 توسل» بزن تا جان خیمه و نیروها احیا شه." },
    ],
  },
  earthquake: {
    badge: "قدم ۸ از ۸ • لرزه و سنگ (۱۰۰٪ شارژ)",
    actionHint: "روی لرزه و سنگ بزن!",
    lines: [
      { speaker: "mahdyar", mood: "excited", text: "ایول! نوار پر شد! دوتا دیو دیگه هم اومدن!" },
      { speaker: "baba", mood: "laugh", text: "وقت قدرت بزرگه! بزن روی «☄️ لرزه و سنگ!» تا زمین‌لرزه و بارش سنگ همشون رو له کنه!" },
    ],
  },
};

const STEP_ORDER: TutorialStepId[] = [
  "intro",
  "collect_orb",
  "pick_torch",
  "place_torch",
  "pick_salawat",
  "place_salawat",
  "pick_shield",
  "place_shield",
  "upgrade_torch",
  "tawassul",
  "earthquake",
  "finish_fight",
];

type Props = {
  step: TutorialStepId;
  getTargetRect: (step: TutorialStepId) => TutorialTargetRect | null;
  onStartFromIntro: () => void;
  onSkipAll: () => void;
  stageRef: React.RefObject<HTMLDivElement | null>;
};

export default function TutorialSpotlight({
  step,
  getTargetRect,
  onStartFromIntro,
  onSkipAll,
  stageRef,
}: Props) {
  const [lineIdx, setLineIdx] = useState(0);
  const [shownChars, setShownChars] = useState(0);
  const [mutedVoice, setMutedVoice] = useState(false);
  const [targetRect, setTargetRect] = useState<TutorialTargetRect | null>(null);
  const [stageSize, setStageSize] = useState({ w: 800, h: 420 });
  const [nudgeTick, setNudgeTick] = useState(0);
  const [manualHold, setManualHold] = useState(false);
  const [waitHintActive, setWaitHintActive] = useState(false);
  const waitTimerRef = useRef<number | null>(null);
  const unlockedChimeStepRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastBlipRef = useRef(0);

  const playBlip = useCallback(
    (kind: "baba" | "mahdyar" | "nudge" | "chime") => {
      if (mutedVoice || typeof window === "undefined") return;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        if (kind === "nudge") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(195, now);
          osc.frequency.exponentialRampToValueAtTime(135, now + 0.11);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.13);
        } else if (kind === "chime") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(523, now);
          osc.frequency.exponentialRampToValueAtTime(784, now + 0.14);
          gain.gain.setValueAtTime(0.07, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.2);
        } else {
          osc.type = kind === "baba" ? "sine" : "triangle";
          const base = kind === "baba" ? 275 : 430;
          const jitter = Math.random() * 48 - 24;
          osc.frequency.setValueAtTime(base + jitter, now);
          gain.gain.setValueAtTime(0.026, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.045);
        }
      } catch {}
    },
    [mutedVoice]
  );

  // Reset dialogue cleanly on step change without tying it to mute state
  useEffect(() => {
    setLineIdx(0);
    setShownChars(0);
    setManualHold(false);
    setWaitHintActive(false);
    unlockedChimeStepRef.current = null;
  }, [step]);

  useEffect(() => {
    return () => {
      if (waitTimerRef.current !== null) {
        window.clearTimeout(waitTimerRef.current);
      }
    };
  }, []);

  // Poll live target rect (tracks 3D orbs, tiles, cards, HUD buttons)
  useEffect(() => {
    if (step === "intro" || step === "finish_fight") {
      setTargetRect(null);
      return;
    }
    const update = () => {
      const el = stageRef.current;
      if (el) {
        setStageSize({
          w: el.clientWidth || window.innerWidth,
          h: el.clientHeight || window.innerHeight,
        });
      }
      setTargetRect(getTargetRect(step));
    };
    update();
    const id = window.setInterval(update, 60);
    return () => window.clearInterval(id);
  }, [step, getTargetRect, stageRef]);

  const data = step === "finish_fight" ? null : STEP_DIALOGUES[step];
  const currentLine = data ? data.lines[Math.min(lineIdx, data.lines.length - 1)] : null;
  const fullText = currentLine?.text || "";
  const isTyping = shownChars < fullText.length;
  const isLastLine = data ? lineIdx >= data.lines.length - 1 : true;
  const isActionUnlocked = step === "finish_fight" || (isLastLine && !isTyping);

  // Play a gentle chime once Baba Dana finishes speaking and the target unlocks
  useEffect(() => {
    if (step === "intro" || step === "finish_fight" || !isActionUnlocked) return;
    if (unlockedChimeStepRef.current === step) return;
    unlockedChimeStepRef.current = step;
    playBlip("chime");
  }, [step, isActionUnlocked, playBlip]);

  // Typewriter reveal + soft speaker-pitched audio ticks (calm pace for kids)
  useEffect(() => {
    if (!currentLine || !isTyping) return;
    const ch = fullText[shownChars] || "";
    const delay =
      ch === "." || ch === "!" || ch === "؟" || ch === "؛" || ch === ":"
        ? 340
        : ch === "،"
        ? 220
        : 55;
    const timer = window.setTimeout(() => {
      setShownChars((c) => Math.min(fullText.length, c + 1));
      const now = performance.now();
      if (ch.trim() && now - lastBlipRef.current > 95) {
        lastBlipRef.current = now;
        playBlip(currentLine.speaker);
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [currentLine, isTyping, shownChars, fullText, playBlip]);

  // Auto-advance from Mahdyar to Baba Dana only in spotlight steps with a generous reading pause
  useEffect(() => {
    if (!data || !currentLine || isTyping || step === "intro" || manualHold) return;
    if (lineIdx >= data.lines.length - 1) return;
    const readPauseMs = Math.max(3800, Math.min(6000, fullText.length * 65));
    const timer = window.setTimeout(() => {
      setLineIdx((i) => Math.min(data.lines.length - 1, i + 1));
      setShownChars(0);
    }, readPauseMs);
    return () => window.clearTimeout(timer);
  }, [data, currentLine, isTyping, lineIdx, step, manualHold, fullText.length]);

  if (step === "finish_fight") {
    return (
      <div dir="rtl" className="pointer-events-none absolute top-11 sm:top-14 left-1/2 z-[72] -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-amber-300 bg-slate-950/90 px-3.5 py-1 text-xs font-black text-amber-200 shadow-xl animate-pulse">
        {"☄️ آفرین! تماشا کن سنگ‌ها دشمن‌ها را شکست می‌دهند..."}
      </div>
    );
  }

  if (!data || !currentLine) return null;

  const handleBubbleTap = () => {
    if (isTyping) {
      setShownChars(fullText.length);
      return;
    }
    if (lineIdx < data.lines.length - 1) {
      setManualHold(false);
      setLineIdx((i) => i + 1);
      setShownChars(0);
    }
  };

  const handleBlockedClick = (e: React.PointerEvent | React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    playBlip("nudge");
    setNudgeTick((t) => t + 1);
    if (!isActionUnlocked) {
      setWaitHintActive(true);
      if (waitTimerRef.current !== null) {
        window.clearTimeout(waitTimerRef.current);
      }
      waitTimerRef.current = window.setTimeout(() => {
        setWaitHintActive(false);
        waitTimerRef.current = null;
      }, 950);
    }
  };

  const stepNum = Math.max(1, STEP_ORDER.indexOf(step) + 1);
  const stepTotal = STEP_ORDER.length - 1;

  // ==================== Intro greeting card ====================
  if (step === "intro") {
    const canStart = lineIdx >= data.lines.length - 1 && !isTyping;
    return (
      <div dir="rtl" className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-[2px]">
        <div className="w-full max-w-[460px] rounded-3xl border-2 border-amber-300 bg-[#fffdf7] p-4 text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10.5px] font-black text-amber-900">
              {data.badge}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMutedVoice((m) => !m)}
                className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-700"
                title="صدای تایپ دیالوگ"
              >
                {mutedVoice ? "🔇" : "🔊"}
              </button>
              <button
                type="button"
                onClick={onSkipAll}
                className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600"
              >
                {"رد کردن"}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBubbleTap}
            className={`flex w-full items-center gap-3 rounded-2xl border-2 p-2.5 text-right transition ${
              currentLine.speaker === "baba"
                ? "border-amber-300 bg-amber-50/95"
                : "border-sky-300 bg-sky-50/95"
            }`}
          >
            <div className="shrink-0">
              {currentLine.speaker === "baba" ? (
                <SageAvatarSvg size={76} mood={currentLine.mood as BabaMood} />
              ) : (
                <MahdyarAvatarSvg size={72} mood={currentLine.mood as MahdyarMood} />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <span className={`block text-[11px] font-black ${currentLine.speaker === "baba" ? "text-amber-700" : "text-sky-700"}`}>
                {currentLine.speaker === "baba" ? "بابا دانا" : "مهدیار"}
              </span>
              <p className="text-xs sm:text-sm font-bold leading-6 text-slate-900 min-h-[48px]">
                {fullText.slice(0, shownChars)}
                {isTyping && <span className="inline-block w-1.5 h-3.5 mr-0.5 bg-amber-500 animate-pulse align-middle" />}
              </p>
            </div>
          </button>

          <div className="flex items-center justify-end gap-2">
            {!canStart ? (
              <button
                type="button"
                onClick={() => {
                  if (isTyping) setShownChars(fullText.length);
                  else {
                    setLineIdx((i) => Math.min(data.lines.length - 1, i + 1));
                    setShownChars(0);
                  }
                }}
                className="w-full rounded-2xl bg-sky-500 py-2.5 text-xs sm:text-sm font-black text-white shadow active:scale-95"
              >
                {isTyping ? "نمایش سریع..." : "ادامه صحبت ◄"}
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartFromIntro}
                className="w-full rounded-2xl bg-gradient-to-l from-emerald-500 to-amber-400 py-2.5 text-sm font-black text-slate-950 shadow-lg active:scale-95"
              >
                {"شروع تمرین واقعی! ◄"}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== Live spotlight + strict click-lock outside hole ====================
  const pad = 8;
  const rLeft = targetRect ? Math.max(0, targetRect.left - pad) : 0;
  const rTop = targetRect ? Math.max(0, targetRect.top - pad) : 0;
  const rRight = targetRect ? Math.min(stageSize.w, targetRect.left + targetRect.width + pad) : 0;
  const rBottom = targetRect ? Math.min(stageSize.h, targetRect.top + targetRect.height + pad) : 0;
  const rW = Math.max(0, rRight - rLeft);
  const rH = Math.max(0, rBottom - rTop);
  const centerY = targetRect ? rTop + rH / 2 : stageSize.h * 0.5;
  const centerX = targetRect ? rLeft + rW / 2 : stageSize.w * 0.5;
  const placeCardAtTop = centerY > stageSize.h * 0.52;
  const arrowAboveTarget = rTop > 76;

  return (
    <div dir="rtl" className="pointer-events-none absolute inset-0 z-[73] overflow-hidden">
      {/* ۴ سپر تاریک اطراف هدف: کلیک به هر جای غیر از هدف کاملاً قفل می‌شود */}
      {targetRect && rW > 0 && rH > 0 ? (
        <>
          <div
            onPointerDown={handleBlockedClick}
            onMouseDown={handleBlockedClick}
            onClick={handleBlockedClick}
            className="pointer-events-auto absolute bg-slate-950/60 transition-all duration-150"
            style={{ top: 0, left: 0, right: 0, height: rTop }}
          />
          <div
            onPointerDown={handleBlockedClick}
            onMouseDown={handleBlockedClick}
            onClick={handleBlockedClick}
            className="pointer-events-auto absolute bg-slate-950/60 transition-all duration-150"
            style={{ top: rBottom, left: 0, right: 0, bottom: 0 }}
          />
          <div
            onPointerDown={handleBlockedClick}
            onMouseDown={handleBlockedClick}
            onClick={handleBlockedClick}
            className="pointer-events-auto absolute bg-slate-950/60 transition-all duration-150"
            style={{ top: rTop, left: 0, width: rLeft, height: rH }}
          />
          <div
            onPointerDown={handleBlockedClick}
            onMouseDown={handleBlockedClick}
            onClick={handleBlockedClick}
            className="pointer-events-auto absolute bg-slate-950/60 transition-all duration-150"
            style={{ top: rTop, left: rRight, right: 0, height: rH }}
          />

          {/* سپر پنجم روی خود هدف تا پایان صحبت بابا دانا: هدف دیده می‌شود ولی قابل لمس نیست */}
          {!isActionUnlocked && (
            <div
              onPointerDown={handleBlockedClick}
              onMouseDown={handleBlockedClick}
              onClick={handleBlockedClick}
              className={`pointer-events-auto absolute z-[74] cursor-not-allowed bg-slate-950/15 ${
                targetRect.shape === "circle" ? "rounded-full" : "rounded-2xl"
              }`}
              style={{ left: rLeft, top: rTop, width: rW, height: rH }}
            />
          )}

          {/* قاب دور هدف: تا قبل از پایان صحبت آرام، پس از پایان صحبت درخشان و چشمک‌زن */}
          <div
            key={`ring_${step}_${isActionUnlocked ? "open" : "lock"}_${nudgeTick}`}
            className={`pointer-events-none absolute ${
              targetRect.shape === "circle" ? "rounded-full" : "rounded-2xl"
            } ${
              isActionUnlocked
                ? `border-[3px] border-amber-300 shadow-[0_0_0_3px_rgba(251,191,36,0.45),0_0_26px_rgba(251,191,36,0.95)] ${
                    nudgeTick > 0 ? "animate-ping" : "animate-pulse"
                  }`
                : "border-2 border-dashed border-amber-200/75 shadow-[0_0_12px_rgba(251,191,36,0.3)]"
            }`}
            style={{
              left: rLeft,
              top: rTop,
              width: rW,
              height: rH,
              animationIterationCount: isActionUnlocked && nudgeTick > 0 ? 1 : undefined,
              animationDuration: isActionUnlocked && nudgeTick > 0 ? "0.35s" : undefined,
            }}
          />

          {/* قاب ثابت تیز پس از آزاد شدن کلیک */}
          {isActionUnlocked && (
            <div
              className={`pointer-events-none absolute border-[3px] border-amber-300 ${
                targetRect.shape === "circle" ? "rounded-full" : "rounded-2xl"
              }`}
              style={{ left: rLeft, top: rTop, width: rW, height: rH }}
            />
          )}

          {/* فلش متحرک فقط بعد از پایان صحبت بابا دانا نمایش داده می‌شود */}
          <div
            className="pointer-events-none absolute flex flex-col items-center gap-0.5 -translate-x-1/2 z-[74]"
            style={{
              left: Math.min(stageSize.w - 78, Math.max(78, centerX)),
              top: !isActionUnlocked
                ? arrowAboveTarget
                  ? Math.max(8, rTop - 28)
                  : Math.min(stageSize.h - 30, rBottom + 8)
                : arrowAboveTarget
                ? Math.max(8, rTop - 52)
                : Math.min(stageSize.h - 54, rBottom + 6),
            }}
          >
            {!isActionUnlocked ? (
              <span className="whitespace-nowrap rounded-full border border-slate-300/60 bg-slate-950/88 px-2.5 py-0.5 text-[9.5px] font-black text-amber-100 shadow-lg">
                {"🔒 اول به صحبت گوش بده"}
              </span>
            ) : arrowAboveTarget ? (
              <>
                <span className="whitespace-nowrap rounded-full border border-amber-200 bg-slate-950/92 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow-lg">
                  {targetRect.label || data.actionHint}
                </span>
                <span className="text-xl sm:text-2xl leading-none animate-bounce drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                  {"👇"}
                </span>
              </>
            ) : (
              <>
                <span className="text-xl sm:text-2xl leading-none animate-bounce drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                  {"👆"}
                </span>
                <span className="whitespace-nowrap rounded-full border border-amber-200 bg-slate-950/92 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow-lg">
                  {targetRect.label || data.actionHint}
                </span>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-slate-950/35" />
      )}

      {/* کادر فشرده و متحرک گفت‌وگوی مهدیار و بابا دانا (همیشه روبروی هدف، بدون پوشاندنش) */}
      <div
        className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 w-[94%] max-w-[490px] z-[75] transition-all duration-200 ${
          placeCardAtTop ? "top-2 sm:top-3" : "bottom-2 sm:bottom-3"
        }`}
      >
        <div
          className={`rounded-2xl border-2 bg-[#fffdf7]/98 p-2 sm:p-2.5 text-slate-900 shadow-[0_14px_38px_rgba(0,0,0,0.62)] space-y-1.5 transition-all duration-150 ${
            waitHintActive
              ? "border-rose-400 ring-4 ring-amber-400/90 scale-[1.01]"
              : !isActionUnlocked
              ? "border-amber-400 ring-2 ring-amber-300/60"
              : "border-emerald-300/90"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[9.5px] sm:text-[10px] font-black text-amber-900">
              {`${data.badge} (${String(stepNum).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])}/${String(stepTotal).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])})`}
            </span>
            <div className="flex items-center gap-1">
              {data.lines.length > 1 && lineIdx > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setManualHold(true);
                    setLineIdx((i) => Math.max(0, i - 1));
                    setShownChars(0);
                  }}
                  className="rounded-lg bg-sky-100 px-2 py-0.5 text-[9.5px] font-black text-sky-800"
                  title="مرور دوباره حرف مهدیار"
                >
                  {"► قبلی"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setMutedVoice((m) => !m)}
                className="rounded-lg bg-slate-100 px-1.5 py-0.5 text-[10px] font-black text-slate-700"
                title="صدای تایپ"
              >
                {mutedVoice ? "🔇" : "🔊"}
              </button>
              <button
                type="button"
                onClick={onSkipAll}
                className="rounded-lg bg-slate-100 px-2 py-0.5 text-[9.5px] font-black text-slate-600"
              >
                {"رد کردن"}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBubbleTap}
            className={`flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-right transition ${
              currentLine.speaker === "baba"
                ? "border-amber-200 bg-amber-50/90"
                : "border-sky-200 bg-sky-50/90"
            }`}
          >
            <div className="shrink-0">
              {currentLine.speaker === "baba" ? (
                <SageAvatarSvg size={48} mood={currentLine.mood as BabaMood} />
              ) : (
                <MahdyarAvatarSvg size={46} mood={currentLine.mood as MahdyarMood} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-black ${currentLine.speaker === "baba" ? "text-amber-700" : "text-sky-700"}`}>
                  {currentLine.speaker === "baba" ? "بابا دانا" : "مهدیار"}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                    waitHintActive
                      ? "bg-rose-100 text-rose-800"
                      : isActionUnlocked
                      ? "bg-emerald-100 text-emerald-800"
                      : isTyping
                      ? "bg-slate-100 text-slate-600"
                      : "bg-sky-100 text-sky-800 animate-pulse"
                  }`}
                >
                  {waitHintActive
                    ? "اول حرفشون تموم شه!"
                    : isActionUnlocked
                    ? data.actionHint
                    : isTyping
                    ? "در حال صحبت..."
                    : !isLastLine
                    ? "ادامه صحبت ◄"
                    : data.actionHint}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-bold leading-5 text-slate-900">
                {fullText.slice(0, shownChars)}
                {isTyping && <span className="inline-block w-1.5 h-3 mr-0.5 bg-amber-500 animate-pulse align-middle" />}
              </p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
