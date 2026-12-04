"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "خانه", icon: "🏠" },
  { href: "/tilawat", label: "قرآن", icon: "📖" },
  { href: "/awqat", label: "اوقات شرعی", icon: "🕌" },
  { href: "/dua", label: "ادعیه", icon: "🤲" },
  { href: "/ibadat", label: "ذکرشمار", icon: "📿" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      dir="rtl"
      aria-label="ناوبری پایین صفحه"
      className="lg:hidden fixed right-0 bottom-0 left-0 z-40 border-t border-white/15 bg-[#0e0521]/95 px-1.5 py-1.5 shadow-[0_-8px_25px_rgba(0,0,0,0.65)] backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-xl items-center justify-around">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 transition-all duration-200 ${
                isActive
                  ? "bg-gradient-to-t from-pink-500/20 to-purple-500/10 text-amber-300"
                  : "text-purple-200/70 hover:text-white"
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              <span className="text-[10px] font-black tracking-tight">
                {item.label}
              </span>
              {isActive && (
                <span className="mt-0.5 h-1 w-4 rounded-full bg-amber-400" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
