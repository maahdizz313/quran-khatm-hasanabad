import React from "react";

export type DefenderKind = "torch" | "salawat" | "shield" | "lightning" | "ilm" | "taqwa" | "isar";

export function DefenderSvg({
  type,
  level = 1,
  boosted = false,
}: {
  type: DefenderKind;
  level?: number;
  boosted?: boolean;
}) {
  if (type === "torch") {
    return (
      <svg viewBox="0 0 80 80" className="h-9 w-9 sm:h-10 sm:w-10 overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
        <ellipse cx="40" cy="69" rx="22" ry="7" fill="rgba(0,0,0,0.4)" />
        <path d="M22 67 L26 57 H54 L58 67 Z" fill="#d97706" stroke="#451a03" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M29 57 L32 33 H48 L51 57 Z" fill="#fef3c7" stroke="#451a03" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M31 45 H49" stroke="#f59e0b" strokeWidth="3" />
        <rect x="26" y="29" width="28" height="6" rx="3" fill="#f59e0b" stroke="#451a03" strokeWidth="2.2" />
        <path
          d="M40 6 C49 16, 51 24, 40 30 C29 24, 31 16, 40 6 Z"
          fill={boosted ? "#38bdf8" : "#facc15"}
          stroke="#78350f"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M40 14 C44 19, 45 24, 40 27 C35 24, 36 19, 40 14 Z" fill="#ffffff" />
      </svg>
    );
  }

  if (type === "salawat") {
    return (
      <svg viewBox="0 0 80 80" className="h-9 w-9 sm:h-10 sm:w-10 overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
        <ellipse cx="40" cy="69" rx="24" ry="7" fill="rgba(0,0,0,0.4)" />
        <ellipse cx="40" cy="61" rx="24" ry="9" fill="#0d9488" stroke="#134e4a" strokeWidth="2.6" />
        <ellipse cx="40" cy="59" rx="19" ry="6" fill="#5eead4" />
        <path d="M26 58 Q33 32 40 44 Q47 32 54 58" fill="none" stroke="#99f6e4" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="40" cy="24" r={9 + level} fill="#34d399" stroke="#064e3b" strokeWidth="2.4" />
        <circle cx="37" cy="21" r="3" fill="#ffffff" />
      </svg>
    );
  }

  if (type === "shield") {
    return (
      <svg viewBox="0 0 80 80" className="h-9 w-9 sm:h-10 sm:w-10 overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
        <ellipse cx="40" cy="69" rx="22" ry="7" fill="rgba(0,0,0,0.4)" />
        <path
          d="M40 10 L62 19 V39 C62 54 51 64 40 69 C29 64 18 54 18 39 V19 Z"
          fill="#0284c7"
          stroke="#0c4a6e"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M40 16 L55 23 V38 C55 49 47 57 40 61 C33 57 25 49 25 38 V23 Z"
          fill="#38bdf8"
          stroke="#e0f2fe"
          strokeWidth="1.8"
        />
        <polygon points="40,26 49,38 40,50 31,38" fill="#fde047" stroke="#78350f" strokeWidth="2" />
      </svg>
    );
  }

  if (type === "lightning") {
    return (
      <svg viewBox="0 0 80 80" className="h-9 w-9 sm:h-10 sm:w-10 overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
        <ellipse cx="40" cy="69" rx="22" ry="7" fill="rgba(0,0,0,0.4)" />
        <polygon points="40,9 58,64 22,64" fill="#9333ea" stroke="#3b0764" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M43 16 L29 41 H41 L36 58 L53 34 H41 Z" fill="#fde047" stroke="#78350f" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }

  if (type === "ilm") {
    return (
      <svg viewBox="0 0 80 80" className="h-9 w-9 sm:h-10 sm:w-10 overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
        <ellipse cx="40" cy="69" rx="23" ry="7" fill="rgba(0,0,0,0.4)" />
        {/* پایه محراب فیروزه‌ای */}
        <path d="M22 66 V34 Q40 14 58 34 V66 Z" fill="#0369a1" stroke="#0c4a6e" strokeWidth="2.6" />
        <path d="M29 66 V40 Q40 26 51 40 V66 Z" fill="#38bdf8" />
        {/* کتاب گشوده نورانی */}
        <path d="M22 46 Q31 41 40 46 Q49 41 58 46 V57 Q49 52 40 57 Q31 52 22 57 Z" fill="#fef9c3" stroke="#78350f" strokeWidth="2" />
        {/* سه پرتو دانش */}
        <circle cx="40" cy="21" r="6" fill="#fde047" stroke="#b45309" strokeWidth="1.8" />
        <circle cx="24" cy="26" r="4.5" fill="#7dd3fc" />
        <circle cx="56" cy="26" r="4.5" fill="#7dd3fc" />
      </svg>
    );
  }

  if (type === "taqwa") {
    return (
      <svg viewBox="0 0 80 80" className="h-9 w-9 sm:h-10 sm:w-10 overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
        <ellipse cx="40" cy="68" rx="26" ry="8" fill="rgba(16,185,129,0.35)" />
        {/* ستون‌های کریستالی حصار تقوا */}
        <polygon points="40,12 49,64 31,64" fill="#10b981" stroke="#064e3b" strokeWidth="2.4" />
        <polygon points="24,24 32,64 17,64" fill="#34d399" stroke="#064e3b" strokeWidth="2.2" />
        <polygon points="56,24 63,64 48,64" fill="#34d399" stroke="#064e3b" strokeWidth="2.2" />
        <circle cx="40" cy="36" r="7" fill="#fef08a" stroke="#b45309" strokeWidth="1.8" />
      </svg>
    );
  }

  // نخل ایثار (isar)
  return (
    <svg viewBox="0 0 80 80" className="h-9 w-9 sm:h-10 sm:w-10 overflow-visible drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
      <ellipse cx="40" cy="69" rx="22" ry="7" fill="rgba(0,0,0,0.4)" />
      {/* گوی انفجاری خورشیدی */}
      <circle cx="40" cy="42" r="21" fill="#f97316" stroke="#7c2d12" strokeWidth="2.6" />
      <circle cx="40" cy="42" r="14" fill="#facc15" />
      <circle cx="40" cy="42" r="7" fill="#ffffff" />
      {/* فتیله نورانی */}
      <path d="M40 21 Q45 11 53 13" fill="none" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
      <circle cx="54" cy="13" r="4.5" fill="#fef08a" />
    </svg>
  );
}