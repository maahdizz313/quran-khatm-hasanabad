"use client";
import NooraLogo from "@/components/NooraLogo";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "خانه", icon: "🏠" },
  { href: "/khatm", label: "ختم همگانی", icon: "✨" },
  { href: "/tilawat", label: "قرآن کامل", icon: "📖" },
  { href: "/awqat", label: "تقویم و اوقات", icon: "🕌" },
  { href: "/notifications", label: "اعلان‌ها و اپ", icon: "🔔" },
  { href: "/dua", label: "ادعیه و زیارات منتخب", icon: "🤲" },
  { href: "/ibadat", label: "ذکرشمار", icon: "📿" },
  { href: "/shohada", label: "یادمان شهدا", icon: "🌷" },
  { href: "/sadaghah", label: "صدقه", icon: "💚" },
];

export default function DesktopNav() {
  const pathname = usePathname();

  return (
    <nav
      dir="rtl"
      className="hidden lg:block sticky top-0 z-40 border-b border-white/10 bg-[#0c041c]/95 backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-6 py-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-lg">
            🕌
          </span>
          <div className="leading-tight">
            <div className="text-sm font-black text-white">نورا</div>
            <div className="text-[10px] font-bold text-amber-300/90">
              پایگاه بسیج حسن‌آباد خالصه
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-black transition ${
                  active
                    ? "border border-amber-400/50 bg-gradient-to-l from-amber-500/25 to-pink-500/20 text-amber-200 shadow-sm"
                    : "text-purple-200/80 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <a
          href="https://eitaa.com/hasanabadchekhabar"
          target="_blank"
          rel="noreferrer"
          className="shrink-0 flex items-center gap-1.5 rounded-xl border border-orange-400/45 bg-orange-500/15 px-3 py-2 text-xs font-black text-orange-200 transition hover:border-orange-300 hover:bg-orange-500/25 hover:text-white"
        >
          <span>📢</span>
          <span>کانال ایتا</span>
        </a>
      </div>
    </nav>
  );
}