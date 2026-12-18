let sfxUserVolume = 0.55;
let sfxGlobalMuted = false;
let sfxChannelMuted = false;
let sfxPrefsLoaded = false;
let sfxMasterGain: GainNode | null = null;
let sfxCompressor: DynamicsCompressorNode | null = null;
let sfxMasterCtx: AudioContext | null = null;

function ensureSfxPrefsLoaded() {
  if (sfxPrefsLoaded || typeof window === "undefined") return;
  sfxPrefsLoaded = true;
  try {
    const savedVol = window.localStorage.getItem("safiran_sfx_vol");
    if (savedVol !== null && !Number.isNaN(Number(savedVol))) {
      sfxUserVolume = Math.max(0, Math.min(1, Number(savedVol)));
    }
    const savedMuted = window.localStorage.getItem("safiran_sfx_muted");
    if (savedMuted === "1") sfxChannelMuted = true;
  } catch {}
}

function getEffectiveSfxGain(): number {
  return sfxGlobalMuted || sfxChannelMuted ? 0 : sfxUserVolume;
}

function syncSfxMasterGain() {
  if (sfxMasterGain && sfxMasterCtx) {
    sfxMasterGain.gain.setTargetAtTime(
      getEffectiveSfxGain(),
      sfxMasterCtx.currentTime,
      0.025
    );
  }
}

function getSfxDestination(ctx: AudioContext): AudioNode {
  if (!sfxMasterGain || !sfxCompressor || sfxMasterCtx !== ctx) {
    sfxMasterCtx = ctx;
    sfxMasterGain = ctx.createGain();
    sfxCompressor = ctx.createDynamicsCompressor();
    sfxCompressor.threshold.value = -14;
    sfxCompressor.knee.value = 12;
    sfxCompressor.ratio.value = 4;
    sfxCompressor.attack.value = 0.005;
    sfxCompressor.release.value = 0.14;
    sfxMasterGain.gain.value = getEffectiveSfxGain();
    sfxMasterGain.connect(sfxCompressor);
    sfxCompressor.connect(ctx.destination);
  }
  return sfxMasterGain;
}

export function getSafiranSfxVolume(): number {
  ensureSfxPrefsLoaded();
  return sfxUserVolume;
}

export function setSafiranSfxVolume(vol: number) {
  ensureSfxPrefsLoaded();
  sfxUserVolume = Math.max(0, Math.min(1, vol));
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("safiran_sfx_vol", String(sfxUserVolume));
    }
  } catch {}
  syncSfxMasterGain();
}

export function isSafiranSfxChannelMuted(): boolean {
  ensureSfxPrefsLoaded();
  return sfxChannelMuted;
}

export function setSafiranSfxChannelMuted(mute: boolean) {
  ensureSfxPrefsLoaded();
  sfxChannelMuted = mute;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("safiran_sfx_muted", mute ? "1" : "0");
    }
  } catch {}
  syncSfxMasterGain();
}

