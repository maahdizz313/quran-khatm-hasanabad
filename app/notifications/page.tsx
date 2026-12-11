import AppNotificationSettings from "@/components/AppNotificationSettings";
import Link from "next/link";

export const metadata = {
  title: "تنظیمات تقویم نوار بالا و اعلان‌ها",
  description: "مدیریت نمایش تقویم شمسی در نوار بالای موبایل و یادآور روزانه ختم قرآن و یادمان شهدای حسن‌آباد خالصه",
};

export default function NotificationsPage() {
  return (
    <main dir="rtl" className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-black text-white">📱 تنظیمات اپلیکیشن و اعلان‌ها</h1>
        <Link href="/awqat" className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-white/10">
          بازگشت به تقویم ◄
        </Link>
      </div>
      <AppNotificationSettings />
    </main>
  );
}