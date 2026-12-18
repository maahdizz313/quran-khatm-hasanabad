"use client";

import { useCallback, useEffect, useState } from "react";

export type ReaderPalette = {
  id: string;
  name: string;
  pageBgColor: string;
  bgColor: string;
  arabicColor: string;
  translationColor: string;
  accentColor: string;
  isLight: boolean;
};

export type ReaderPrefs = {
  arabicSize: number;
  translationSize: number;
  paletteId: string;
  pageBgColor: string;
  bgColor: string;
  arabicColor: string;
  translationColor: string;
  accentColor: string;
  isLight: boolean;
};

export const READER_STORAGE_KEY = "noora_reader_prefs_v1";

export const READER_PALETTES: ReaderPalette[] = [
  {
    id: "noora_tricolor",
    name: "نورا (سه‌رنگ)",
    bgColor: "#06131E",
    pageBgColor: "#06131E",
    arabicColor: "#F59E0B",
    translationColor: "#10B981",
    accentColor: "#F59E0B",
    isLight: false,
  },
  {
    id: "noora_mishkat",
    name: "نورا (مشکات)",
    bgColor: "#06131E",
    pageBgColor: "#06131E",
    arabicColor: "#F59E0B",
    translationColor: "#10B981",
    accentColor: "#F59E0B",
    isLight: false,
  },
  {
    id: "night",
    name: "شبِ آرام",
    pageBgColor: "#06131E",
    bgColor: "#120826",
    arabicColor: "#FFFFFF",
    translationColor: "#E9D5FF",
    accentColor: "#F59E0B",
    isLight: false,
  },
  {
    id: "parchment",
    name: "مصحف کاهی",
    pageBgColor: "#ECE0C8",
    bgColor: "#F8F1E3",
    arabicColor: "#1E150B",
    translationColor: "#523E27",
    accentColor: "#9A6B26",
    isLight: true,
  },
  {
    id: "day",
    name: "سپیدِ روز",
    pageBgColor: "#F1F5F9",
    bgColor: "#FCFBF8",
    arabicColor: "#0F172A",
    translationColor: "#334155",
    accentColor: "#B45309",
    isLight: true,
  },
  {
    id: "haram",
    name: "سبزِ حرم",
    pageBgColor: "#061711",
    bgColor: "#0C261D",
    arabicColor: "#F8FAFC",
    translationColor: "#A7F3D0",
    accentColor: "#10B981",
    isLight: false,
  },
  {
    id: "turquoise",
    name: "فیروزه‌ای",
    pageBgColor: "#06131C",
    bgColor: "#0B202E",
    arabicColor: "#FFFFFF",
    translationColor: "#BAE6FD",
    accentColor: "#38BDF8",
    isLight: false,
  },
  {
    id: "oled",
    name: "مشکی مطلق",
    pageBgColor: "#000000",
    bgColor: "#050505",
    arabicColor: "#F3F4F6",
    translationColor: "#D1D5DB",
    accentColor: "#F59E0B",
    isLight: false,
  },
];

export const CUSTOM_BG_SWATCHES = [
  { label: "شب بنفش", bg: "#120826", pageBg: "#06131E" },
  { label: "مشکی مطلق", bg: "#050505", pageBg: "#000000" },
  { label: "سبز حرم", bg: "#0C261D", pageBg: "#061711" },
  { label: "لاجوردی", bg: "#0B202E", pageBg: "#06131C" },
  { label: "کاهی مصحف", bg: "#F8F1E3", pageBg: "#ECE0C8" },
  { label: "سفید خالص", bg: "#FFFFFF", pageBg: "#F1F5F9" },
  { label: "کرم ملایم", bg: "#FEFCE8", pageBg: "#FEF9C3" },
];

export const CUSTOM_ARABIC_SWATCHES = [
  { label: "سفید درخشان", color: "#FFFFFF" },
  { label: "طلایی روشن", color: "#F59E0B" },
  { label: "سبز روشن", color: "#A7F3D0" },
  { label: "آسمانی", color: "#BAE6FD" },
  { label: "مرکب قهوه‌ای", color: "#1E150B" },
  { label: "سرمه‌ای تیره", color: "#0F172A" },
  { label: "سبز تیره", color: "#14532D" },
];

