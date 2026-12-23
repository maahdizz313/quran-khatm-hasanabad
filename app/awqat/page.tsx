"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { calculatePrayerTimes, IRAN_CITIES } from "@/lib/prayer-times";
import { getTodayCalendarInfo } from "@/lib/occasions";

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"[Number(digit)]);

const PERSIAN_MONTHS = [
  "\u0641\u0631\u0648\u0631\u062F\u06CC\u0646",
  "\u0627\u0631\u062F\u06CC\u0628\u0647\u0634\u062A",
  "\u062E\u0631\u062F\u0627\u062F",
  "\u062A\u06CC\u0631",
  "\u0645\u0631\u062F\u0627\u062F",
  "\u0634\u0647\u0631\u06CC\u0648\u0631",
  "\u0645\u0647\u0631",
  "\u0622\u0628\u0627\u0646",
  "\u0622\u0630\u0631",
  "\u062F\u06CC",
  "\u0628\u0647\u0645\u0646",
  "\u0627\u0633\u0641\u0646\u062F",
];

const WEEK_DAYS = [
  "\u0634",
  "\u06CC",
  "\u062F",
  "\u0633",
  "\u0686",
  "\u067E",
  "\u062C",
];

function getPersianParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")?.value || 1404);
  const month = Number(parts.find((p) => p.type === "month")?.value || 1);
  const day = Number(parts.find((p) => p.type === "day")?.value || 1);
  return { year, month, day };
}

function persianToLocalDate(jYear: number, jMonth: number, jDay: number): Date {
  const approxYear = jYear + 621;
  const approxMonth = jMonth <= 9 ? jMonth + 2 : jMonth - 10;
  let guess = new Date(approxYear, approxMonth, Math.min(jDay, 28), 12, 0, 0);

  for (let i = 0; i < 45; i++) {
    const p = getPersianParts(guess);
    const diffDays = (jYear - p.year) * 365 + (jMonth - p.month) * 30 + (jDay - p.day);
    if (diffDays === 0) break;
    const step =
      diffDays > 0
        ? Math.max(1, Math.floor(diffDays * 0.8))
        : Math.min(-1, Math.ceil(diffDays * 0.8));
    guess = new Date(guess.getFullYear(), guess.getMonth(), guess.getDate() + step, 12, 0, 0);
  }
  return guess;
}

type CalendarCell = {
  jDay: number;
  date: Date;
  isHoliday: boolean;
  hasEvent: boolean;
};

