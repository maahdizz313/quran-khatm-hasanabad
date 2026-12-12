"use client";

import { useEffect, useState } from "react";

interface NooraNativeApi {
  isNativeApp?: () => boolean;
  setTopCalendarEnabled?: (enabled: boolean) => void;
  setDailyReminder?: (enabled: boolean, hour: number, minute: number) => void;
  getReminderSettings?: () => string;
  sendTestNotification?: () => void;
}

declare global {
  interface Window {
    NooraNative?: NooraNativeApi;
  }
}

export default function AppNotificationSettings() {
  const [isNative, setIsNative] = useState(false);
  const [topCalendar, setTopCalendar] = useState(true);
  const [dailyReminder, setDailyReminder] = useState(true);
  const [reminderTime, setReminderTime] = useState("20:30");
  const [permission, setPermission] = useState("default");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if ("Notification" in window) setPermission(Notification.permission);
    const native = window.NooraNative;
    if (native?.isNativeApp?.()) {
      setIsNative(true);
      try {
        if (native.getReminderSettings) {
          const p = JSON.parse(native.getReminderSettings());
          setTopCalendar(Boolean(p.topCalendar));
          setDailyReminder(Boolean(p.dailyReminder));
          setReminderTime(`${String(p.hour ?? 20).padStart(2, "0")}:${String(p.minute ?? 30).padStart(2, "0")}`);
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

  const notifyUser = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const toggleTopCalendar = (checked: boolean) => {
    setTopCalendar(checked);
    localStorage.setItem("noora_top_cal", checked ? "1" : "0");
    if (window.NooraNative?.setTopCalendarEnabled) {
      window.NooraNative.setTopCalendarEnabled(checked);
      notifyUser(checked ? "تقویم دائمی در نوار بالای گوشی فعال شد." : "تقویم نوار بالای گوشی غیرفعال شد.");
    } else {
      notifyUser("تنظیم ذخیره شد (نمایش در نوار بالا مخصوص نسخه اندروید است).");
    }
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
      notifyUser("اعلان آزمایشی به نوار اعلان گوشی ارسال شد.");
      return;
    }
    if (!("Notification" in window)) return notifyUser("مرورگر از اعلان پشتیبانی نمی‌کند.");
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    setPermission(perm);
    if (perm !== "granted") return notifyUser("دسترسی اعلان در مرورگر مسدود است.");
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
    notifyUser("اعلان آزمایشی ارسال شد.");
  };

  return (
    <section dir="rtl" className="mx-auto my-6 max-w-2xl rounded-3xl border border-amber-400/30 bg-[#130729]/90 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-lg font-black text-amber-300">🔔 تنظیمات تقویم نوار بالا و اعلان‌ها</h2>
          <p className="mt-1 text-xs text-slate-300">نمایش تاریخ شمسی و سالروز ۱۴ شهید حسن‌آباد خالصه در نوار بالای موبایل</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-[11px] font-bold ${isNative ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-purple-400/40 bg-purple-500/15 text-purple-200"}`}>
          {isNative ? "📱 متصل به اپ اندروید" : "🌐 نسخه وب / PWA"}
        </span>
      </div>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div>
            <div className="text-sm font-black text-white">📅 تقویم دائمی در نوار بالای گوشی</div>
            <p className="mt-1 text-xs leading-6 text-slate-300">نمایش عدد روز ماه شمسی در نوار وضعیت بالا و سالروز شهادت شهدا در نوار اعلان</p>
          </div>
          <label className="relative inline-flex shrink-0 cursor-pointer items-center">
            <input type="checkbox" checked={topCalendar} onChange={(e) => toggleTopCalendar(e.target.checked)} className="peer sr-only" />
            <div className="h-7 w-12 rounded-full bg-slate-700 transition peer-checked:bg-amber-500 after:absolute after:top-1 after:right-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:-translate-x-5" />
          </label>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-black text-white">⏰ یادآور روزانه ختم قرآن و شهدا</div>
              <p className="mt-1 text-xs leading-6 text-slate-300">ارسال نوتیفیکیشن روزانه در ساعت دلخواه برای قرائت آیه روز</p>
            </div>
            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
              <input type="checkbox" checked={dailyReminder} onChange={(e) => { setDailyReminder(e.target.checked); updateReminder(e.target.checked, reminderTime); }} className="peer sr-only" />
              <div className="h-7 w-12 rounded-full bg-slate-700 transition peer-checked:bg-pink-500 after:absolute after:top-1 after:right-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:-translate-x-5" />
            </label>
          </div>
          {dailyReminder && (
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs font-bold text-slate-300">ساعت ارسال یادآور:</span>
              <input type="time" value={reminderTime} onChange={(e) => { setReminderTime(e.target.value); updateReminder(true, e.target.value); }} className="rounded-xl border border-amber-400/40 bg-[#090215] px-3 py-1.5 text-sm font-black text-amber-300 outline-none" />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button type="button" onClick={sendTest} className="rounded-2xl bg-gradient-to-l from-amber-500 to-pink-600 px-5 py-2.5 text-xs font-black text-white shadow-lg transition hover:opacity-95">
            🔔 ارسال اعلان آزمایشی
          </button>
          {!isNative && permission === "denied" && <span className="text-xs text-rose-400">دسترسی اعلان در مرورگر مسدود است.</span>}
        </div>
        {statusMsg && <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-200">✓ {statusMsg}</div>}
      </div>
    </section>
  );
}