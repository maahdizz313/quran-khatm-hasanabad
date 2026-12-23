"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  applyLiveReaderFontVars,
  READER_PALETTES,
  type ReaderPalette,
  type ReaderPrefs,
} from "@/lib/reader-settings";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

function formatSizeLabel(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  const str = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return PERSIAN_DIGITS(str);
}

type Props = {
  title: string;
  accentTheme?: "amber" | "emerald";
  prefs: ReaderPrefs;
  showTranslation: boolean;
  onToggleTranslation: () => void;
  onUpdatePrefs: (updater: Partial<ReaderPrefs> | ((prev: ReaderPrefs) => ReaderPrefs)) => void;
  onApplyPalette: (palette: ReaderPalette) => void;
  onReset: () => void;
  onClose: () => void;
  extraContent?: React.ReactNode;
};

export default function ReaderSettingsPanel({
  title,
  accentTheme = "amber",
  prefs,
  showTranslation,
  onToggleTranslation,
  onUpdatePrefs,
  onApplyPalette,
  onReset,
  onClose,
  extraContent,
}: Props) {
  const borderAccent =
    accentTheme === "emerald" ? "border-emerald-500/40" : "border-amber-500/40";
  const titleAccent =
    accentTheme === "emerald" ? "text-emerald-500" : "text-amber-500";

  const [liveArabic, setLiveArabic] = useState<number>(prefs.arabicSize);
  const [liveTranslation, setLiveTranslation] = useState<number>(prefs.translationSize);
  const liveArabicRef = useRef<number>(prefs.arabicSize);
  const liveTranslationRef = useRef<number>(prefs.translationSize);
  const committedArabicRef = useRef<number>(prefs.arabicSize);
  const committedTranslationRef = useRef<number>(prefs.translationSize);
  const draggingRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const holdTargetRef = useRef<"arabic" | "translation" | null>(null);
  const holdChangedRef = useRef<boolean>(false);

  useEffect(() => {
    committedArabicRef.current = prefs.arabicSize;
    committedTranslationRef.current = prefs.translationSize;
    if (!draggingRef.current) {
      liveArabicRef.current = prefs.arabicSize;
      liveTranslationRef.current = prefs.translationSize;
      setLiveArabic(prefs.arabicSize);
      setLiveTranslation(prefs.translationSize);
    }
  }, [prefs.arabicSize, prefs.translationSize]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
      document.documentElement.removeAttribute("data-reader-dragging");
    };
  }, []);

  const setDraggingState = (isDragging: boolean) => {
    draggingRef.current = isDragging;
    if (typeof document !== "undefined") {
      if (isDragging) {
        document.documentElement.setAttribute("data-reader-dragging", "true");
      } else {
        document.documentElement.removeAttribute("data-reader-dragging");
      }
    }
  };

  const handleArabicLiveChange = (nextVal: number) => {
    const clamped = Math.round(Math.min(44, Math.max(18, nextVal)) * 10) / 10;
    liveArabicRef.current = clamped;
    setLiveArabic(clamped);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      applyLiveReaderFontVars(liveArabicRef.current, liveTranslationRef.current);
    });
  };

  const commitArabicSize = (finalVal: number) => {
    const clamped = Math.round(Math.min(44, Math.max(18, finalVal)) * 10) / 10;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setDraggingState(false);
    liveArabicRef.current = clamped;
    setLiveArabic(clamped);
    applyLiveReaderFontVars(clamped, liveTranslationRef.current);
    if (clamped !== committedArabicRef.current) {
      committedArabicRef.current = clamped;
      onUpdatePrefs({ arabicSize: clamped });
    }
  };

  const handleTranslationLiveChange = (nextVal: number) => {
    const clamped = Math.round(Math.min(24, Math.max(12, nextVal)) * 10) / 10;
    liveTranslationRef.current = clamped;
    setLiveTranslation(clamped);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      applyLiveReaderFontVars(liveArabicRef.current, liveTranslationRef.current);
    });
  };

  const commitTranslationSize = (finalVal: number) => {
    const clamped = Math.round(Math.min(24, Math.max(12, finalVal)) * 10) / 10;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setDraggingState(false);
    liveTranslationRef.current = clamped;
    setLiveTranslation(clamped);
    applyLiveReaderFontVars(liveArabicRef.current, clamped);
    if (clamped !== committedTranslationRef.current) {
      committedTranslationRef.current = clamped;
      onUpdatePrefs({ translationSize: clamped });
    }
  };

  const stopHoldStep = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    const target = holdTargetRef.current;
    const changed = holdChangedRef.current;
    holdTargetRef.current = null;
    holdChangedRef.current = false;
    setDraggingState(false);

    if (changed && target === "arabic") {
      const finalArabic = liveArabicRef.current;
      if (finalArabic !== committedArabicRef.current) {
        committedArabicRef.current = finalArabic;
        onUpdatePrefs({ arabicSize: finalArabic });
      }
    } else if (changed && target === "translation") {
      const finalTrans = liveTranslationRef.current;
      if (finalTrans !== committedTranslationRef.current) {
        committedTranslationRef.current = finalTrans;
        onUpdatePrefs({ translationSize: finalTrans });
      }
    }
  };

  const startHoldStep = (target: "arabic" | "translation", delta: number) => {
    stopHoldStep();
    holdTargetRef.current = target;
    holdChangedRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      setDraggingState(true);
      holdIntervalRef.current = window.setInterval(() => {
        if (target === "arabic") {
          const next =
            Math.round(Math.min(44, Math.max(18, liveArabicRef.current + delta * 0.4)) * 10) / 10;
          if (next === liveArabicRef.current) return;
          liveArabicRef.current = next;
          holdChangedRef.current = true;
          setLiveArabic(next);
          applyLiveReaderFontVars(next, liveTranslationRef.current);
        } else {
          const next =
            Math.round(Math.min(24, Math.max(12, liveTranslationRef.current + delta * 0.25)) * 10) / 10;
          if (next === liveTranslationRef.current) return;
          liveTranslationRef.current = next;
          holdChangedRef.current = true;
          setLiveTranslation(next);
          applyLiveReaderFontVars(liveArabicRef.current, next);
        }
      }, 40);
    }, 240);
  };

  return (
    <div
      className={`w-full max-h-[76dvh] overflow-y-auto rounded-2xl border ${borderAccent} bg-[#06131E]/96 p-3.5 shadow-[0_14px_35px_rgba(0,0,0,0.92)] backdrop-blur-md space-y-3.5`}
    >
      {/* سربرگ */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className={`text-xs font-black ${titleAccent}`}>{title}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            title="بازنشانی تنظیمات"
            className="rounded-lg bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-200 transition hover:bg-white/15 hover:text-white active:scale-90"
          >
            {"بازنشانی ↺"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن تنظیمات"
            className="rounded-lg bg-white/5 px-2 py-0.5 text-[11px] font-black text-slate-200 transition hover:bg-white/15 hover:text-white active:scale-90"
          >
            {"✕"}
          </button>
        </div>
      </div>

      {/* اسلایدر پیوسته اندازه متن عربی */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-amber-500">
            {"اندازه متن عربی"}
          </span>
          <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-black text-amber-500 tabular-nums">
            {formatSizeLabel(liveArabic)}
          </span>
        </div>

        <div dir="ltr" className="flex items-center gap-2">
          <button
            type="button"
            disabled={liveArabic <= 18}
            onPointerDown={() => startHoldStep("arabic", -1)}
            onPointerUp={stopHoldStep}
            onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
            onClick={() =>
              commitArabicSize(Math.max(18, Math.round((liveArabic - 1) * 10) / 10))
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-amber-500"
          >
            -
          </button>
          <input
            type="range"
            min={18}
            max={44}
            step={0.1}
            value={liveArabic}
            onPointerDown={() => setDraggingState(true)}
            onChange={(e) => handleArabicLiveChange(Number(e.target.value))}
            onPointerUp={(e) => commitArabicSize(Number((e.target as HTMLInputElement).value))}
            onTouchEnd={(e) => commitArabicSize(Number((e.target as HTMLInputElement).value))}
            onBlur={(e) => commitArabicSize(Number(e.target.value))}
            aria-label="نوار تغییر پیوسته اندازه متن عربی"
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-amber-500 touch-pan-x"
          />
          <button
            type="button"
            disabled={liveArabic >= 44}
            onPointerDown={() => startHoldStep("arabic", 1)}
            onPointerUp={stopHoldStep}
            onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
            onClick={() =>
              commitArabicSize(Math.min(44, Math.round((liveArabic + 1) * 10) / 10))
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-amber-500"
          >
            +
          </button>
        </div>
      </div>

      {/* کلید نمایش ترجمه فارسی */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <span className="text-xs font-black text-emerald-500">
          {"نمایش ترجمه فارسی"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={showTranslation}
          onClick={onToggleTranslation}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-300 ${
            showTranslation
              ? "border-emerald-500 bg-emerald-500"
              : "border-white/20 bg-white/10"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-300 ${
              showTranslation ? "-translate-x-6" : "-translate-x-1"
            }`}
          />
        </button>
      </div>

      {/* اسلایدر پیوسته اندازه متن ترجمه */}
      {showTranslation && (
        <div className="space-y-1.5 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-200">
              {"اندازه متن ترجمه"}
            </span>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-black text-emerald-500 tabular-nums">
              {formatSizeLabel(liveTranslation)}
            </span>
          </div>

          <div dir="ltr" className="flex items-center gap-2">
            <button
              type="button"
              disabled={liveTranslation <= 12}
              onPointerDown={() => startHoldStep("translation", -1)}
              onPointerUp={stopHoldStep}
              onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
              onClick={() =>
                commitTranslationSize(Math.max(12, Math.round((liveTranslation - 1) * 10) / 10))
              }
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-emerald-500"
            >
              -
            </button>
            <input
              type="range"
              min={12}
              max={24}
              step={0.1}
              value={liveTranslation}
              onPointerDown={() => setDraggingState(true)}
              onChange={(e) => handleTranslationLiveChange(Number(e.target.value))}
              onPointerUp={(e) => commitTranslationSize(Number((e.target as HTMLInputElement).value))}
              onTouchEnd={(e) => commitTranslationSize(Number((e.target as HTMLInputElement).value))}
              onBlur={(e) => commitTranslationSize(Number(e.target.value))}
              aria-label="نوار تغییر پیوسته اندازه متن ترجمه"
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-emerald-500 touch-pan-x"
            />
            <button
              type="button"
              disabled={liveTranslation >= 24}
              onPointerDown={() => startHoldStep("translation", 1)}
              onPointerUp={stopHoldStep}
              onPointerLeave={stopHoldStep}
            onPointerCancel={stopHoldStep}
              onClick={() =>
                commitTranslationSize(Math.min(24, Math.round((liveTranslation + 1) * 10) / 10))
              }
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-emerald-500"
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* انتخاب پالت رنگی مطالعه */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <span className="block text-xs font-black text-amber-500">
          {"🎨 انتخاب پالت رنگی مطالعه"}
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {READER_PALETTES.map((pal) => {
            const active = prefs.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => onApplyPalette(pal)}
                style={{ backgroundColor: pal.bgColor }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2 py-2 text-center transition active:scale-95 ${
                  active
                    ? "border-amber-500 ring-2 ring-amber-500/40 scale-[1.02]"
                    : "border-white/20 opacity-90 hover:opacity-100"
                }`}
              >
                <span
                  className="text-xs font-black leading-none"
                  style={{ color: pal.arabicColor }}
                >
                  {"بِسْمِ اللَّهِ"}
                </span>
                <span
                  className="text-[9.5px] font-bold"
                  style={{ color: pal.translationColor }}
                >
                  {pal.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {extraContent}
    </div>
  );
}
