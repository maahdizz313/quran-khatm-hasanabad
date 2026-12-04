"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import NooraLogo from "@/components/NooraLogo";

type StatsResponse = {
  khatmNumber?: number;
  currentKhatmAssigned: number;
  myAssigned: number;
  completedKhatms: number;
  progressPercent: number;
};

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"[Number(digit)]);

const BAGH_STARS = [
  { id: 1, top: "8%", left: "12%", size: 16, speed: 0.18, opacity: 0.8 },
  { id: 2, top: "15%", left: "82%", size: 12, speed: 0.28, opacity: 0.65 },
  { id: 3, top: "28%", left: "24%", size: 20, speed: 0.12, opacity: 0.9 },
  { id: 4, top: "36%", left: "88%", size: 14, speed: 0.22, opacity: 0.75 },
  { id: 5, top: "49%", left: "8%", size: 18, speed: 0.3, opacity: 0.75 },
  { id: 6, top: "58%", left: "76%", size: 22, speed: 0.15, opacity: 0.85 },
  { id: 7, top: "71%", left: "18%", size: 13, speed: 0.25, opacity: 0.6 },
  { id: 8, top: "82%", left: "85%", size: 17, speed: 0.2, opacity: 0.8 },
  { id: 9, top: "91%", left: "42%", size: 15, speed: 0.16, opacity: 0.7 },
];

const FEATURE_CARDS = [
  {
    href: "/tilawat",
    icon: "\uD83D\uDCD6",
    title: "\u0645\u0635\u062D\u0641 \u06A9\u0627\u0645\u0644 \u0642\u0631\u0622\u0646",
    subtitle: "\u0642\u0631\u0627\u0626\u062A \u06F3\u06F0 \u062C\u0632\u0621 \u0628\u0627 \u0635\u0648\u062A \u0648 \u062A\u0631\u062C\u0645\u0647",
    border: "border-emerald-400/35",
    gradient: "from-emerald-950/60 to-[#230e45]",
    accent: "text-emerald-300",
  },
  {
    href: "/dua",
    icon: "\uD83E\uDD32",
    title: "\u0645\u0641\u0627\u062A\u06CC\u062D \u0648 \u0627\u062F\u0639\u06CC\u0647",
    subtitle: "\u0627\u062F\u0639\u06CC\u0647 \u0628\u0631\u06AF\u0632\u06CC\u062F\u0647 \u0628\u0627 \u0635\u0648\u062A \u0648 \u062A\u0631\u062C\u0645\u0647",
    border: "border-amber-400/35",
    gradient: "from-amber-950/55 to-[#230e45]",
    accent: "text-amber-300",
  },
  {
    href: "/awqat",
    icon: "\uD83D\uDD4C",
    title: "\u062A\u0642\u0648\u06CC\u0645 \u0648 \u0627\u0648\u0642\u0627\u062A",
    subtitle: "\u0627\u0648\u0642\u0627\u062A \u0634\u0631\u0639\u06CC \u0648 \u0645\u0646\u0627\u0633\u0628\u062A\u200C\u0647\u0627\u06CC \u0631\u0648\u0632",
    border: "border-sky-400/35",
    gradient: "from-sky-950/60 to-[#230e45]",
    accent: "text-sky-300",
  },
  {
    href: "/ibadat",
    icon: "\uD83D\uDCFF",
    title: "\u0630\u06A9\u0631\u0634\u0645\u0627\u0631 \u0648 \u0631\u06A9\u0639\u062A\u200C\u0634\u0645\u0627\u0631",
    subtitle: "\u062A\u0633\u0628\u06CC\u062D\u0627\u062A \u0648 \u0634\u0645\u0627\u0631\u0634 \u0631\u06A9\u0639\u0627\u062A \u0646\u0645\u0627\u0632",
    border: "border-purple-400/35",
    gradient: "from-purple-950/65 to-[#230e45]",
    accent: "text-purple-300",
  },
  {
    href: "/shohada",
    icon: "\uD83C\uDF37",
    title: "\u06CC\u0627\u062F\u0645\u0627\u0646 \u06F1\u06F4 \u0634\u0647\u06CC\u062F",
    subtitle: "\u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647 \u0648 \u0632\u0646\u062F\u06AF\u06CC\u0646\u0627\u0645\u0647 \u0634\u0647\u062F\u0627",
    border: "border-rose-400/35",
    gradient: "from-rose-950/60 to-[#230e45]",
    accent: "text-rose-300",
  },
  {
    href: "/sadaghah",
    icon: "\uD83D\uDC9A",
    title: "\u0635\u062F\u0642\u0647 \u0648 \u0646\u0630\u0648\u0631\u0627\u062A",
    subtitle: "\u067E\u0631\u062F\u0627\u062E\u062A \u0622\u0646\u0644\u0627\u06CC\u0646 \u0635\u062F\u0642\u0647 \u0648 \u062E\u06CC\u0631\u0627\u062A",
    border: "border-teal-400/35",
    gradient: "from-teal-950/60 to-[#230e45]",
    accent: "text-teal-300",
  },
];

