"use client";

import { useState } from "react";
import Link from "next/link";

const CARD_NUMBER = "5029-0870-0054-6633";
const GATEWAY_URL = process.env.NEXT_PUBLIC_SADAGHAH_GATEWAY_URL || "";

export default function SadaghahPage() {
  const [copiedCard, setCopiedCard] = useState(false);
  const [gatewayNotice, setGatewayNotice] = useState(false);

  const handleCopyCard = async () => {
    try {
      await navigator.clipboard.writeText(CARD_NUMBER.replace(/-/g, ""));
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleGatewayClick = () => {
    if (GATEWAY_URL) {
      window.open(GATEWAY_URL, "_blank", "noopener,noreferrer");
    } else {
      setGatewayNotice(true);
    }
  };

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#06131E] text-slate-100 antialiased pb-20"
    >
      <div className="mx-auto max-w-md px-4 pt-3.5 space-y-3.5">
        {/* نوار بالای جمع‌وجور */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            aria-label="بازگشت به خانه"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:border-emerald-500/50 hover:text-white active:scale-90"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </Link>

          <h1 className="text-sm sm:text-base font-black text-emerald-500">
            💚 صندوق صدقات و همدلی
          </h1>

          <span className="w-8" aria-hidden="true" />
        </div>

        {/* حدیث کوتاه صدقه */}
        <div className="rounded-2xl border border-amber-500/25 bg-amber-950/20 px-3.5 py-2.5 text-center space-y-0.5">
          <p className="text-xs font-bold text-amber-500">
            «الصَّدَقَةُ تَدْفَعُ الْبَلَاءَ الْمُبْرَمَ»
          </p>
          <p className="text-[11px] text-slate-200/75">
            امام صادق (ع): صدقه، بلای حتمی و قطعی را برطرف می‌سازد.
          </p>
        </div>

        {/* کارت اصلی واریز: کارت به کارت + درگاه پرداخت */}
        <section className="rounded-3xl border border-emerald-500/25 bg-[#06131E]/95 p-4 shadow-xl space-y-3.5">
          {/* بخش ۱: کارت به کارت با کپی سریع */}
          <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-[#0B1D2E] to-[#06131E] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-black text-emerald-500">مرکز نیکوکاری شهیدان</span>
              <span className="rounded-md bg-white/5 px-2 py-0.5 font-bold text-slate-200/75">
                کارت به کارت
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyCard()}
              className="w-full rounded-xl border border-amber-500/30 bg-black/45 py-2.5 px-3 text-center transition hover:border-amber-500/65 active:scale-[0.99]"
            >
              <div
                dir="ltr"
                className="text-lg sm:text-xl font-black tracking-widest text-amber-500 tabular-nums"
              >
                {CARD_NUMBER}
              </div>
              <div className="mt-1 text-[11px] font-extrabold text-amber-500/85">
                {copiedCard ? "✓ شماره کارت در حافظه کپی شد" : "📋 برای کپی شماره کارت لمس کنید"}
              </div>
            </button>
          </div>

          {/* بخش ۲: درگاه پرداخت آنلاین */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleGatewayClick}
              className="w-full flex items-center justify-between rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-500 to-emerald-500 px-4 py-3.5 text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-base">
                  💳
                </span>
                <div className="text-right">
                  <div className="text-xs sm:text-sm font-black">
                    پرداخت آنلاین از طریق درگاه بانکی
                  </div>
                  <div className="text-[10px] font-bold text-emerald-100/90">
                    پرداخت سریع با تمام کارت‌های عضو شتاب
                  </div>
                </div>
              </div>
              <span className="text-sm font-black">←</span>
            </button>

            {gatewayNotice && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-950/40 px-3 py-2 text-center text-[11px] font-bold text-amber-500">
                لینک درگاه پرداخت آنلاین به زودی فعال می‌شود؛ فعلاً می‌توانید از طریق شماره کارت بالا واریز فرمایید.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}