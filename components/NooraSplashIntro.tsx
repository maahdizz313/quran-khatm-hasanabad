"use client";

import { useEffect, useState } from "react";

const INTRO_KEY = "noora_intro_played_v1";

export default function NooraSplashIntro() {
  const [stage, setStage] = useState<"playing" | "leaving" | "done">("playing");

  const dismiss = () => {
    setStage((cur) => (cur === "done" ? cur : "leaving"));
    try {
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {}
  };

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(INTRO_KEY) === "1") {
        document.documentElement.setAttribute("data-noora-intro-done", "1");
        setStage("done");
        return;
      }
    } catch {}

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const leaveDelay = reduceMotion ? 600 : 3300;
    const doneDelay = reduceMotion ? 950 : 3950;

    const t1 = window.setTimeout(() => {
      setStage("leaving");
    }, leaveDelay);

    const t2 = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(INTRO_KEY, "1");
      } catch {}
      document.documentElement.setAttribute("data-noora-intro-done", "1");
      setStage("done");
    }, doneDelay);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (stage !== "leaving") return;
    const t = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(INTRO_KEY, "1");
      } catch {}
      document.documentElement.setAttribute("data-noora-intro-done", "1");
      setStage("done");
    }, 650);
    return () => window.clearTimeout(t);
  }, [stage]);

  if (stage === "done") return null;

  return (
    <div
      dir="rtl"
      role="status"
      aria-label={"\u0648\u0631\u0648\u062F \u0628\u0647 \u0633\u0627\u0645\u0627\u0646\u0647 \u0646\u0648\u0631\u0627"}
      onClick={dismiss}
      className={`noora-splash-overlay fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[#06131E] select-none ${
        stage === "leaving" ? "noora-splash-exit" : ""
      }`}
    >
      <div className="noora-logo-stage relative flex items-center justify-center">
        <svg
          viewBox="100 88 312 312"
          style={{ width: "min(74vw, 74vh, 340px)", height: "min(74vw, 74vh, 340px)" }}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="siRehlBack" x1="140" y1="274" x2="342" y2="378" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C2640E" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id="siRehlFront" x1="374" y1="274" x2="170" y2="378" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="55%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="siCover" x1="256" y1="186" x2="256" y2="322" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#064E3B" />
            </linearGradient>
            <linearGradient id="siStar" x1="256" y1="120" x2="256" y2="176" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <radialGradient id="siStarAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* پایه‌های ضربدری رحل */}
          <g className="noora-rehl-rise">
            <path d="M138 286L154 274L342 368L314 378Z" fill="url(#siRehlBack)" />
            <path d="M154 274L338 366" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
            <path d="M374 286L358 274L170 368L198 378Z" fill="url(#siRehlFront)" />
            <path d="M358 274L174 366" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
            <circle cx="256" cy="336" r="9.5" fill="#78350F" />
            <circle cx="256" cy="336" r="5" fill="#FEF3C7" />
          </g>

          {/* نیمه چپ قرآن (باز شدن از عطف میانی) */}
          <g className="noora-book-open-left">
            <path d="M134 196Q198 184 256 218L256 322Q200 282 140 284Z" fill="url(#siCover)" stroke="#FBBF24" strokeWidth="4" strokeLinejoin="round" />
            <path d="M144 186Q198 176 256 212L256 310Q200 275 148 280Z" fill="#DDD6C7" />
            <path d="M150 176Q202 167 256 204L256 300Q202 266 152 271Z" fill="#FFFFFF" />
            <path className="noora-verse-stroke noora-vs-1" pathLength={1} d="M170 201Q206 195 240 215" stroke="#D97706" strokeWidth="6.5" strokeLinecap="round" />
            <path className="noora-verse-stroke noora-vs-2" pathLength={1} d="M170 224Q206 218 240 238" stroke="#059669" strokeWidth="6" strokeLinecap="round" />
            <path className="noora-verse-stroke noora-vs-3" pathLength={1} d="M170 247Q206 241 240 261" stroke="#10B981" strokeWidth="6" strokeLinecap="round" />
          </g>

          {/* نیمه راست قرآن (باز شدن از عطف میانی) */}
          <g className="noora-book-open-right">
            <path d="M378 196Q314 184 256 218L256 322Q312 282 372 284Z" fill="url(#siCover)" stroke="#FBBF24" strokeWidth="4" strokeLinejoin="round" />
            <path d="M368 186Q314 176 256 212L256 310Q312 275 364 280Z" fill="#CFC6B4" />
            <path d="M362 176Q310 167 256 204L256 300Q310 266 360 271Z" fill="#F5EFE4" />
            <path className="noora-verse-stroke noora-vs-1" pathLength={1} d="M342 201Q306 195 272 215" stroke="#D97706" strokeWidth="6.5" strokeLinecap="round" />
            <path className="noora-verse-stroke noora-vs-2" pathLength={1} d="M342 224Q306 218 272 238" stroke="#059669" strokeWidth="6" strokeLinecap="round" />
            <path className="noora-verse-stroke noora-vs-3" pathLength={1} d="M342 247Q306 241 272 261" stroke="#10B981" strokeWidth="6" strokeLinecap="round" />
          </g>

          {/* عطف و روبان نشانگر */}
          <g className="noora-spine-fade">
            <path d="M256 204V300" stroke="#94A3B8" strokeWidth="3" strokeOpacity="0.7" />
            <path d="M252 300H260V326L256 320L252 326Z" fill="#F59E0B" />
          </g>

          {/* ستاره نورانی و جرقه‌های اطراف */}
          <g className="noora-star-ascend">
            <circle className="noora-aura-breathe" cx="256" cy="148" r="40" fill="url(#siStarAura)" />
            <path d="M256 120L264 140L284 148L264 156L256 176L248 156L228 148L248 140Z" fill="url(#siStar)" />
            <path d="M256 138L261 148L256 158L251 148Z" fill="#FFFFFF" fillOpacity="0.95" />
          </g>
          <path className="noora-sparkle-left" d="M214 151L216.5 157L222.5 159.5L216.5 162L214 168L211.5 162L205.5 159.5L211.5 157Z" fill="#FDE68A" />
          <path className="noora-sparkle-right" d="M298 151L300.5 157L306.5 159.5L300.5 162L298 168L295.5 162L289.5 159.5L295.5 157Z" fill="#FDE68A" />
        </svg>
      </div>
    </div>
  );
}
