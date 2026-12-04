"use client";

import { useState } from "react";
import Link from "next/link";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const PRESET_AMOUNTS = [10000, 20000, 50000, 100000, 200000, 500000];

const CARD_NUMBER = "6037-9975-9900-0000";

export default function SadaghahPage() {
  const [selectedAmount, setSelectedAmount] = useState<number>(50000);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [intention, setIntention] = useState<string>("سلامتی امام زمان (عج) و دفع بلا");
  const [copiedCard, setCopiedCard] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const finalAmount = customAmount ? Number(customAmount.replace(/\D/g, "")) : selectedAmount;

  const handleCopyCard = async () => {
    try {
      await navigator.clipboard.writeText(CARD_NUMBER.replace(/-/g, ""));
      setCopiedCard(true);
      setTimeout(() => setCopiedCard(false), 3000);
    } catch {}
  };

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-8"
    >
      <div className="mx-auto max-w-lg lg:max-w-5xl px-4 pt-4 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-black text-purple-200 transition hover:border-teal-400/50 hover:text-white"
          >
            <span>→</span>
            <span>بازگشت به خانه</span>
          </Link>

          <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 text-[11px] font-extrabold text-teal-200">
            💚 پویش همدلی و صدقه
          </span>
        </div>

        <header className="text-center space-y-1.5">
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            صندوق صدقات و همدلی
          </h1>
          <p className="text-xs text-purple-300/80">
            پایگاه بسیج شهیدان حسن‌آباد خالصه • کمک به نیازمندان محله
          </p>
        </header>

        {/* حدیث روز صدقه */}
        <div className="rounded-2xl border border-amber-400/30 bg-amber-950/25 p-4 text-center space-y-1.5">
          <p className="text-xs sm:text-sm font-bold text-amber-200">
            «الصَّدَقَةُ تَدْفَعُ الْبَلَاءَ الْمُبْرَمَ»
          </p>
          <p className="text-[11px] text-purple-200/80">
            امام صادق (ع): صدقه، بلای حتمی و قطعی را برطرف می‌سازد.
          </p>
        </div>

        {/* فرم انتخاب مبلغ و نیت */}
        <section className="rounded-[28px] border border-teal-400/30 bg-[#140a2a]/95 p-5 shadow-2xl space-y-4">
          <div>
            <label className="mb-2 block text-xs font-black text-teal-200">
              ۱. انتخاب مبلغ صدقه (تومان):
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PRESET_AMOUNTS.map((amt) => {
                const isSelected = !customAmount && selectedAmount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(amt);
                      setCustomAmount("");
                      setSubmitted(false);
                    }}
                    className={`rounded-xl border py-2.5 text-xs font-black transition ${
                      isSelected
                        ? "border-teal-400 bg-teal-500/25 text-white shadow-md"
                        : "border-white/10 bg-black/35 text-purple-200 hover:border-white/25"
                    }`}
                  >
                    {PERSIAN_DIGITS(amt.toLocaleString())}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              inputMode="numeric"
              value={customAmount}
              onChange={(e) => {
                setCustomAmount(e.target.value.replace(/\D/g, ""));
                setSubmitted(false);
              }}
              placeholder="یا مبلغ دلخواه به تومان وارد کنید..."
              className="mt-2.5 w-full rounded-xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs font-bold text-white placeholder:text-purple-300/45 outline-none focus:border-teal-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-black text-teal-200">
              ۲. انتخاب نیت صدقه:
            </label>
            <select
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#1a0d36] px-3.5 py-2.5 text-xs font-bold text-white outline-none focus:border-teal-400"
            >
              <option value="سلامتی امام زمان (عج) و دفع بلا">
                سلامتی امام زمان (عج) و دفع بلا
              </option>
              <option value="هدیه به روح ۱۴ شهید حسن‌آباد خالصه">
                هدیه به روح ۱۴ شهید حسن‌آباد خالصه
              </option>
              <option value="شفای بیماران و گشایش در امور">
                شفای بیماران و گشایش در امور
              </option>
              <option value="آمرزش اموات و درگذشتگان">
                آمرزش اموات و درگذشتگان
              </option>
            </select>
          </div>

          {/* شماره کارت پایگاه برای واریز مستقیم */}
          <div className="rounded-2xl border border-white/15 bg-black/50 p-4 text-center space-y-2">
            <div className="text-[11px] font-bold text-purple-300/80">
              شماره کارت صندوق همدلی پایگاه (بانک ملی):
            </div>
            <div
              dir="ltr"
              className="text-base sm:text-lg font-black tracking-wider text-amber-300 select-all"
            >
              {CARD_NUMBER}
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCard()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-1.5 text-[11px] font-extrabold text-amber-200 transition hover:bg-amber-500/25"
            >
              <span>{copiedCard ? "✓ شماره کارت کپی شد" : "📋 کپی شماره کارت"}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSubmitted(true)}
            className="w-full rounded-2xl bg-gradient-to-r from-teal-500 via-emerald-600 to-cyan-600 py-3.5 text-xs sm:text-sm font-black text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
          >
            ثبت نیت صدقه ({PERSIAN_DIGITS((finalAmount || 0).toLocaleString())} تومان) 💚
          </button>

          {submitted && (
            <div className="rounded-2xl border border-emerald-400/40 bg-emerald-950/50 p-3.5 text-center space-y-1">
              <p className="text-xs font-black text-emerald-200">
                ✓ نیت شما با عنوان «{intention}» ثبت شد.
              </p>
              <p className="text-[11px] text-purple-200/80">
                خداوند صدقه شما را بپذیرد و برکت آن را در زندگی شما جاری فرماید.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

