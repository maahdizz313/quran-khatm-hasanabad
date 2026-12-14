"use client";

import React, { useEffect, useState } from "react";
import { safiranMusic } from "@/lib/safiran/safiranMusic";
import {
  safiranAudio,
  getSafiranSfxVolume,
  setSafiranSfxVolume,
} from "@/lib/safiran-audio";

type Props = {
  muted: boolean;
  onToggleMute: () => void;
};

const toFaDigits = (n: number) =>
  String(Math.round(n)).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

export default function AudioSettingsControl({ muted, onToggleMute }: Props) {
  const [open, setOpen] = useState(false);
  const [musicVol, setMusicVol] = useState(50);
  const [sfxVol, setSfxVol] = useState(65);

  useEffect(() => {
    setMusicVol(Math.round(safiranMusic.getVolume() * 100));
    setSfxVol(Math.round(getSafiranSfxVolume() * 100));
  }, [open]);

  const handleMusicChange = (val: number) => {
    setMusicVol(val);
    safiranMusic.setVolume(val / 100);
    if (val > 0 && muted) {
      onToggleMute();
    }
    safiranMusic.unlockAndStart();
  };

  const handleSfxChange = (val: number) => {
    setSfxVol(val);
    setSafiranSfxVolume(val / 100);
    if (val > 0 && muted) {
      onToggleMute();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="تنظیمات صدا"
        aria-label="تنظیمات صدا"
        style={{ position: "fixed", top: "12px", left: "12px", zIndex: 9999 }}
        className="flex items-center gap-1.5 rounded-full border border-amber-500/60 bg-[#06131E]/90 px-3 py-1.5 text-xs font-bold text-amber-500 shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-[#06131E] active:scale-95"
      >
        <span className="text-base leading-none">{muted ? "🔇" : "🎚️"}</span>
        <span>صدا</span>
      </button>

      {open && (
        <div
          dir="rtl"
          style={{ position: "fixed", inset: 0, zIndex: 10000 }}
          className="flex items-center justify-center bg-[#06131E]/70 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-amber-500/50 bg-[#06131E]/95 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-700/80 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🎵</span>
                <h3 className="text-base font-extrabold text-amber-500">
                  تنظیمات صدای بازی
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-[#06131E] px-2.5 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-[#06131E] bg-[#06131E]/60 p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span className="text-emerald-500">🎶 موسیقی پس‌زمینه</span>
                  <span className="rounded bg-[#06131E] px-2 py-0.5 text-amber-500">
                    {muted ? "بی‌صدا" : `${toFaDigits(musicVol)}٪`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={muted ? 0 : musicVol}
                  onChange={(e) => handleMusicChange(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-amber-500"
                />
              </div>

              <div className="rounded-xl border border-[#06131E] bg-[#06131E]/60 p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span className="text-sky-300">⚔️ افکت‌های صوتی نبرد</span>
                  <span className="rounded bg-[#06131E] px-2 py-0.5 text-amber-500">
                    {muted ? "بی‌صدا" : `${toFaDigits(sfxVol)}٪`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={muted ? 0 : sfxVol}
                  onChange={(e) => handleSfxChange(Number(e.target.value))}
                  onPointerUp={() => {
                    if (!muted && sfxVol > 0) {
                      safiranAudio.play("place");
                    }
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-sky-400"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-extrabold transition ${
                    muted
                      ? "bg-emerald-500 text-white hover:bg-emerald-500"
                      : "bg-amber-500/90 text-white hover:bg-amber-500"
                  }`}
                >
                  {muted ? "🔊 وصل کردن همه صداها" : "🔇 قطع کامل صدا"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-[#06131E] transition hover:bg-amber-500"
                >
                  تأیید
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}