export default function AwqatPage() {
  const [cityId, setCityId] = useState<string>("hasanabad");
  const [now, setNow] = useState<Date | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [viewYear, setViewYear] = useState<number>(1404);
  const [viewMonth, setViewMonth] = useState<number>(1);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const current = new Date();
    setNow(current);
    setSelectedDate(current);
    const p = getPersianParts(current);
    setViewYear(p.year);
    setViewMonth(p.month);

    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const todayParts = useMemo(() => (now ? getPersianParts(now) : null), [now]);
  const selectedParts = useMemo(
    () => (selectedDate ? getPersianParts(selectedDate) : null),
    [selectedDate]
  );

  const isSelectedToday = useMemo(() => {
    if (!todayParts || !selectedParts) return true;
    return (
      todayParts.year === selectedParts.year &&
      todayParts.month === selectedParts.month &&
      todayParts.day === selectedParts.day
    );
  }, [todayParts, selectedParts]);

  const monthGrid = useMemo(() => {
    const firstDayDate = persianToLocalDate(viewYear, viewMonth, 1);
    const startOffset = (firstDayDate.getDay() + 1) % 7;

    const cells: CalendarCell[] = [];
    for (let d = 1; d <= 31; d++) {
      const cellDate = new Date(
        firstDayDate.getFullYear(),
        firstDayDate.getMonth(),
        firstDayDate.getDate() + (d - 1),
        12,
        0,
        0
      );
      const parts = getPersianParts(cellDate);
      if (parts.month !== viewMonth) break;

      const info = getTodayCalendarInfo(cellDate);
      const hasEvent = Boolean(info.occasionText) || info.martyrEvents.length > 0;

      cells.push({
        jDay: d,
        date: cellDate,
        isHoliday: info.isHoliday,
        hasEvent,
      });
    }

    return { startOffset, cells };
  }, [viewYear, viewMonth]);

  const activeDate = selectedDate || now;
  const calendarInfo = useMemo(
    () => (activeDate ? getTodayCalendarInfo(activeDate) : null),
    [activeDate]
  );

  const selectedCity = useMemo(
    () => IRAN_CITIES.find((c) => c.id === cityId) || IRAN_CITIES[0],
    [cityId]
  );

  const prayerTimes = useMemo(() => {
    if (!activeDate || !now) return null;
    const targetForPrayer = isSelectedToday
      ? now
      : new Date(
          activeDate.getFullYear(),
          activeDate.getMonth(),
          activeDate.getDate(),
          now.getHours(),
          now.getMinutes()
        );
    return calculatePrayerTimes(targetForPrayer, selectedCity);
  }, [activeDate, now, isSelectedToday, selectedCity]);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleCalendarTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleCalendarTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      if (deltaX > 0) {
        handleNextMonth();
      } else {
        handlePrevMonth();
      }
    }
  };

  const handleGoToday = () => {
    const current = new Date();
    setNow(current);
    setSelectedDate(current);
    const p = getPersianParts(current);
    setViewYear(p.year);
    setViewMonth(p.month);
  };

  const yearOptions = useMemo(() => {
    const base = todayParts?.year || 1404;
    const list: number[] = [];
    for (let y = base - 50; y <= base + 15; y++) list.push(y);
    return list;
  }, [todayParts]);

  return (
    <div
      dir="rtl"
      lang="fa"
      className="min-h-screen bg-[#06131E] text-slate-100 antialiased pb-20"
    >
      <div className="mx-auto max-w-lg lg:max-w-5xl px-3 pt-2.5 sm:px-6 lg:px-8 lg:pt-5 space-y-3">
        {/* نوار بالای فشرده */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-black text-slate-200 transition hover:border-amber-500/50 hover:text-white"
          >
            <span>{"\u2192"}</span>
            <span>{"\u062E\u0627\u0646\u0647"}</span>
          </Link>

          <h1 className="text-xs sm:text-sm font-black text-amber-500">
            {"\uD83D\uDDD3\uFE0F \u062A\u0642\u0648\u06CC\u0645 \u0648 \u0627\u0648\u0642\u0627\u062A \u0634\u0631\u0639\u06CC"}
          </h1>

          <button
            type="button"
            onClick={handleGoToday}
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-black text-emerald-500 transition hover:bg-emerald-500/25"
          >
            {"\u0627\u0645\u0631\u0648\u0632"}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-5 items-start">
          {/* کارت یکپارچه تقویم + مناسبت‌ها و ذکر روز (در یک قاب بدون اسکرول) */}
          <section
            onTouchStart={handleCalendarTouchStart}
            onTouchEnd={handleCalendarTouchEnd}
            className="lg:col-span-7 rounded-3xl border border-amber-500/35 bg-[#06131E]/95 p-3 sm:p-4 shadow-xl space-y-2.5 touch-pan-y"
          >
            {/* کنترل ماه و سال */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="\u0645\u0627\u0647 \u0642\u0628\u0644"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[11px] font-black text-amber-500 hover:border-amber-500/50"
                >
                  {"\u25B6"}
                </button>

                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label="\u0627\u0646\u062A\u062E\u0627\u0628 \u0645\u0627\u0647"
                  className="rounded-lg border border-amber-500/35 bg-black/55 px-2 py-1 text-xs font-black text-white outline-none focus:border-amber-500"
                >
                  {PERSIAN_MONTHS.map((mName, idx) => (
                    <option key={mName} value={idx + 1}>
                      {mName}
                    </option>
                  ))}
                </select>

                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  aria-label="\u0627\u0646\u062A\u062E\u0627\u0628 \u0633\u0627\u0644"
                  className="rounded-lg border border-amber-500/35 bg-black/55 px-2 py-1 text-xs font-black text-amber-500 outline-none focus:border-amber-500"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {PERSIAN_DIGITS(y)}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="\u0645\u0627\u0647 \u0628\u0639\u062F"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[11px] font-black text-amber-500 hover:border-amber-500/50"
                >
                  {"\u25C0"}
                </button>
              </div>

              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                {"\u062A\u0639\u0637\u06CC\u0644 \u0631\u0633\u0645\u06CC"}
              </span>
            </div>

            {/* سرستون ایام هفته */}
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-black text-slate-200/80 border-b border-white/10 pb-1">
              {WEEK_DAYS.map((wd, idx) => (
                <div key={wd} className={idx === 6 ? "text-red-400" : ""}>
                  {wd}
                </div>
              ))}
            </div>

            {/* جدول روزهای ماه (فشرده) */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: monthGrid.startOffset }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-8 sm:h-9" />
              ))}

              {monthGrid.cells.map((cell) => {
                const isToday =
                  todayParts?.year === viewYear &&
                  todayParts?.month === viewMonth &&
                  todayParts?.day === cell.jDay;

                const isSelected =
                  selectedParts?.year === viewYear &&
                  selectedParts?.month === viewMonth &&
                  selectedParts?.day === cell.jDay;

                return (
                  <button
                    key={cell.jDay}
                    type="button"
                    onClick={() => setSelectedDate(cell.date)}
                    className={`relative flex h-8 sm:h-9 flex-col items-center justify-center rounded-lg text-xs font-black transition active:scale-95 ${
                      isSelected
                        ? cell.isHoliday
                          ? "bg-gradient-to-br from-red-600 to-rose-700 text-white shadow ring-1 ring-red-300"
                          : "bg-gradient-to-br from-amber-500 to-amber-500 text-white shadow ring-1 ring-amber-500"
                        : isToday
                        ? cell.isHoliday
                          ? "border border-red-400 bg-red-600/25 text-red-200"
                          : "border border-amber-500 bg-amber-500/20 text-amber-500"
                        : cell.isHoliday
                        ? "border border-red-500/40 bg-red-600/15 text-red-300 hover:bg-red-600/25"
                        : "border border-white/10 bg-black/35 text-slate-100 hover:border-amber-500/40 hover:bg-white/10"
                    }`}
                  >
                    <span className="tabular-nums leading-none">{PERSIAN_DIGITS(cell.jDay)}</span>
                    {cell.hasEvent && (
                      <span
                        className={`mt-0.5 h-1 w-1 rounded-full ${
                          isSelected
                            ? "bg-white"
                            : cell.isHoliday
                            ? "bg-red-400"
                            : "bg-amber-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* باکس واحد و فشرده جزئیات، ذکر روز و مناسبت‌ها (کاملاً در دید کاربر) */}
            {calendarInfo && (
              <div
                className={`rounded-2xl border p-2.5 space-y-1.5 transition-all ${
                  calendarInfo.isHoliday
                    ? "border-red-400/45 bg-[#0B1D2E]/35"
                    : "border-amber-500/30 bg-black/45"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span
                    className={`text-xs font-black ${
                      calendarInfo.isHoliday ? "text-red-200" : "text-white"
                    }`}
                  >
                    {calendarInfo.persianFullText}
                  </span>
                  <span className="text-[10px] font-bold text-amber-500/95">
                    {calendarInfo.hijriFullText} {"\u2022"} {calendarInfo.gregorianFullText}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-950/30 px-2.5 py-1 text-[11px]">
                  <span className="font-bold text-emerald-500/85">
                    {"\uD83D\uDCFF \u0630\u06A9\u0631"} {calendarInfo.weekdayName}:
                  </span>
                  <span className="font-black text-emerald-500 truncate">
                    {calendarInfo.dailyZikr}
                  </span>
                </div>

                {calendarInfo.occasionText ? (
                  <div
                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold leading-snug ${
                      calendarInfo.isHoliday
                        ? "border-red-400/40 bg-[#0B1D2E]/30 text-red-100"
                        : "border-amber-500/30 bg-[#0B1D2E]/35 text-amber-100"
                    }`}
                  >
                    {"\u2728"} {calendarInfo.occasionText}
                  </div>
                ) : (
                  <div className="text-[10px] font-medium text-slate-200/60 px-1">
                    {"\u0645\u0646\u0627\u0633\u0628\u062A \u062E\u0627\u0635\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0631\u0648\u0632 \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."}
                  </div>
                )}

                {calendarInfo.martyrEvents.map((ev) => (
                  <Link
                    key={`${ev.martyr.id}-${ev.type}`}
                    href={`/shohada?martyr=${ev.martyr.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-[#0B1D2E]/45 px-2.5 py-1.5 text-[11px] font-extrabold text-rose-100 transition hover:border-amber-500"
                  >
                    <span className="truncate">
                      {"\uD83C\uDF37 \u0633\u0627\u0644\u0631\u0648\u0632"} {ev.type === "birth" ? "\u0648\u0644\u0627\u062F\u062A" : "\u0634\u0647\u0627\u062F\u062A"}{" "}
                      <strong className="text-amber-500">{"\u00AB"}{ev.martyr.name}{"\u00BB"}</strong>
                    </span>
                    <span className="shrink-0 text-amber-500">{"\u0645\u0634\u0627\u0647\u062F\u0647 \u2190"}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* کارت فشرده اوقات شرعی */}
          {prayerTimes && (
            <section className="lg:col-span-5 rounded-3xl border border-amber-500/35 bg-gradient-to-b from-[#0B1D2E] to-[#06131E] p-3.5 sm:p-4 shadow-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-slate-200/80">
                    {isSelectedToday
                      ? "\u0648\u0642\u062A \u0634\u0631\u0639\u06CC \u0628\u0639\u062F\u06CC:"
                      : "\u0627\u0648\u0642\u0627\u062A \u0634\u0631\u0639\u06CC:"}
                  </div>
                  {isSelectedToday ? (
                    <div className="text-xs sm:text-sm font-black text-emerald-500">
                      {prayerTimes.nextPrayerName} {"\u2022"} {PERSIAN_DIGITS(prayerTimes.nextPrayerTime)}{" "}
                      <span className="text-[10px] font-bold text-amber-500/90">
                        ({PERSIAN_DIGITS(prayerTimes.remainingText)})
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs font-black text-amber-500 truncate">
                      {calendarInfo?.persianFullText}
                    </div>
                  )}
                </div>

                <select
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  aria-label="\u0627\u0646\u062A\u062E\u0627\u0628 \u0634\u0647\u0631"
                  className="w-full sm:w-auto max-w-[195px] truncate rounded-xl border border-amber-500/40 bg-black/55 px-2.5 py-1.5 text-[11px] font-black text-white outline-none focus:border-amber-500"
                >
                  {IRAN_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "\u0627\u0630\u0627\u0646 \u0635\u0628\u062D", time: prayerTimes.fajr, highlight: true, icon: "\uD83C\uDF0C" },
                  { label: "\u0637\u0644\u0648\u0639 \u0622\u0641\u062A\u0627\u0628", time: prayerTimes.sunrise, highlight: false, icon: "\uD83C\uDF05" },
                  { label: "\u0627\u0630\u0627\u0646 \u0638\u0647\u0631", time: prayerTimes.dhuhr, highlight: true, icon: "\u2600\uFE0F" },
                  { label: "\u063A\u0631\u0648\u0628 \u0622\u0641\u062A\u0627\u0628", time: prayerTimes.sunset, highlight: false, icon: "\uD83C\uDF07" },
                  { label: "\u0627\u0630\u0627\u0646 \u0645\u063A\u0631\u0628", time: prayerTimes.maghrib, highlight: true, icon: "\uD83C\uDF19" },
                  { label: "\u0646\u06CC\u0645\u0647\u200C\u0634\u0628 \u0634\u0631\u0639\u06CC", time: prayerTimes.midnight, highlight: false, icon: "\u2728" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-2xl border p-2 ${
                      item.highlight
                        ? "border-amber-500/40 bg-amber-500/10"
                        : "border-white/10 bg-black/40"
                    }`}
                  >
                    <div className="text-sm">{item.icon}</div>
                    <div className="mt-0.5 text-[10px] font-bold text-slate-200/85">
                      {item.label}
                    </div>
                    <div
                      className={`mt-0.5 text-sm font-black tabular-nums ${
                        item.highlight ? "text-amber-500" : "text-white"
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