"use client";

import { useState } from "react";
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
  const [activeTab, setActiveTab] = useState<"bio" | "will" | "gallery">("bio");
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});
  const [galleryErrors, setGalleryErrors] = useState<Record<string, boolean>>({});
  const [zoomedPhoto, setZoomedPhoto] = useState<string | null>(null);
  const [salawatSent, setSalawatSent] = useState<Record<number, boolean>>({});

  const openMartyrModal = (martyr: Martyr) => {
    setSelectedMartyr(martyr);
    setActiveTab("bio");
    setZoomedPhoto(null);
  };

  return (
    <div
      dir="rtl"
      lang="fa"
      className={`relative min-h-screen overflow-x-hidden bg-[#090215] text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950 pb-16 ${vazirmatn.className}`}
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
        <header className="pt-8 pb-10 text-center">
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

      {/* پنجره بازشونده (Modal) زندگینامه، وصیت‌نامه و تصاویر تشییع */}
      {selectedMartyr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setSelectedMartyr(null)}
        >
          <div
            className="relative flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-[32px] border border-amber-400/40 bg-[#140a2a] shadow-2xl"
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
                onClick={() => setSelectedMartyr(null)}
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
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all ${
                  activeTab === "bio"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md"
                    : "bg-white/5 text-purple-200 hover:bg-white/10"
                }`}
              >
                📖 زندگینامه
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("will")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all ${
                  activeTab === "will"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md"
                    : "bg-white/5 text-purple-200 hover:bg-white/10"
                }`}
              >
                📜 وصیت‌نامه
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("gallery")}
                className={`rounded-2xl py-2.5 text-[11px] sm:text-xs font-black transition-all ${
                  activeTab === "gallery"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md"
                    : "bg-white/5 text-purple-200 hover:bg-white/10"
                }`}
              >
                🖼️ تصاویر مراسم
              </button>
            </div>

            {/* محتوای تب فعال */}
            <div className="flex-1 overflow-y-auto p-6 text-right">
              {activeTab === "bio" && (
                <div className="space-y-3">
                  <h4 className="text-sm font-black text-amber-300">
                    زندگینامه {selectedMartyr.name}
                  </h4>
                  <p className="whitespace-pre-line text-sm leading-8 text-purple-100/95">
                    {selectedMartyr.biography}
                  </p>
                </div>
              )}

              {activeTab === "will" && (
                <div className="space-y-3">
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
                <div className="space-y-4">
                  <h4 className="text-sm font-black text-amber-300">
                    آلبوم تصاویر تشییع و ختم {selectedMartyr.name}
                  </h4>

                  {(() => {
                    const validPhotos = selectedMartyr.gallery.filter(
                      (src) => !galleryErrors[src]
                    );

                    return (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          {selectedMartyr.gallery.map((photoSrc, idx) => {
                            if (galleryErrors[photoSrc]) return null;
                            return (
                              <button
                                key={photoSrc}
                                type="button"
                                onClick={() => setZoomedPhoto(photoSrc)}
                                className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-md"
                              >
                                <img
                                  src={photoSrc}
                                  alt={`مراسم ${selectedMartyr.name} - تصویر ${idx + 1}`}
                                  onError={() =>
                                    setGalleryErrors((prev) => ({
                                      ...prev,
                                      [photoSrc]: true,
                                    }))
                                  }
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                                <span className="absolute bottom-2 left-2 rounded-lg bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white opacity-90">
                                  🔍 بزرگ‌نمایی
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {validPhotos.length === 0 && (
                          <div className="rounded-2xl border border-white/10 bg-black/35 p-6 text-center text-xs leading-6 text-purple-200/80">
                            <span className="block text-2xl mb-2">📷</span>
                            هنوز تصویری از مراسم تشییع یا ختم برای این شهید بارگذاری نشده است.
                          </div>
                        )}
                      </>
                    );
                  })()}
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
                className={`flex-1 rounded-2xl border py-2.5 text-xs font-black transition-all ${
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
                onClick={() => setSelectedMartyr(null)}
                className="rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold text-purple-200 hover:bg-white/10"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* پنجره بزرگ‌نمایی تمام‌صفحه عکس مراسم */}
      {zoomedPhoto && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-lg"
          onClick={() => setZoomedPhoto(null)}
        >
          <div className="relative max-h-[90vh] max-w-2xl">
            <img
              src={zoomedPhoto}
              alt="تصویر بزرگ‌نمایی‌شده مراسم"
              className="max-h-[85vh] w-auto rounded-2xl border border-amber-400/40 object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={() => setZoomedPhoto(null)}
              className="mt-3 w-full rounded-xl bg-white/15 py-2.5 text-xs font-black text-white hover:bg-white/25"
            >
              بستن تصویر ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}