"use client";

type MusicMood = "hub" | "battle";

const VERIFIED_TRACKS: string[] = ["/audio/safiran-theme-2.mp3", "/audio/safiran-theme-3.mp3"];

function isSafiranRouteActive(): boolean {
  if (typeof window === "undefined") return false;
  const cleanPath = (window.location.pathname || "").replace(/\/+$/, "");
  return cleanPath === "/safiran" || cleanPath.startsWith("/safiran/");
}

class SafiranMusicEngine {
  private audio: HTMLAudioElement | null = null;
  private trackIndex = 0;
  private muted = false;
  private userVolume = 0.5;
  private mood: MusicMood = "hub";
  private useSynthFallback = VERIFIED_TRACKS.length === 0;
  private stopped = true;

  private synthCtx: AudioContext | null = null;
  private synthMaster: GainNode | null = null;
  private synthTimer: number | null = null;
  private synthStep = 0;

  public isPlaying(): boolean {
    if (this.stopped || !isSafiranRouteActive()) return false;
    if (!this.useSynthFallback && this.audio) {
      return !this.audio.paused;
    }
    return this.synthCtx !== null && this.synthCtx.state === "running";
  }

  public unlockAndStart() {
    // __SAFIRAN_MUSIC_PATCHED__
    try {
      const c = (this as unknown as { ctx?: AudioContext | null }).ctx;
      if (c && c.state === "suspended") void c.resume();
    } catch {}
    if (typeof window === "undefined") return;
    if (!isSafiranRouteActive() || document.visibilityState === "hidden") {
      this.stop();
      return;
    }

    this.stopped = false;

    try {
      const saved = window.localStorage.getItem("safiran_music_vol");
      if (saved !== null) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed)) this.userVolume = Math.max(0, Math.min(1, parsed));
      }
    } catch {}

    if (this.useSynthFallback) {
      this.startSynthFallback();
      return;
    }

    if (!this.audio) {
      const el = new Audio(VERIFIED_TRACKS[this.trackIndex]);
      el.preload = "auto";
      el.loop = VERIFIED_TRACKS.length === 1;
      el.volume = this.muted ? 0 : this.getTargetVolume();
      el.playbackRate = this.mood === "battle" ? 1.04 : 1.0;

      el.addEventListener("ended", () => {
        if (this.stopped || !isSafiranRouteActive()) {
          this.stop();
          return;
        }
        if (VERIFIED_TRACKS.length <= 1 || !this.audio) return;
        this.trackIndex = (this.trackIndex + 1) % VERIFIED_TRACKS.length;
        this.audio.src = VERIFIED_TRACKS[this.trackIndex];
        this.audio.volume = this.muted ? 0 : this.getTargetVolume();
        this.audio.playbackRate = this.mood === "battle" ? 1.04 : 1.0;
        void this.audio.play().catch(() => {});
      });

      el.addEventListener("error", () => {
        if (this.stopped || !isSafiranRouteActive()) {
          this.stop();
          return;
        }
        if (this.trackIndex + 1 < VERIFIED_TRACKS.length && this.audio) {
          this.trackIndex += 1;
          this.audio.src = VERIFIED_TRACKS[this.trackIndex];
          void this.audio.play().catch(() => {});
        } else {
          this.useSynthFallback = true;
          this.startSynthFallback();
        }
      });

      this.audio = el;
    }

    this.audio.muted = this.muted;
    this.audio.volume = this.muted ? 0 : this.getTargetVolume();
    this.audio.playbackRate = this.mood === "battle" ? 1.04 : 1.0;

    if (this.audio.paused) {
      void this.audio
        .play()
        .then(() => {
          if (this.stopped || !isSafiranRouteActive()) {
            this.stop();
          }
        })
        .catch(() => {});
    }
  }

  private getTargetVolume(): number {
    const base = this.mood === "battle" ? 0.3 : 0.2;
    return base * this.userVolume;
  }

  public getVolume(): number {
    try {
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem("safiran_music_vol");
        if (saved !== null && !Number.isNaN(Number(saved))) {
          this.userVolume = Math.max(0, Math.min(1, Number(saved)));
        }
      }
    } catch {}
    return this.userVolume;
  }

  public setVolume(vol: number) {
    this.userVolume = Math.max(0, Math.min(1, vol));
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("safiran_music_vol", String(this.userVolume));
      }
    } catch {}
    if (this.stopped || !isSafiranRouteActive()) return;
    if (this.audio) {
      this.audio.volume = this.muted ? 0 : this.getTargetVolume();
    }
    if (this.synthCtx && this.synthMaster) {
      const now = this.synthCtx.currentTime;
      this.synthMaster.gain.cancelScheduledValues(now);
      this.synthMaster.gain.setTargetAtTime(
        this.muted ? 0 : 0.12 * this.userVolume,
        now,
        0.05
      );
    }
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.stopped || !isSafiranRouteActive()) return;
    if (this.audio) {
      this.audio.muted = mute;
      this.audio.volume = mute ? 0 : this.getTargetVolume();
      if (!mute && this.audio.paused) {
        void this.audio.play().catch(() => {});
      }
    }
    if (this.synthCtx && this.synthMaster) {
      const now = this.synthCtx.currentTime;
      this.synthMaster.gain.cancelScheduledValues(now);
      this.synthMaster.gain.setTargetAtTime(mute ? 0 : 0.06, now, 0.06);
      if (!mute && this.synthCtx.state === "suspended") {
        void this.synthCtx.resume();
      }
    }
  }

  public setMood(mood: MusicMood) {
    try {
      const c = (this as unknown as { ctx?: AudioContext | null }).ctx;
      if (c && c.state === "suspended") void c.resume();
    } catch {}
    this.mood = mood;
    if (this.stopped || !isSafiranRouteActive()) return;
    if (this.audio) {
      this.audio.playbackRate = mood === "battle" ? 1.04 : 1.0;
      if (!this.muted) {
        this.audio.volume = this.getTargetVolume();
      }
    }
  }

  private startSynthFallback() {
    if (this.stopped || !isSafiranRouteActive()) {
      this.stop();
      return;
    }
    if (!this.synthCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.06;
      master.connect(ctx.destination);

      this.synthCtx = ctx;
      this.synthMaster = master;
    }

    if (this.synthCtx.state === "suspended") {
      void this.synthCtx.resume().then(() => {
        if (this.stopped || !isSafiranRouteActive()) {
          this.stop();
        }
      });
    }

    if (this.synthTimer === null) {
      const chords = [
        [293.66, 349.23, 440.0, 523.25],
        [233.08, 293.66, 349.23, 466.16],
        [261.63, 329.63, 392.0, 523.25],
        [220.0, 293.66, 329.63, 440.0],
      ];
      const tick = () => {
        if (this.stopped || !isSafiranRouteActive()) {
          this.stop();
          return;
        }
        if (
          this.synthCtx &&
          this.synthMaster &&
          !this.muted &&
          this.synthCtx.state === "running"
        ) {
          const bar = Math.floor(this.synthStep / 8) % chords.length;
          const idx = this.synthStep % 4;
          const freq = chords[bar][idx];
          const now = this.synthCtx.currentTime;

          const osc = this.synthCtx.createOscillator();
          const gain = this.synthCtx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.16, now + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

          osc.connect(gain);
          gain.connect(this.synthMaster);
          osc.start(now);
          osc.stop(now + 0.34);
        }
        this.synthStep += 1;
        this.synthTimer = window.setTimeout(tick, this.mood === "battle" ? 230 : 270);
      };
      tick();
    }
  }

  public stop() {
    this.stopped = true;
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
        this.audio.removeAttribute("src");
        this.audio.load();
      } catch {}
      this.audio = null;
    }
    if (this.synthTimer !== null) {
      window.clearTimeout(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.synthCtx) {
      try {
        void this.synthCtx.close();
      } catch {}
      this.synthCtx = null;
      this.synthMaster = null;
    }
  }
}

const gMusic = globalThis as unknown as { __safiranMusic?: SafiranMusicEngine };
if (gMusic.__safiranMusic) {
  gMusic.__safiranMusic.stop();
}

export const safiranMusic = new SafiranMusicEngine();
gMusic.__safiranMusic = safiranMusic;
