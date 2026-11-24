"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Register Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    if (sessionStorage.getItem("pwa-banner-dismissed") === "1") {
      setDismissed(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIos(iosDevice);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
        setIsStandalone(true);
      }
      return;
    }
    if (isIos) {
      setShowIosGuide((prev) => !prev);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem("pwa-banner-dismissed", "1");
  };

  if (isStandalone || dismissed || (!deferredPrompt && !isIos)) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-2xl border border-purple-500/30 bg-[#14072b]/95 p-3.5 shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/icon-192.png"
            alt="آیکون اپلیکیشن ختم قرآن"
            className="h-11 w-11 rounded-xl border border-purple-400/30"
          />
          <div>
            <p className="text-sm font-bold text-white">نصب اپلیکیشن ختم قرآن</p>
            <p className="text-xs text-slate-300">دسترسی سریع و تمام‌صفحه روی گوشی</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleInstallClick}
            className="rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-3.5 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-95"
          >
            نصب برنامه
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="بستن"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>
      </div>

      {showIosGuide && isIos && (
        <div className="mt-3 rounded-xl border border-purple-400/20 bg-white/5 p-2.5 text-xs leading-6 text-slate-200">
          در مرورگر Safari دکمه <strong className="text-pink-400">Share</strong> (مربع و فلش رو به بالا) را بزنید و گزینه{" "}
          <strong className="text-amber-300">Add to Home Screen</strong> را انتخاب کنید.
        </div>
      )}
    </div>
  );
}