export const CUSTOM_TRANSLATION_SWATCHES = [
  { label: "یاسی ملایم", color: "#E9D5FF" },
  { label: "نقره‌ای", color: "#CBD5E1" },
  { label: "نعنایی", color: "#A7F3D0" },
  { label: "کهربایی روشن", color: "#F59E0B" },
  { label: "قهوه‌ای گرم", color: "#523E27" },
  { label: "طوسی تیره", color: "#334155" },
  { label: "مشکی ملایم", color: "#1E293B" },
];

export const DEFAULT_READER_PREFS: ReaderPrefs = {
  arabicSize: 26,
  translationSize: 15,
  paletteId: "night",
  pageBgColor: READER_PALETTES[0].pageBgColor,
  bgColor: READER_PALETTES[0].bgColor,
  arabicColor: READER_PALETTES[0].arabicColor,
  translationColor: READER_PALETTES[0].translationColor,
  accentColor: READER_PALETTES[0].accentColor,
  isLight: false,
};

export function isColorLight(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 145;
}


export function applyLiveReaderFontVars(arabicSize: number, translationSize: number) {
  if (typeof document === "undefined") return;
  const surfaces = document.querySelectorAll<HTMLElement>('[data-reader-surface="true"]');
  const targets = surfaces.length > 0 ? Array.from(surfaces) : [document.documentElement];
  const aVal = `${arabicSize.toFixed(2)}px`;
  const nVal = `${Math.max(15, arabicSize * 0.72).toFixed(2)}px`;
  const tVal = `${translationSize.toFixed(2)}px`;
  for (const el of targets) {
    el.style.setProperty("--reader-arabic-size", aVal);
    el.style.setProperty("--reader-arabic-num-size", nVal);
    el.style.setProperty("--reader-translation-size", tVal);
  }
}

export function useReaderPrefs() {
  const [prefs, setPrefs] = useState<ReaderPrefs>(DEFAULT_READER_PREFS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(READER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setPrefs((prev) => ({
          ...prev,
          ...parsed,
          arabicSize: Math.round(Math.min(44, Math.max(18, Number(parsed.arabicSize) || prev.arabicSize)) * 10) / 10,
          translationSize: Math.round(Math.min(24, Math.max(12, Number(parsed.translationSize) || prev.translationSize)) * 10) / 10,
        }));
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  const updatePrefs = useCallback((updater: Partial<ReaderPrefs> | ((prev: ReaderPrefs) => ReaderPrefs)) => {
    setPrefs((prev) => {
      const rawNext = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      const next = {
        ...rawNext,
        arabicSize: Math.round(Math.min(44, Math.max(18, rawNext.arabicSize)) * 10) / 10,
        translationSize: Math.round(Math.min(24, Math.max(12, rawNext.translationSize)) * 10) / 10,
      };
      applyLiveReaderFontVars(next.arabicSize, next.translationSize);
      try {
        window.localStorage.setItem(READER_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const applyPalette = useCallback(
    (palette: ReaderPalette) => {
      updatePrefs((prev) => ({
        ...prev,
        paletteId: palette.id,
        pageBgColor: palette.pageBgColor,
        bgColor: palette.bgColor,
        arabicColor: palette.arabicColor,
        translationColor: palette.translationColor,
        accentColor: palette.accentColor,
        isLight: palette.isLight,
      }));
    },
    [updatePrefs]
  );

  const resetPrefs = useCallback(() => {
    updatePrefs(DEFAULT_READER_PREFS);
  }, [updatePrefs]);

  useEffect(() => {
    applyLiveReaderFontVars(prefs.arabicSize, prefs.translationSize);
  }, [prefs.arabicSize, prefs.translationSize]);

  return { prefs, hydrated, updatePrefs, applyPalette, resetPrefs };
}
