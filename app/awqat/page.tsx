"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { calculatePrayerTimes, IRAN_CITIES } from "@/lib/prayer-times";
import { getTodayCalendarInfo, type TodayCalendarInfo } from "@/lib/occasions";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

export default function AwqatPage() {
  const [cityId, setCityId] = useState<string>("hasanabad");
  const [now, setNow] = useState<Date | null>(null);
  const [calendarInfo, setCalendarInfo] = useState<TodayCalendarInfo | null>(null);

  useEffect(() => {
    const current = new Date();
    setNow(current);
    setCalendarInfo(getTodayCalendarInfo(current));

    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const selectedCity = useMemo(
    () => IRAN_CITIES.find((c) => c.id === cityId) || IRAN_CITIES[0],
    [cityId]
  );

  const prayerTimes = useMemo(
    () => (now ? calculatePrayerTimes(now, selectedCity) : null),
    [now, selectedCity]
  );

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-10"
    >
      <div className="mx-auto max-w-lg lg:max-w-5xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6 space-y-6">
        {/* نوار بالا */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-black text-purple-200 transition hover:border-amber-400/50 hover:text-white"
          >
            <span>→</span>
            <span>بازگشت به خانه</span>
          </Link>

          <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold text-amber-200">
            🗓️ تقویم و اوقات شرعی
          </span>
        </div>

        <header className="text-center space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-white">
            تقویم روز و اوقات شرعی
          </h1>
          <p className="text-xs text-purple-300/80">
            مناسبت‌های مذهبی، یادبود شهدا و اوقات شرعی به افق {selectedCity.name}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6 items-start">
        {/* ۱. بخش اول: کارت کامل تقویم و مناسبت‌ها */}
        {calendarInfo && (
          <section className="rounded-[28px] border border-purple-400/35 bg-[#140a2a]/95 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-black text-white">
                🗓️ تقویم و مناسبت‌های امروز
              </h2>
              <span className="text-[11px] font-bold text-amber-300">
                یا صاحب‌الزمان (عج)
              </span>
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/45 p-3.5 text-center">
              <div className="text-sm font-black text-white">
                {calendarInfo.persianFullText}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-extrabold">
              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3 text-center text-amber-200">
                <div className="text-[10px] text-amber-300/75 mb-1">تقویم هجری قمری</div>
                {calendarInfo.hijriFullText}
              </div>
              <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3 text-center text-sky-200">
                <div className="text-[10px] text-sky-300/75 mb-1">تقویم میلادی</div>
                {calendarInfo.gregorianFullText}
              </div>
            </div>

            {calendarInfo.occasionText && (
              <div className="rounded-2xl border border-pink-400/35 bg-pink-950/40 px-4 py-3 text-xs font-extrabold text-pink-200">
                ✨ مناسبت روز: <span className="text-white">{calendarInfo.occasionText}</span>
              </div>
            )}

            {calendarInfo.martyrEvents.map((ev) => (
              <Link
                key={`${ev.martyr.id}-${ev.type}`}
                href={`/shohada?martyr=${ev.martyr.id}`}
                className="flex items-center justify-between gap-2 rounded-2xl border border-rose-400/45 bg-rose-950/45 px-4 py-3 text-xs font-extrabold text-rose-100 transition hover:border-rose-300"
              >
                <span>
                  🌷 سالروز {ev.type === "birth" ? "ولادت" : "شهادت"}{" "}
                  <strong className="text-amber-300">«{ev.martyr.name}»</strong>
                </span>
                <span className="text-amber-300">مشاهده ←</span>
              </Link>
            ))}
          </section>
        )}

        {/* ۲. بخش دوم: کارت اوقات شرعی */}
        {prayerTimes && (
        <section className="rounded-[28px] border border-amber-400/35 bg-gradient-to-b from-[#1a0d36] to-[#110724] p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div className="text-xs font-bold text-purple-200/80">وقت شرعی بعدی:</div>
              <div className="mt-0.5 text-base font-black text-emerald-300">
                {prayerTimes.nextPrayerName} • {PERSIAN_DIGITS(prayerTimes.nextPrayerTime)}
              </div>
              <div className="mt-0.5 text-[11px] font-bold text-amber-200/90">
                ({PERSIAN_DIGITS(prayerTimes.remainingText)})
              </div>
            </div>

            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              aria-label="انتخاب شهر"
              className="max-w-[170px] rounded-xl border border-amber-400/40 bg-black/55 px-3 py-2 text-xs font-black text-white outline-none focus:border-amber-400"
            >
              {IRAN_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 text-center">
            {[
              { label: "اذان صبح", time: prayerTimes.fajr, highlight: true, icon: "🌌" },
              { label: "طلوع آفتاب", time: prayerTimes.sunrise, highlight: false, icon: "🌅" },
              { label: "اذان ظهر", time: prayerTimes.dhuhr, highlight: true, icon: "☀️" },
              { label: "غروب آفتاب", time: prayerTimes.sunset, highlight: false, icon: "🌇" },
              { label: "اذان مغرب", time: prayerTimes.maghrib, highlight: true, icon: "🌙" },
              { label: "نیمه‌شب شرعی", time: prayerTimes.midnight, highlight: false, icon: "✨" },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl border p-3 ${
                  item.highlight
                    ? "border-amber-400/40 bg-amber-500/10"
                    : "border-white/10 bg-black/40"
                }`}
              >
                <div className="text-base">{item.icon}</div>
                <div className="mt-1 text-[11px] font-bold text-purple-200/85">
                  {item.label}
                </div>
                <div
                  className={`mt-1 text-base font-black tabular-nums ${
                    item.highlight ? "text-amber-300" : "text-white"
                  }`}
                >
                  {PERSIAN_DIGITS(item.time)}
                </div>
              </div>
            ))}
          </div>
        </section>
        )}
        </div>
      </div>
    </div>
  );
}


