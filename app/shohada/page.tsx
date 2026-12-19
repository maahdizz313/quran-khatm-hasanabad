"use client";

import { useBackHandler } from "@/lib/back-navigation";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MARTYRS, type Martyr } from "@/lib/martyrs";

const SHOHADA_REMOTE_ORIGIN = "https://quran-khatm-hasanabad.onrender.com";

function isNativeAppEnv(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    NooraNative?: unknown;
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  return (
    Boolean(w.NooraNative) ||
    Boolean(w.Capacitor?.isNativePlatform && w.Capacitor.isNativePlatform())
  );
}

function resolveMartyrAsset(src: string): string {
  if (!src || src.startsWith("http://") || src.startsWith("https://")) return src;
  if (isNativeAppEnv() && src.startsWith("/shohada/")) {
    return `${SHOHADA_REMOTE_ORIGIN}${src}`;
  }
  return src;
}

const ARABIC_FONT =
  '"QuranLocalFont", "Amiri Quran", "Scheherazade New", "Traditional Arabic", serif';

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"[Number(digit)]);

function formatAudioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return formatted.replace(/\d/g, (d) => "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9"[Number(d)]);
}

function RealisticMartyrDogTag({
  count,
  onIncrement,
}: {
  count: number;
  onIncrement: () => void;
}) {
  const [pressed, setPressed] = useState(false);

  const handlePress = () => {
    setPressed(true);
    onIncrement();
    setTimeout(() => setPressed(false), 300);
  };

  return (
    <div className="mx-auto flex w-full flex-col items-center justify-center select-none">
      {/* زنجیر ساچمه‌ای استیل ظریف در بالای پلاک */}
      <svg
        viewBox="0 0 80 18"
        className="h-4 w-20 -mb-1 overflow-visible drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="steelBall" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </radialGradient>
        </defs>
        {[
          [26, 1],
          [30, 5],
          [34, 9],
          [38, 13],
          [54, 1],
          [50, 5],
          [46, 9],
          [42, 13],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r="2"
            fill="url(#steelBall)"
            stroke="#334155"
            strokeWidth="0.35"
          />
        ))}
      </svg>

      {/* بدنه پلاک استیل روشن و واقع‌گرایانه */}
      <button
        type="button"
        onClick={handlePress}
        aria-label="\u0644\u0645\u0633 \u067E\u0644\u0627\u06A9 \u0628\u0631\u0627\u06CC \u062B\u0628\u062A \u0635\u0644\u0648\u0627\u062A"
        className={`group relative mx-auto flex items-center gap-3 rounded-full border border-white/80 bg-gradient-to-br from-[#eceae4] via-[#d4cfc5] to-[#b5afa3] px-4 py-2 text-stone-900 shadow-[0_8px_20px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(0,0,0,0.25)] transition-all duration-150 hover:brightness-105 active:scale-[0.97] cursor-pointer ${
          pressed ? "ring-2 ring-[#239f40]" : ""
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full opacity-25 bg-[repeating-linear-gradient(100deg,transparent,transparent_2px,rgba(0,0,0,0.14)_3px)]"
        />

        {/* حلقه پانچ‌شده زنجیر */}
        <span
          aria-hidden="true"
          className="relative z-10 h-2.5 w-2.5 shrink-0 rounded-full border border-stone-500 bg-[#524532] shadow-inner"
        />

        <div className="relative z-10 text-right leading-tight">
          <div className="text-[11px] sm:text-xs font-black tracking-tight text-stone-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
            {"\u0646\u0627\u0645: \u0634\u0647\u06CC\u062F \u0631\u0627\u0647 \u0648\u0637\u0646"}
          </div>
          <div className="text-[10px] font-extrabold text-stone-800 drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]">
            {"\u0641\u0631\u0632\u0646\u062F \u0631\u0648\u062D\u200C\u0627\u0644\u0644\u0647"}
          </div>
        </div>

        <div className="relative z-10 border-r border-stone-600/40 pr-3 text-center leading-tight">
          <div className="text-[11px] font-black tabular-nums text-stone-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
            {PERSIAN_DIGITS(count)} {"\u0635\u0644\u0648\u0627\u062A"}
          </div>
          <div className="text-[9px] font-black text-[#15803d]">
            {"+ \u0644\u0645\u0633 \u067E\u0644\u0627\u06A9"}
          </div>
        </div>

        {/* شیار برش واقعی پلاک */}
        <span
          aria-hidden="true"
          className="relative z-10 h-3.5 w-1 shrink-0 rounded-full bg-[#524532]/85 shadow-inner"
        />
      </button>
    </div>
  );
}

function ShohadaContent() {
  useRouter();
  const searchParams = useSearchParams();
  const initialQueryHandled = useRef(false);

  const [selectedMartyr, setSelectedMartyr] = useState<Martyr | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const [activeTab, setActiveTab] = useState<"bio" | "will" | "gallery">("bio");
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});
  const [dynamicGallery, setDynamicGallery] = useState<string[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [galleryOffline, setGalleryOffline] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncOnline = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (online) {
        setImgErrors({});
      }
    };
    syncOnline();
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    return () => {
      window.removeEventListener("online", syncOnline);
      window.removeEventListener("offline", syncOnline);
    };
  }, []);

  const [zoomedIndex, setZoomedIndex] = useState<number | null>(null);
  const [isZoomVisible, setIsZoomVisible] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const [salawatSent, setSalawatSent] = useState<Record<number, boolean>>({});
  const [totalSalawatCount, setTotalSalawatCount] = useState<number>(0);

  const [hasWillAudio, setHasWillAudio] = useState(false);
  const [isWillPlaying, setIsWillPlaying] = useState(false);
  const [willCurrentTime, setWillCurrentTime] = useState(0);
  const [willDuration, setWillDuration] = useState(0);
  const willAudioRef = useRef<HTMLAudioElement | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [visibleCards, setVisibleCards] = useState<Record<number, boolean>>({});

  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [audioLoadError, setAudioLoadError] = useState(false);
  const userPausedRef = useRef(false);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zoomTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("noora_shohada_salawat");
      if (saved) setTotalSalawatCount(Number(saved) || 0);
    } catch {
      // ignore
    }
  }, []);

  const handleDogTagSalawat = () => {
    setTotalSalawatCount((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem("noora_shohada_salawat", String(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(20);
    }
  };

  const zoomedPhoto =
    zoomedIndex !== null && dynamicGallery[zoomedIndex]
      ? dynamicGallery[zoomedIndex]
      : null;

  const handleNextPhoto = useCallback(() => {
    if (dynamicGallery.length <= 1) return;
    setZoomedIndex((prev) =>
      prev === null ? 0 : (prev + 1) % dynamicGallery.length
    );
  }, [dynamicGallery.length]);

  const handlePrevPhoto = useCallback(() => {
    if (dynamicGallery.length <= 1) return;
    setZoomedIndex((prev) =>
      prev === null
        ? 0
        : (prev - 1 + dynamicGallery.length) % dynamicGallery.length
    );
  }, [dynamicGallery.length]);

  const closeZoomedPhoto = useCallback(() => {
    setIsZoomVisible(false);
    zoomTimeoutRef.current = setTimeout(() => {
      setZoomedIndex(null);
    }, 280);
  }, []);

  useEffect(() => {
    if (zoomedIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        handleNextPhoto();
      } else if (e.key === "ArrowRight") {
        handlePrevPhoto();
      } else if (e.key === "Escape") {
        closeZoomedPhoto();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [zoomedIndex, handleNextPhoto, handlePrevPhoto, closeZoomedPhoto]);

  useEffect(() => {
    if (zoomedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [zoomedIndex]);

  const openMartyrModal = useCallback((martyr: Martyr) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setSelectedMartyr(martyr);
    setActiveTab("bio");
    setZoomedIndex(null);
    setIsZoomVisible(false);
    setDynamicGallery([]);
    setLoadingGallery(true);

    fetch(`/api/shohada-gallery?id=${martyr.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.images)) {
          setDynamicGallery(data.images);
        }
      })
      .catch(() => {
        setDynamicGallery([]);
      })
      .finally(() => {
        setLoadingGallery(false);
      });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsModalVisible(true);
      });
    });
  }, []);

  useEffect(() => {
    if (initialQueryHandled.current) return;
    const martyrParam = searchParams.get("martyr");
    if (martyrParam) {
      const found = MARTYRS.find((m) => m.id === Number(martyrParam));
      if (found) {
        initialQueryHandled.current = true;
        openMartyrModal(found);
      }
    }
  }, [searchParams, openMartyrModal]);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY;
          const docHeight =
            document.documentElement.scrollHeight - window.innerHeight;
          const progress =
            docHeight > 0 ? Math.min(1, Math.max(0, currentY / docHeight)) : 0;

          setScrollProgress(progress);
          ticking = false;
        });
        ticking = true;
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idAttr = entry.target.getAttribute("data-martyr-id");
            if (idAttr) {
              setVisibleCards((prev) => ({ ...prev, [Number(idAttr)]: true }));
            }
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -30px 0px" }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const audio = new Audio("/shohada-music.mp3");
    audio.loop = true;
    audio.volume = 0.7;
    bgAudioRef.current = audio;

    audio.onplay = () => setIsMusicPlaying(true);
    audio.onpause = () => setIsMusicPlaying(false);
    audio.onerror = () => {
      setAudioLoadError(true);
      setIsMusicPlaying(false);
    };

    const startAudio = () => {
      if (userPausedRef.current || !bgAudioRef.current) return;
      bgAudioRef.current
        .play()
        .then(() => {
          setIsMusicPlaying(true);
          setAudioLoadError(false);
          removeUnlockListeners();
        })
        .catch(() => {});
    };

    const removeUnlockListeners = () => {
      window.removeEventListener("click", startAudio);
      window.removeEventListener("touchstart", startAudio);
      window.removeEventListener("pointerdown", startAudio);
      window.removeEventListener("keydown", startAudio);
    };

    startAudio();

    window.addEventListener("click", startAudio);
    window.addEventListener("touchstart", startAudio);
    window.addEventListener("pointerdown", startAudio);
    window.addEventListener("keydown", startAudio);

    return () => {
      removeUnlockListeners();
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
      if (zoomTimeoutRef.current) clearTimeout(zoomTimeoutRef.current);
      audio.pause();
      audio.src = "";
    };
  }, []);

  useEffect(() => {
    if (willAudioRef.current) {
      willAudioRef.current.pause();
      willAudioRef.current.src = "";
      willAudioRef.current = null;
    }
    setHasWillAudio(false);
    setIsWillPlaying(false);
    setWillCurrentTime(0);
    setWillDuration(0);

    if (!selectedMartyr) return;

    const audio = new Audio(`/shohada/wills/${selectedMartyr.id}.mp3`);
    audio.preload = "metadata";
    willAudioRef.current = audio;

    audio.onloadedmetadata = () => {
      setHasWillAudio(true);
      setWillDuration(audio.duration || 0);
    };
    audio.ontimeupdate = () => {
      setWillCurrentTime(audio.currentTime || 0);
    };
    audio.onended = () => {
      setIsWillPlaying(false);
      setWillCurrentTime(0);
    };
    audio.onerror = () => {
      setHasWillAudio(false);
      setIsWillPlaying(false);
    };

    return () => {
      audio.pause();
      audio.src = "";
    };
  }, [selectedMartyr]);

  const toggleBackgroundMusic = () => {
    const audio = bgAudioRef.current;
    if (!audio) return;

    if (isMusicPlaying) {
      userPausedRef.current = true;
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      userPausedRef.current = false;
      if (willAudioRef.current && isWillPlaying) {
        willAudioRef.current.pause();
        setIsWillPlaying(false);
      }
      audio
        .play()
        .then(() => {
          setIsMusicPlaying(true);
          setAudioLoadError(false);
        })
        .catch(() => {
          setAudioLoadError(true);
        });
    }
  };

  const toggleWillAudio = () => {
    const audio = willAudioRef.current;
    if (!audio) return;

    if (isWillPlaying) {
      audio.pause();
      setIsWillPlaying(false);
    } else {
      if (bgAudioRef.current && !bgAudioRef.current.paused) {
        bgAudioRef.current.pause();
        setIsMusicPlaying(false);
      }
      audio
        .play()
        .then(() => {
          setIsWillPlaying(true);
        })
        .catch(() => {
          setIsWillPlaying(false);
        });
    }
  };

  const handleWillSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = Number(e.target.value);
    setWillCurrentTime(newTime);
    if (willAudioRef.current) {
      willAudioRef.current.currentTime = newTime;
    }
  };

  const closeMartyrModal = () => {
    if (willAudioRef.current) {
      willAudioRef.current.pause();
      setIsWillPlaying(false);
    }
    setIsModalVisible(false);
    closeTimeoutRef.current = setTimeout(() => {
      setSelectedMartyr(null);
    }, 320);
  };

  useBackHandler(zoomedIndex !== null, closeZoomedPhoto, 30);
  useBackHandler(Boolean(selectedMartyr) && zoomedIndex === null, closeMartyrModal, 20);

  const openZoomedPhoto = (index: number) => {
    if (zoomTimeoutRef.current) clearTimeout(zoomTimeoutRef.current);
    setZoomedIndex(index);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsZoomVisible(true);
      });
    });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diffX) > 45) {
      if (diffX < 0) {
        handleNextPhoto();
      } else {
        handlePrevPhoto();
      }
    }
    touchStartX.current = null;
  };

  return (
    <div
      dir="rtl"
      lang="fa"
      className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-[#61523b] via-[#524532] to-[#3f3526] text-stone-100 antialiased selection:bg-[#239f40] selection:text-white"
    >
      <style jsx global>{`
        @keyframes fadeSlideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-tab-content {
          animation: fadeSlideIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* هاله نورانی گرم آفتابی و سه‌رنگ ملایم در بالای صفحه */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-64 bg-gradient-to-b from-[#fef3c7]/25 via-[#239f40]/15 to-transparent blur-2xl"
      />

      <div className="relative z-10 min-h-screen pb-20">
        <div className="mx-auto max-w-2xl lg:max-w-5xl px-3.5 pt-2.5 sm:px-6 space-y-2.5">
          {/* نوار بالای فشرده همراه با سربند قرمز حضرت زهرا (س) دقیقاً در مرکز */}
          <div className="grid grid-cols-[64px_1fr_64px] items-center gap-1.5">
            <div className="flex justify-start">
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-xl border border-[#e5d5b7]/50 bg-[#473c2b]/85 px-2.5 py-1.5 text-[11px] font-black text-[#fffbeb] shadow-sm transition hover:border-[#239f40] hover:bg-[#3b3224]"
              >
                <span>{"\u2192"}</span>
                <span>{"\u062E\u0627\u0646\u0647"}</span>
              </Link>
            </div>

            {/* سربند قرمز حضرت زهرا (س) با نوشته مشکی دقیقاً در مرکز صفحه */}
            <div className="flex justify-center">
              <div className="relative flex items-center gap-1.5 sm:gap-2 rounded-xl border-y-2 border-x border-red-950 bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#b91c1c] px-3 sm:px-5 py-1 shadow-[0_6px_16px_rgba(0,0,0,0.35)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1.5 top-0.5 border-t border-dashed border-black/35"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1.5 bottom-0.5 border-b border-dashed border-black/35"
                />
                <span className="h-1.5 w-1.5 rounded-full bg-neutral-950 shrink-0" />
                <span
                  lang="ar"
                  dir="rtl"
                  className="text-sm sm:text-lg font-black tracking-wide text-neutral-950 whitespace-nowrap"
                  style={{ fontFamily: ARABIC_FONT }}
                >
                  {"\u064A\u064E\u0627 \u0641\u064E\u0627\u0637\u0650\u0645\u064E\u0629\u064E \u0627\u0644\u0632\u064E\u0651\u0647\u0652\u0631\u064E\u0627\u0621 (\u0633)"}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-neutral-950 shrink-0" />
              </div>
            </div>

            {/* دکمه کوچک و جمع‌وجور پخش/قطع نوا */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={toggleBackgroundMusic}
                title={isMusicPlaying ? "\u0642\u0637\u0639 \u0646\u0648\u0627" : "\u067E\u062E\u0634 \u0646\u0648\u0627"}
                aria-label={isMusicPlaying ? "\u0642\u0637\u0639 \u0646\u0648\u0627" : "\u067E\u062E\u0634 \u0646\u0648\u0627"}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full border text-sm shadow-sm transition active:scale-90 ${
                  isMusicPlaying
                    ? "border-[#4ade80] bg-[#239f40]/35 text-white"
                    : "border-[#e5d5b7]/50 bg-[#473c2b]/85 text-[#fffbeb] hover:border-[#4ade80]"
                }`}
              >
                {isMusicPlaying && (
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#4ade80] animate-ping" />
                )}
                <span>{audioLoadError ? "\u26A0\uFE0F" : isMusicPlaying ? "\uD83D\uDD0A" : "\u25B6\uFE0F"}</span>
              </button>
            </div>
          </div>

          {/* عنوان فشرده و پلاک ثبت صلوات */}
          <header className="text-center space-y-1.5 pt-0.5">
            <div>
              <h1 className="text-base sm:text-xl font-black text-[#fffbeb] drop-shadow-sm">
                {"\u06CC\u0627\u062F\u0645\u0627\u0646 \u06F1\u06F4 \u0634\u0647\u06CC\u062F \u0648\u0627\u0644\u0627\u0645\u0642\u0627\u0645"}
              </h1>
              <p className="text-[11px] sm:text-xs font-extrabold text-[#fef3c7]">
                {"\u067E\u0627\u06CC\u06AF\u0627\u0647 \u0628\u0633\u06CC\u062C \u0634\u0647\u06CC\u062F\u0627\u0646"}{" "}
                <span className="font-black text-[#86efac]">
                  {"\u062D\u0633\u0646\u200C\u0622\u0628\u0627\u062F \u062E\u0627\u0644\u0635\u0647"}
                </span>
              </p>
            </div>

            <RealisticMartyrDogTag
              count={totalSalawatCount}
              onIncrement={handleDogTagSalawat}
            />
          </header>

          {/* شبکه کارت‌های روشن و خاکی شهدا */}
          <div className="relative pt-1">
            {/* خط عمودی سه‌رنگ پرچم ایران در نمای موبایل */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-3 left-1/2 -translate-x-1/2 w-[2px] z-20 sm:hidden"
            >
              <div className="h-full w-full bg-gradient-to-b from-transparent via-[#fef3c7]/40 to-transparent" />
              <div
                style={{ height: `${Math.max(8, scrollProgress * 100)}%` }}
                className="absolute top-0 left-0 w-full bg-gradient-to-b from-[#239f40] via-white to-[#da0000] transition-[height] duration-100 ease-out"
              />
            </div>

            <section className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {MARTYRS.map((martyr, index) => {
                const hasImgError = imgErrors[martyr.id];
                const isJavidAlAsar = martyr.id === 4;
                const isVisible = visibleCards[martyr.id] ?? index < 4;

                return (
                  <button
                    key={martyr.id}
                    ref={(el) => {
                      cardRefs.current[index] = el;
                    }}
                    data-martyr-id={martyr.id}
                    type="button"
                    onClick={() => openMartyrModal(martyr)}
                    style={{
                      transitionDelay: `${(index % 2) * 65}ms`,
                    }}
                    className={`group relative flex flex-col items-center overflow-hidden rounded-2xl border border-[#e5d5b7]/50 bg-gradient-to-b from-[#6e5e44] to-[#574a35] p-2.5 text-center shadow-md transition-all duration-500 hover:-translate-y-0.5 hover:border-[#86efac] hover:shadow-lg active:scale-[0.98] ${
                      isVisible
                        ? "opacity-100 translate-y-0 scale-100"
                        : "opacity-0 translate-y-6 scale-95"
                    }`}
                  >
                    <div className="relative mb-2 aspect-[3/4] w-full overflow-hidden rounded-xl border border-[#e5d5b7]/40 bg-stone-900 shadow-inner">
                      {!hasImgError ? (
                        <img
                          src={resolveMartyrAsset(martyr.image)}
                          alt={martyr.name}
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [martyr.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-2 text-[#fffbeb]">
                          <span className="text-3xl">{"\uD83C\uDF37"}</span>
                          <span className="text-[10px] font-bold">{"\u062A\u0635\u0648\u06CC\u0631 \u0634\u0647\u06CC\u062F"}</span>
                        </div>
                      )}

                      {isJavidAlAsar && (
                        <span className="absolute top-1.5 right-1.5 z-10 inline-flex items-center gap-1 rounded-full border border-white/40 bg-[#16a34a] px-2 py-0.5 text-[9px] font-black text-white shadow">
                          <span>{"\u2726"}</span>
                          <span>{"\u062C\u0627\u0648\u06CC\u062F\u0627\u0644\u0627\u062B\u0631"}</span>
                        </span>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#574a35]/80 to-transparent" />
                    </div>

                    <h2 className="line-clamp-1 text-xs sm:text-sm font-black text-[#fffbeb] group-hover:text-[#86efac] transition-colors">
                      {martyr.name}
                    </h2>

                    <span
                      className={`mt-0.5 text-[10px] font-bold ${
                        isJavidAlAsar ? "text-[#86efac]" : "text-[#fef3c7]"
                      }`}
                    >
                      {isJavidAlAsar
                        ? `\u062C\u0627\u0648\u06CC\u062F\u0627\u0644\u0627\u062B\u0631 \u2022 ${martyr.martyrdomDate}`
                        : `\u0634\u0647\u0627\u062F\u062A: ${martyr.martyrdomDate}`}
                    </span>
                  </button>
                );
              })}
            </section>
          </div>
        </div>
      </div>

      {/* پنجره بازشونده شهید */}
      {selectedMartyr && (
        <div
          style={{ paddingTop: "calc(var(--noora-safe-top, 0px) + 16px)" }}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 pb-20 sm:pb-4 transition-all duration-300 ease-out ${
            isModalVisible
              ? "bg-black/75 backdrop-blur-md opacity-100"
              : "bg-black/0 backdrop-blur-none opacity-0"
          }`}
          onClick={closeMartyrModal}
        >
          <div
            className={`relative flex max-h-[82vh] sm:max-h-[88vh] w-full max-w-lg lg:max-w-5xl flex-col overflow-hidden rounded-[28px] border border-[#e5d5b7]/55 bg-[#4a3e2c] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isModalVisible
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-6 scale-95"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4 border-b border-[#e5d5b7]/30 bg-gradient-to-l from-[#239f40]/20 via-[#5c4e38] to-[#473c2b] p-5">
              <div className="h-24 w-[74px] shrink-0 overflow-hidden rounded-2xl border border-[#e5d5b7]/50 bg-stone-900 shadow-md">
                {!imgErrors[selectedMartyr.id] ? (
                  <img
                    src={resolveMartyrAsset(selectedMartyr.image)}
                    alt={selectedMartyr.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl">
                    {"\uD83C\uDF37"}
                  </div>
                )}
              </div>

              <div className="flex-1 text-right min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-block rounded-full bg-[#16a34a]/30 border border-[#86efac]/50 px-2.5 py-0.5 text-[10px] font-bold text-[#bbf7d0]">
                    {selectedMartyr.title || "\u0634\u0647\u06CC\u062F \u0648\u0627\u0644\u0627\u0645\u0642\u0627\u0645"}
                  </span>
                  {selectedMartyr.operation && (
                    <span className="inline-block rounded-full border border-[#e5d5b7]/45 bg-[#63533b] px-2.5 py-0.5 text-[10px] font-bold text-[#fffbeb]">
                      {selectedMartyr.operation}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-[#fffbeb] sm:text-lg">
                    {selectedMartyr.name}
                  </h3>
                  {selectedMartyr.id === 4 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#16a34a] px-2.5 py-0.5 text-[11px] font-black text-white">
                      <span>{"\u2726"}</span>
                      <span>{"\u0634\u0647\u06CC\u062F \u062C\u0627\u0648\u06CC\u062F\u0627\u0644\u0627\u062B\u0631"}</span>
                    </span>
                  )}
                </div>

                <div className="mt-2 space-y-1 text-[11px] leading-relaxed text-[#fef3c7]">
                  <p>
                    <span className="font-bold text-white">{"\u0648\u0644\u0627\u062F\u062A:"}</span>{" "}
                    {selectedMartyr.birthYear}
                  </p>
                  <p>
                    <span className="font-bold text-white">{"\u0634\u0647\u0627\u062F\u062A:"}</span>{" "}
                    {selectedMartyr.martyrdomDate}
                  </p>
                  <p>
                    <span className="font-bold text-white">{"\u0645\u062D\u0644 \u0634\u0647\u0627\u062F\u062A:"}</span>{" "}
                    {selectedMartyr.martyrdomPlace}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeMartyrModal}
                aria-label="\u0628\u0633\u062A\u0646"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-sm font-bold text-[#fffbeb] hover:bg-red-700 hover:text-white transition"
              >
                {"\u2715"}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-[#e5d5b7]/25 bg-black/20 p-3">
              <button
                type="button"
                onClick={() => setActiveTab("bio")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all duration-300 ${
                  activeTab === "bio"
                    ? "bg-[#16a34a] text-white shadow-md scale-[1.02]"
                    : "bg-white/10 text-[#fef3c7] hover:bg-white/15"
                }`}
              >
                {"\uD83D\uDCD6 \u0632\u0646\u062F\u06AF\u06CC\u0646\u0627\u0645\u0647"}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("will")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all duration-300 ${
                  activeTab === "will"
                    ? "bg-[#16a34a] text-white shadow-md scale-[1.02]"
                    : "bg-white/10 text-[#fef3c7] hover:bg-white/15"
                }`}
              >
                {"\uD83D\uDCDC \u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647"}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("gallery")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all duration-300 ${
                  activeTab === "gallery"
                    ? "bg-[#16a34a] text-white shadow-md scale-[1.02]"
                    : "bg-white/10 text-[#fef3c7] hover:bg-white/15"
                }`}
              >
                {"\uD83D\uDDBC\uFE0F \u062A\u0635\u0627\u0648\u06CC\u0631"}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 text-right">
              {activeTab === "bio" && (
                <div key="bio" className="space-y-3 animate-tab-content">
                  <h4 className="text-sm font-black text-[#86efac]">
                    {"\u0632\u0646\u062F\u06AF\u06CC\u0646\u0627\u0645\u0647"} {selectedMartyr.name}
                  </h4>
                  <p className="whitespace-pre-line text-sm leading-8 text-[#fffbeb]">
                    {selectedMartyr.biography}
                  </p>
                </div>
              )}

              {activeTab === "will" && (
                <div key="will" className="space-y-4 animate-tab-content">
                  <h4 className="text-sm font-black text-[#86efac]">
                    {"\u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647"} {selectedMartyr.name}
                  </h4>

                  {hasWillAudio && (
                    <div className="rounded-2xl border border-[#86efac]/45 bg-[#16a34a]/20 p-3.5 shadow-lg">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={toggleWillAudio}
                          aria-label={isWillPlaying ? "\u062A\u0648\u0642\u0641 \u0635\u0648\u062A \u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647" : "\u067E\u062E\u0634 \u0635\u0648\u062A \u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647"}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#16a34a] text-white shadow-md transition hover:scale-105 active:scale-95"
                        >
                          {isWillPlaying ? (
                            <span className="text-base font-black">{"\u23F8"}</span>
                          ) : (
                            <span className="text-base font-black">{"\u25B6"}</span>
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-[#fffbeb]">
                            <span>{"\uD83C\uDF99\uFE0F \u0635\u0648\u062A \u06A9\u0627\u0645\u0644 \u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647"}</span>
                            <span dir="ltr" className="font-mono text-[11px] text-[#86efac]">
                              {formatAudioTime(willCurrentTime)} / {formatAudioTime(willDuration)}
                            </span>
                          </div>

                          <input
                            type="range"
                            min={0}
                            max={willDuration || 0}
                            step={0.1}
                            value={willCurrentTime}
                            onChange={handleWillSeek}
                            dir="ltr"
                            aria-label="\u0646\u0648\u0627\u0631 \u0632\u0645\u0627\u0646 \u0635\u0648\u062A \u0648\u0635\u06CC\u062A\u200C\u0646\u0627\u0645\u0647"
                            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/25 accent-[#4ade80]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedMartyr.will?.trim() ? (
                    <div className="rounded-2xl border border-[#e5d5b7]/30 bg-black/20 p-4">
                      <p className="whitespace-pre-line text-sm leading-8 text-[#fffbeb]">
                        {selectedMartyr.will}
                      </p>
                    </div>
                  ) : (
                    !hasWillAudio && (
                      <div className="rounded-2xl border border-white/15 bg-black/20 p-6 text-center text-xs leading-6 text-[#fef3c7]">
                        <span className="block text-2xl mb-2">{"\uD83D\uDCDC"}</span>
                        {"\u062F\u0631 \u062D\u0627\u0644 \u062A\u06A9\u0645\u06CC\u0644"}
                      </div>
                    )
                  )}
                </div>
              )}

              {activeTab === "gallery" && (
                <div key="gallery" className="space-y-4 animate-tab-content">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-[#86efac]">
                      {"\u0622\u0644\u0628\u0648\u0645 \u062A\u0635\u0627\u0648\u06CC\u0631"} {selectedMartyr.name}
                    </h4>
                    {dynamicGallery.length > 0 && (
                      <span className="rounded-full bg-[#16a34a]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#86efac]">
                        {PERSIAN_DIGITS(dynamicGallery.length)} {"\u062A\u0635\u0648\u06CC\u0631"}
                      </span>
                    )}
                  </div>

                  {loadingGallery ? (
                    <div className="py-8 text-center text-xs text-[#fef3c7] animate-pulse">
                      {"\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u062A\u0635\u0627\u0648\u06CC\u0631..."}
                    </div>
                  ) : dynamicGallery.length > 0 ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        {dynamicGallery.map((photoSrc, idx) => {
                          const isSelected = zoomedIndex === idx;
                          return (
                            <button
                              key={photoSrc}
                              type="button"
                              onClick={() => openZoomedPhoto(idx)}
                              className={`group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border bg-black/25 shadow-md transition ${
                                isSelected
                                  ? "border-[#86efac] ring-2 ring-[#4ade80]/50"
                                  : "border-[#e5d5b7]/40"
                              }`}
                            >
                              <img
                                src={resolveMartyrAsset(photoSrc)}
                                alt={`${selectedMartyr.name} - \u062A\u0635\u0648\u06CC\u0631 ${idx + 1}`}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <span className="absolute bottom-2 left-2 rounded-lg bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white opacity-90">
                                {"\uD83D\uDD0D \u0628\u0632\u0631\u06AF\u200C\u0646\u0645\u0627\u06CC\u06CC"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/15 bg-black/20 p-6 text-center text-xs leading-6 text-[#fef3c7]">
                      <span className="block text-2xl mb-2">{"\uD83D\uDCF7"}</span>
                      {galleryOffline || !isOnline ? "برای مشاهده آلبوم تصاویر این شهید، اینترنت گوشی را روشن کنید." : "هنوز تصویری برای این شهید بارگذاری نشده است."}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#e5d5b7]/30 bg-black/25 p-4">
              <button
                type="button"
                onClick={() => {
                  setSalawatSent((prev) => ({
                    ...prev,
                    [selectedMartyr.id]: true,
                  }));
                  handleDogTagSalawat();
                }}
                className={`flex-1 rounded-2xl border py-2.5 text-xs font-black transition-all duration-300 ${
                  salawatSent[selectedMartyr.id]
                    ? "border-[#86efac] bg-[#16a34a]/35 text-white"
                    : "border-[#e5d5b7]/50 bg-[#5c4e38] text-[#fffbeb] hover:border-[#86efac] hover:text-white"
                }`}
              >
                {salawatSent[selectedMartyr.id]
                  ? "\u2713 \u0627\u0644\u0644\u0651\u0647\u064F\u0645\u064E\u0651 \u0635\u064E\u0644\u0650\u0651 \u0639\u064E\u0644\u064E\u0649 \u0645\u064F\u062D\u064E\u0645\u064E\u0651\u062F\u064D \u0648\u064E \u0622\u0644\u0650 \u0645\u064F\u062D\u064E\u0645\u064E\u0651\u062F\u064D \uD83C\uDF37"
                  : "\uD83E\uDD32 \u0646\u062B\u0627\u0631 \u0635\u0644\u0648\u0627\u062A \u0628\u0647 \u0631\u0648\u062D \u0645\u0637\u0647\u0631 \u0634\u0647\u06CC\u062F"}
              </button>

              <button
                type="button"
                onClick={closeMartyrModal}
                className="rounded-2xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-bold text-[#fffbeb] hover:bg-white/15 transition"
              >
                {"\u0628\u0633\u062A\u0646"}
              </button>
            </div>
          </div>
        </div>
      )}

      
      {typeof document !== "undefined" &&
        selectedMartyr &&
        zoomedPhoto &&
        zoomedIndex !== null &&
        createPortal(
          <div
            data-noora-lightbox="true"
            role="dialog"
            aria-modal="true"
            aria-label={"\u0646\u0645\u0627\u06CC\u0634 \u062A\u0645\u0627\u0645\u200C\u0635\u0641\u062D\u0647 \u062A\u0635\u0648\u06CC\u0631"}
            dir="rtl"
            onClick={closeZoomedPhoto}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{
              paddingTop: "calc(var(--noora-safe-top, 0px) + 14px)",
              paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 18px)",
              paddingLeft: "14px",
              paddingRight: "14px",
            }}
            className={`fixed inset-0 z-[1000] flex flex-col bg-black/95 backdrop-blur-sm transition-opacity duration-300 ease-out ${
              isZoomVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="mb-3 flex shrink-0 items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-black text-[#fffbeb]">
                  {selectedMartyr.name}
                </p>
                <span className="text-[11px] font-bold text-[#86efac]">
                  {"\u062A\u0635\u0648\u06CC\u0631"} {PERSIAN_DIGITS(zoomedIndex + 1)} {"\u0627\u0632"} {PERSIAN_DIGITS(dynamicGallery.length)}
                </span>
              </div>
              <button
                type="button"
                onClick={closeZoomedPhoto}
                aria-label={"\u0628\u0633\u062A\u0646 \u062A\u0635\u0648\u06CC\u0631"}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-black text-white shadow-lg transition hover:bg-red-600/85 active:scale-95"
              >
                <span>{"\u0628\u0633\u062A\u0646"}</span>
                <span aria-hidden="true">{"\u2715"}</span>
              </button>
            </div>

            <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
              {dynamicGallery.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrevPhoto();
                  }}
                  aria-label={"\u062A\u0635\u0648\u06CC\u0631 \u0642\u0628\u0644\u06CC"}
                  className="absolute right-1 sm:right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#e5d5b7]/55 bg-black/65 text-lg font-black text-[#fffbeb] shadow-xl backdrop-blur-xs transition hover:bg-[#16a34a] active:scale-95"
                >
                  {"\u2192"}
                </button>
              )}

              <img
                src={resolveMartyrAsset(zoomedPhoto)}
                alt={`${selectedMartyr.name} - \u062A\u0635\u0648\u06CC\u0631 ${zoomedIndex + 1}`}
                onClick={(e) => e.stopPropagation()}
                className={`max-h-full max-w-full rounded-2xl object-contain shadow-2xl select-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isZoomVisible ? "scale-100" : "scale-95"
                }`}
              />

              {dynamicGallery.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNextPhoto();
                  }}
                  aria-label={"\u062A\u0635\u0648\u06CC\u0631 \u0628\u0639\u062F\u06CC"}
                  className="absolute left-1 sm:left-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#e5d5b7]/55 bg-black/65 text-lg font-black text-[#fffbeb] shadow-xl backdrop-blur-xs transition hover:bg-[#16a34a] active:scale-95"
                >
                  {"\u2190"}
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export default function ShohadaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#61523b]" />}>
      <ShohadaContent />
    </Suspense>
  );
}