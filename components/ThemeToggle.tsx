"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export type NooraThemeMode = "dark" | "light";
const THEME_STORAGE_KEY = "noora_app_theme_mode";

export function applyNooraTheme(mode: NooraThemeMode, broadcast = true) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {}

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", mode === "light" ? "#FFFDF8" : "#06131E");
  }

  if (broadcast) {
    window.dispatchEvent(new CustomEvent("noora-theme-change", { detail: { mode } }));
  }
}

export default function ThemeToggle() {
  const pathname = usePathname();
  const [mode, setMode] = useState<NooraThemeMode>("dark");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const initial: NooraThemeMode = saved === "light" ? "light" : "dark";
      setMode(initial);
      applyNooraTheme(initial, false);
    } catch {}
  }, []);

  const cleanPath = (pathname || "").replace(/\/+$/, "");
  if (cleanPath === "/safiran" || cleanPath.startsWith("/safiran/")) {
    return null;
  }

  const toggleMode = () => {
    const next: NooraThemeMode = mode === "dark" ? "light" : "dark";
    setMode(next);
    applyNooraTheme(next, true);
  };

  return (
    <button
      type="button"
      onClick={toggleMode}
      data-no-theme-invert="true"
      aria-label={mode === "light" ? "حالت روشن (تغییر به تاریک)" : "حالت تاریک (تغییر به روشن)"}
      title={mode === "light" ? "حالت روشن" : "حالت تاریک"}
      style={{ position: "fixed", top: "12px", left: "12px", zIndex: 9995 }}
      className="noora-theme-btn flex h-9 w-9 items-center justify-center rounded-full border border-amber-500/55 bg-[#06131E]/95 text-amber-400 shadow-[0_4px_16px_rgba(0,0,0,0.45)] backdrop-blur-md transition-transform duration-200 hover:scale-105 active:scale-90"
    >
      {/* آیکون خورشید (نمایش در حالت روشن) */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="noora-icon-sun hidden h-4 w-4"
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

      {/* آیکون ماه (نمایش در حالت تاریک) */}
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="noora-icon-moon h-4 w-4"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    </button>
  );
}
