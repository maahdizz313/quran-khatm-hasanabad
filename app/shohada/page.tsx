"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Vazirmatn } from "next/font/google";
import { MARTYRS, type Martyr } from "@/lib/martyrs";

const vazirmatn = Vazirmatn({ subsets: ["arabic", "latin"], display: "swap" });

const ARABIC_FONT =
  '"QuranLocalFont", "Amiri Quran", "Scheherazade New", "Traditional Arabic", serif';

const PERSIAN_DIGITS = (value: number | string) =>
  String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);

const STARS = Array.from({ length: 45 }).map((_, i) => {
  const centerBias = Math.sin(i * 11.7) * Math.cos(i * 19.3);
  const leftPos = 50 + centerBias * 36;
  return {
    id: `star-${i}`,
    left: `${leftPos}vw`,
    top: `${(i * 29.5) % 140}vh`,
    size: (i % 2) + 1.5,
    speed: ((i % 3) + 1) * 0.11,
    opacity: ((i * 9) % 45) / 100 + 0.3,
  };
});

function formatAudioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return formatted.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export default function ShohadaPage() {
  const router = useRouter();
  const [isPageEntered, setIsPageEntered] = useState(false);
  const [isLeavingPage, setIsLeavingPage] = useState(false);

  const [selectedMartyr, setSelectedMartyr] = useState<Martyr | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const [activeTab, setActiveTab] = useState<"bio" | "will" | "gallery">("bio");
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});
  const [dynamicGallery, setDynamicGallery] = useState<string[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);

  // ذخیره شماره عکس انتخاب‌شده در گالری برای جابه‌جایی بین عکس‌ها
  const [zoomedIndex, setZoomedIndex] = useState<number | null>(null);
  const [isZoomVisible, setIsZoomVisible] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const [salawatSent, setSalawatSent] = useState<Record<number, boolean>>({});

  // وضعیت پخش‌کننده صوت وصیت‌نامه
  const [hasWillAudio, setHasWillAudio] = useState(false);
  const [isWillPlaying, setIsWillPlaying] = useState(false);
  const [willCurrentTime, setWillCurrentTime] = useState(0);
  const [willDuration, setWillDuration] = useState(0);
  const willAudioRef = useRef<HTMLAudioElement | null>(null);

  // وضعیت اسکرول برای انیمیشن‌های اسکرول‌محور
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [visibleCards, setVisibleCards] = useState<Record<number, boolean>>({});

  // وضعیت پخش موسیقی پس‌زمینه
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [audioLoadError, setAudioLoadError] = useState(false);
  const userPausedRef = useRef(false);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zoomTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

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

  // پشتیبانی از کلیدهای کیبورد (چپ، راست، Escape) هنگام بزرگ‌نمایی عکس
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
    const timer = requestAnimationFrame(() => {
      setIsPageEntered(true);
    });
    return () => cancelAnimationFrame(timer);
  }, []);

  const handleBackToQuran = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isLeavingPage) return;
    setIsLeavingPage(true);
    setTimeout(() => {
      router.push("/");
    }, 360);
  };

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

          setScrollY(currentY);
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

  const openMartyrModal = (martyr: Martyr) => {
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

  const sarbandTilt = Math.sin(scrollY * 0.015) * 4;
  const sarbandShiftY = Math.min(scrollY * 0.14, 32);

  return (
    <div
      dir="rtl"
      lang="fa"
      className={`relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950 ${vazirmatn.className}`}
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

      {/* بخش محتوای صفحه (دارای انیمیشن ورود/خروج؛ پنجره‌های fixed بیرون از این کانتینر قرار دارند) */}
      <div
        className={`relative min-h-screen pb-24 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isPageEntered && !isLeavingPage
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 translate-y-3 scale-[0.985]"
        }`}
      >
        {/* پس‌زمینه پرستاره */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          {STARS.map((star) => (
            <div
              key={star.id}
              className="absolute rounded-full bg-white"
              style={{
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                opacity: star.opacity,
                transform: `translate3d(0, ${-(scrollY * star.speed)}px, 0)`,
                willChange: "transform",
              }}
            />
          ))}
        </div>

        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[520px] h-[360px] bg-gradient-to-b from-amber-500/15 via-purple-600/15 to-transparent blur-[100px] pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-2xl px-4 pt-6 sm:px-6">
          {/* نوار بازگشت به صفحه تلاوت قرآن */}
          <div className="flex items-center justify-between">
            <Link
              href="/"
              onClick={handleBackToQuran}
              className="inline-flex items-center gap-2 rounded-2xl border border-purple-400/35 bg-purple-950/75 px-4 py-2.5 text-xs font-black text-purple-100 shadow-lg backdrop-blur-xl transition-all duration-300 hover:scale-[1.03] hover:border-pink-400/60 hover:text-white"
            >
              <span>→</span>
              <span>بازگشت به تلاوت قرآن</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1.5 text-[11px] font-extrabold text-amber-200">
              <span>🌷</span>
              <span>۱۴ ستاره آسمان محل</span>
            </span>
          </div>

          {/* هدر یادمان شهدا + سربند اسکرول‌محور */}
          <header className="pt-7 pb-9 text-center">
            <div
              style={{
                transform: `translate3d(0, ${sarbandShiftY}px, 0) rotate(${sarbandTilt}deg)`,
                willChange: "transform",
              }}
              className="mx-auto mb-5 inline-flex items-center justify-center transition-transform duration-150 ease-out"
            >
              <div className="relative flex items-center gap-3 rounded-full border border-emerald-400/45 bg-gradient-to-r from-emerald-950/90 via-emerald-900/90 to-emerald-950/90 px-6 py-2 shadow-[0_8px_28px_rgba(16,185,129,0.25)] backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]" />
                <span
                  lang="ar"
                  dir="rtl"
                  className="bg-gradient-to-l from-amber-200 via-yellow-100 to-amber-300 bg-clip-text text-lg sm:text-xl font-bold tracking-wide text-transparent"
                  style={{ fontFamily: ARABIC_FONT }}
                >
                  يَا فَاطِمَةَ الزَّهْرَاء (س)
                </span>
                <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]" />
              </div>
            </div>

            <h1 className="text-2xl font-black text-white sm:text-4xl drop-shadow-md">
              یادمان ۱۴ شهید والامقام
            </h1>
            <p className="mt-2.5 text-sm sm:text-base font-extrabold text-purple-100">
              پایگاه بسیج شهیدان{" "}
              <span className="bg-gradient-to-l from-amber-200 via-yellow-300 to-amber-400 bg-clip-text font-black text-transparent drop-shadow-[0_0_12px_rgba(251,191,36,0.45)]">
                حسن‌آباد خالصه
              </span>
            </p>
            <p className="mt-2 text-xs text-purple-200/75">
              برای مشاهده زندگینامه، وصیت‌نامه و تصاویر، روی نام هر شهید کلیک کنید
            </p>
          </header>

          {/* بخش شبکه شهدا همراه با خط سیر نورانی فقط در موبایل */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 left-1/2 -translate-x-1/2 w-[2px] z-20 sm:hidden"
            >
              <div className="h-full w-full bg-gradient-to-b from-transparent via-amber-400/20 to-transparent" />
              <div
                style={{ height: `${Math.max(8, scrollProgress * 100)}%` }}
                className="absolute top-0 left-0 w-full bg-gradient-to-b from-amber-300/30 via-amber-300 to-yellow-200 shadow-[0_0_12px_rgba(251,191,36,0.85)] transition-[height] duration-100 ease-out"
              />
            </div>

            <section className="relative z-10 grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-6">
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
                      transitionDelay: `${(index % 2) * 80}ms`,
                    }}
                    className={`group relative flex flex-col items-center overflow-hidden rounded-[28px] border border-amber-400/25 bg-[#140a2a]/90 p-3.5 text-center shadow-xl backdrop-blur-xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-amber-300/75 hover:shadow-[0_12px_30px_rgba(245,158,11,0.25)] active:scale-[0.97] ${
                      isVisible
                        ? "opacity-100 translate-y-0 scale-100"
                        : "opacity-0 translate-y-8 scale-95"
                    }`}
                  >
                    <div className="relative mb-3 aspect-[3/4] w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-purple-900/50 to-slate-950 shadow-inner">
                      {!hasImgError ? (
                        <img
                          src={martyr.image}
                          alt={martyr.name}
                          onError={() =>
                            setImgErrors((prev) => ({ ...prev, [martyr.id]: true }))
                          }
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-amber-200/80">
                          <span className="text-4xl">🌷</span>
                          <span className="text-[11px] font-bold">تصویر شهید</span>
                        </div>
                      )}

                      {isJavidAlAsar && (
                        <span className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-gradient-to-r from-amber-500/90 via-yellow-500/90 to-amber-600/90 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.7)]">
                          <span>✦</span>
                          <span>شهید جاویدالاثر</span>
                        </span>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#140a2a] via-[#140a2a]/60 to-transparent" />
                    </div>

                    <h2 className="line-clamp-1 text-xs sm:text-sm font-black text-white group-hover:text-amber-200 transition-colors">
                      {martyr.name}
                    </h2>

                    {isJavidAlAsar ? (
                      <span className="mt-1 inline-block bg-gradient-to-l from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-[11px] font-black text-transparent drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]">
                        شهید جاویدالاثر • {martyr.martyrdomDate}
                      </span>
                    ) : (
                      <span className="mt-1 text-[11px] font-medium text-purple-300/75">
                        شهادت: {martyr.martyrdomDate}
                      </span>
                    )}

                    <span className="mt-2.5 inline-flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-[10px] font-extrabold text-amber-200 group-hover:bg-amber-400 group-hover:text-slate-950 transition-colors">
                      <span>زندگینامه، وصیت و تصاویر</span>
                    </span>
                  </button>
                );
              })}
            </section>
          </div>
        </div>
      </div>

      {/* دکمه شناور پخش نوا (ثابت نسبت به پنجره نمایش) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleBackgroundMusic();
        }}
        aria-label={isMusicPlaying ? "قطع موسیقی" : "پخش موسیقی"}
        className={`fixed bottom-5 left-4 sm:bottom-6 sm:left-6 z-[70] inline-flex items-center gap-2 rounded-full border px-4 py-3 text-xs font-black shadow-[0_10px_30px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-all duration-300 hover:scale-105 active:scale-95 ${
          isMusicPlaying
            ? "border-amber-400/80 bg-[#1a0d36]/95 text-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.45)]"
            : "border-amber-400/50 bg-[#140a2a]/95 text-amber-100 hover:border-amber-300"
        }`}
      >
        <span className="relative flex h-2.5 w-2.5 items-center justify-center">
          {isMusicPlaying && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-80" />
          )}
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${
              isMusicPlaying ? "bg-amber-400" : "bg-amber-300"
            }`}
          />
        </span>
        <span>
          {audioLoadError
            ? "فایل صوتی یافت نشد"
            : isMusicPlaying
            ? "قطع نوا"
            : "پخش نوا"}
        </span>
        <span className="text-base">{isMusicPlaying ? "🔊" : "▶️"}</span>
      </button>

      {/* پنجره بازشونده شهید (ثابت در مرکز صفحه نمایش فعلی کاربر) */}
      {selectedMartyr && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 pb-20 sm:pb-4 transition-all duration-300 ease-out ${
            isModalVisible
              ? "bg-black/80 backdrop-blur-md opacity-100"
              : "bg-black/0 backdrop-blur-none opacity-0"
          }`}
          onClick={closeMartyrModal}
        >
          <div
            className={`relative flex max-h-[82vh] sm:max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-[32px] border border-amber-400/40 bg-[#140a2a] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isModalVisible
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-6 scale-95"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* هدر پنجره شهید */}
            <div className="flex items-start gap-4 border-b border-white/10 bg-gradient-to-l from-amber-500/15 via-purple-950/80 to-indigo-950/80 p-5">
              <div className="h-24 w-[74px] shrink-0 overflow-hidden rounded-2xl border border-amber-300/40 bg-slate-900 shadow-md">
                {!imgErrors[selectedMartyr.id] ? (
                  <img
                    src={selectedMartyr.image}
                    alt={selectedMartyr.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl">
                    🌷
                  </div>
                )}
              </div>

              <div className="flex-1 text-right min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-block rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                    {selectedMartyr.title || "شهید والامقام"}
                  </span>
                  {selectedMartyr.operation && (
                    <span className="inline-block rounded-full border border-purple-400/30 bg-purple-900/50 px-2.5 py-0.5 text-[10px] font-bold text-purple-200">
                      {selectedMartyr.operation}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-white sm:text-lg">
                    {selectedMartyr.name}
                  </h3>
                  {selectedMartyr.id === 4 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-400/25 to-yellow-500/25 px-2.5 py-0.5 text-[11px] font-black text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.35)]">
                      <span>✦</span>
                      <span>شهید جاویدالاثر</span>
                    </span>
                  )}
                </div>

                <div className="mt-2 space-y-1 text-[11px] leading-relaxed text-purple-200/90">
                  <p>
                    <span className="font-bold text-amber-300/90">ولادت:</span>{" "}
                    {selectedMartyr.birthYear}
                  </p>
                  <p>
                    <span className="font-bold text-amber-300/90">شهادت:</span>{" "}
                    {selectedMartyr.martyrdomDate}
                  </p>
                  <p>
                    <span className="font-bold text-amber-300/90">محل شهادت:</span>{" "}
                    {selectedMartyr.martyrdomPlace}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeMartyrModal}
                aria-label="بستن"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-sm font-bold text-purple-200 hover:bg-rose-600 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            {/* دکمه‌های ۳ تب */}
            <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-black/30 p-3">
              <button
                type="button"
                onClick={() => setActiveTab("bio")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all duration-300 ${
                  activeTab === "bio"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md scale-[1.02]"
                    : "bg-white/5 text-purple-200 hover:bg-white/10"
                }`}
              >
                📖 زندگینامه
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("will")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all duration-300 ${
                  activeTab === "will"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md scale-[1.02]"
                    : "bg-white/5 text-purple-200 hover:bg-white/10"
                }`}
              >
                📜 وصیت‌نامه
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("gallery")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all duration-300 ${
                  activeTab === "gallery"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md scale-[1.02]"
                    : "bg-white/5 text-purple-200 hover:bg-white/10"
                }`}
              >
                🖼️ تصاویر
              </button>
            </div>

            {/* محتوای تب فعال */}
            <div className="flex-1 overflow-y-auto p-6 text-right">
              {activeTab === "bio" && (
                <div key="bio" className="space-y-3 animate-tab-content">
                  <h4 className="text-sm font-black text-amber-300">
                    زندگینامه {selectedMartyr.name}
                  </h4>
                  <p className="whitespace-pre-line text-sm leading-8 text-purple-100/95">
                    {selectedMartyr.biography}
                  </p>
                </div>
              )}

              {activeTab === "will" && (
                <div key="will" className="space-y-4 animate-tab-content">
                  <h4 className="text-sm font-black text-amber-300">
                    وصیت‌نامه {selectedMartyr.name}
                  </h4>

                  {hasWillAudio && (
                    <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-l from-amber-500/15 via-purple-950/80 to-indigo-950/80 p-3.5 shadow-lg">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={toggleWillAudio}
                          aria-label={isWillPlaying ? "توقف صوت وصیت‌نامه" : "پخش صوت وصیت‌نامه"}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-md transition hover:scale-105 active:scale-95"
                        >
                          {isWillPlaying ? (
                            <span className="text-base font-black">⏸</span>
                          ) : (
                            <span className="text-base font-black">▶</span>
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-amber-200">
                            <span>🎙️ صوت کامل وصیت‌نامه</span>
                            <span dir="ltr" className="font-mono text-[11px] text-amber-100/90">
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
                            aria-label="نوار زمان صوت وصیت‌نامه"
                            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-amber-400"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedMartyr.will?.trim() ? (
                    <div className="rounded-2xl border border-amber-400/25 bg-amber-950/20 p-4">
                      <p className="whitespace-pre-line text-sm leading-8 text-amber-50">
                        {selectedMartyr.will}
                      </p>
                    </div>
                  ) : (
                    !hasWillAudio && (
                      <div className="rounded-2xl border border-white/10 bg-black/35 p-6 text-center text-xs leading-6 text-purple-200/80">
                        <span className="block text-2xl mb-2">📜</span>
                        در حال تکمیل
                      </div>
                    )
                  )}
                </div>
              )}

              {activeTab === "gallery" && (
                <div key="gallery" className="space-y-4 animate-tab-content">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-amber-300">
                      آلبوم تصاویر {selectedMartyr.name}
                    </h4>
                    {dynamicGallery.length > 0 && (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                        {PERSIAN_DIGITS(dynamicGallery.length)} تصویر
                      </span>
                    )}
                  </div>

                  {loadingGallery ? (
                    <div className="py-8 text-center text-xs text-purple-200/80 animate-pulse">
                      در حال بارگذاری تصاویر...
                    </div>
                  ) : dynamicGallery.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {dynamicGallery.map((photoSrc, idx) => (
                        <button
                          key={photoSrc}
                          type="button"
                          onClick={() => openZoomedPhoto(idx)}
                          className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-md"
                        >
                          <img
                            src={photoSrc}
                            alt={`${selectedMartyr.name} - تصویر ${idx + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute bottom-2 left-2 rounded-lg bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white opacity-90">
                            🔍 بزرگ‌نمایی
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-black/35 p-6 text-center text-xs leading-6 text-purple-200/80">
                      <span className="block text-2xl mb-2">📷</span>
                      هنوز تصویری برای این شهید بارگذاری نشده است.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* فوتر پنجره: نثار صلوات و بستن */}
            <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-black/40 p-4">
              <button
                type="button"
                onClick={() =>
                  setSalawatSent((prev) => ({
                    ...prev,
                    [selectedMartyr.id]: true,
                  }))
                }
                className={`flex-1 rounded-2xl border py-2.5 text-xs font-black transition-all duration-300 ${
                  salawatSent[selectedMartyr.id]
                    ? "border-emerald-400/50 bg-emerald-600/25 text-emerald-200"
                    : "border-amber-400/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                }`}
              >
                {salawatSent[selectedMartyr.id]
                  ? "✓ اللّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَ آلِ مُحَمَّدٍ 🌷"
                  : "🤲 نثار صلوات به روح مطهر شهید"}
              </button>

              <button
                type="button"
                onClick={closeMartyrModal}
                className="rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold text-purple-200 hover:bg-white/10 transition"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* پنجره بزرگ‌نمایی تمام‌صفحه تصویر (ثابت در مرکز صفحه نمایش فعلی کاربر) */}
      {zoomedPhoto && zoomedIndex !== null && (
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`fixed inset-0 z-[60] flex items-center justify-center p-4 pb-20 sm:pb-4 transition-all duration-300 ease-out ${
            isZoomVisible
              ? "bg-black/92 backdrop-blur-lg opacity-100"
              : "bg-black/0 backdrop-blur-none opacity-0"
          }`}
          onClick={closeZoomedPhoto}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative flex w-full max-w-2xl flex-col items-center transition-all duration-300 ease-out ${
              isZoomVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}
          >
            {/* شمارنده تصویر در بالا */}
            {dynamicGallery.length > 1 && (
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-black/70 px-4 py-1 text-xs font-black text-amber-200 shadow-md">
                <span>
                  تصویر {PERSIAN_DIGITS(zoomedIndex + 1)} از{" "}
                  {PERSIAN_DIGITS(dynamicGallery.length)}
                </span>
              </div>
            )}

            {/* کادر تصویر و فلش‌های کناری */}
            <div className="relative flex w-full items-center justify-center">
              {dynamicGallery.length > 1 && (
                <button
                  type="button"
                  onClick={handlePrevPhoto}
                  aria-label="تصویر قبلی"
                  className="absolute right-2 sm:right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/45 bg-black/75 text-lg font-black text-amber-200 shadow-lg backdrop-blur-md transition hover:scale-110 hover:bg-amber-500 hover:text-slate-950 active:scale-95"
                >
                  →
                </button>
              )}

              <img
                src={zoomedPhoto}
                alt={`تصویر ${zoomedIndex + 1}`}
                className="max-h-[72vh] w-auto max-w-full rounded-2xl border border-amber-400/40 object-contain shadow-2xl select-none"
              />

              {dynamicGallery.length > 1 && (
                <button
                  type="button"
                  onClick={handleNextPhoto}
                  aria-label="تصویر بعدی"
                  className="absolute left-2 sm:left-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-amber-400/45 bg-black/75 text-lg font-black text-amber-200 shadow-lg backdrop-blur-md transition hover:scale-110 hover:bg-amber-500 hover:text-slate-950 active:scale-95"
                >
                  ←
                </button>
              )}
            </div>

            {/* دکمه بستن تصویر در پایین */}
            <button
              type="button"
              onClick={closeZoomedPhoto}
              className="mt-3.5 w-full max-w-xs rounded-xl bg-rose-600/85 py-2.5 text-xs font-black text-white hover:bg-rose-600 transition"
            >
              بستن تصویر ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}