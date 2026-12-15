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
    metaTheme.setAttribute("content", mode === "light" ? "#F4EFE6" : "#06131E");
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
    window.setTimeout(() => persistAndNotifyTheme(mode), 50);
  }
}

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
};

export default function ThemeToggle() {
  const pathname = usePathname();
  const [mode, setMode] = useState<NooraThemeMode>("dark");
  const [animKey, setAnimKey] = useState(0);
  const [veilMode, setVeilMode] = useState<NooraThemeMode | null>(null);
  const veilTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const initial: NooraThemeMode = saved === "light" ? "light" : "dark";
      setMode(initial);
      applyNooraThemeDom(initial);
    } catch {}

    return () => {
      if (veilTimerRef.current !== null) {
        window.clearTimeout(veilTimerRef.current);
      }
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
  }, [pathname]);

  // نمایش دکمه تغییر پوسته فقط در صفحه اصلی
  const cleanPath = (pathname || "").replace(/\/+$/, "");
  if (cleanPath !== "") {
    return null;
  }

  const toggleMode = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: NooraThemeMode = mode === "dark" ? "light" : "dark";
    const btnRect = e.currentTarget.getBoundingClientRect();
    const originX = Math.round(btnRect.left + btnRect.width / 2);
    const originY = Math.round(btnRect.top + btnRect.height / 2);
    const endRadius = Math.ceil(
      Math.hypot(
        Math.max(originX, window.innerWidth - originX),
        Math.max(originY, window.innerHeight - originY)
      )
    );

    setAnimKey((k) => k + 1);

    const docWithVt = document as Document & {
      startViewTransition?: (cb: () => void) => ViewTransitionLike;
    };
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (typeof docWithVt.startViewTransition === "function" && !prefersReducedMotion) {
      try {
        const transition = docWithVt.startViewTransition(() => {
          applyNooraThemeDom(next);
          setMode(next);
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${originX}px ${originY}px)`,
                  `circle(${endRadius}px at ${originX}px ${originY}px)`,
                ],
              },
              {
                duration: 460,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              }
            );
          })
          .catch(() => {});
      } catch {
        applyNooraThemeDom(next);
        setMode(next);
      }
    } else {
      // انیمیشن جایگزین فوق‌سبک GPU برای WebViewهای قدیمی‌تر
      applyNooraThemeDom(next);
      setMode(next);
      setVeilMode(next);
      if (veilTimerRef.current !== null) {
        window.clearTimeout(veilTimerRef.current);
      }
      veilTimerRef.current = window.setTimeout(() => {
        setVeilMode(null);
      }, 320);
    }

    // ذخیره در حافظه و اطلاع به بخش قرآن/ادعیه بعد از شروع انیمیشن تا هیچ لگی ایجاد نشود
    window.setTimeout(() => {
      persistAndNotifyTheme(next);
    }, 60);
  };

  const isLight = mode === "light";

  return (
    <>
      {veilMode !== null && (
        <div
          aria-hidden="true"
          className="noora-theme-veil pointer-events-none fixed inset-0 z-[9994]"
          style={{
            backgroundColor: veilMode === "light" ? "#F4EFE6" : "#06131E",
          }}
        />
      )}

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
        className="noora-theme-btn flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/55 bg-[#06131E]/95 text-amber-400 shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-transform duration-200 hover:scale-105 active:scale-90"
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
