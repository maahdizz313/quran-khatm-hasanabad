"use client";

import React from "react";
import {
  CUSTOM_ARABIC_SWATCHES,
  CUSTOM_BG_SWATCHES,
  CUSTOM_TRANSLATION_SWATCHES,
  isColorLight,
  READER_PALETTES,
  type ReaderPalette,
  type ReaderPrefs,
} from "@/lib/reader-settings";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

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
    accentTheme === "emerald" ? "border-emerald-400/40" : "border-amber-400/40";
  const titleAccent =
    accentTheme === "emerald" ? "text-emerald-300" : "text-amber-300";

  return (
    <div
      className={`w-full max-h-[76dvh] overflow-y-auto rounded-2xl border ${borderAccent} bg-[#15092e]/96 p-3.5 shadow-[0_14px_35px_rgba(0,0,0,0.92)] backdrop-blur-xl space-y-3.5`}
    >
      {/* سربرگ */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className={`text-xs font-black ${titleAccent}`}>{title}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            title="بازنشانی تنظیمات"
            className="rounded-lg bg-white/5 px-2 py-0.5 text-[10px] font-bold text-purple-200 transition hover:bg-white/15 hover:text-white active:scale-90"
          >
            {"بازنشانی ↺"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن تنظیمات"
            className="rounded-lg bg-white/5 px-2 py-0.5 text-[11px] font-black text-purple-200 transition hover:bg-white/15 hover:text-white active:scale-90"
          >
            {"✕"}
          </button>
        </div>
      </div>

      {/* اسلایدر نواری اندازه متن عربی */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-amber-200">
            {"اندازه متن عربی"}
          </span>
          <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-black text-amber-300 tabular-nums">
            {PERSIAN_DIGITS(prefs.arabicSize)}
          </span>
        </div>

        <div dir="ltr" className="flex items-center gap-2">
          <button
            type="button"
            disabled={prefs.arabicSize <= 18}
            onClick={() =>
              onUpdatePrefs((p) => ({ ...p, arabicSize: Math.max(18, p.arabicSize - 1) }))
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-amber-400"
          >
            -
          </button>
          <input
            type="range"
            min={18}
            max={44}
            step={1}
            value={prefs.arabicSize}
            onChange={(e) =>
              onUpdatePrefs({ arabicSize: Number(e.target.value) })
            }
            aria-label="نوار تغییر اندازه متن عربی"
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-amber-400"
          />
          <button
            type="button"
            disabled={prefs.arabicSize >= 44}
            onClick={() =>
              onUpdatePrefs((p) => ({ ...p, arabicSize: Math.min(44, p.arabicSize + 1) }))
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-amber-400"
          >
            +
          </button>
        </div>
      </div>

      {/* کلید نمایش ترجمه فارسی */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <span className="text-xs font-black text-emerald-200">
          {"نمایش ترجمه فارسی"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={showTranslation}
          onClick={onToggleTranslation}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-300 ${
            showTranslation
              ? "border-emerald-400 bg-emerald-600"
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

      {/* اسلایدر نواری اندازه متن ترجمه */}
      {showTranslation && (
        <div className="space-y-1.5 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-purple-200">
              {"اندازه متن ترجمه"}
            </span>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-black text-emerald-300 tabular-nums">
              {PERSIAN_DIGITS(prefs.translationSize)}
            </span>
          </div>

          <div dir="ltr" className="flex items-center gap-2">
            <button
              type="button"
              disabled={prefs.translationSize <= 12}
              onClick={() =>
                onUpdatePrefs((p) => ({
                  ...p,
                  translationSize: Math.max(12, p.translationSize - 1),
                }))
              }
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-emerald-400"
            >
              -
            </button>
            <input
              type="range"
              min={12}
              max={24}
              step={1}
              value={prefs.translationSize}
              onChange={(e) =>
                onUpdatePrefs({ translationSize: Number(e.target.value) })
              }
              aria-label="نوار تغییر اندازه متن ترجمه"
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-emerald-400"
            />
            <button
              type="button"
              disabled={prefs.translationSize >= 24}
              onClick={() =>
                onUpdatePrefs((p) => ({
                  ...p,
                  translationSize: Math.min(24, p.translationSize + 1),
                }))
              }
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-black text-white transition active:scale-90 disabled:opacity-35 hover:border-emerald-400"
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* پالت‌های رنگی پیشنهادی مطالعه */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <span className="block text-xs font-black text-amber-200">
          {"🎨 پالت‌های رنگی پیشنهادی مطالعه"}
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
                    ? "border-amber-400 ring-2 ring-amber-400/40 scale-[1.02]"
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

      {/* انتخاب رنگ دلخواه مجزا (متن عربی، ترجمه، پس‌زمینه) */}
      <div className="space-y-2 border-t border-white/10 pt-2.5">
        <span className="block text-[11px] font-black text-purple-200">
          {"🖌️ انتخاب رنگ دلخواه مجزا"}
        </span>

        {/* رنگ متن عربی */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-200">{"متن عربی:"}</span>
          <div className="flex items-center gap-1.5">
            {CUSTOM_ARABIC_SWATCHES.map((sw) => {
              const selected = prefs.arabicColor.toLowerCase() === sw.color.toLowerCase();
              return (
                <button
                  key={sw.color}
                  type="button"
                  title={sw.label}
                  onClick={() =>
                    onUpdatePrefs({ paletteId: "custom", arabicColor: sw.color })
                  }
                  style={{ backgroundColor: sw.color }}
                  className={`h-5 w-5 rounded-full border transition active:scale-90 ${
                    selected
                      ? "border-amber-400 ring-2 ring-amber-400 scale-110"
                      : "border-white/35"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* رنگ ترجمه */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-200">{"متن ترجمه:"}</span>
          <div className="flex items-center gap-1.5">
            {CUSTOM_TRANSLATION_SWATCHES.map((sw) => {
              const selected = prefs.translationColor.toLowerCase() === sw.color.toLowerCase();
              return (
                <button
                  key={sw.color}
                  type="button"
                  title={sw.label}
                  onClick={() =>
                    onUpdatePrefs({ paletteId: "custom", translationColor: sw.color })
                  }
                  style={{ backgroundColor: sw.color }}
                  className={`h-5 w-5 rounded-full border transition active:scale-90 ${
                    selected
                      ? "border-emerald-400 ring-2 ring-emerald-400 scale-110"
                      : "border-white/35"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* رنگ پس‌زمینه */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-200">{"پس‌زمینه:"}</span>
          <div className="flex items-center gap-1.5">
            {CUSTOM_BG_SWATCHES.map((sw) => {
              const selected = prefs.bgColor.toLowerCase() === sw.bg.toLowerCase();
              const light = isColorLight(sw.bg);
              return (
                <button
                  key={sw.bg}
                  type="button"
                  title={sw.label}
                  onClick={() =>
                    onUpdatePrefs({
                      paletteId: "custom",
                      bgColor: sw.bg,
                      pageBgColor: sw.pageBg,
                      isLight: light,
                      accentColor: light ? "#9A6B26" : "#FBBF24",
                    })
                  }
                  style={{ backgroundColor: sw.bg }}
                  className={`h-5 w-5 rounded-full border transition active:scale-90 ${
                    selected
                      ? "border-amber-400 ring-2 ring-amber-400 scale-110"
                      : "border-white/40"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {extraContent}
    </div>
  );
}
