"use client";

import { useEffect, useState } from "react";

interface NooraNativeApi {
  isNativeApp?: () => boolean;
  setTopCalendarEnabled?: (enabled: boolean) => void;
  refreshTopCalendarNow?: () => string;
  openNotificationSettings?: () => void;
  setDailyReminder?: (enabled: boolean, hour: number, minute: number) => void;
  getReminderSettings?: () => string;
  sendTestNotification?: () => void;
}

declare global {
  interface Window {
    NooraNative?: NooraNativeApi;
  }
}

type Props = {
  embedded?: boolean;
  onClose?: () => void;
};

type PreviewTheme = "emerald" | "martyr" | "amber";

type TodayLabels = {
  solarDay: string;
  solarMonth: string;
  solarFull: string;
  hijriFull: string;
  hijriShort: string;
  gregFull: string;
  gregShort: string;
};

const DEFAULT_TODAY: TodayLabels = {
  solarDay: "۲۷",
  solarMonth: "آذر",
  solarFull: "جمعه، ۲۷ آذر ۱۴۰۵",
  hijriFull: "۷ رجب ۱۴۴۸ هـ.ق",
  hijriShort: "۷ رجب ۱۴۴۸",
  gregFull: "18 Dec 2026",
  gregShort: "18 Dec",
};

function readTodayLabels(): TodayLabels {
  try {
    const now = new Date();
    const pParts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).formatToParts(now);
    const getPart = (parts: Intl.DateTimeFormatPart[], t: string) =>
      parts.find((p) => p.type === t)?.value || "";

    const pWeek = getPart(pParts, "weekday");
    const pDay = getPart(pParts, "day") || DEFAULT_TODAY.solarDay;
    const pMonth = getPart(pParts, "month") || DEFAULT_TODAY.solarMonth;
    const pYear = getPart(pParts, "year");
    const solarFull = `${pWeek}، ${pDay} ${pMonth} ${pYear}`.trim();

    let hijriShort = DEFAULT_TODAY.hijriShort;
    try {
      const hParts = new Intl.DateTimeFormat("fa-IR-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).formatToParts(now);
      hijriShort = `${getPart(hParts, "day")} ${getPart(hParts, "month")} ${getPart(hParts, "year")}`.trim();
    } catch {
      const hParts = new Intl.DateTimeFormat("fa-IR-u-ca-islamic", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).formatToParts(now);
      hijriShort = `${getPart(hParts, "day")} ${getPart(hParts, "month")} ${getPart(hParts, "year")}`.trim();
    }

    const gParts = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).formatToParts(now);
    const gShort = `${getPart(gParts, "day")} ${getPart(gParts, "month")}`;
    const gFull = `${gShort} ${getPart(gParts, "year")}`;

    return {
      solarDay: pDay,
      solarMonth: pMonth,
      solarFull: solarFull || DEFAULT_TODAY.solarFull,
      hijriShort,
      hijriFull: `${hijriShort} هـ.ق`,
      gregShort: gShort,
      gregFull: gFull,
    };
  } catch {
    return DEFAULT_TODAY;
  }
}

