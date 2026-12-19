"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export type NooraThemeMode = "dark" | "light";
const THEME_STORAGE_KEY = "noora_app_theme_mode";

function applyNooraThemeDom(mode: NooraThemeMode) {
  if (typeof document === "undefined") return;
  const rootEl = document.documentElement;
  rootEl.dataset.theme = mode;
  rootEl.style.colorScheme = mode;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", mode === "light" ? "#EEF3F8" : "#06131E");
  }
  if (typeof window !== "undefined") {
    syncNativeTopInset(window.location.pathname || "", mode);
  }
}

function persistAndNotifyTheme(mode: NooraThemeMode) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent("noora-theme-change", { detail: { mode } }));
  } catch {}
}

export function applyNooraTheme(mode: NooraThemeMode, broadcast = true) {
  applyNooraThemeDom(mode);
  if (broadcast) {
    window.setTimeout(() => persistAndNotifyTheme(mode), 80);
  }
}

function syncNativeTopInset(path: string, mode: NooraThemeMode) {
  if (typeof window === "undefined") return;
  const nativeApi = (window as unknown as {
    NooraNative?: { setTopInsetMode?: (fullscreen: boolean, bgColorHex: string) => void };
  }).NooraNative;
  if (!nativeApi) return;
  document.documentElement.setAttribute("data-native-app", "true");
  document.documentElement.style.setProperty("--noora-native-top", "0px");
  const clean = (path || "").replace(/\/+$/, "");
  const isSafiran = clean === "/safiran" || clean.startsWith("/safiran/");
  const isShohada = clean === "/shohada" || clean.startsWith("/shohada/");
  const bg = isShohada ? "#61523b" : mode === "light" ? "#E6EEF6" : "#06131E";
  nativeApi.setTopInsetMode?.(isSafiran, bg);
}

export default function ThemeToggle() {
  const pathname = usePathname();
  const [mode, setMode] = useState<NooraThemeMode>("dark");
  const [animKey, setAnimKey] = useState(0);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const veilTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const initial: NooraThemeMode = saved === "light" ? "light" : "dark";
      setMode(initial);
      applyNooraThemeDom(initial);
      if ((window as unknown as { NooraNative?: unknown }).NooraNative) {
        document.documentElement.setAttribute("data-native-app", "true");
        document.documentElement.style.setProperty("--noora-native-top", "0px");
      }
    } catch {}

    return () => {
      if (veilTimerRef.current !== null) window.clearTimeout(veilTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const clean = (pathname || "").replace(/\/+$/, "");
    if (clean === "/shohada" || clean.startsWith("/shohada/")) {
      document.documentElement.dataset.routeShohada = "true";
    } else {
      delete document.documentElement.dataset.routeShohada;
    }
    if (clean === "/safiran" || clean.startsWith("/safiran/")) {
      document.documentElement.dataset.routeSafiran = "true";
    } else {
      delete document.documentElement.dataset.routeSafiran;
    }
    const activeMode: NooraThemeMode =
      document.documentElement.dataset.theme === "light" ? "light" : "dark";
    syncNativeTopInset(clean, activeMode);
  }, [pathname, mode]);

  // نمایش دکمه تغییر پوسته فقط در صفحه اصلی
  const cleanPath = (pathname || "").replace(/\/+$/, "");
  if (cleanPath !== "") {
    return null;
  }

  const toggleMode = () => {
    const prevMode = mode;
    const next: NooraThemeMode = prevMode === "dark" ? "light" : "dark";

    // ۱. فعال‌سازی لایه هم‌رنگ قبلی روی GPU بدون گرفتن اسکرین‌شات از صفحه
    const veil = veilRef.current;
    if (veil) {
      if (veilTimerRef.current !== null) window.clearTimeout(veilTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);

      veil.style.transition = "none";
      veil.style.backgroundColor = prevMode === "dark" ? "#06131E" : "#EEF3F8";
      veil.style.opacity = "0.86";
      veil.style.display = "block";
    }

    // ۲. تغییر آنی پوسته زیر لایه
    applyNooraThemeDom(next);
    setAnimKey((k) => k + 1);

    // ۳. محو کردن نرم لایه روی GPU در فریم بعدی
    rafRef.current = window.requestAnimationFrame(() => {
      if (veil) {
        veil.style.transition = "opacity 280ms cubic-bezier(0.22, 1, 0.36, 1)";
        veil.style.opacity = "0";
      }
      setMode(next);

      veilTimerRef.current = window.setTimeout(() => {
        if (veil) veil.style.display = "none";
      }, 300);
    });

    // ۴. ذخیره تنظیمات بعد از اتمام انیمیشن تا هیچ لگی ایجاد نشود
    window.setTimeout(() => {
      persistAndNotifyTheme(next);
    }, 310);
  };

  const isLight = mode === "light";

  return (
    <>
      <div
        ref={veilRef}
        aria-hidden="true"
        style={{
          display: "none",
          position: "fixed",
          inset: 0,
          zIndex: 9993,
          pointerEvents: "none",
          willChange: "opacity",
        }}
      />

      <button
        type="button"
        onClick={toggleMode}
        data-no-theme-invert="true"
        aria-label={isLight ? "حالت روشن (تغییر به تاریک)" : "حالت تاریک (تغییر به روشن)"}
        title={isLight ? "حالت روشن" : "حالت تاریک"}
        style={{
          position: "fixed",
          bottom: "calc(82px + env(safe-area-inset-bottom, 0px))",
          left: "14px",
          zIndex: 9995,
          willChange: "transform",
        }}
        className="noora-theme-btn flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/55 bg-[#06131E] text-amber-400 shadow-[0_6px_18px_rgba(0,0,0,0.42)] transition-transform duration-150 active:scale-90"
      >
        <span
          key={animKey}
          style={{ willChange: "transform, opacity" }}
          className={
            animKey > 0
              ? "noora-icon-spin flex items-center justify-center"
              : "flex items-center justify-center"
          }
        >
          {/* آیکون خورشید (حالت روشن) */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="noora-icon-sun hidden h-5 w-5"
          >
            <circle cx="12" cy="12" r="4" fill="currentColor" />
            <line x1="12" y1="2" x2="12" y2="4.5" />
            <line x1="12" y1="19.5" x2="12" y2="22" />
            <line x1="4.93" y1="4.93" x2="6.7" y2="6.7" />
            <line x1="17.3" y1="17.3" x2="19.07" y2="19.07" />
            <line x1="2" y1="12" x2="4.5" y2="12" />
            <line x1="19.5" y1="12" x2="22" y2="12" />
            <line x1="4.93" y1="19.07" x2="6.7" y2="17.3" />
            <line x1="17.3" y1="6.7" x2="19.07" y2="4.93" />
          </svg>

          {/* آیکون ماه (حالت تاریک) */}
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="noora-icon-moon h-5 w-5"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        </span>
      </button>
    </>
  );
}