export default function HomePage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [scrollY, setScrollY] = useState<number>(0);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setStats(data.stats ?? data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadStats();

    if (typeof window !== "undefined") {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      setIsStandalone(standalone);
    }

    const handleScroll = () => {
      setScrollY(window.scrollY || 0);
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, [loadStats]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") setDeferredPrompt(null);
    } else {
      setCopiedLink(false);
      setShowInstallGuide(true);
    }
  };

  const progress = stats?.progressPercent ?? 0;

  const statsSummary = useMemo(
    () => [
      { label: "\u0622\u06CC\u0627\u062A \u062E\u062A\u0645 \u062C\u0627\u0631\u06CC", value: stats?.currentKhatmAssigned != null ? PERSIAN_DIGITS(stats.currentKhatmAssigned) : "\u2014" },
      { label: "\u0633\u0647\u0645 \u062A\u0644\u0627\u0648\u062A \u0634\u0645\u0627", value: stats?.myAssigned != null ? PERSIAN_DIGITS(stats.myAssigned) : "\u2014" },
      { label: "\u062E\u062A\u0645\u200C\u0647\u0627\u06CC \u06A9\u0627\u0645\u0644\u200C\u0634\u062F\u0647", value: stats?.completedKhatms != null ? PERSIAN_DIGITS(stats.completedKhatms) : "\u2014" },
    ],
    [stats]
  );

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-pink-500 selection:text-white pb-14"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-24 -right-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute top-1/3 -left-20 h-72 w-72 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="absolute bottom-10 right-1/4 h-64 w-64 rounded-full bg-pink-600/10 blur-3xl" />

        {BAGH_STARS.map((star) => {
          const offsetY = -(scrollY * star.speed);
          return (
            <svg
              key={star.id}
              viewBox="0 0 24 24"
              className="absolute transition-transform duration-75 ease-out"
              style={{
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                opacity: star.opacity,
                transform: `translate3d(0, ${offsetY}px, 0) rotate(${star.id * 15}deg)`,
              }}
            >
              <path
                d="M12 1L14.4 9.6L23 12L14.4 14.4L12 23L9.6 14.4L1 12L9.6 9.6L12 1Z"
                fill="#FDE68A"
              />
            </svg>
          );
        })}
      </div>

      <div className="relative z-10 mx-auto max-w-xl lg:max-w-6xl px-3.5 pt-3.5 sm:pt-5 sm:px-6 lg:px-8 lg:pt-7 space-y-5 lg:space-y-8">
        <header className="lg:hidden flex items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-[#120729]/90 px-3 py-2.5 shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="shrink-0 flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/45 bg-gradient-to-br from-amber-500/20 to-purple-600/25 shadow">
              <NooraLogo className="h-6.5 w-6.5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xs sm:text-sm font-black text-white leading-tight">
                {"\u0633\u0627\u0645\u0627\u0646\u0647 \u062C\u0627\u0645\u0639 \u0641\u0631\u0647\u0646\u06AF\u06CC \u0646\u0648\u0631\u0627"}
              </h1>
              <p className="truncate text-[10px] sm:text-[11px] font-bold text-amber-300/90 mt-0.5">
                {"\u067E\u0627\u06CC\u06AF\u0627\u0647 \u0628\u0633\u06CC\u062C \u0634\u0647\u06CC\u062F\u0627\u0646 \u062D\u0633\u0646\u200C\u0622\u0628\u0627\u062F \u062E\u0627\u0644\u0635\u0647"}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-1.5">
            {!isStandalone && (
              <button
                type="button"
                onClick={() => void handleInstallClick()}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-black text-amber-200 transition hover:border-amber-300 hover:text-white active:scale-95"
              >
                <span>{"\uD83D\uDCF2"}</span>
                <span>{"\u0646\u0635\u0628"}</span>
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          <section className="lg:col-span-5 relative overflow-hidden rounded-[28px] border-2 border-amber-400/55 bg-gradient-to-br from-[#25104d]/95 via-[#170933]/95 to-[#230e45]/95 p-4.5 sm:p-6 lg:p-7 shadow-[0_12px_40px_rgba(236,72,153,0.24)] space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                  <span>{"\u2728"}</span>
                  <span>{"\u067E\u0648\u06CC\u0634 \u0645\u062D\u0648\u0631\u06CC \u0628\u0631\u0646\u0627\u0645\u0647"}</span>
                </span>
                <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
                  {"\u0622\u06CC\u0647 \u0628\u0647 \u0622\u06CC\u0647 \u062A\u0627 \u0622\u0633\u0645\u0627\u0646"}
                </h2>
                <p className="text-[11px] font-medium text-purple-200/85">
                  {"\u0628\u0647 \u0646\u06CC\u0627\u0628\u062A \u0627\u0632 \u06F1\u06F4 \u0634\u0647\u06CC\u062F \u062D\u0633\u0646\u200C\u0622\u0628\u0627\u062F \u062E\u0627\u0644\u0635\u0647"}
                </p>
              </div>

              <div className="shrink-0 rounded-2xl border border-pink-400/40 bg-pink-500/15 px-3 py-1.5 text-center">
                <div className="text-[11px] font-black text-amber-300">
                  {stats?.khatmNumber ? `\u062E\u062A\u0645 ${PERSIAN_DIGITS(stats.khatmNumber)}` : "\u062E\u062A\u0645 \u062C\u0627\u0631\u06CC"}
                </div>
                <div className="mt-0.5 text-sm font-black text-white tabular-nums">
                  {PERSIAN_DIGITS(progress)}{"\u066A"}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="h-3 w-full overflow-hidden rounded-full bg-black/55 border border-white/15 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-amber-400 via-pink-500 to-purple-500 transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {statsSummary.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/15 bg-black/40 py-2.5 px-1.5 shadow-inner"
                  >
                    <div className="text-base sm:text-lg font-black text-amber-300 tabular-nums">
                      {item.value}
                    </div>
                    <div className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-purple-100/85">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Link
              href="/khatm"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-pink-600 to-purple-600 py-3.5 text-sm font-black text-white shadow-[0_8px_25px_rgba(236,72,153,0.4)] transition hover:opacity-95 active:scale-[0.98]"
            >
              <span>{"\u062F\u0631\u06CC\u0627\u0641\u062A \u0633\u0647\u0645 \u0622\u06CC\u0647 \u0648 \u0648\u0631\u0648\u062F \u0628\u0647 \u062E\u062A\u0645"}</span>
              <span>{"\u2728"}</span>
            </Link>
          </section>

          <section className="lg:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm lg:text-base font-black text-amber-200">
                {"\u0628\u062E\u0634\u200C\u0647\u0627\u06CC \u0633\u0627\u0645\u0627\u0646\u0647 \u062C\u0627\u0645\u0639"}
              </h2>
              <a
                href="https://eitaa.com/hasanabadchekhabar"
                target="_blank"
                rel="noreferrer"
                className="md:hidden inline-flex items-center gap-1 rounded-full border border-orange-400/35 bg-orange-500/15 px-2.5 py-1 text-[11px] font-extrabold text-orange-200"
              >
                <span>{"\uD83D\uDCE2"}</span>
                <span>{"\u06A9\u0627\u0646\u0627\u0644 \u0627\u06CC\u062A\u0627 \u067E\u0627\u06CC\u06AF\u0627\u0647 \u0646\u0648\u0631\u0627"}</span>
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
              {FEATURE_CARDS.map((card) => (
                <Link
                  key={card.href}
                  href={card.href}
                  className={`group flex min-h-[106px] sm:min-h-[120px] flex-col justify-between rounded-2xl border ${card.border} bg-gradient-to-br ${card.gradient} p-3 sm:p-4 shadow-md transition hover:scale-[1.02] active:scale-98`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl sm:text-2xl">{card.icon}</span>
                    <span className={`text-[10px] font-black ${card.accent} opacity-80 group-hover:opacity-100`}>
                      {"\u2190"}
                    </span>
                  </div>

                  <div className="mt-2 space-y-0.5">
                    <h3 className="text-xs sm:text-sm font-black text-white leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] font-medium leading-relaxed text-purple-100/80">
                      {card.subtitle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <footer className="pt-2 text-center text-[11px] lg:text-xs text-purple-300/60">
          {"\u067E\u0627\u06CC\u06AF\u0627\u0647 \u0628\u0633\u06CC\u062C \u0634\u0647\u06CC\u062F\u0627\u0646 \u062D\u0633\u0646\u200C\u0622\u0628\u0627\u062F \u062E\u0627\u0644\u0635\u0647 \u2022 \u0645\u062A\u0646 \u0642\u0631\u0622\u0646 \u0627\u0632 \u067E\u0627\u06CC\u06AF\u0627\u0647"}{" "}
          <a
            href="https://tanzil.net"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-pink-400 underline"
          >
            Tanzil
          </a>
        </footer>
      </div>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] border border-amber-400/35 bg-[#140a2a] p-6 text-center shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-black text-white">{"\u0646\u0635\u0628 \u0631\u0648\u06CC \u0635\u0641\u062D\u0647 \u0627\u0635\u0644\u06CC \u06AF\u0648\u0634\u06CC \u06CC\u0627 \u062F\u0633\u06A9\u062A\u0627\u067E"}</h3>
            <p className="text-xs leading-6 text-purple-200/85">
              {"\u062F\u0631 \u0645\u0646\u0648\u06CC \u0645\u0631\u0648\u0631\u06AF\u0631 \u062E\u0648\u062F \u06AF\u0632\u06CC\u0646\u0647"} <strong className="text-amber-300">Add to Home Screen</strong> {"\u06CC\u0627"} <strong className="text-amber-300">Install App</strong> {"\u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0627\u067E\u0644\u06CC\u06A9\u06CC\u0634\u0646 \u0628\u062F\u0648\u0646 \u0646\u06CC\u0627\u0632 \u0628\u0647 \u062F\u0627\u0646\u0644\u0648\u062F \u0646\u0635\u0628 \u0634\u0648\u062F."}
            </p>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.origin);
                setCopiedLink(true);
              }}
              className="w-full rounded-xl border border-amber-400/40 bg-amber-500/20 py-2.5 text-xs font-extrabold text-amber-200"
            >
              {copiedLink ? "\u2713 \u0644\u06CC\u0646\u06A9 \u06A9\u067E\u06CC \u0634\u062F!" : "\uD83D\uDCCB \u06A9\u067E\u06CC \u0622\u062F\u0631\u0633 \u0633\u0627\u06CC\u062A"}
            </button>
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-2.5 text-xs font-black text-white"
            >
              {"\u0628\u0633\u062A\u0646"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}