export default function AppNotificationSettings({ embedded = false, onClose }: Props) {
  const [isNative, setIsNative] = useState(false);
  const [topCalendar, setTopCalendar] = useState(true);
  const [dailyReminder, setDailyReminder] = useState(true);
  const [reminderTime, setReminderTime] = useState("20:30");
  const [permission, setPermission] = useState("default");
  const [statusMsg, setStatusMsg] = useState("");
  const [statusTone, setStatusTone] = useState<"ok" | "warn">("ok");
  const [showSystemSettingsBtn, setShowSystemSettingsBtn] = useState(false);

  const [today, setToday] = useState<TodayLabels>(DEFAULT_TODAY);
  const [previewExpanded, setPreviewExpanded] = useState(true);
  const [previewDark, setPreviewDark] = useState(true);
  const [previewTheme, setPreviewTheme] = useState<PreviewTheme>("emerald");

  useEffect(() => {
    setToday(readTodayLabels());
    if ("Notification" in window) setPermission(Notification.permission);
    const native = window.NooraNative;
    if (native?.isNativeApp?.()) {
      setIsNative(true);
      try {
        if (native.getReminderSettings) {
          const p = JSON.parse(native.getReminderSettings());
          setTopCalendar(Boolean(p.topCalendar));
          setDailyReminder(Boolean(p.dailyReminder));
          setReminderTime(
            `${String(p.hour ?? 20).padStart(2, "0")}:${String(p.minute ?? 30).padStart(2, "0")}`
          );
        }
      } catch {}
    } else {
      const c = localStorage.getItem("noora_top_cal");
      const r = localStorage.getItem("noora_daily_rem");
      const t = localStorage.getItem("noora_rem_time");
      if (c !== null) setTopCalendar(c === "1");
      if (r !== null) setDailyReminder(r === "1");
      if (t) setReminderTime(t);
    }
  }, []);

  const notifyUser = (msg: string, tone: "ok" | "warn" = "ok", showSysBtn = false) => {
    setStatusMsg(msg);
    setStatusTone(tone);
    setShowSystemSettingsBtn(showSysBtn);
    setTimeout(() => {
      setStatusMsg((cur) => (cur === msg ? "" : cur));
    }, 5500);
  };

  const toggleTopCalendar = (checked: boolean) => {
    setTopCalendar(checked);
    localStorage.setItem("noora_top_cal", checked ? "1" : "0");
    if (window.NooraNative?.setTopCalendarEnabled) {
      window.NooraNative.setTopCalendarEnabled(checked);
      notifyUser(
        checked ? "تقویم دائمی در نوار بالای گوشی فعال شد." : "تقویم نوار بالای گوشی غیرفعال شد."
      );
    } else {
      notifyUser("تنظیم ذخیره شد (نمایش در نوار بالا مخصوص نسخه اندروید است).");
    }
  };

  const testTopCalendarBar = () => {
    const native = window.NooraNative;
    if (native?.isNativeApp?.()) {
      setTopCalendar(true);
      localStorage.setItem("noora_top_cal", "1");

      if (native.refreshTopCalendarNow) {
        try {
          const res = JSON.parse(native.refreshTopCalendarNow());
          if (res?.ok) {
            notifyUser("نوار تقویم با دیزاین جدید بروزرسانی شد؛ نوار اعلان گوشی را پایین بکشید.");
            return;
          }
          if (res?.reason === "disabled") {
            notifyUser(
              "مجوز اعلان برای اپلیکیشن نورا بسته است؛ از دکمه زیر آن را فعال کنید.",
              "warn",
              Boolean(native.openNotificationSettings)
            );
            return;
          }
          if (res?.reason === "channel_blocked") {
            notifyUser(
              "کانال «تقویم و اوقات شرعی نورا» در تنظیمات گوشی بی‌صدا یا خاموش است.",
              "warn",
              Boolean(native.openNotificationSettings)
            );
            return;
          }
          notifyUser("بروزرسانی نوار تقویم انجام نشد. دوباره تلاش کنید.", "warn");
          return;
        } catch {
          notifyUser("خطا در ارتباط با سرویس نوار تقویم.", "warn");
          return;
        }
      }

      if (native.setTopCalendarEnabled) {
        native.setTopCalendarEnabled(true);
        notifyUser(
          "دستور فعال‌سازی ارسال شد (برای دکمه تست فوری، نسخه جدید APK را نصب کنید).",
          "warn"
        );
        return;
      }
    }

    setPreviewExpanded(true);
    notifyUser(
      "پیش‌نمایش زنده زیر برای تست ظاهر آماده است؛ نوار واقعی بالای گوشی روی اپ اندروید نمایش داده می‌شود."
    );
  };

  const updateReminder = async (enabled: boolean, timeStr: string) => {
    const [h, m] = timeStr.split(":").map(Number);
    localStorage.setItem("noora_daily_rem", enabled ? "1" : "0");
    localStorage.setItem("noora_rem_time", timeStr);
    if (window.NooraNative?.setDailyReminder) {
      window.NooraNative.setDailyReminder(enabled, h || 20, m || 30);
      notifyUser(enabled ? `یادآور روزانه برای ساعت ${timeStr} تنظیم شد.` : "یادآور روزانه غیرفعال شد.");
      return;
    }
    if (enabled && "Notification" in window && Notification.permission !== "granted") {
      setPermission(await Notification.requestPermission());
    }
    notifyUser(enabled ? `یادآور روزانه برای ساعت ${timeStr} ذخیره شد.` : "یادآور روزانه غیرفعال شد.");
  };

  const sendTest = async () => {
    if (window.NooraNative?.sendTestNotification) {
      window.NooraNative.sendTestNotification();
      notifyUser("اعلان آزمایشی یادآور روزانه به نوار اعلان گوشی ارسال شد.");
      return;
    }
    if (!("Notification" in window)) return notifyUser("مرورگر از اعلان پشتیبانی نمی‌کند.", "warn");
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    setPermission(perm);
    if (perm !== "granted") return notifyUser("دسترسی اعلان در مرورگر مسدود است.", "warn");
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      reg.active?.postMessage({
        type: "SHOW_NOTIFICATION",
        payload: {
          title: "📖 یادآور سامانه نورا | حسن‌آباد خالصه",
          body: "اعلان‌ها فعال هستند. با قرائت یک آیه در ختم همگانی شریک شوید.",
          url: "/",
        },
      });
    } else {
      new Notification("📖 یادآور سامانه نورا | حسن‌آباد خالصه", {
        body: "اعلان‌ها فعال هستند. با قرائت یک آیه در ختم همگانی شریک شوید.",
        icon: "/icon-192.png",
      });
    }
    notifyUser("اعلان آزمایشی یادآور ارسال شد.");
  };

  // رنگ‌های دقیق هماهنگ با values/colors.xml و values-night/colors.xml اندروید
  const pCardBg = previewDark ? "#131C26" : "#FFFFFF";
  const pCardBorder = previewDark ? "rgba(255,255,255,0.10)" : "rgba(15,23,42,0.12)";
  const pTextPrimary = previewDark ? "#F8FAFC" : "#0F172A";
  const pTextSecondary = previewDark ? "#CBD5E1" : "#475569";
  const pTextMuted = previewDark ? "#94A3B8" : "#64748B";
  const pGold = previewDark ? "#FCD34D" : "#B45309";
  const pEmerald = previewDark ? "#6EE7B7" : "#047857";
  const pDivider = previewDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.10)";
  const pBadgeBodyBg = previewDark ? "#0F2537" : "#FFFFFF";
  const pBadgeBorder = previewDark ? "rgba(245,158,11,0.25)" : "#CBD5E1";
  const pPillBg = previewDark ? "rgba(255,255,255,0.08)" : "#F1F5F9";
  const pPillBorder = previewDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.08)";
  const pNextBg = previewDark ? "rgba(16,185,129,0.16)" : "#ECFDF5";
  const pNextBorder = previewDark ? "rgba(52,211,153,0.45)" : "#34D399";
  const pActionBg = previewDark ? "rgba(255,255,255,0.08)" : "#F1F5F9";
  const pActionBorder = previewDark ? "rgba(253,230,138,0.18)" : "rgba(15,23,42,0.08)";
  const pActionText = previewDark ? "#F1F5F9" : "#1E293B";

  const themeMeta =
    previewTheme === "martyr"
      ? {
          headerGrad: "linear-gradient(90deg, #E11D48, #9F1239)",
          occBg: previewDark ? "rgba(244,63,94,0.16)" : "#FFF1F2",
          occBorder: previewDark ? "rgba(251,113,133,0.35)" : "#FDA4AF",
          occText: previewDark ? "#FFE4E6" : "#881337",
          occLabel: "سالروز شهادت شهید علی یوسفی (نمونه)",
          icon: "🌷",
        }
      : previewTheme === "amber"
      ? {
          headerGrad: "linear-gradient(90deg, #D97706, #B45309)",
          occBg: previewDark ? "rgba(245,158,11,0.15)" : "#FFFBEB",
          occBorder: previewDark ? "rgba(251,191,36,0.35)" : "#FCD34D",
          occText: previewDark ? "#FEF3C7" : "#78350F",
          occLabel: "روز جمعه • اللهم عجل لولیک الفرج",
          icon: "📅",
        }
      : {
          headerGrad: "linear-gradient(90deg, #059669, #047857)",
          occBg: previewDark ? "rgba(16,185,129,0.13)" : "#ECFDF5",
          occBorder: previewDark ? "rgba(52,211,153,0.32)" : "#6EE7B7",
          occText: previewDark ? "#D1FAE5" : "#065F46",
          occLabel: "یادمان ۱۴ شهید والامقام حسن‌آباد خالصه",
          icon: "🌷",
        };

  return (
    <section
      dir="rtl"
      className={`mx-auto max-w-2xl rounded-3xl border border-amber-500/30 bg-[#0B1D2E]/95 p-4 shadow-2xl backdrop-blur-xl sm:p-6 ${
        embedded ? "my-0" : "my-6"
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
        <div className="min-w-0">
          <h2 className="text-base font-black text-amber-500 sm:text-lg">
            {"🔔 تنظیمات و تست نوار تقویم"}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {"مدیریت نمایش تاریخ شمسی، اوقات شرعی و مناسبت‌ها در نوار بالای موبایل"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${
              isNative
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-500"
                : "border-amber-500/40 bg-amber-500/15 text-slate-200"
            }`}
          >
            {isNative ? "📱 اپ اندروید" : "🌐 پیش‌نمایش وب"}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن تنظیمات"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xs font-black text-slate-200 transition hover:bg-white/15 active:scale-95"
            >
              {"✕"}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3.5">
        {/* کنترل نوار تقویم دائمی */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-black text-white">{"📅 تقویم دائمی در نوار بالای گوشی"}</div>
              <p className="mt-1 text-xs leading-5 text-slate-300">
                {"نمایش برگه تاریخ شمسی، اوقات شرعی و مناسبت شهدا در نوار اعلان"}
              </p>
            </div>
            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
              <input
                type="checkbox"
                checked={topCalendar}
                onChange={(e) => toggleTopCalendar(e.target.checked)}
                className="peer sr-only"
              />
              <div className="h-7 w-12 rounded-full bg-slate-700 transition peer-checked:bg-amber-500 after:absolute after:top-1 after:right-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:-translate-x-5" />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={testTopCalendarBar}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow transition hover:bg-emerald-500 active:scale-95"
            >
              {"🔄 تست و نمایش فوری نوار تقویم"}
            </button>
            {isNative && showSystemSettingsBtn && window.NooraNative?.openNotificationSettings && (
              <button
                type="button"
                onClick={() => window.NooraNative?.openNotificationSettings?.()}
                className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-500 transition hover:bg-amber-500/25 active:scale-95"
              >
                {"باز کردن تنظیمات اعلان گوشی"}
              </button>
            )}
          </div>
        </div>

        {/* پیش‌نمایش زنده دیزاین جدید نوار (مستقل از تم صفحه) */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-amber-500">
              {"👁️ پیش‌نمایش ظاهری دیزاین جدید (ساعت‌های اذان نمونه هستند)"}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
              <button
                type="button"
                onClick={() => setPreviewExpanded((v) => !v)}
                className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/15"
              >
                {previewExpanded ? "حالت بازشده" : "حالت جمع‌شده"}
              </button>
              <button
                type="button"
                onClick={() => setPreviewDark((v) => !v)}
                className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/15"
              >
                {previewDark ? "تم تاریک" : "تم روشن"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setPreviewTheme((t) =>
                    t === "emerald" ? "martyr" : t === "martyr" ? "amber" : "emerald"
                  )
                }
                className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-slate-200 hover:bg-white/15"
              >
                {previewTheme === "emerald"
                  ? "مناسبت: عادی"
                  : previewTheme === "martyr"
                  ? "مناسبت: شهدا"
                  : "مناسبت: جمعه/ملی"}
              </button>
            </div>
          </div>

          {/* شبیه‌سازی کارت بومی نوتیفیکیشن اندروید */}
          <div
            data-reader-surface="true"
            dir="ltr"
            style={{
              backgroundColor: pCardBg,
              border: `1px solid ${pCardBorder}`,
              borderRadius: 16,
              padding: "10px 12px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.28)",
            }}
          >
            {/* ردیف اصلی */}
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  backgroundColor: pNextBg,
                  border: `1px solid ${pNextBorder}`,
                  borderRadius: 10,
                  padding: "4px 9px",
                  textAlign: "center",
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 9, fontWeight: 700, color: pEmerald, lineHeight: 1.2 }}>
                  {"اذان بعدی"}
                </div>
                <div
                  dir="rtl"
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: pTextPrimary,
                    marginTop: 2,
                    lineHeight: 1.2,
                  }}
                >
                  {previewExpanded ? "مغرب ۱۷:۰۴" : "۱۷:۰۴"}
                </div>
              </div>

              <div style={{ flex: 1, minWidth: 0, textAlign: "right" }}>
                <div
                  dir="rtl"
                  style={{
                    fontSize: previewExpanded ? 13 : 12.5,
                    fontWeight: 800,
                    color: pTextPrimary,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {today.solarFull}
                </div>
                {previewExpanded ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: 5,
                      marginTop: 2,
                      fontSize: 10,
                    }}
                  >
                    <span style={{ color: pTextMuted }}>{today.gregFull}</span>
                    <span style={{ color: pTextMuted }}>•</span>
                    <span dir="rtl" style={{ color: pGold, fontWeight: 700 }}>
                      {today.hijriFull}
                    </span>
                  </div>
                ) : (
                  <div
                    dir="rtl"
                    style={{
                      fontSize: 10.5,
                      color: pTextSecondary,
                      marginTop: 2,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {`${today.hijriShort}  •  ${today.gregShort}`}
                  </div>
                )}
              </div>

              {/* برگه تقویم رومیزی */}
              <div style={{ width: previewExpanded ? 46 : 40, flexShrink: 0 }}>
                <div
                  style={{
                    background: themeMeta.headerGrad,
                    borderTopLeftRadius: 9,
                    borderTopRightRadius: 9,
                    height: 15,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 8.5,
                    fontWeight: 800,
                    color: "#FFFFFF",
                  }}
                >
                  {today.solarMonth}
                </div>
                <div
                  style={{
                    backgroundColor: pBadgeBodyBg,
                    border: `1px solid ${pBadgeBorder}`,
                    borderTop: "none",
                    borderBottomLeftRadius: 9,
                    borderBottomRightRadius: 9,
                    height: previewExpanded ? 29 : 26,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: previewExpanded ? 17 : 15,
                    fontWeight: 900,
                    color: pTextPrimary,
                  }}
                >
                  {today.solarDay}
                </div>
              </div>
            </div>

            {previewExpanded && (
              <>
                <div style={{ height: 1, backgroundColor: pDivider, margin: "8px 0" }} />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-end",
                    gap: 6,
                    backgroundColor: themeMeta.occBg,
                    border: `1px solid ${themeMeta.occBorder}`,
                    borderRadius: 10,
                    padding: "5px 9px",
                  }}
                >
                  <span
                    dir="rtl"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: themeMeta.occText,
                    }}
                  >
                    {themeMeta.occLabel}
                  </span>
                  <span style={{ fontSize: 12 }}>{themeMeta.icon}</span>
                </div>

                <div
                  dir="rtl"
                  style={{
                    fontSize: 9,
                    color: pTextMuted,
                    marginTop: 7,
                    marginBottom: 4,
                    textAlign: "right",
                  }}
                >
                  {"اوقات شرعی امروز  •  افق حسن‌آباد خالصه (مقادیر نمونه)"}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 5 }}>
                  {[
                    { label: "مغرب", time: "۱۷:۰۴", active: true },
                    { label: "ظهر", time: "۱۲:۰۰", active: false },
                    { label: "طلوع", time: "۰۷:۱۰", active: false },
                    { label: "صبح", time: "۰۵:۳۴", active: false },
                  ].map((item) => (
                    <div
                      key={item.label}
                      style={{
                        backgroundColor: item.active ? pNextBg : pPillBg,
                        border: `1px solid ${item.active ? pNextBorder : pPillBorder}`,
                        borderRadius: 9,
                        padding: "4px 2px",
                        textAlign: "center",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 9,
                          fontWeight: 700,
                          color: item.active ? pEmerald : pTextMuted,
                        }}
                      >
                        {item.label}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: 800,
                          color: item.active ? pEmerald : pTextPrimary,
                          marginTop: 1,
                        }}
                      >
                        {item.time}
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 5,
                    marginTop: 7,
                  }}
                >
                  {["یادمان شهدا", "اوقات شرعی", "تلاوت قرآن"].map((act) => (
                    <div
                      key={act}
                      style={{
                        backgroundColor: pActionBg,
                        border: `1px solid ${pActionBorder}`,
                        borderRadius: 8,
                        padding: "5px 4px",
                        textAlign: "center",
                        fontSize: 9.5,
                        fontWeight: 700,
                        color: pActionText,
                      }}
                    >
                      {act}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* یادآور روزانه */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-black text-white">{"⏰ یادآور روزانه ختم قرآن و شهدا"}</div>
              <p className="mt-1 text-xs leading-5 text-slate-300">
                {"ارسال نوتیفیکیشن روزانه در ساعت دلخواه برای قرائت آیه روز"}
              </p>
            </div>
            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
              <input
                type="checkbox"
                checked={dailyReminder}
                onChange={(e) => {
                  setDailyReminder(e.target.checked);
                  void updateReminder(e.target.checked, reminderTime);
                }}
                className="peer sr-only"
              />
              <div className="h-7 w-12 rounded-full bg-slate-700 transition peer-checked:bg-amber-500 after:absolute after:top-1 after:right-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:-translate-x-5" />
            </label>
          </div>
          {dailyReminder && (
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs font-bold text-slate-300">{"ساعت ارسال یادآور:"}</span>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => {
                  setReminderTime(e.target.value);
                  void updateReminder(true, e.target.value);
                }}
                className="rounded-xl border border-amber-500/40 bg-[#06131E] px-3 py-1.5 text-sm font-black text-amber-500 outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <button
            type="button"
            onClick={() => void sendTest()}
            className="rounded-2xl bg-amber-600 px-5 py-2.5 text-xs font-black text-white shadow-lg transition hover:bg-amber-500 active:scale-95"
          >
            {"🔔 تست اعلان یادآور روزانه"}
          </button>
          {!isNative && permission === "denied" && (
            <span className="text-xs text-amber-500">{"دسترسی اعلان در مرورگر مسدود است."}</span>
          )}
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-bold ${
              statusTone === "warn"
                ? "border-amber-500/40 bg-amber-500/10 text-amber-500"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
            }`}
          >
            {statusTone === "warn" ? "⚠ " : "✓ "}
            {statusMsg}
          </div>
        )}
      </div>
    </section>
  );
}