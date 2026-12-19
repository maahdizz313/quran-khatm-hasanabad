"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  getCharacterImageCandidates,
  type DialogueLine,
  type DialogueMood,
  type Speaker,
} from "@/lib/safiran/babaDanaGuide";
import {
  getDialogueVoiceMuted,
  playDialogueBlip,
  setDialogueVoiceMuted,
  unlockDialogueAudio,
} from "@/lib/safiran/dialogueVoice";

export type SageTargetPoint = {
  x: number;
  y: number;
  radius?: number;
  label?: string;
};

type SageGuideProps = {
  message: string;
  sceneKey?: string;
  dialogueLines?: DialogueLine[];
  speaker?: Speaker;
  mood?: DialogueMood;
  badge?: string;
  title?: string;
  tip?: string;
  stepLabel?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  onDismiss?: () => void;
  minimized?: boolean;
  onRestore?: () => void;
  minimizedLabel?: string;
  minimizedClassName?: string;
  bottomOffsetClass?: string;
  extraContent?: React.ReactNode;
  compact?: boolean;
  backdrop?: boolean;
  centered?: boolean;
  targetPoint?: SageTargetPoint | null;
};

const cutoutUrlMemoryCache = new Map<string, string>();
const cutoutPendingCache = new Map<string, Promise<string | null>>();
const failedRawUrlSet = new Set<string>();

