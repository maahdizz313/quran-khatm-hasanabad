"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Vazirmatn } from "next/font/google";
import { MARTYRS, type Martyr } from "@/lib/martyrs";

const vazirmatn = Vazirmatn({ subsets: ["arabic", "latin"], display: "swap" });

const ARABIC_FONT =
  '"QuranLocalFont", "Amiri Quran", "Scheherazade New", "Traditional Arabic", serif';

const STARS = Array.from({ length: 50 }).map((_, i) => ({
  id: `star-${i}`,
  left: `${(i * 19.7) % 100}vw`,
  top: `${(i * 23.3) % 100}vh`,
  size: (i % 2) + 1.5,
  opacity: ((i * 7) % 50) / 100 + 0.3,
}));

export default function ShohadaPage() {
  const [selectedMartyr, setSelectedMartyr] = useState<Martyr | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const [activeTab, setActiveTab] = useState<"bio" | "will" | "gallery">("bio");
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});
  const [dynamicGallery, setDynamicGallery] = useState<string[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);

  const [zoomedPhoto, setZoomedPhoto] = useState<string | null>(null);
  const [isZoomVisible, setIsZoomVisible] = useState(false);

  const [salawatSent, setSalawatSent] = useState<Record<number, boolean>>({});

  // وضعیت پخش موسیقی پس‌زمینه
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [audioLoadError, setAudioLoadError] = useState(false);
  const userPausedRef = useRef(false);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zoomTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
        .catch(() => {
          // منتظر اولین لمس کاربر
        });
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

  const toggleBackgroundMusic = () => {
    const audio = bgAudioRef.current;
    if (!audio) return;

    if (isMusicPlaying) {
      userPausedRef.current = true;
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      userPausedRef.current = false;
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

  const openMartyrModal = (martyr: Martyr) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setSelectedMartyr(martyr);
    setActiveTab("bio");
    setZoomedPhoto(null);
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
    setIsModalVisible(false);
    closeTimeoutRef.current = setTimeout(() => {
      setSelectedMartyr(null);
    }, 320);
  };

  const openZoomedPhoto = (src: string) => {
    if (zoomTimeoutRef.current) clearTimeout(zoomTimeoutRef.current);
    setZoomedPhoto(src);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsZoomVisible(true);
      });
    });
  };

  const closeZoomedPhoto = () => {
    setIsZoomVisible(false);
    zoomTimeoutRef.current = setTimeout(() => {
      setZoomedPhoto(null);
    }, 280);
  };

  return (
    <div
      dir="rtl"
      lang="fa"
      className={`relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950 pb-16 ${vazirmatn.className}`}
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

      {/* دکمه شناور و همیشه در دسترس */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleBackgroundMusic();
        }}
        aria-label={isMusicPlaying ? "قطع موسیقی" : "پخش موسیقی"}
        className={`fixed top-20 left-3.5 sm:top-6 sm:left-6 z-[70] inline-flex items-center gap-2 rounded-full border px-3.5 py-2.5 sm:px-4 sm:py-3 text-[11px] sm:text-xs font-black shadow-[0_8px_28px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-all duration-300 hover:scale-105 active:scale-95 ${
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
        <span className="text-sm sm:text-base">{isMusicPlaying ? "🔊" : "▶️"}</span>
      </button>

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
            }}
          />
        ))}
      </div>

      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[420px] bg-gradient-to-b from-amber-500/15 via-purple-600/20 to-transparent blur-[110px] pointer-events-none" />

      <div className="relative z-10 mx-auto max-w-2xl px-4 pt-6 sm:px-6">
        {/* نوار بازگشت به صفحه تلاوت قرآن */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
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

        {/* هدر یادمان شهدا */}
        <header className="pt-12 sm:pt-8 pb-10 text-center">
          <p
            lang="ar"
            dir="rtl"
            className="mb-3 bg-gradient-to-l from-amber-200 via-yellow-100 to-amber-300 bg-clip-text text-xl font-bold text-transparent sm:text-2xl"
            style={{ fontFamily: ARABIC_FONT }}
          >
            وَلَا تَحْسَبَنَّ الَّذِينَ قُتِلُوا فِي سَبِيلِ اللَّهِ أَمْوَاتًا
          </p>
          <h1 className="text-2xl font-black text-white sm:text-4xl drop-shadow-md">
            یادمان ۱۴ شهید والامقام
          </h1>
          <p className="mt-2 text-sm font-bold text-amber-300/90">
            پایگاه بسیج شهیدان حسن‌آباد خالصه
          </p>
          <p className="mt-2 text-xs text-purple-200/75">
            برای مشاهده زندگینامه، وصیت‌نامه و تصاویر مراسم تشییع، روی نام هر شهید کلیک کنید
          </p>
        </header>

        {/* شبکه ۱۴ شهید */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
          {MARTYRS.map((martyr) => {
            const hasImgError = imgErrors[martyr.id];

            return (
              <button
                key={martyr.id}
                type="button"
                onClick={() => openMartyrModal(martyr)}
                className="group relative flex flex-col items-center overflow-hidden rounded-[28px] border border-amber-400/25 bg-[#140a2a]/90 p-3.5 text-center shadow-xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-amber-300/70 hover:shadow-[0_12px_30px_rgba(245,158,11,0.25)] active:scale-[0.98]"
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

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#140a2a] via-[#140a2a]/60 to-transparent" />
                </div>

                <h2 className="line-clamp-1 text-xs sm:text-sm font-black text-white group-hover:text-amber-200 transition-colors">
                  {martyr.name}
                </h2>
                <span className="mt-1 text-[11px] font-medium text-purple-300/75">
                  شهادت: {martyr.martyrdomDate}
                </span>
                <span className="mt-2.5 inline-flex items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-[10px] font-extrabold text-amber-200 group-hover:bg-amber-400 group-hover:text-slate-950 transition-colors">
                  <span>زندگینامه، وصیت و تصاویر</span>
                </span>
              </button>
            );
          })}
        </section>
      </div>

      {/* پنجره بازشونده (Modal) با انیمیشن Fade + Scale + Slide نرم */}
      {selectedMartyr && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 pt-14 sm:pt-4 transition-all duration-300 ease-out ${
            isModalVisible
              ? "bg-black/80 backdrop-blur-md opacity-100"
              : "bg-black/0 backdrop-blur-none opacity-0"
          }`}
          onClick={closeMartyrModal}
        >
          <div
            className={`relative flex max-h-[84vh] sm:max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-[32px] border border-amber-400/40 bg-[#140a2a] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isModalVisible
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-6 scale-95"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* هدر پنجره شهید */}
            <div className="flex items-center gap-4 border-b border-white/10 bg-gradient-to-l from-amber-500/15 via-purple-950/80 to-indigo-950/80 p-5">
              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-2xl border border-amber-300/40 bg-slate-900 shadow-md">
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

              <div className="flex-1 text-right">
                <span className="inline-block rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                  {selectedMartyr.title || "شهید والامقام"}
                </span>
                <h3 className="mt-1 text-base font-black text-white sm:text-lg">
                  {selectedMartyr.name}
                </h3>
                <p className="mt-1 text-[11px] text-purple-200/80">
                  ولادت: {selectedMartyr.birthYear} • شهادت: {selectedMartyr.martyrdomDate} ({selectedMartyr.martyrdomPlace})
                </p>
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

            {/* دکمه‌های ۳ تب: زندگینامه / وصیت‌نامه / تصاویر مراسم */}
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
                🖼️ تصاویر مراسم
              </button>
            </div>

            {/* محتوای تب فعال با انیمیشن Fade نرم */}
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
                <div key="will" className="space-y-3 animate-tab-content">
                  <h4 className="text-sm font-black text-amber-300">
                    فرازی از وصیت‌نامه {selectedMartyr.name}
                  </h4>
                  <div className="rounded-2xl border border-amber-400/25 bg-amber-950/20 p-4">
                    <p className="whitespace-pre-line text-sm leading-8 text-amber-50">
                      {selectedMartyr.will}
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "gallery" && (
                <div key="gallery" className="space-y-4 animate-tab-content">
                  <h4 className="text-sm font-black text-amber-300">
                    آلبوم تصاویر تشییع و ختم {selectedMartyr.name}
                  </h4>

                  {loadingGallery ? (
                    <div className="py-8 text-center text-xs text-purple-200/80 animate-pulse">
                      در حال بارگذاری تصاویر مراسم...
                    </div>
                  ) : dynamicGallery.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {dynamicGallery.map((photoSrc, idx) => (
                        <button
                          key={photoSrc}
                          type="button"
                          onClick={() => openZoomedPhoto(photoSrc)}
                          className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-md"
                        >
                          <img
                            src={photoSrc}
                            alt={`مراسم ${selectedMartyr.name} - تصویر ${idx + 1}`}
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
                      هنوز تصویری از مراسم تشییع یا ختم برای این شهید بارگذاری نشده است.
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

      {/* پنجره بزرگ‌نمایی تمام‌صفحه عکس مراسم با انیمیشن Fade نرم */}
      {zoomedPhoto && (
        <div
          className={`fixed inset-0 z-[60] flex items-center justify-center p-4 transition-all duration-300 ease-out ${
            isZoomVisible
              ? "bg-black/90 backdrop-blur-lg opacity-100"
              : "bg-black/0 backdrop-blur-none opacity-0"
          }`}
          onClick={closeZoomedPhoto}
        >
          <div
            className={`relative max-h-[90vh] max-w-2xl transition-all duration-300 ease-out ${
              isZoomVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}
          >
            <img
              src={zoomedPhoto}
              alt="تصویر بزرگ‌نمایی‌شده مراسم"
              className="max-h-[85vh] w-auto rounded-2xl border border-amber-400/40 object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={closeZoomedPhoto}
              className="mt-3 w-full rounded-xl bg-white/15 py-2.5 text-xs font-black text-white hover:bg-white/25 transition"
            >
              بستن تصویر ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}