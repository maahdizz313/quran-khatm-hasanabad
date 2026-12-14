"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { isStandaloneOrNativeApp } from "@/lib/native-env";

const APK_DIRECT_URL =
  "https://github.com/maahdizz313/quran-khatm-hasanabad/releases/latest/download/Noora-Hasanabad.apk";

export default function AppDownloadBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const check = () => {
      const dismissed = sessionStorage.getItem("noora_dl_banner_closed") === "1";
      if (isStandaloneOrNativeApp() || dismissed) {
        setVisible(false);
      } else {
        setVisible(true);
      }
    };
    check();
    const t1 = window.setTimeout(check, 250);
    const t2 = window.setTimeout(check, 800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      dir="rtl"
      className="noora-hide-in-app sticky top-0 z-50 border-b border-amber-500/40 bg-[#06131E]/95 px-3 py-2 text-white shadow-md backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-500/50 bg-emerald-950 text-base">
            {"🕌"}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black text-amber-500">
              {"اپلیکیشن اندروید نورا"}
            </p>
            <p className="truncate text-[10px] text-slate-300">
              {"اجرای تمام‌صفحه بازی سفیران و یادمان شهدا"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href={APK_DIRECT_URL}
            className="rounded-xl bg-amber-500 px-2.5 py-1.5 text-[11px] font-black text-[#06131E] shadow-xs active:scale-95"
          >
            {"دانلود مستقیم"}
          </a>
          <Link
            href="/download"
            className="rounded-xl border border-white/20 bg-white/10 px-2 py-1.5 text-[10px] font-bold text-slate-200 hover:bg-white/15"
          >
            {"راهنما"}
          </Link>
          <button
            type="button"
            aria-label="بستن"
            onClick={() => {
              sessionStorage.setItem("noora_dl_banner_closed", "1");
              setVisible(false);
            }}
            className="px-1 text-xs text-slate-400 hover:text-white"
          >
            {"✕"}
          </button>
        </div>
      </div>
    </div>
  );
}