"use client";

import { useEffect, useMemo, useState } from "react";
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
      className="min-h-screen bg-[#090215] text-slate-100 antialiased pb-12"
    >
      <div className="mx-auto max-w-lg lg:max-w-5xl px-3.5 pt-4 sm:px-6 lg:px-8 lg:pt-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-black text-purple-200 transition hover:border-amber-400/50 hover:text-white"
          >
            <span>{"\u2192"}</span>
            <span>{"\u0628\u0627\u0632\u06AF\u0634\u062A \u0628\u0647 \u062E\u0627\u0646\u0647"}</span>
          </Link>

          <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold text-amber-200">
            {"\uD83D\uDDD3\uFE0F \u062A\u0642\u0648\u06CC\u0645 \u0648 \u0627\u0648\u0642\u0627\u062A \u0634\u0631\u0639\u06CC"}
          </span>
        </div>

        <header className="text-center space-y-1">
          <h1 className="text-lg sm:text-2xl font-black text-white">
            {"\u062A\u0642\u0648\u06CC\u0645 \u062C\u0627\u0645\u0639 \u0648 \u0627\u0648\u0642\u0627\u062A \u0634\u0631\u0639\u06CC"}
          </h1>
          <p className="text-[11px] sm:text-xs text-purple-300/80">
            {"\u0627\u0646\u062A\u062E\u0627\u0628 \u0631\u0648\u0632\u060C \u0645\u0627\u0647 \u0648 \u0633\u0627\u0644 \u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647 \u0645\u0646\u0627\u0633\u0628\u062A\u200C\u0647\u0627 \u0648 \u0627\u0648\u0642\u0627\u062A \u0628\u0647 \u0627\u0641\u0642"} {selectedCity.name}
          </p>
        </header>

        <section className="rounded-[28px] border border-amber-400/35 bg-[#130829]/95 p-4 sm:p-5 shadow-2xl space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="\u0645\u0627\u0647 \u0642\u0628\u0644"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xs font-black text-amber-200 hover:border-amber-400/50"
              >
                {"\u25B6"}
              </button>

              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label="\u0627\u0646\u062A\u062E\u0627\u0628 \u0645\u0627\u0647"
                className="rounded-xl border border-amber-400/35 bg-black/55 px-2.5 py-1.5 text-xs font-black text-white outline-none focus:border-amber-400"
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
                className="rounded-xl border border-amber-400/35 bg-black/55 px-2.5 py-1.5 text-xs font-black text-amber-200 outline-none focus:border-amber-400"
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
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xs font-black text-amber-200 hover:border-amber-400/50"
              >
                {"\u25C0"}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                {"\u062A\u0639\u0637\u06CC\u0644 \u0631\u0633\u0645\u06CC"}
              </span>
              <button
                type="button"
                onClick={handleGoToday}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-black text-emerald-200 transition hover:bg-emerald-500/25"
              >
                {"\u0627\u0645\u0631\u0648\u0632"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-black text-purple-200/80 border-b border-white/10 pb-2">
            {WEEK_DAYS.map((wd, idx) => (
              <div key={wd} className={idx === 6 ? "text-red-400" : ""}>
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {Array.from({ length: monthGrid.startOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-9 sm:h-10" />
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
                  className={`relative flex h-9 sm:h-10 flex-col items-center justify-center rounded-xl text-xs font-black transition active:scale-95 ${
                    isSelected
                      ? cell.isHoliday
                        ? "bg-gradient-to-br from-red-600 to-rose-700 text-white shadow-md ring-2 ring-red-300"
                        : "bg-gradient-to-br from-amber-500 to-pink-600 text-white shadow-md ring-2 ring-amber-300"
                      : isToday
                      ? cell.isHoliday
                        ? "border-2 border-red-400 bg-red-600/25 text-red-200"
                        : "border-2 border-amber-400 bg-amber-500/20 text-amber-200"
                      : cell.isHoliday
                      ? "border border-red-500/45 bg-red-600/20 text-red-300 hover:bg-red-600/30"
                      : "border border-white/10 bg-black/35 text-slate-100 hover:border-amber-400/40 hover:bg-white/10"
                  }`}
                >
                  <span className="tabular-nums">{PERSIAN_DIGITS(cell.jDay)}</span>
                  {cell.hasEvent && (
                    <span
                      className={`mt-0.5 h-1 w-1 rounded-full ${
                        isSelected
                          ? "bg-white"
                          : cell.isHoliday
                          ? "bg-red-400"
                          : "bg-amber-400"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6 items-start">
          {calendarInfo && (
            <section className="rounded-[28px] border border-purple-400/35 bg-[#140a2a]/95 p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-black text-white">
                  {isSelectedToday
                    ? "\uD83D\uDDD3\uFE0F \u062A\u0642\u0648\u06CC\u0645 \u0648 \u0645\u0646\u0627\u0633\u0628\u062A\u200C\u0647\u0627\u06CC \u0627\u0645\u0631\u0648\u0632"
                    : "\uD83D\uDDD3\uFE0F \u062C\u0632\u0626\u06CC\u0627\u062A \u0631\u0648\u0632 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647"}
                </h2>
                {calendarInfo.isHoliday && (
                  <span className="rounded-full border border-red-400/45 bg-red-600/25 px-2.5 py-0.5 text-[10px] font-black text-red-200">
                    {"\u062A\u0639\u0637\u06CC\u0644 \u0631\u0633\u0645\u06CC"}
                  </span>
                )}
              </div>

              {/* کادر ذکر روز هفته */}
              <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/35 px-3.5 py-2.5 text-center">
                <div className="text-[10px] font-bold text-emerald-300/85">
                  {"\uD83D\uDCFF \u0630\u06A9\u0631 \u0631\u0648\u0632"} {calendarInfo.weekdayName}
                </div>
                <div className="mt-0.5 text-xs sm:text-sm font-black text-emerald-200">
                  {calendarInfo.dailyZikr}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/45 p-3.5 text-center">
                <div className={`text-sm font-black ${calendarInfo.isHoliday ? "text-red-300" : "text-white"}`}>
                  {calendarInfo.persianFullText}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs font-extrabold">
                <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3 text-center text-amber-200">
                  <div className="text-[10px] text-amber-300/75 mb-1">{"\u062A\u0642\u0648\u06CC\u0645 \u0647\u062C\u0631\u06CC \u0642\u0645\u0631\u06CC"}</div>
                  {calendarInfo.hijriFullText}
                </div>
                <div className="rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3 text-center text-sky-200">
                  <div className="text-[10px] text-sky-300/75 mb-1">{"\u062A\u0642\u0648\u06CC\u0645 \u0645\u06CC\u0644\u0627\u062F\u06CC"}</div>
                  {calendarInfo.gregorianFullText}
                </div>
              </div>

              {calendarInfo.occasionText ? (
                <div
                  className={`rounded-2xl border px-4 py-3 text-xs font-extrabold ${
                    calendarInfo.isHoliday
                      ? "border-red-400/45 bg-red-950/45 text-red-200"
                      : "border-pink-400/35 bg-pink-950/40 text-pink-200"
                  }`}
                >
                  {"\u2728 \u0645\u0646\u0627\u0633\u0628\u062A \u0631\u0648\u0632:"}{" "}
                  <span className="text-white">{calendarInfo.occasionText}</span>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-center text-[11px] font-medium text-purple-200/70">
                  {"\u0645\u0646\u0627\u0633\u0628\u062A \u062E\u0627\u0635\u06CC \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0631\u0648\u0632 \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."}
                </div>
              )}

              {calendarInfo.martyrEvents.map((ev) => (
                <Link
                  key={`${ev.martyr.id}-${ev.type}`}
                  href={`/shohada?martyr=${ev.martyr.id}`}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-rose-400/45 bg-rose-950/45 px-4 py-3 text-xs font-extrabold text-rose-100 transition hover:border-rose-300"
                >
                  <span>
                    {"\uD83C\uDF37 \u0633\u0627\u0644\u0631\u0648\u0632"} {ev.type === "birth" ? "\u0648\u0644\u0627\u062F\u062A" : "\u0634\u0647\u0627\u062F\u062A"}{" "}
                    <strong className="text-amber-300">{"\u00AB"}{ev.martyr.name}{"\u00BB"}</strong>
                  </span>
                  <span className="text-amber-300">{"\u0645\u0634\u0627\u0647\u062F\u0647 \u2190"}</span>
                </Link>
              ))}
            </section>
          )}

          {prayerTimes && (
            <section className="rounded-[28px] border border-amber-400/35 bg-gradient-to-b from-[#1a0d36] to-[#110724] p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <div className="text-xs font-bold text-purple-200/80">
                    {isSelectedToday
                      ? "\u0648\u0642\u062A \u0634\u0631\u0639\u06CC \u0628\u0639\u062F\u06CC:"
                      : "\u0627\u0648\u0642\u0627\u062A \u0634\u0631\u0639\u06CC \u0631\u0648\u0632 \u0627\u0646\u062A\u062E\u0627\u0628\u06CC:"}
                  </div>
                  {isSelectedToday ? (
                    <>
                      <div className="mt-0.5 text-base font-black text-emerald-300">
                        {prayerTimes.nextPrayerName} {"\u2022"} {PERSIAN_DIGITS(prayerTimes.nextPrayerTime)}
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold text-amber-200/90">
                        ({PERSIAN_DIGITS(prayerTimes.remainingText)})
                      </div>
                    </>
                  ) : (
                    <div className="mt-0.5 text-sm font-black text-amber-300">
                      {calendarInfo?.persianFullText}
                    </div>
                  )}
                </div>

                <select
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  aria-label="\u0627\u0646\u062A\u062E\u0627\u0628 \u0634\u0647\u0631"
                  className="max-w-[165px] rounded-xl border border-amber-400/40 bg-black/55 px-3 py-2 text-xs font-black text-white outline-none focus:border-amber-400"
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
                  { label: "\u0627\u0630\u0627\u0646 \u0635\u0628\u062D", time: prayerTimes.fajr, highlight: true, icon: "\uD83C\uDF0C" },
                  { label: "\u0637\u0644\u0648\u0639 \u0622\u0641\u062A\u0627\u0628", time: prayerTimes.sunrise, highlight: false, icon: "\uD83C\uDF05" },
                  { label: "\u0627\u0630\u0627\u0646 \u0638\u0647\u0631", time: prayerTimes.dhuhr, highlight: true, icon: "\u2600\uFE0F" },
                  { label: "\u063A\u0631\u0648\u0628 \u0622\u0641\u062A\u0627\u0628", time: prayerTimes.sunset, highlight: false, icon: "\uD83C\uDF07" },
                  { label: "\u0627\u0630\u0627\u0646 \u0645\u063A\u0631\u0628", time: prayerTimes.maghrib, highlight: true, icon: "\uD83C\uDF19" },
                  { label: "\u0646\u06CC\u0645\u0647\u200C\u0634\u0628 \u0634\u0631\u0639\u06CC", time: prayerTimes.midnight, highlight: false, icon: "\u2728" },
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