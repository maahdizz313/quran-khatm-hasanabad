"use client";

import { useEffect, useState } from "react";

interface AiTafsirPanelProps {
  surahNumber: number;
  ayahNumber: number;
  globalNumber?: number;
  surahName: string;
  arabicText: string;
  translation: string | null;
}

export default function AiTafsirPanel({
  surahNumber,
  ayahNumber,
  globalNumber,
  surahName,
  arabicText,
  translation,
}: AiTafsirPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // حالت پرسش و پاسخ آزاد درباره آیه
  const [question, setQuestion] = useState("");
  const [qaLoading, setQaLoading] = useState(false);
  const [qaAnswer, setQaAnswer] = useState("");
  const [qaError, setQaError] = useState("");

  // شماره ترتیبی آیه در کل قرآن (۱ تا ۶۲۳۶) برای لینک دقیق سایت قرائتی
  const quranAyahIndex = globalNumber || ayahNumber;
  const gharaatiDirectUrl = `https://gharaati.ir/تفسیر-نور/#numsooreh=${surahNumber}&numayeh=${quranAyahIndex}`;

  useEffect(() => {
    setIsOpen(false);
    setSummaryText("");
    setErrorMsg("");
    setQuestion("");
    setQaAnswer("");
    setQaError("");
  }, [surahNumber, ayahNumber, globalNumber]);

  const fetchSummary = async () => {
    if (summaryText) return;

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/tafsir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surahNumber,
          ayahNumber,
          surahName,
          arabicText,
          translation,
          mode: "summary",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "خطا در دریافت تفسیر");
      }
      setSummaryText(data.content);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "خطا در ارتباط با سرویس تفسیر");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleOpen = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState && !summaryText && !loading) {
      void fetchSummary();
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || qaLoading) return;

    setQaLoading(true);
    setQaError("");
    setQaAnswer("");

    try {
      const res = await fetch("/api/tafsir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surahNumber,
          ayahNumber,
          surahName,
          arabicText,
          translation,
          mode: "qa",
          question: question.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "خطا در دریافت پاسخ");
      }
      setQaAnswer(data.content);
    } catch (err) {
      setQaError(err instanceof Error ? err.message : "خطا در ارتباط با سرویس تفسیر");
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div className="mt-4">
      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleToggleOpen}
          aria-expanded={isOpen}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-950/70 via-purple-950/80 to-amber-950/70 px-6 py-2.5 text-xs font-extrabold text-amber-200 shadow-md transition-all duration-300 hover:border-amber-300/70 hover:text-white active:scale-[0.98]"
        >
          <span>🤖</span>
          <span>{isOpen ? "بستن تفسیر هوشمند" : "تفسیر هوشمند و تدبر در آیه"}</span>
          <span
            style={{
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.4s ease",
            }}
            className="inline-block text-amber-300"
          >
            ▼
          </span>
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 overflow-hidden rounded-3xl border border-amber-400/30 bg-[#0e0620]/95 p-4 sm:p-5 shadow-2xl">
          {/* عنوان بخش پیام و خلاصه روان */}
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <span>✨</span>
              <span>پیام و خلاصه روان آیه</span>
            </span>
            <span className="text-[11px] font-bold text-purple-300/70">
              سوره {surahName} • آیه {ayahNumber}
            </span>
          </div>

          {/* نمایش محتوای خلاصه روان */}
          <div className="rounded-2xl border border-white/10 bg-black/45 p-4 text-right">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-6 gap-2.5 text-amber-200">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
                <span className="text-xs font-bold animate-pulse">
                  در حال تنظیم پیام و خلاصه روان آیه...
                </span>
              </div>
            ) : errorMsg ? (
              <div className="text-center">
                <p className="text-xs font-bold text-rose-300 leading-6">{errorMsg}</p>
                <button
                  type="button"
                  onClick={() => void fetchSummary()}
                  className="mt-2 rounded-lg bg-white/10 px-3 py-1 text-[11px] font-bold text-amber-200 hover:bg-white/20"
                >
                  تلاش مجدد
                </button>
              </div>
            ) : (
              <div className="whitespace-pre-line text-xs sm:text-sm leading-7 text-purple-100/95">
                {summaryText}
              </div>
            )}
          </div>

          {/* دکمه اتصال مستقیم به تفسیر نور قرائتی (ویدیو، صوت و متن کامل) */}
          <div className="mt-3 flex justify-center">
            <a
              key={`${surahNumber}-${quranAyahIndex}`}
              href={gharaatiDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-gradient-to-r from-emerald-950/85 via-teal-950/85 to-emerald-950/85 px-4 py-3 text-xs font-extrabold text-emerald-200 shadow-md transition hover:border-emerald-300 hover:text-white"
            >
              <span>🎥</span>
              <span>
                اتصال به تفسیر نور قرائتی (ویدیو، صوت و متن کامل آیه)
              </span>
              <span className="text-[11px] opacity-80">↗</span>
            </a>
          </div>

          {/* بخش پرسش و پاسخ آزاد از آیه */}
          <div className="mt-4 border-t border-white/10 pt-4">
            <p className="mb-2 text-[11px] font-extrabold text-amber-300/90">
              💬 پرسش درباره همین آیه (بر پایه ترجمه معتبر):
            </p>
            <form onSubmit={(e) => void handleAskQuestion(e)} className="flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="مثلاً: پیام اصلی این آیه برای زندگی ما چیست؟"
                className="flex-1 rounded-xl border border-purple-400/30 bg-black/50 px-3.5 py-2 text-xs text-white placeholder:text-purple-300/40 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={qaLoading || !question.trim()}
                className="shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-xs font-black text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
              >
                {qaLoading ? "..." : "بپرس"}
              </button>
            </form>

            {qaError && (
              <p className="mt-2.5 text-xs font-bold text-rose-300">{qaError}</p>
            )}

            {qaAnswer && (
              <div className="mt-3 rounded-2xl border border-amber-400/25 bg-amber-950/20 p-3.5 text-xs sm:text-sm leading-7 text-amber-50 whitespace-pre-line">
                {qaAnswer}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}