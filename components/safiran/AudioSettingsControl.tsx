"use client";

import React, { useCallback, useEffect, useState } from "react";
import { safiranMusic, type MusicMood } from "@/lib/safiran/safiranMusic";
import {
  safiranAudio,
  getSafiranSfxVolume,
  setSafiranSfxVolume,
  isSafiranSfxChannelMuted,
  setSafiranSfxChannelMuted,
} from "@/lib/safiran-audio";

type Props = {
  muted: boolean;
  onToggleMute: () => void;
};

const toFaDigits = (n: number) =>
  String(Math.round(n)).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

export default function AudioSettingsControl({ muted, onToggleMute }: Props) {
  const [open, setOpen] = useState(false);
  const [hubVol, setHubVol] = useState(55);
  const [battleVol, setBattleVol] = useState(45);
  const [sfxVol, setSfxVol] = useState(55);
  const [hubMuted, setHubMuted] = useState(false);
  const [battleMuted, setBattleMuted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [previewing, setPreviewing] = useState<MusicMood | null>(null);

  const syncFromEngines = useCallback(() => {
    setHubVol(Math.round(safiranMusic.getHubVolume() * 100));
    setBattleVol(Math.round(safiranMusic.getBattleVolume() * 100));
    setSfxVol(Math.round(getSafiranSfxVolume() * 100));
    setHubMuted(safiranMusic.isHubMuted());
    setBattleMuted(safiranMusic.isBattleMuted());
    setSfxMuted(isSafiranSfxChannelMuted());
  }, []);

  useEffect(() => {
    syncFromEngines();
  }, [open, muted, syncFromEngines]);

  useEffect(() => {
    return () => {
      safiranMusic.previewMood(null);
    };
  }, []);

  const closePanel = () => {
    setPreviewing(null);
    safiranMusic.previewMood(null);
    setOpen(false);
  };

  const ensureGlobalUnmuted = () => {
    if (muted) onToggleMute();
  };

  const handleHubChange = (val: number) => {
    setHubVol(val);
    safiranMusic.setHubVolume(val / 100);
    if (val > 0) {
      if (hubMuted) {
        setHubMuted(false);
        safiranMusic.setHubMuted(false);
      }
      ensureGlobalUnmuted();
    }
  };

  const handleBattleChange = (val: number) => {
    setBattleVol(val);
    safiranMusic.setBattleVolume(val / 100);
    if (val > 0) {
      if (battleMuted) {
        setBattleMuted(false);
        safiranMusic.setBattleMuted(false);
      }
      ensureGlobalUnmuted();
    }
  };

  const handleSfxChange = (val: number) => {
    setSfxVol(val);
    setSafiranSfxVolume(val / 100);
    if (val > 0) {
      if (sfxMuted) {
        setSfxMuted(false);
        setSafiranSfxChannelMuted(false);
      }
      ensureGlobalUnmuted();
    }
  };

  const toggleHubChannel = () => {
    const next = !hubMuted;
    setHubMuted(next);
    safiranMusic.setHubMuted(next);
    if (next && previewing === "hub") {
      setPreviewing(null);
      safiranMusic.previewMood(null);
    }
  };

  const toggleBattleChannel = () => {
    const next = !battleMuted;
    setBattleMuted(next);
    safiranMusic.setBattleMuted(next);
    if (next && previewing === "battle") {
      setPreviewing(null);
      safiranMusic.previewMood(null);
    }
  };

  const toggleSfxChannel = () => {
    const next = !sfxMuted;
    setSfxMuted(next);
    setSafiranSfxChannelMuted(next);
  };

  const togglePreview = (mood: MusicMood) => {
    if (previewing === mood) {
      setPreviewing(null);
      safiranMusic.previewMood(null);
      return;
    }
    if (mood === "hub") {
      if (hubMuted) {
        setHubMuted(false);
        safiranMusic.setHubMuted(false);
      }
      if (hubVol <= 0) {
        setHubVol(50);
        safiranMusic.setHubVolume(0.5);
      }
    } else {
      if (battleMuted) {
        setBattleMuted(false);
        safiranMusic.setBattleMuted(false);
      }
      if (battleVol <= 0) {
        setBattleVol(45);
        safiranMusic.setBattleVolume(0.45);
      }
    }
    if (muted) {
      safiranMusic.setMuted(false);
      onToggleMute();
    }
    setPreviewing(mood);
    safiranMusic.previewMood(mood);
  };

  const testSfx = () => {
    if (sfxMuted) {
      setSfxMuted(false);
      setSafiranSfxChannelMuted(false);
    }
    if (sfxVol <= 0) {
      setSfxVol(55);
      setSafiranSfxVolume(0.55);
    }
    if (muted) onToggleMute();
    safiranAudio.unlock();
    safiranAudio.play("upgrade");
  };

  const hubSilent = muted || hubMuted || hubVol <= 0;
  const battleSilent = muted || battleMuted || battleVol <= 0;
  const sfxSilent = muted || sfxMuted || sfxVol <= 0;

  return (
    <div data-audio-control="true" className="relative z-40">
      <button
        type="button"
        onClick={() => (open ? closePanel() : setOpen(true))}
        title="تنظیمات صدای بازی"
        className="flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-slate-900/90 px-3 py-1.5 text-xs font-bold text-amber-200 shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-slate-800 active:scale-95"
      >
        <span className="text-base leading-none">{muted ? "🔇" : "🎚️"}</span>
        <span>{"صدا"}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={closePanel}
        >
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border-2 border-amber-300/50 bg-slate-950/95 p-4 text-right text-slate-100 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-sm font-black text-amber-300">
                {"🎚️ تفکیک صداهای بازی"}
              </span>
              <button
                type="button"
                onClick={closePanel}
                aria-label="بستن"
                className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10 text-xs font-black text-slate-200 transition hover:bg-white/20"
              >
                {"✕"}
              </button>
            </div>

            {/* ۱. موزیک منو / لابی */}
            <div className="rounded-2xl border border-emerald-400/25 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={toggleHubChannel}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs transition ${
                      hubMuted
                        ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                        : "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                    }`}
                    title={hubMuted ? "وصل موزیک منو" : "قطع موزیک منو"}
                  >
                    {hubMuted ? "🔇" : "🔊"}
                  </button>
                  <span className="text-xs font-extrabold text-emerald-300 truncate">
                    {"🎵 موزیک منو / لابی"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="rounded-md bg-slate-950 px-2 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                    {hubSilent ? "بی‌صدا" : `${toFaDigits(hubVol)}٪`}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePreview("hub")}
                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-black transition ${
                      previewing === "hub"
                        ? "border-amber-300 bg-amber-500/25 text-amber-200"
                        : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
                    }`}
                  >
                    {previewing === "hub" ? "⏹ توقف" : "▶ پخش"}
                  </button>
                </div>
              </div>
              <div dir="ltr">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={muted || hubMuted ? 0 : hubVol}
                  onChange={(e) => handleHubChange(Number(e.target.value))}
                  aria-label="شدت موزیک منو"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-emerald-400"
                />
              </div>
            </div>

            {/* ۲. موزیک داخل نبرد */}
            <div className="rounded-2xl border border-amber-400/25 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={toggleBattleChannel}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs transition ${
                      battleMuted
                        ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                        : "border-amber-400/40 bg-amber-500/20 text-amber-200"
                    }`}
                    title={battleMuted ? "وصل موزیک نبرد" : "قطع موزیک نبرد"}
                  >
                    {battleMuted ? "🔇" : "🔊"}
                  </button>
                  <span className="text-xs font-extrabold text-amber-300 truncate">
                    {"⚔️ موزیک داخل نبرد"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="rounded-md bg-slate-950 px-2 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                    {battleSilent ? "بی‌صدا" : `${toFaDigits(battleVol)}٪`}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePreview("battle")}
                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-black transition ${
                      previewing === "battle"
                        ? "border-amber-300 bg-amber-500/25 text-amber-200"
                        : "border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
                    }`}
                  >
                    {previewing === "battle" ? "⏹ توقف" : "▶ پخش"}
                  </button>
                </div>
              </div>
              <div dir="ltr">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={muted || battleMuted ? 0 : battleVol}
                  onChange={(e) => handleBattleChange(Number(e.target.value))}
                  aria-label="شدت موزیک نبرد"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-amber-400"
                />
              </div>
            </div>

            {/* ۳. افکت‌های صوتی بازی */}
            <div className="rounded-2xl border border-sky-400/25 bg-slate-900/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={toggleSfxChannel}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs transition ${
                      sfxMuted
                        ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                        : "border-sky-400/40 bg-sky-500/20 text-sky-200"
                    }`}
                    title={sfxMuted ? "وصل افکت‌ها" : "قطع افکت‌ها"}
                  >
                    {sfxMuted ? "🔇" : "🔊"}
                  </button>
                  <span className="text-xs font-extrabold text-sky-300 truncate">
                    {"💥 افکت‌های صوتی بازی"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="rounded-md bg-slate-950 px-2 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                    {sfxSilent ? "بی‌صدا" : `${toFaDigits(sfxVol)}٪`}
                  </span>
                  <button
                    type="button"
                    onClick={testSfx}
                    className="rounded-lg border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-black text-slate-200 transition hover:bg-white/15"
                  >
                    {"▶ تست"}
                  </button>
                </div>
              </div>
              <div dir="ltr">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={muted || sfxMuted ? 0 : sfxVol}
                  onChange={(e) => handleSfxChange(Number(e.target.value))}
                  onPointerUp={() => {
                    if (!muted && !sfxMuted && sfxVol > 0) {
                      safiranAudio.unlock();
                      safiranAudio.play("place");
                    }
                  }}
                  aria-label="شدت افکت‌های صوتی"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-sky-400"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onToggleMute}
                className={`flex-1 rounded-xl py-2.5 text-xs font-extrabold transition ${
                  muted
                    ? "bg-emerald-600 text-white hover:bg-emerald-500"
                    : "bg-rose-600/90 text-white hover:bg-rose-500"
                }`}
              >
                {muted ? "🔊 وصل کردن همه صداها" : "🔇 قطع کامل همه صداها"}
              </button>
              <button
                type="button"
                onClick={closePanel}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-extrabold text-slate-200 transition hover:bg-white/15"
              >
                {"بستن"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
