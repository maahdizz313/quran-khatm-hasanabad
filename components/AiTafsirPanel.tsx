"use client";

import { useBackHandler } from "@/lib/back-navigation";

import { useEffect, useState, type ReactNode } from "react";

type AiTafsirPanelProps = {
  surahNumber: number;
  ayahNumber: number;
  globalNumber: number;
  surahName: string;
  arabicText: string;
  translation: string | null;
  renderTrigger?: (togglePanel: () => void, isOpen: boolean) => ReactNode;
  children?: ReactNode;
};

type QaItem = {
  question: string;
  answer: string;
};

const QUICK_QUESTIONS = [
  "مقصود دقیق واژگان کلیدی و مفهوم اصلی این آیه در تفاسیر چیست؟",
  "آیا برای این آیه شأن نزول یا پیشینه تاریخی مستندی نقل شده است؟",
  "پیام اخلاقی و دستورالعمل عملی این آیه در زندگی فردی و اجتماعی چیست؟",
];

export default function AiTafsirPanel({
  surahNumber,
  ayahNumber,
  globalNumber,
  surahName,
  arabicText,
  translation,
  renderTrigger,
  children,
}: AiTafsirPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  useBackHandler(isOpen, () => setIsOpen(false), 28);
  const [loading, setLoading] = useState(false);
  const [tafsirText, setTafsirText] = useState<string>("");
  const [error, setError] = useState<string>("");

  const [askingQuestion, setAskingQuestion] = useState<string | null>(null);
  const [askError, setAskError] = useState<string>("");
  const [qaHistory, setQaHistory] = useState<QaItem[]>([]);
  const [showQaraatiHint, setShowQaraatiHint] = useState(false);

  useEffect(() => {
    setIsOpen(false);
    setTafsirText("");
    setError("");
    setLoading(false);
    setAskingQuestion(null);
    setAskError("");
    setQaHistory([]);
    setShowQaraatiHint(false);
  }, [surahNumber, ayahNumber, globalNumber]);

  const fetchTafsir = async () => {
    if (loading || tafsirText) return;
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/tafsir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surahNumber,
          ayahNumber,
          globalNumber,
          surahName,
          arabicText,
          translation,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "خطا در دریافت تفسیر هوشمند");
      }

      setTafsirText(data.tafsir || data.content || "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "در حال حاضر امکان دریافت تدبر هوشمند وجود ندارد."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePanel = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState && !tafsirText && !loading) {
      void fetchTafsir();
    }
  };

  const handleRetry = () => {
    setTafsirText("");
    setError("");
    void fetchTafsir();
  };

  const handleAskSuggested = async (selectedQuestion: string) => {
    if (askingQuestion) return;
    if (qaHistory.some((item) => item.question === selectedQuestion)) return;

    setAskingQuestion(selectedQuestion);
    setAskError("");

    try {
      const response = await fetch("/api/tafsir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surahNumber,
          ayahNumber,
          globalNumber,
          surahName,
          arabicText,
          translation,
          question: selectedQuestion,
          userQuestion: selectedQuestion,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "خطا در دریافت پاسخ پرسش");
      }

      const answerText = data.answer || data.tafsir || data.content || "";
      if (!answerText) {
        throw new Error("پاسخی از هوش مصنوعی دریافت نشد.");
      }

      setQaHistory((prev) => [
        ...prev,
        {
          question: selectedQuestion,
          answer: answerText,
        },
      ]);
    } catch (err) {
      setAskError(
        err instanceof Error
          ? err.message
          : "در حال حاضر امکان پاسخ به پرسش وجود ندارد."
      );
    } finally {
      setAskingQuestion(null);
    }
  };

  const qaraatiUrl = `https://gharaati.ir/${encodeURIComponent("تفسیر-نور")}/#numsooreh=${surahNumber}&numayeh=${globalNumber}`;

  return (
    <div>
      {renderTrigger ? (
        renderTrigger(handleTogglePanel, isOpen)
      ) : (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={handleTogglePanel}
            aria-expanded={isOpen}
            className="rounded-xl border border-cyan-400/40 bg-cyan-950/70 px-4 py-2 text-xs font-black text-cyan-200"
          >
            {isOpen ? "بستن تدبر هوشمند" : "تدبر هوشمند در آیه ✨"}
          </button>
        </div>
      )}

      {children}

      <div
        style={{
          display: "grid",
          gridTemplateRows: isOpen ? "1fr" : "0fr",
          opacity: isOpen ? 1 : 0,
          marginTop: isOpen ? "0.75rem" : "0px",
          transform: isOpen ? "translateY(0) scale(1)" : "translateY(-10px) scale(0.97)",
          transition: "all 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={isOpen ? "" : "pointer-events-none"}
      >
        <div className="overflow-hidden">
          <div className="relative overflow-hidden rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-[#0e142e]/95 via-[#160b2e]/95 to-[#1b0933]/95 p-4 sm:p-5 shadow-[0_10px_35px_rgba(6,182,212,0.15)] backdrop-blur-xl">
            <div className="relative z-10 mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
                </span>
                <span className="text-[11px] font-black tracking-wide text-cyan-200">
                  دستیار هوشمند تدبر در کلام وحی
                </span>
              </div>
              <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-fuchsia-200">
                AI TAFSIR
              </span>
            </div>

            <div className="relative z-10 text-right">
              {loading ? (
                <div className="space-y-3 py-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
                    <span className="animate-pulse">
                      هوش مصنوعی در حال تحلیل مفاهیم و پیام‌های آیه...
                    </span>
                  </div>
                  <div className="space-y-2 pt-1">
                    <div className="h-2.5 w-11/12 animate-pulse rounded-full bg-gradient-to-r from-cyan-500/25 via-purple-500/25 to-transparent" />
                    <div className="h-2.5 w-full animate-pulse rounded-full bg-gradient-to-r from-fuchsia-500/25 via-indigo-500/25 to-transparent" />
                    <div className="h-2.5 w-4/5 animate-pulse rounded-full bg-gradient-to-r from-cyan-500/25 via-purple-500/25 to-transparent" />
                  </div>
                </div>
              ) : error ? (
                <div className="rounded-2xl border border-rose-500/35 bg-rose-950/40 p-3.5 text-center">
                  <p className="text-xs font-medium text-rose-200">{error}</p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-4 py-1.5 text-[11px] font-extrabold text-cyan-100 transition hover:bg-cyan-500/30"
                  >
                    <span>↻</span>
                    <span>تلاش مجدد</span>
                  </button>
                </div>
              ) : tafsirText ? (
                <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5 text-xs sm:text-sm leading-7 text-slate-100 whitespace-pre-line">
                  {tafsirText}
                </div>
              ) : null}
            </div>

            <div className="relative z-10 mt-4 border-t border-white/10 pt-3.5 text-right">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold text-cyan-200">
                <span>✨</span>
                <span>پرسش‌های پیشنهادی برای تدبر بیشتر:</span>
              </div>

              <div className="flex flex-col gap-2">
                {QUICK_QUESTIONS.map((q) => {
                  const alreadyAnswered = qaHistory.some((item) => item.question === q);
                  const isCurrentlyAsking = askingQuestion === q;

                  return (
                    <button
                      key={q}
                      type="button"
                      disabled={Boolean(askingQuestion) || alreadyAnswered}
                      onClick={() => void handleAskSuggested(q)}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-right text-xs font-bold transition-all duration-200 ${
                        alreadyAnswered
                          ? "border-emerald-400/30 bg-emerald-950/25 text-emerald-200/80 cursor-default"
                          : isCurrentlyAsking
                          ? "border-cyan-400/60 bg-cyan-900/40 text-cyan-100"
                          : "border-cyan-400/25 bg-cyan-950/35 text-cyan-100 hover:border-cyan-300/60 hover:bg-cyan-900/50 active:scale-[0.99] disabled:opacity-50"
                      }`}
                    >
                      <span className="leading-5">{q}</span>
                      <span className="shrink-0 text-[11px]">
                        {alreadyAnswered ? "✓" : isCurrentlyAsking ? "⏳" : "←"}
                      </span>
                    </button>
                  );
                })}
              </div>

              {askingQuestion && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl border border-cyan-400/25 bg-cyan-950/30 p-3 text-xs font-bold text-cyan-200">
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
                  <span className="animate-pulse">در حال دریافت پاسخ مستند...</span>
                </div>
              )}

              {askError && (
                <p className="mt-3 rounded-xl border border-rose-500/35 bg-rose-950/45 p-2.5 text-center text-xs text-rose-200">
                  {askError}
                </p>
              )}

              {qaHistory.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {qaHistory.map((item) => (
                    <div
                      key={item.question}
                      className="space-y-2 rounded-2xl border border-fuchsia-400/25 bg-black/45 p-3.5"
                    >
                      <div className="flex items-start gap-2 text-xs font-extrabold text-amber-200">
                        <span>❓</span>
                        <span>{item.question}</span>
                      </div>
                      <div className="border-t border-white/10 pt-2 text-xs sm:text-sm leading-7 text-slate-100 whitespace-pre-line">
                        {item.answer}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative z-10 mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px]">
              <span className="text-purple-300/70">✨ تدبر هوشمند قرآن کریم</span>
              <button
                type="button"
                onClick={() => setShowQaraatiHint((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1 font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25"
              >
                <span>تفسیر نور (سوره {surahName} - آیه {ayahNumber})</span>
                <span>↗</span>
              </button>
            </div>

            {showQaraatiHint && (
              <div className="relative z-10 mt-3 rounded-2xl border border-amber-400/40 bg-amber-950/35 p-3.5 text-right space-y-2.5">
                <p className="text-xs leading-6 text-amber-100">
                  شما <strong className="text-amber-300">سوره مبارکه {surahName}، آیه {ayahNumber}</strong> را انتخاب کرده‌اید. پس از ورود به صفحه تفسیر نور، برای مشاهده تفسیر دقیق، شماره این آیه را از بخش <strong className="text-white">«انتخاب شماره آیه»</strong> در سمت راست صفحه برگزینید.
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowQaraatiHint(false)}
                    className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-purple-200 hover:bg-white/10"
                  >
                    انصراف
                  </button>
                  <a
                    href={qaraatiUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setShowQaraatiHint(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-1.5 text-[11px] font-black text-white shadow-md hover:opacity-95"
                  >
                    <span>ورود به صفحه تفسیر نور</span>
                    <span>↗</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}





