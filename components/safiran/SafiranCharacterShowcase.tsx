"use client";

import React, { useState } from "react";
import { DefenderSvg } from "./SafiranArt";
import { SageAvatarSvg } from "./SageGuideOverlay";

type ShowcaseTab = "heroes" | "enemies" | "guide";

type HeroProfile = {
  key: "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";
  name: string;
  cost: number;
  badge: string;
  powerLabel: string;
  shortDesc: string;
  tip: string;
};

type EnemyProfile = {
  key: string;
  name: string;
  emoji: string;
  speed: string;
  armor: string;
  counterName: string;
  shortDesc: string;
};

const PERSIAN_DIGITS = (v: number | string) =>
  String(v).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const HERO_PROFILES: HeroProfile[] = [
  {
    key: "torch",
    name: "برج نور",
    cost: 50,
    badge: "ضد دیو غفلت",
    powerLabel: "شلیک مستقیم و سریع",
    shortDesc: "شعله‌های روشن پرتاب می‌کنه و جلوی دیوهای غفلت و دروغ رو می‌گیره.",
    tip: "روی خودش بزنی سطحش بالا می‌ره و دوتا تیر هم‌زمان می‌زنه!",
  },
  {
    key: "salawat",
    name: "گل صلوات",
    cost: 40,
    badge: "تولید سکه و انرژی",
    powerLabel: "ساخت نور آسمونی",
    shortDesc: "هر چند ثانیه یک گوی نور زرد تولید می‌کنه تا بتونی قهرمان‌های بیشتری بکاری.",
    tip: "اول بازی دوتا گل صلوات بکار تا هیچ‌وقت کمبود انرژی نداشته باشی.",
  },
  {
    key: "shield",
    name: "سپر صبر",
    cost: 55,
    badge: "سد دفاعی محکم",
    powerLabel: "جون بسیار بالا",
    shortDesc: "مثل یک دیوار سنگی جلوی دشمن‌ها می‌ایسته و راهشون رو می‌بنده.",
    tip: "سپرهات رو جلوی برج نور بکار تا دشمن‌ها نتونن به تیراندازها برسن.",
  },
  {
    key: "lightning",
    name: "برق امید",
    cost: 85,
    badge: "ضد غول ناامیدی",
    powerLabel: "ضربه برقی + کُندکننده",
    shortDesc: "صاعقه آبی می‌زنه، زره غول ناامیدی رو می‌شکنه و سرعتش رو خیلی کم می‌کنه.",
    tip: "برای غول‌های بزرگ و سنگین بهترین انتخابه!",
  },
  {
    key: "ilm",
    name: "کتاب علم",
    cost: 75,
    badge: "ضد شبح تردید",
    powerLabel: "موج نورانی نفوذی",
    shortDesc: "امواج دانایی می‌فرسته که از چند دشمن پشت سر هم رد می‌شن.",
    tip: "اشباح تردید که خیلی تند می‌دون جلوی کتاب علم کم میارن.",
  },
  {
    key: "taqwa",
    name: "نگین تقوا",
    cost: 70,
    badge: "هاله سوزان نزدیک",
    powerLabel: "آسیب به اطراف",
    shortDesc: "دور خودش یک حلقه نور محافظ می‌سازه و هر دشمنی نزدیک بشه رو می‌سوزونه.",
    tip: "کنار سپر صبر بکاریش، دشمن‌های پشت سپر رو هم‌زمان نابود می‌کنه.",
  },
  {
    key: "isar",
    name: "بمب ایثار",
    cost: 95,
    badge: "ضد رئیس تاریکی",
    powerLabel: "انفجار بزرگ ۳×۳",
    shortDesc: "با یک نور بزرگ منفجر می‌شه و همه دشمن‌های اطرافش رو یک‌جا شکست می‌ده.",
    tip: "وقتی دشمن‌ها زیاد شدن یا رئیس تاریکی اومد، وسطشون بکارش!",
  },
];

const ENEMY_PROFILES: EnemyProfile[] = [
  {
    key: "ghofl",
    name: "دیو غفلت و دروغ",
    emoji: "👹",
    speed: "معمولی",
    armor: "سبک",
    counterName: "برج نور",
    shortDesc: "دسته‌جمعی میان تا حواست رو پرت کنن و به خیمه برسن.",
  },
  {
    key: "tardid",
    name: "شبح تردید",
    emoji: "👻",
    speed: "خیلی تند",
    armor: "سبک",
    counterName: "کتاب علم",
    shortDesc: "سریع می‌دوه و خطش رو عوض می‌کنه تا از دست تیرها فرار کنه.",
  },
  {
    key: "naomidi",
    name: "غول ناامیدی",
    emoji: "🗿",
    speed: "آهسته",
    armor: "سنگین و محکم",
    counterName: "برق امید",
    shortDesc: "زره سنگی ضخیمی داره و با قدم‌های سنگین سپرها رو می‌کوبه.",
  },
  {
    key: "boss",
    name: "رئیس تاریکی",
    emoji: "🐉",
    speed: "متوسط",
    armor: "بسیار زیاد",
    counterName: "بمب ایثار + سپر صبر",
    shortDesc: "فرمانده موج‌های آخره؛ جون خیلی زیادی داره و باید با چند قهرمان جلوش رو بگیری.",
  },
];