function computeCleanCutoutOnce(candidates: string[]): Promise<string | null> {
  const usable = candidates.filter((c) => !failedRawUrlSet.has(c));
  if (usable.length === 0) return Promise.resolve(null);

  const cacheKey = usable.join("|");
  const hit = cutoutUrlMemoryCache.get(cacheKey);
  if (hit) return Promise.resolve(hit);
  const pending = cutoutPendingCache.get(cacheKey);
  if (pending) return pending;

  const task = new Promise<string | null>((resolve) => {
    let idx = 0;
    const tryLoad = () => {
      if (idx >= usable.length) {
        cutoutPendingCache.delete(cacheKey);
        resolve(null);
        return;
      }
      const src = usable[idx++];
      if (failedRawUrlSet.has(src)) {
        tryLoad();
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const rawW = img.naturalWidth || img.width;
          const rawH = img.naturalHeight || img.height;
          const maxDim = 240;
          const scale = Math.min(1, maxDim / Math.max(1, rawW, rawH));
          const w = Math.max(1, Math.round(rawW * scale));
          const h = Math.max(1, Math.round(rawH * scale));

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            cutoutUrlMemoryCache.set(cacheKey, src);
            resolve(src);
            return;
          }

          ctx.drawImage(img, 0, 0, w, h);
          const imageData = ctx.getImageData(0, 0, w, h);
          const data = imageData.data;

          const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
          let bgR = 0, bgG = 0, bgB = 0;
          for (const c of corners) {
            bgR += data[c];
            bgG += data[c + 1];
            bgB += data[c + 2];
          }
          bgR /= 4;
          bgG /= 4;
          bgB /= 4;

          const totalPixels = w * h;
          const visited = new Uint8Array(totalPixels);
          const isBg = new Uint8Array(totalPixels);
          const queue = new Int32Array(totalPixels);
          let head = 0;
          let tail = 0;

          const matchesBg = (pIdx: number) => {
            const o = pIdx * 4;
            const dr = data[o] - bgR;
            const dg = data[o + 1] - bgG;
            const db = data[o + 2] - bgB;
            return dr * dr + dg * dg + db * db < 1936;
          };

          for (let x = 0; x < w; x++) {
            const top = x;
            const bot = (h - 1) * w + x;
            if (!visited[top] && matchesBg(top)) { visited[top] = 1; isBg[top] = 1; queue[tail++] = top; }
            if (!visited[bot] && matchesBg(bot)) { visited[bot] = 1; isBg[bot] = 1; queue[tail++] = bot; }
          }
          for (let y = 0; y < h; y++) {
            const left = y * w;
            const right = y * w + (w - 1);
            if (!visited[left] && matchesBg(left)) { visited[left] = 1; isBg[left] = 1; queue[tail++] = left; }
            if (!visited[right] && matchesBg(right)) { visited[right] = 1; isBg[right] = 1; queue[tail++] = right; }
          }

          while (head < tail) {
            const cur = queue[head++];
            const cx = cur % w;
            const cy = (cur - cx) / w;
            if (cx > 0) { const n = cur - 1; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
            if (cx < w - 1) { const n = cur + 1; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
            if (cy > 0) { const n = cur - w; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
            if (cy < h - 1) { const n = cur + w; if (!visited[n] && matchesBg(n)) { visited[n] = 1; isBg[n] = 1; queue[tail++] = n; } }
          }

          let minX = w, minY = h, maxX = 0, maxY = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const p = y * w + x;
              const o = p * 4;
              if (isBg[p]) {
                data[o + 3] = 0;
              } else {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }

          ctx.putImageData(imageData, 0, 0);
          let outUrl = "";
          if (maxX > minX && maxY > minY) {
            const cropW = maxX - minX + 1;
            const cropH = maxY - minY + 1;
            const cropped = document.createElement("canvas");
            cropped.width = cropW;
            cropped.height = cropH;
            const cCtx = cropped.getContext("2d");
            if (cCtx) {
              cCtx.drawImage(canvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
              outUrl = cropped.toDataURL("image/png");
            }
          }
          if (!outUrl) outUrl = canvas.toDataURL("image/png");
          cutoutUrlMemoryCache.set(cacheKey, outUrl);
          cutoutUrlMemoryCache.set(src, outUrl);
          resolve(outUrl);
        } catch {
          cutoutUrlMemoryCache.set(cacheKey, src);
          resolve(src);
        }
      };
      img.onerror = () => {
        failedRawUrlSet.add(src);
        tryLoad();
      };
      img.src = src;
    };
    tryLoad();
  });

  cutoutPendingCache.set(cacheKey, task);
  return task;
}

function useCleanCharacterCutout(candidates: string[]) {
  const cacheKey = candidates.join("|");
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(() => {
    const direct = cutoutUrlMemoryCache.get(cacheKey);
    if (direct) return direct;
    for (const c of candidates) {
      const cached = cutoutUrlMemoryCache.get(c);
      if (cached) return cached;
    }
    return null;
  });

  useEffect(() => {
    let cancelled = false;
    computeCleanCutoutOnce(candidates).then((url) => {
      if (cancelled) return;
      if (url) setCutoutUrl(url);
      else setCutoutUrl((prev) => prev);
    });
    return () => {
      cancelled = true;
    };
  }, [cacheKey]);

  return cutoutUrl;
}

function MahdyarFallbackSvg({ mood = "curious", size = 96 }: { mood?: DialogueMood; size?: number }) {
  const browLeftY = mood === "surprised" || mood === "excited" ? 31 : mood === "sad" ? 36 : mood === "mischievous" ? 31 : 34;
  const browRightY = mood === "surprised" || mood === "excited" ? 31 : mood === "sad" ? 36 : mood === "mischievous" ? 35 : 34;
  const mouthPath =
    mood === "laugh" || mood === "excited"
      ? "M37 58 Q50 71 63 58 Z"
      : mood === "surprised"
      ? "M44 61 A6 6 0 1 0 56 61 A6 6 0 1 0 44 61"
      : mood === "sad"
      ? "M40 65 Q50 58 60 65"
      : mood === "mischievous"
      ? "M39 59 Q52 67 63 56"
      : "M41 59 Q50 65 59 59";
  const mouthFill = mood === "laugh" || mood === "excited" ? "#9f1239" : mood === "surprised" ? "#be123c" : "none";

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label="مهدیار" className="drop-shadow-md">
      <circle cx="50" cy="50" r="46" fill="#0f766e" stroke="#fcd34d" strokeWidth="4" />
      <path d="M18 92 C20 71, 80 71, 82 92 Z" fill="#0d9488" />
      <path d="M34 74 L50 92 L66 74 L58 70 L50 78 L42 70 Z" fill="#fef3c7" />
      <circle cx="50" cy="83" r="2.2" fill="#d97706" />
      <circle cx="50" cy="90" r="2.2" fill="#d97706" />
      <ellipse cx="50" cy="48" rx="25" ry="26" fill="#fde6cf" />
      <path d="M24 44 C22 20, 40 13, 56 15 C71 17, 79 28, 76 44 C72 31, 61 27, 48 28 C37 29, 28 34, 24 44 Z" fill="#3e2723" />
      <ellipse cx="34" cy="53" rx="6" ry="3.8" fill="#fca5a5" opacity="0.65" />
      <ellipse cx="66" cy="53" rx="6" ry="3.8" fill="#fca5a5" opacity="0.65" />
      <line x1="34" y1={browLeftY} x2="44" y2={browLeftY + (mood === "sad" ? -2 : 1)} stroke="#3e2723" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="56" y1={browRightY + (mood === "sad" ? -2 : 1)} x2="66" y2={browRightY} stroke="#3e2723" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="39" cy="45" r={mood === "surprised" ? 4.8 : 4.1} fill="#2d1b15" />
      <circle cx="61" cy="45" r={mood === "surprised" ? 4.8 : 4.1} fill="#2d1b15" />
      <circle cx="40.3" cy="43.5" r="1.4" fill="#ffffff" />
      <circle cx="62.3" cy="43.5" r="1.4" fill="#ffffff" />
      <path d={mouthPath} fill={mouthFill} stroke="#7c2d12" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SageAvatarSvg({
  size = 120,
  mood = "warm",
}: {
  talking?: boolean;
  size?: number;
  mood?: DialogueMood;
}) {
  const height = Math.round(size * 1.15);
  const candidates = useMemo(() => getCharacterImageCandidates("baba", mood), [mood]);
  const cutoutUrl = useCleanCharacterCutout(candidates);

  return (
    <div style={{ width: size, height }} className="relative flex items-end justify-center select-none">
      {cutoutUrl ? (
        <img
          src={cutoutUrl}
          alt="بابا دانا"
          draggable={false}
          className="h-full w-full object-contain object-bottom drop-shadow-[0_10px_18px_rgba(15,23,42,0.45)]"
        />
      ) : (
        <div
          style={{ width: Math.round(size * 0.78), height: Math.round(size * 0.78) }}
          className="flex items-center justify-center rounded-full border-4 border-amber-300 bg-gradient-to-b from-emerald-100 to-amber-100 text-5xl shadow-lg"
        >
          {"👴"}
        </div>
      )}
    </div>
  );
}

export function MahdyarAvatarSvg({
  size = 110,
  mood = "curious",
}: {
  size?: number;
  mood?: DialogueMood;
}) {
  const height = Math.round(size * 1.12);
  const candidates = useMemo(() => getCharacterImageCandidates("mahdyar", mood), [mood]);
  const cutoutUrl = useCleanCharacterCutout(candidates);

  return (
    <div style={{ width: size, height }} className="relative flex items-end justify-center select-none">
      {cutoutUrl ? (
        <img
          src={cutoutUrl}
          alt="مهدیار"
          draggable={false}
          className="h-full w-full object-contain object-bottom drop-shadow-[0_10px_18px_rgba(15,23,42,0.45)]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <MahdyarFallbackSvg mood={mood} size={Math.round(size * 0.92)} />
        </div>
      )}
    </div>
  );
}

function CharacterPortraitBadge({
  speaker,
  mood,
  active,
  typing,
  sizeClass,
}: {
  speaker: Speaker;
  mood: DialogueMood;
  active: boolean;
  typing: boolean;
  sizeClass: string;
}) {
  const candidates = useMemo(() => getCharacterImageCandidates(speaker, mood), [speaker, mood]);
  const cutoutUrl = useCleanCharacterCutout(candidates);
  const isBaba = speaker === "baba";

  return (
    <div
      className={`relative flex flex-col items-center transition-all duration-300 ${
        active ? "scale-105 opacity-100 z-10" : "scale-90 opacity-50 saturate-75"
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-2xl border-2 transition-all duration-300 ${sizeClass} ${
          active
            ? isBaba
              ? "border-amber-400 bg-gradient-to-b from-emerald-900 via-[#0d2a3d] to-[#06131E] shadow-[0_0_20px_rgba(251,191,36,0.45)]"
              : "border-teal-400 bg-gradient-to-b from-sky-900 via-[#0d2a3d] to-[#06131E] shadow-[0_0_20px_rgba(45,212,191,0.45)]"
            : "border-slate-300 bg-slate-800/80"
        } ${active && typing ? "animate-pulse" : ""}`}
      >
        {cutoutUrl ? (
          <img
            src={cutoutUrl}
            alt={isBaba ? "بابا دانا" : "مهدیار"}
            draggable={false}
            className="h-full w-full object-contain object-bottom pt-1"
          />
        ) : isBaba ? (
          <div className="flex h-full w-full items-center justify-center text-4xl">{"👴"}</div>
        ) : (
          <div className="flex h-full w-full items-center justify-center p-0.5">
            <MahdyarFallbackSvg mood={mood} size={74} />
          </div>
        )}
      </div>

      <span
        className={`-mt-2 rounded-full border px-2 py-0.5 text-[9.5px] sm:text-[10.5px] font-black shadow-xs whitespace-nowrap ${
          isBaba
            ? active
              ? "border-amber-300 bg-amber-100 text-amber-950"
              : "border-slate-200 bg-slate-100 text-slate-600"
            : active
            ? "border-teal-300 bg-teal-100 text-teal-950"
            : "border-slate-200 bg-slate-100 text-slate-600"
        }`}
      >
        {isBaba ? "بابا دانا" : "مهدیار"}
      </span>
    </div>
  );
}

export function DialogueStageCard({
  sceneKey,
  dialogueLines,
  message,
  speaker = "baba",
  mood = "warm",
  badge = "بابا دانا",
  title,
  tip,
  stepLabel,
  actionLabel = "فهمیدم! ◄",
  onAction,
  secondaryLabel,
  onSecondary,
  onDismiss,
  extraContent,
  inlineMode = false,
  topSlot,
}: Omit<SageGuideProps, "minimized" | "onRestore" | "minimizedLabel" | "minimizedClassName" | "bottomOffsetClass" | "compact" | "backdrop" | "centered" | "targetPoint"> & {
  inlineMode?: boolean;
  topSlot?: React.ReactNode;
}) {
  const lines = useMemo<DialogueLine[]>(() => {
    if (dialogueLines && dialogueLines.length > 0) return dialogueLines;
    return [{ speaker, mood, text: message }];
  }, [dialogueLines, speaker, mood, message]);

  const stableKey = sceneKey || `${badge}|${title || ""}|${lines.map((l) => l.text).join("||")}`;
  const [lineIdx, setLineIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [voiceMuted, setVoiceMuted] = useState<boolean>(() => getDialogueVoiceMuted());
  const prevKeyRef = useRef<string>(stableKey);

  useEffect(() => {
    if (prevKeyRef.current !== stableKey) {
      prevKeyRef.current = stableKey;
      setLineIdx(0);
      setCharCount(0);
    }
  }, [stableKey]);

  const safeIdx = Math.min(Math.max(0, lineIdx), lines.length - 1);
  const activeLine = lines[safeIdx] || lines[0];
  const fullChars = useMemo(() => Array.from(activeLine.text || ""), [activeLine.text]);
  const isTyping = charCount < fullChars.length;
  const visibleText = useMemo(() => fullChars.slice(0, charCount).join(""), [fullChars, charCount]);
  const hasMultipleLines = lines.length > 1;
  const isLastLine = safeIdx >= lines.length - 1;

  // استخراج آخرین حالت احساسی هر شخصیت در همین صحنه
  const babaMood = useMemo<DialogueMood>(() => {
    for (let i = safeIdx; i >= 0; i--) {
      if (lines[i].speaker === "baba") return lines[i].mood;
    }
    const first = lines.find((l) => l.speaker === "baba");
    return first ? first.mood : "welcome";
  }, [lines, safeIdx]);

  const mahdyarMood = useMemo<DialogueMood>(() => {
    for (let i = safeIdx; i >= 0; i--) {
      if (lines[i].speaker === "mahdyar") return lines[i].mood;
    }
    const first = lines.find((l) => l.speaker === "mahdyar");
    return first ? first.mood : "curious";
  }, [lines, safeIdx]);

  const hasBothSpeakers = useMemo(
    () => lines.some((l) => l.speaker === "baba") && lines.some((l) => l.speaker === "mahdyar"),
    [lines]
  );

  // افکت تایپ حرف‌به‌حرف + صدای تایپ کوتاه (Voice Blip)
  useEffect(() => {
    if (charCount >= fullChars.length) return;
    const nextChar = fullChars[charCount];
    const afterChar = fullChars[charCount + 1];
    let delay = activeLine.speaker === "baba" ? 72 : 56;
    if (nextChar === "\u200c") delay = 12;
    else if (nextChar === " ") delay = activeLine.speaker === "baba" ? 42 : 32;
    else if (nextChar === "\u060c" || nextChar === "\u061b" || nextChar === ":") delay = 280;
    else if (nextChar === "." && afterChar === ".") delay = 170;
    else if (nextChar === "." || nextChar === "\u061f" || nextChar === "!") delay = 420;

    const timer = window.setTimeout(() => {
      if (!voiceMuted) {
        playDialogueBlip(activeLine.speaker, activeLine.mood, nextChar);
      }
      setCharCount((c) => Math.min(fullChars.length, c + 1));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charCount, fullChars, activeLine.speaker, activeLine.mood, voiceMuted]);

  const handlePrimaryClick = () => {
    unlockDialogueAudio();
    if (isTyping) {
      setCharCount(fullChars.length);
      return;
    }
    if (!isLastLine) {
      setLineIdx((i) => i + 1);
      setCharCount(0);
      return;
    }
    onAction?.();
  };

  const handleSecondaryClick = () => {
    unlockDialogueAudio();
    if (safeIdx > 0) {
      setLineIdx((i) => Math.max(0, i - 1));
      setCharCount(0);
      return;
    }
    onSecondary?.();
  };

  const toggleVoice = () => {
    unlockDialogueAudio();
    setVoiceMuted((prev) => {
      const next = !prev;
      setDialogueVoiceMuted(next);
      return next;
    });
  };

  const isMahdyarSpeaking = activeLine.speaker === "mahdyar";
  const showPrimaryBtn = Boolean(onAction || !isLastLine || isTyping);
  const showSecondaryBtn = safeIdx > 0 || Boolean(secondaryLabel && onSecondary);
  const primaryBtnText = isTyping
    ? "نمایش کامل"
    : !isLastLine
    ? "ادامه ◄"
    : actionLabel;
  const secondaryBtnText = safeIdx > 0 ? "► خط قبل" : secondaryLabel || "";

  return (
    <div
      dir="rtl"
      onPointerDown={unlockDialogueAudio}
      className={`rounded-3xl border-2 border-amber-400 bg-[#fffdf8]/98 text-right shadow-[0_20px_50px_rgba(15,23,42,0.38)] ${
        inlineMode ? "p-4 sm:p-5 space-y-3" : "max-h-[82vh] overflow-y-auto p-3 sm:p-3.5 space-y-2.5"
      }`}
    >
      {topSlot}

      {/* هدر: برچسب صحنه، شماره، کنترل صدای تایپ و بستن */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-100/95 px-2 py-0.5 text-[10px] sm:text-[11px] font-black text-amber-950">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
            <span>{badge}</span>
          </span>
          {stepLabel && (
            <span className="rounded-lg bg-sky-100 px-1.5 py-0.5 text-[9.5px] font-black text-sky-900 tabular-nums">
              {stepLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={voiceMuted ? "روشن کردن صدای تایپ" : "بی‌صدا کردن تایپ"}
            title={voiceMuted ? "صدای تایپ خاموش" : "صدای تایپ روشن"}
            className={`flex h-6 w-6 items-center justify-center rounded-lg border text-[11px] transition ${
              voiceMuted
                ? "border-slate-200 bg-slate-100 text-slate-500"
                : "border-emerald-300 bg-emerald-50 text-emerald-800"
            }`}
          >
            {voiceMuted ? "🔇" : "🔊"}
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="بستن راهنما"
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[11px] font-black text-slate-600 transition hover:bg-rose-100 hover:text-rose-700"
            >
              {"✕"}
            </button>
          )}
        </div>
      </div>

      {/* عنوان کوتاه صحنه */}
      {title && (
        <h3 className={`font-black text-slate-900 leading-snug ${inlineMode ? "text-base sm:text-lg text-center" : "text-[12.5px] sm:text-[13.5px]"}`}>
          {title}
        </h3>
      )}

      {/* صحنه دوکاراکتره (مهدیار و بابا دانا) */}
      {!extraContent && (
        <div
          className={`flex items-end justify-center gap-3 sm:gap-5 px-1 ${
            inlineMode ? "pt-1 pb-0.5" : "pt-0.5"
          }`}
        >
          {(hasBothSpeakers || !isMahdyarSpeaking) && (
            <CharacterPortraitBadge
              speaker="baba"
              mood={babaMood}
              active={!isMahdyarSpeaking}
              typing={isTyping && !isMahdyarSpeaking}
              sizeClass={
                inlineMode
                  ? "h-[98px] w-[90px] sm:h-[120px] sm:w-[110px]"
                  : "h-[68px] w-[62px] sm:h-[82px] sm:w-[74px]"
              }
            />
          )}
          {(hasBothSpeakers || isMahdyarSpeaking) && (
            <CharacterPortraitBadge
              speaker="mahdyar"
              mood={mahdyarMood}
              active={isMahdyarSpeaking}
              typing={isTyping && isMahdyarSpeaking}
              sizeClass={
                inlineMode
                  ? "h-[98px] w-[90px] sm:h-[120px] sm:w-[110px]"
                  : "h-[68px] w-[62px] sm:h-[82px] sm:w-[74px]"
              }
            />
          )}
        </div>
      )}

      {/* حباب گفت‌وگوی تایپی (لمس = نمایش فوری خط کامل) */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          unlockDialogueAudio();
          if (isTyping) setCharCount(fullChars.length);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (isTyping) setCharCount(fullChars.length);
          }
        }}
        className={`relative cursor-pointer rounded-2xl border-2 px-3 py-2.5 transition-colors ${
          isMahdyarSpeaking
            ? "border-teal-300 bg-teal-50/90"
            : "border-amber-300 bg-amber-50/85"
        }`}
      >
        {!extraContent && hasBothSpeakers && (
          <span
            className={`absolute -top-2 h-3.5 w-3.5 rotate-45 border-t-2 border-r-2 ${
              isMahdyarSpeaking
                ? "left-[32%] sm:left-[35%] border-teal-300 bg-teal-50"
                : "right-[32%] sm:right-[35%] border-amber-300 bg-amber-50"
            }`}
          />
        )}

        <div className="mb-1 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] sm:text-[10.5px] font-black ${
              isMahdyarSpeaking ? "bg-teal-600 text-white" : "bg-emerald-700 text-amber-50"
            }`}
          >
            <span>{isMahdyarSpeaking ? "مهدیار" : "بابا دانا"}</span>
          </span>

          {hasMultipleLines && (
            <div className="flex items-center gap-1">
              {lines.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === safeIdx
                      ? isMahdyarSpeaking
                        ? "w-4 bg-teal-600"
                        : "w-4 bg-amber-500"
                      : i < safeIdx
                      ? "w-1.5 bg-emerald-400"
                      : "w-1.5 bg-slate-300"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <p
          className={`min-h-[44px] font-bold text-slate-800 ${
            inlineMode ? "text-[13px] sm:text-[14px] leading-7" : "text-[11.5px] sm:text-[12.5px] leading-5 sm:leading-6"
          }`}
        >
          {visibleText}
          {isTyping && (
            <span className="mr-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-amber-500 align-middle" />
          )}
        </p>

        {isTyping && (
          <span className="mt-0.5 block text-left text-[9px] font-bold text-slate-400">
            {"لمس کن تا کامل بیاد"}
          </span>
        )}
      </div>

      {/* نکته کلیدی فقط وقتی روی آخرین خط هستیم نمایش داده می‌شود تا شلوغ نشود */}
      {tip && !extraContent && isLastLine && !isTyping && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10.5px] sm:text-[11px] font-black leading-4.5 text-amber-950">
          {"💡 "}
          {tip}
        </div>
      )}

      {extraContent && <div className="pt-0.5">{extraContent}</div>}

      {/* دکمه‌های حرکتی */}
      {(showPrimaryBtn || showSecondaryBtn) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {showSecondaryBtn && (
            <button
              type="button"
              onClick={handleSecondaryClick}
              className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-[11px] sm:text-xs font-black text-slate-700 transition hover:bg-slate-200 active:scale-95"
            >
              {secondaryBtnText}
            </button>
          )}
          {showPrimaryBtn && (
            <button
              type="button"
              onClick={handlePrimaryClick}
              className={`flex-1 rounded-xl px-3.5 py-2 text-[11.5px] sm:text-xs font-black text-white shadow-md transition hover:brightness-110 active:scale-95 ${
                isMahdyarSpeaking
                  ? "bg-gradient-to-l from-teal-600 to-sky-700"
                  : "bg-gradient-to-l from-emerald-600 to-teal-700"
              }`}
            >
              {primaryBtnText}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function SageGuideOverlay({
  message,
  sceneKey,
  dialogueLines,
  speaker = "baba",
  mood = "warm",
  badge = "بابا دانا",
  title,
  tip,
  stepLabel,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  onDismiss,
  minimized = false,
  onRestore,
  minimizedLabel = "بابا دانا",
  minimizedClassName,
  bottomOffsetClass,
  extraContent,
  compact = false,
  backdrop = false,
  centered = false,
  targetPoint = null,
}: SageGuideProps) {
  const babaMiniCandidates = useMemo(() => getCharacterImageCandidates("baba", "welcome"), []);
  const mahdyarMiniCandidates = useMemo(() => getCharacterImageCandidates("mahdyar", "curious"), []);
  const babaMiniUrl = useCleanCharacterCutout(babaMiniCandidates);
  const mahdyarMiniUrl = useCleanCharacterCutout(mahdyarMiniCandidates);

  const overlayContainerRef = useRef<HTMLDivElement | null>(null);
  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const [arrowGeom, setArrowGeom] = useState<{
    sx: number;
    sy: number;
    cx: number;
    cy: number;
    ex: number;
    ey: number;
    angleDeg: number;
    tx: number;
    ty: number;
    radius: number;
  } | null>(null);

  useEffect(() => {
    if (!centered || !targetPoint || minimized) {
      setArrowGeom(null);
      return;
    }

    const computeArrow = () => {
      const container = overlayContainerRef.current;
      const card = cardWrapRef.current;
      if (!container || !card) return;

      const stageW = container.clientWidth || 1;
      const stageH = container.clientHeight || 1;
      const cardCenterX = card.offsetLeft + card.offsetWidth / 2;
      const cardCenterY = card.offsetTop + card.offsetHeight / 2;
      const halfW = card.offsetWidth / 2;
      const halfH = card.offsetHeight / 2;

      const tx = Math.max(20, Math.min(stageW - 20, targetPoint.x));
      const ty = Math.max(20, Math.min(stageH - 20, targetPoint.y));
      const radius = targetPoint.radius ?? 34;

      const dx = tx - cardCenterX;
      const dy = ty - cardCenterY;
      const dist = Math.hypot(dx, dy);
      if (dist < 12) {
        setArrowGeom(null);
        return;
      }

      const ux = dx / dist;
      const uy = dy / dist;

      const scaleX = Math.abs(ux) > 0.001 ? halfW / Math.abs(ux) : 9999;
      const scaleY = Math.abs(uy) > 0.001 ? halfH / Math.abs(uy) : 9999;
      const edgeT = Math.min(scaleX, scaleY) + 6;
      const sx = cardCenterX + ux * edgeT;
      const sy = cardCenterY + uy * edgeT;

      const endOffset = Math.min(dist * 0.45, radius + 10);
      const ex = tx - ux * endOffset;
      const ey = ty - uy * endOffset;

      const midX = (sx + ex) / 2;
      const midY = (sy + ey) / 2;
      const perpX = -uy;
      const perpY = ux;
      const bend = Math.min(34, dist * 0.14) * (dx >= 0 ? -1 : 1);
      const cx = midX + perpX * bend;
      const cy = midY + perpY * bend;

      const angleDeg = (Math.atan2(ey - cy, ex - cx) * 180) / Math.PI;
      setArrowGeom({ sx, sy, cx, cy, ex, ey, angleDeg, tx, ty, radius });
    };

    const rafId = window.requestAnimationFrame(computeArrow);
    window.addEventListener("resize", computeArrow);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", computeArrow);
    };
  }, [centered, targetPoint, minimized, message, title, extraContent, sceneKey]);

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => {
          unlockDialogueAudio();
          onRestore?.();
        }}
        title="باز کردن گفت‌وگوی بابا دانا و مهدیار"
        className={
          minimizedClassName ||
          "fixed bottom-[82px] lg:bottom-4 left-2.5 z-[60] flex items-center gap-1.5 rounded-2xl border-2 border-amber-400 bg-[#fffdf8]/98 px-2.5 py-1 shadow-[0_8px_24px_rgba(15,23,42,0.28)] ring-2 ring-amber-300/60 transition hover:scale-105 active:scale-95"
        }
      >
        <span className="flex flex-col items-end leading-tight">
          <span className="text-[10.5px] font-black text-amber-950">{minimizedLabel}</span>
          <span className="text-[8.5px] font-bold text-teal-700">{"با مهدیار"}</span>
        </span>
        <span className="flex items-center -space-x-2 space-x-reverse">
          {babaMiniUrl ? (
            <img
              src={babaMiniUrl}
              alt="بابا دانا"
              className="h-8 w-8 rounded-full border border-amber-300 bg-emerald-950 object-contain object-top"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-300 bg-amber-100 text-sm">{"👴"}</span>
          )}
          {mahdyarMiniUrl ? (
            <img
              src={mahdyarMiniUrl}
              alt="مهدیار"
              className="h-7 w-7 rounded-full border border-teal-300 bg-teal-950 object-contain object-top"
            />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-teal-300 bg-teal-800">
              <MahdyarFallbackSvg mood="curious" size={26} />
            </span>
          )}
        </span>
      </button>
    );
  }

  if (centered) {
    const isTargetLeft = Boolean(targetPoint && targetPoint.x < 240);
    const isTargetBottom = Boolean(targetPoint && targetPoint.y > 230);
    const shiftClass = isTargetLeft
      ? "translate-x-8 sm:translate-x-12 -translate-y-1"
      : isTargetBottom
      ? "-translate-y-5 sm:-translate-y-8"
      : "";

    return (
      <div
        ref={overlayContainerRef}
        dir="rtl"
        className="fixed inset-0 z-[65] pointer-events-none overflow-hidden"
      >
        {backdrop && (
          <div className="absolute inset-0 bg-slate-950/50 transition-opacity" />
        )}

        {arrowGeom && (
          <>
            <div
              style={{
                left: `${arrowGeom.tx}px`,
                top: `${arrowGeom.ty}px`,
                width: `${arrowGeom.radius * 2}px`,
                height: `${arrowGeom.radius * 2}px`,
                transform: "translate(-50%, -50%)",
              }}
              className="pointer-events-none absolute z-20 rounded-full border-2 border-amber-300 bg-amber-300/15 shadow-[0_0_26px_rgba(251,191,36,0.95)]"
            >
              <span className="absolute inset-0 rounded-full border-2 border-amber-200 animate-ping opacity-80" />
              {targetPoint?.label && (
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200 bg-slate-950/90 px-2.5 py-0.5 text-[10px] font-black text-amber-300 shadow-md">
                  {targetPoint.label}
                </span>
              )}
            </div>

            <svg
              className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <filter id="sageArrowGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#f59e0b" floodOpacity="0.95" />
                </filter>
              </defs>
              <path
                d={`M ${arrowGeom.sx} ${arrowGeom.sy} Q ${arrowGeom.cx} ${arrowGeom.cy} ${arrowGeom.ex} ${arrowGeom.ey}`}
                fill="none"
                stroke="#0f172a"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d={`M ${arrowGeom.sx} ${arrowGeom.sy} Q ${arrowGeom.cx} ${arrowGeom.cy} ${arrowGeom.ex} ${arrowGeom.ey}`}
                fill="none"
                stroke="#fde047"
                strokeWidth="4.5"
                strokeDasharray="10 6"
                strokeLinecap="round"
                filter="url(#sageArrowGlow)"
              />
              <g
                transform={`translate(${arrowGeom.ex}, ${arrowGeom.ey}) rotate(${arrowGeom.angleDeg})`}
                filter="url(#sageArrowGlow)"
              >
                <polygon
                  points="12,0 -10,-10 -5,0 -10,10"
                  fill="#fde047"
                  stroke="#0f172a"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
          </>
        )}

        <div className="absolute inset-0 z-40 flex items-center justify-center p-2 sm:p-3">
          <div
            ref={cardWrapRef}
            className={`pointer-events-auto w-full max-w-[395px] sm:max-w-[460px] transition-transform duration-300 ${shiftClass}`}
          >
            <DialogueStageCard
              sceneKey={sceneKey}
              dialogueLines={dialogueLines}
              message={message}
              speaker={speaker}
              mood={mood}
              badge={badge}
              title={title}
              tip={tip}
              stepLabel={stepLabel}
              actionLabel={actionLabel}
              onAction={onAction}
              secondaryLabel={secondaryLabel}
              onSecondary={onSecondary}
              onDismiss={onDismiss}
              extraContent={extraContent}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {backdrop && (
        <div
          onClick={onDismiss}
          className="fixed inset-0 z-[55] bg-slate-950/45 transition-opacity"
        />
      )}

      <div
        dir="rtl"
        className={`fixed z-[60] left-2 right-2 mx-auto sm:mx-0 sm:right-auto ${
          bottomOffsetClass ||
          (compact
            ? "bottom-[82px] lg:bottom-4 sm:left-3 max-w-[460px] sm:w-[465px]"
            : "bottom-[84px] lg:bottom-4 sm:left-4 max-w-[480px] sm:w-[495px]")
        }`}
      >
        <DialogueStageCard
          sceneKey={sceneKey}
          dialogueLines={dialogueLines}
          message={message}
          speaker={speaker}
          mood={mood}
          badge={badge}
          title={title}
          tip={tip}
          stepLabel={stepLabel}
          actionLabel={actionLabel}
          onAction={onAction}
          secondaryLabel={secondaryLabel}
          onSecondary={onSecondary}
          onDismiss={onDismiss}
          extraContent={extraContent}
        />
      </div>
    </>
  );
}
