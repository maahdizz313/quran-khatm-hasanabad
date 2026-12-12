"use client";

import React, { useState } from "react";
import Link from "next/link";

const APK_DIRECT_URL =
  "https://github.com/maahdizz313/quran-khatm-hasanabad/releases/latest/download/Noora-Hasanabad.apk";

export default function DownloadAppPage() {
  const [copied, setCopied] = useState(false);

  const handleCopyShareLink = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.href
        : "https://quran-khatm-hasanabad.onrender.com/download";
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-950 px-4 py-8 text-slate-100"
    >
      <div className="mx-auto max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/15"
          >
            {"← بازگشت به صفحه اصلی"}
          </Link>
          <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-[11px] font-black text-amber-300">
            {"نسخه رسمی اندروید"}
          </span>
        </div>

        <section className="rounded-3xl border border-amber-400/35 bg-white/5 p-6 text-center shadow-2xl backdrop-blur-md">
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-amber-400 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 shadow-lg">
            <span className="text-5xl">{"🕌"}</span>
          </div>

          <h1 className="text-xl font-black text-amber-300">
            {"اپلیکیشن اندروید نورا"}
          </h1>
          <p className="mt-2 text-xs font-bold leading-6 text-slate-300">
            {"سامانه ختم قرآن، یادمان ۱۴ شهید حسن‌آباد خالصه، تقویم روزانه در نوار وضعیت گوشی و بازی سه‌بعدی سفیران"}
          </p>

          <div className="mt-6 space-y-3">
            <a
              href={APK_DIRECT_URL}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-amber-400 to-amber-500 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg transition active:scale-95"
            >
              <span>{"📥"}</span>
              <span>{"دانلود مستقیم فایل نصبی (APK)"}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition active:scale-95"
            >
              <span>{copied ? "✅" : "🔗"}</span>
              <span>
                {copied
                  ? "لینک صفحه دانلود کپی شد (آماده ارسال در ایتا)"
                  : "کپی لینک دانلود برای ارسال در ایتا"}
              </span>
            </button>
          </div>
        </section>

        <section className="rounded-3xl border border-white/15 bg-white/5 p-5 space-y-3">
          <h2 className="text-sm font-black text-amber-300">
            {"راهنمای نصب سریع روی گوشی اندروید"}
          </h2>
          <ol className="list-decimal space-y-2 pr-5 text-xs leading-6 text-slate-300">
            <li>{"روی دکمه «دانلود مستقیم فایل نصبی» بزنید و صبر کنید دانلود کامل شود."}</li>
            <li>{"فایل دانلودشده (Noora-Hasanabad.apk) را باز کنید و گزینه Install / نصب را بزنید."}</li>
            <li>
              {"در صورتی که پنجره بررسی Google Play Protect نمایش داده شد، گزینه «نصب به هر حال / Install anyway» را انتخاب کنید."}
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}