export default function SafiranCharacterShowcase({
  onClose,
}: {
  onClose: () => void;
}) {
  const [tab, setTab] = useState<ShowcaseTab>("heroes");

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-2 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-white via-sky-50 to-emerald-50 shadow-2xl"
      >
        {/* هدر پنجره */}
        <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-100/80 px-4 py-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">{"🦸"}</span>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                {"آشنایی با شخصیت‌های شهر نور"}
              </h2>
              <p className="text-[10.5px] font-bold text-amber-900">
                {"قهرمان‌ها، دشمن‌ها و راهنمای بازی"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-300 bg-white text-xs font-black text-slate-700 hover:bg-rose-100 hover:text-rose-700"
          >
            {"✕"}
          </button>
        </div>

        {/* تب‌های انتخاب دسته‌بندی */}
        <div className="grid grid-cols-3 gap-1.5 bg-white/90 p-2 border-b border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setTab("heroes")}
            className={`rounded-xl py-2 text-xs font-black transition ${
              tab === "heroes"
                ? "bg-amber-400 text-slate-950 shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-sky-50"
            }`}
          >
            {"🛡️ قهرمان‌ها (۷)"}
          </button>
          <button
            type="button"
            onClick={() => setTab("enemies")}
            className={`rounded-xl py-2 text-xs font-black transition ${
              tab === "enemies"
                ? "bg-rose-500 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-rose-50"
            }`}
          >
            {"👹 دشمن‌ها (۴)"}
          </button>
          <button
            type="button"
            onClick={() => setTab("guide")}
            className={`rounded-xl py-2 text-xs font-black transition ${
              tab === "guide"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-emerald-50"
            }`}
          >
            {"👳‍♂️ بابا دانا"}
          </button>
        </div>

        {/* محتوای اسکرول‌شونده بهینه برای موبایل */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {tab === "heroes" &&
            HERO_PROFILES.map((hero) => (
              <div
                key={hero.key}
                className="flex items-center gap-3 rounded-2xl border-2 border-white bg-white/95 p-3 shadow-sm"
              >
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 p-1">
                  <DefenderSvg type={hero.key} level={2} />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <h3 className="text-xs sm:text-sm font-black text-slate-900">
                      {hero.name}
                    </h3>
                    <div className="flex items-center gap-1">
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-900">
                        {hero.badge}
                      </span>
                      <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-900 tabular-nums">
                        {"✨ "} {PERSIAN_DIGITS(hero.cost)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] leading-5 text-slate-700">{hero.shortDesc}</p>

                  <div className="rounded-lg bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-950">
                    {"💡 "} {hero.tip}
                  </div>
                </div>
              </div>
            ))}

          {tab === "enemies" &&
            ENEMY_PROFILES.map((enemy) => (
              <div
                key={enemy.key}
                className="rounded-2xl border-2 border-rose-100 bg-white/95 p-3.5 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-2xl">
                      {enemy.emoji}
                    </span>
                    <div>
                      <h3 className="text-xs sm:text-sm font-black text-rose-950">
                        {enemy.name}
                      </h3>
                      <span className="text-[10px] font-bold text-slate-500">
                        {"سرعت: "} {enemy.speed} {" • زره: "} {enemy.armor}
                      </span>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-black text-emerald-900">
                    {"ضدش: "} {enemy.counterName}
                  </span>
                </div>

                <p className="text-[11px] leading-5 text-slate-700">{enemy.shortDesc}</p>
              </div>
            ))}

          {tab === "guide" && (
            <div className="flex flex-col items-center rounded-3xl border-2 border-amber-200 bg-white p-4 text-center space-y-3">
              <SageAvatarSvg talking={true} size={150} />
              <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-black text-amber-950">
                {"بابا دانا • راهنمای شهر نور"}
              </span>
              <p className="text-xs leading-6 font-bold text-slate-700 max-w-md">
                {"هر وقت دشمن جدیدی وارد زمین بشه یا نیاز به کمک داشته باشی، بازی رو نگه می‌دارم و بهت می‌گم کدوم قهرمان بهترین گزینه برای شکست دادنشه!"}
              </p>
              <div className="grid w-full grid-cols-3 gap-2 pt-1 text-[10.5px] font-black">
                <div className="rounded-xl bg-sky-50 p-2 text-sky-900">
                  {"۱. نورهای زرد رو جمع کن"}
                </div>
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-900">
                  {"۲. ۴ قهرمانت رو بچین"}
                </div>
                <div className="rounded-xl bg-amber-50 p-2 text-amber-900">
                  {"۳. روشون بزن تا قوی‌تر شن"}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* فوتر */}
        <div className="border-t border-slate-200 bg-white/95 p-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-gradient-to-l from-amber-400 to-orange-400 py-2.5 text-xs sm:text-sm font-black text-slate-950 shadow-md active:scale-95"
          >
            {"بستن و برگشت به شهر نور"}
          </button>
        </div>
      </div>
    </div>
  );
}