let sfxUserVolume = 0.65;
let sfxGlobalMuted = false;
let sfxMasterGain: GainNode | null = null;
let sfxMasterCtx: AudioContext | null = null;

if (typeof window !== "undefined") {
  try {
    const savedSfx = window.localStorage.getItem("safiran_sfx_vol");
    if (savedSfx !== null && !Number.isNaN(Number(savedSfx))) {
      sfxUserVolume = Math.max(0, Math.min(1, Number(savedSfx)));
    }
  } catch {}
}

function getSfxDestination(ctx: AudioContext): AudioNode {
  if (!sfxMasterGain || sfxMasterCtx !== ctx) {
    sfxMasterCtx = ctx;
    sfxMasterGain = ctx.createGain();
    sfxMasterGain.gain.value = sfxGlobalMuted ? 0 : sfxUserVolume;
    sfxMasterGain.connect(getSfxDestination(ctx));
  }
  return sfxMasterGain;
}

export function getSafiranSfxVolume(): number {
  return sfxUserVolume;
}

export function setSafiranSfxVolume(vol: number) {
  sfxUserVolume = Math.max(0, Math.min(1, vol));
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("safiran_sfx_vol", String(sfxUserVolume));
    }
  } catch {}
  if (sfxMasterGain && sfxMasterCtx) {
    sfxMasterGain.gain.setTargetAtTime(
      sfxGlobalMuted ? 0 : sfxUserVolume,
      sfxMasterCtx.currentTime,
      0.03
    );
  }
}

export function setSafiranSfxMuted(mute: boolean) {
  sfxGlobalMuted = mute;
  if (sfxMasterGain && sfxMasterCtx) {
    sfxMasterGain.gain.setTargetAtTime(
      mute ? 0 : sfxUserVolume,
      sfxMasterCtx.currentTime,
      0.03
    );
  }
}
export type SafiranSoundType =
  | "place"
  | "upgrade"
  | "zap"
  | "boom"
  | "noorWave"
  | "win"
  | "lose"
  | "shoot_torch"
  | "shoot_super"
  | "shoot_lightning"
  | "shoot_ilm"
  | "hit_torch"
  | "hit_super"
  | "hit_lightning"
  | "hit_ilm"
  | "limb_detach";

class SafiranSoundEngine {
  private ctx: AudioContext | null = null;
  private lastPlayedAt: Record<string, number> = {};

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public play(type: SafiranSoundType) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const minGap =
      type.startsWith("shoot_") || type.startsWith("hit_") ? 0.055 : 0.03;
    if (this.lastPlayedAt[type] && now - this.lastPlayedAt[type] < minGap) {
      return;
    }
    this.lastPlayedAt[type] = now;

    const jitter = 0.94 + Math.random() * 0.12;

    if (type === "shoot_torch") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(175 * jitter, now + 0.11);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    if (type === "shoot_super") {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc2.type = "sine";
      osc.frequency.setValueAtTime(760 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(210 * jitter, now + 0.15);
      osc2.frequency.setValueAtTime(1140 * jitter, now);
      osc2.frequency.exponentialRampToValueAtTime(380 * jitter, now + 0.15);
      gain.gain.setValueAtTime(0.054, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.15);
      osc2.stop(now + 0.15);
      return;
    }

    if (type === "shoot_lightning") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(980 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(290 * jitter, now + 0.09);
      gain.gain.setValueAtTime(0.038, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.09);
      return;
    }

    if (type === "shoot_ilm") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(960 * jitter, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(420 * jitter, now + 0.14);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }

    if (type === "hit_torch") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
      gain.gain.setValueAtTime(0.063, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.08);
      return;
    }

    if (type === "hit_super") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(320 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
      gain.gain.setValueAtTime(0.081, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.16);

      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.1);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1400;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.12, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(getSfxDestination(ctx));
      noise.start(now);
      return;
    }

    if (type === "hit_lightning") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1250 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.11);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    if (type === "hit_ilm") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.11);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    if (type === "limb_detach") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
      gain.gain.setValueAtTime(0.058, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }

    if (type === "zap") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(860 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.1);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    if (type === "boom") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.24);
      gain.gain.setValueAtTime(0.099, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.24);

      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.18);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 650;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.16, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(getSfxDestination(ctx));
      noise.start(now);
      return;
    }

    if (type === "place") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
      gain.gain.setValueAtTime(0.063, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    if (type === "upgrade") {
      const freqs = [440, 554, 659];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + idx * 0.05);
        gain.gain.setValueAtTime(0.12, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.14);
        osc.connect(gain);
        gain.connect(getSfxDestination(ctx));
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.14);
      });
      return;
    }

    if (type === "noorWave") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.35);
      gain.gain.setValueAtTime(0.081, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    if (type === "win") {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now + idx * 0.09);
        gain.gain.setValueAtTime(0.16, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.25);
        osc.connect(gain);
        gain.connect(getSfxDestination(ctx));
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.25);
      });
      return;
    }

    if (type === "lose") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.32);
      gain.gain.setValueAtTime(0.068, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(getSfxDestination(ctx));
      osc.start(now);
      osc.stop(now + 0.34);
    }
  }
}

export const safiranAudio = new SafiranSoundEngine();