export function setSafiranSfxMuted(mute: boolean) {
  ensureSfxPrefsLoaded();
  sfxGlobalMuted = mute;
  syncSfxMasterGain();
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
  private lastGroupAt: Record<string, number> = {};
  private activeVoices = 0;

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

  public unlock() {
    ensureSfxPrefsLoaded();
    this.getContext();
  }

  private trackVoice(node: AudioScheduledSourceNode, fallbackMs: number) {
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
    this.activeVoices += 1;
    node.onended = release;
    if (typeof window !== "undefined") {
      window.setTimeout(release, fallbackMs);
    }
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

  private playFilteredTone(
    ctx: AudioContext,
    dest: AudioNode,
    wave: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    peakGain: number,
    filterCutoff?: number,
    delay = 0
  ) {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, t0);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + Math.min(0.008, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    if (filterCutoff) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterCutoff, t0);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    this.trackVoice(osc, Math.ceil((delay + duration) * 1000) + 120);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  public play(type: SafiranSoundType) {
    ensureSfxPrefsLoaded();
    if (sfxGlobalMuted || sfxChannelMuted || sfxUserVolume <= 0) return;

    const isPriority =
      type === "place" ||
      type === "upgrade" ||
      type === "noorWave" ||
      type === "win" ||
      type === "lose";

    const ctx = this.getContext();
    if (!ctx) return;

    // Prevent stale battle SFX bursts piling up while AudioContext is still suspended
    if (ctx.state !== "running" && !isPriority) {
      return;
    }

    const now = ctx.currentTime;
    const group = type.startsWith("shoot_")
      ? "shoot"
      : type.startsWith("hit_")
      ? "hit"
      : type === "zap" || type === "boom" || type === "limb_detach"
      ? "impact"
      : "priority";

    const minTypeGap =
      group === "shoot" ? 0.22 : group === "hit" ? 0.24 : group === "impact" ? 0.2 : 0.08;
    const minGroupGap =
      group === "shoot" ? 0.16 : group === "hit" ? 0.18 : group === "impact" ? 0.14 : 0;

    if (this.lastPlayedAt[type] && now - this.lastPlayedAt[type] < minTypeGap) return;
    if (minGroupGap > 0 && this.lastGroupAt[group] && now - this.lastGroupAt[group] < minGroupGap) {
      return;
    }
    if (!isPriority && this.activeVoices >= 5) return;

    this.lastPlayedAt[type] = now;
    if (minGroupGap > 0) this.lastGroupAt[group] = now;

    const jitter = 0.95 + Math.random() * 0.1;
    const dest = getSfxDestination(ctx);

    if (type === "shoot_torch") {
      this.playFilteredTone(ctx, dest, "triangle", 520 * jitter, 200 * jitter, 0.085, 0.045, 1600);
      return;
    }

    if (type === "shoot_super") {
      this.playFilteredTone(ctx, dest, "triangle", 680 * jitter, 240 * jitter, 0.11, 0.048, 2200);
      this.playFilteredTone(ctx, dest, "sine", 960 * jitter, 380 * jitter, 0.11, 0.032);
      return;
    }

    if (type === "shoot_lightning") {
      this.playFilteredTone(ctx, dest, "sawtooth", 820 * jitter, 310 * jitter, 0.075, 0.036, 1750);
      return;
    }

    if (type === "shoot_ilm") {
      this.playFilteredTone(ctx, dest, "sine", 620 * jitter, 880 * jitter, 0.055, 0.042);
      this.playFilteredTone(ctx, dest, "sine", 880 * jitter, 460 * jitter, 0.08, 0.034, undefined, 0.05);
      return;
    }

    if (type === "hit_torch") {
      this.playFilteredTone(ctx, dest, "sine", 220 * jitter, 78, 0.07, 0.048);
      return;
    }

    if (type === "hit_super") {
      this.playFilteredTone(ctx, dest, "triangle", 280 * jitter, 60, 0.12, 0.058, 1200);
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.075);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1100;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.055, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(dest);
      this.trackVoice(noise, 180);
      noise.start(now);
      return;
    }

    if (type === "hit_lightning") {
      this.playFilteredTone(ctx, dest, "sawtooth", 960 * jitter, 340, 0.08, 0.032, 1850);
      return;
    }

    if (type === "hit_ilm") {
      this.playFilteredTone(ctx, dest, "sine", 780 * jitter, 520, 0.085, 0.04);
      return;
    }

    if (type === "limb_detach") {
      this.playFilteredTone(ctx, dest, "triangle", 290, 95, 0.11, 0.06, 950);
      return;
    }

    if (type === "zap") {
      this.playFilteredTone(ctx, dest, "triangle", 720 * jitter, 240, 0.09, 0.05, 1600);
      return;
    }

    if (type === "boom") {
      this.playFilteredTone(ctx, dest, "sine", 150, 40, 0.22, 0.11);
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.16);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.1, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(dest);
      this.trackVoice(noise, 260);
      noise.start(now);
      return;
    }

    if (type === "place") {
      this.playFilteredTone(ctx, dest, "sine", 380, 560, 0.095, 0.08);
      return;
    }

    if (type === "upgrade") {
      const freqs = [440, 554.37, 659.25];
      freqs.forEach((f, idx) => {
        this.playFilteredTone(ctx, dest, "triangle", f, f, 0.16, 0.075, 2800, idx * 0.055);
      });
      return;
    }

    if (type === "noorWave") {
      this.playFilteredTone(ctx, dest, "sine", 320, 760, 0.2, 0.075);
      this.playFilteredTone(ctx, dest, "sine", 760, 480, 0.2, 0.055, undefined, 0.18);
      return;
    }

    if (type === "win") {
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        this.playFilteredTone(ctx, dest, "triangle", f, f, 0.24, 0.085, 3400, idx * 0.09);
      });
      return;
    }

    if (type === "lose") {
      const freqs = [349.23, 311.13, 261.63];
      freqs.forEach((f, idx) => {
        this.playFilteredTone(ctx, dest, "triangle", f, f * 0.96, 0.22, 0.078, 1600, idx * 0.13);
      });
    }
  }
}

export const safiranAudio = new SafiranSoundEngine();
