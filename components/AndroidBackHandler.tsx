"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { consumeSuppressedPopState, dispatchTopBackHandler, isNativeAndroidShell } from "@/lib/back-navigation";
import { safiranMusic } from "@/lib/safiran/safiranMusic";

export default function AndroidBackHandler() {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef<string>(pathname || "/");
  const lastExitPromptRef = useRef<number>(0);
  const exitToastTimerRef = useRef<number | null>(null);
  const [showExitToast, setShowExitToast] = useState(false);

  useEffect(() => {
    const current = pathname || "/";
    pathnameRef.current = current;
    const clean = current.replace(/\/+$/, "");
    if (clean !== "/safiran" && !clean.startsWith("/safiran/")) {
      safiranMusic.stop();
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleGlobalBack = (): boolean => {
      // 1. بستن کادر، کشو یا زیرصفحه باز (مثل جزئیات و وصیت‌نامه شهید، تنظیمات قرآن/ادعیه، بزرگ‌نمایی عکس و...)
      if (dispatchTopBackHandler()) {
        return true;
      }

      // 2. اگر در صفحات فرعی (مثل تقویم، شهدا، قرآن، ادعیه، ختم و...) هستیم، بازگشت به صفحه اصلی
      const rawPath = pathnameRef.current || window.location.pathname || "/";
      const normalized = rawPath.replace(/\/+$/, "") || "/";
      if (normalized !== "/") {
        safiranMusic.stop();
        try {
          router.push("/");
        } catch {
          window.location.href = "/";
        }
        window.setTimeout(() => {
          const check = (window.location.pathname || "/").replace(/\/+$/, "") || "/";
          if (check !== "/") {
            window.location.href = "/";
          }
        }, 280);
        return true;
      }

      // 3. در صفحه اصلی: تأیید دوم برای خروج از برنامه
      const now = Date.now();
      if (now - lastExitPromptRef.current < 2200) {
        setShowExitToast(false);
        return false;
      }

      lastExitPromptRef.current = now;
      setShowExitToast(true);
      if (exitToastTimerRef.current) {
        window.clearTimeout(exitToastTimerRef.current);
      }
      exitToastTimerRef.current = window.setTimeout(() => {
        setShowExitToast(false);
      }, 2200);
      return true;
    };

    const w = window as unknown as { __nooraHandleBack?: () => boolean };
    w.__nooraHandleBack = handleGlobalBack;

    const onPopState = () => {
      if (!isNativeAndroidShell()) {
        if (consumeSuppressedPopState()) return;
        dispatchTopBackHandler();
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      if (w.__nooraHandleBack === handleGlobalBack) {
        delete w.__nooraHandleBack;
      }
    };
  }, [router]);

  if (!showExitToast) return null;

  return (
    <div
      dir="rtl"
      className="pointer-events-none fixed bottom-20 left-1/2 z-[100] -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-500/50 bg-[#06131E]/95 px-4 py-2 text-xs font-black text-amber-500 shadow-2xl backdrop-blur-md"
    >
      برای خروج از برنامه، دوباره دکمه برگشت را بزنید
    </div>
  );
}
