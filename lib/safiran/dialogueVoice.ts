import { getSafiranSfxVolume, isSafiranSfxChannelMuted } from "@/lib/safiran-audio";
import type { DialogueMood, Speaker } from "@/lib/safiran/babaDanaGuide";

const DIALOGUE_VOICE_MUTE_KEY = "noora_safiran_dialogue_voice_muted_v1";

let sharedCtx: AudioContext | null = null;
let lastBlipAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      sharedCtx = new Ctx();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function getDialogueVoiceMuted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DIALOGUE_VOICE_MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDialogueVoiceMuted(muted: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DIALOGUE_VOICE_MUTE_KEY, muted ? "1" : "0");
  } catch {}
}

export function unlockDialogueAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
}

function isSpeakableChar(ch: string): boolean {
  if (!ch || ch.length === 0) return false;
  const code = ch.charCodeAt(0);
  if (code >= 0x0621 && code <= 0x06ff) return true; // حروف و اعداد فارسی/عربی
  if (code >= 0x30 && code <= 0x39) return true; // اعداد انگلیسی
  if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) return true;
  return false;
}

export function playDialogueBlip(speaker: Speaker, mood: DialogueMood, ch: string) {
  if (typeof window === "undefined") return;
  if (!isSpeakableChar(ch)) return;
  if (getDialogueVoiceMuted() || isSafiranSfxChannelMuted()) return;

  const sfxVol = getSafiranSfxVolume();
  if (sfxVol <= 0.01) return;

  const nowMs = performance.now();
  const minGap = speaker === "baba" ? 115 : 92;
  if (nowMs - lastBlipAt < minGap) return;
  lastBlipAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx || ctx.state !== "running") return;

  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // بابا دانا: تُن بم و گرم | مهدیار: تُن روشن، شیرین و بازیگوش
    let baseFreq = speaker === "baba" ? 188 : 420;
    let spread = speaker === "baba" ? 34 : 95;
    if (speaker === "mahdyar") {
      if (mood === "excited" || mood === "laugh") baseFreq = 465;
      else if (mood === "surprised") baseFreq = 495;
      else if (mood === "sad") { baseFreq = 355; spread = 42; }
      else if (mood === "mischievous") { baseFreq = 435; spread = 110; }
    } else {
      if (mood === "laugh" || mood === "warm") baseFreq = 205;
      else if (mood === "tip") baseFreq = 196;
      else if (mood === "surprised") baseFreq = 220;
    }

    const hash = ((ch.charCodeAt(0) * 37) % 100) / 100;
    const freq = baseFreq + hash * spread;
    const dur = speaker === "baba" ? 0.052 : 0.04;
    const peak = Math.min(0.085, Math.max(0.02, sfxVol * (speaker === "baba" ? 0.07 : 0.055)));

    osc.type = speaker === "baba" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(
      speaker === "baba" ? freq * 0.94 : freq * (mood === "surprised" ? 1.12 : 1.04),
      t + dur
    );

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(speaker === "baba" ? 680 : 1900, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + dur + 0.008);
  } catch {}
}
