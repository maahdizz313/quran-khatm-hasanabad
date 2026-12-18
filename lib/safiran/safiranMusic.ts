"use client";

export type MusicMood = "hub" | "battle";

// موزیک منو/لابی و موزیک داخل نبرد کاملاً تفکیک شده‌اند (برای جابه‌جایی، نام دو فایل را عوض کنید)
const TRACK_BY_MOOD: Record<MusicMood, string> = {
  hub: "/audio/safiran-theme-2.mp3",
  battle: "/audio/safiran-theme-3.mp3",
};

const BASE_GAIN_BY_MOOD: Record<MusicMood, number> = {
  hub: 0.42,
  battle: 0.36,
};

function isSafiranRouteActive(): boolean {
  if (typeof window === "undefined") return false;
  const cleanPath = (window.location.pathname || "").replace(/\/+$/, "");
  return cleanPath === "/safiran" || cleanPath.startsWith("/safiran/");
}

class SafiranMusicEngine {
  private audio: HTMLAudioElement | null = null;
  private activeSrc = "";
  private mood: MusicMood = "hub";
  private preview: MusicMood | null = null;

  private globalMuted = false;
  private hubMuted = false;
  private battleMuted = false;
  private hubVolume = 0.55;
  private battleVolume = 0.45;
  private prefsLoaded = false;

  private stopped = true;
  private playInFlight = false;
  private playSeq = 0;
  private fadeTimer: number | null = null;

  private ensurePrefsLoaded() {
    if (this.prefsLoaded || typeof window === "undefined") return;
    this.prefsLoaded = true;
    try {
      const legacy = window.localStorage.getItem("safiran_music_vol");
      const legacyVal =
        legacy !== null && !Number.isNaN(Number(legacy))
          ? Math.max(0, Math.min(1, Number(legacy)))
          : null;

      const savedHub = window.localStorage.getItem("safiran_hub_music_vol");
      if (savedHub !== null && !Number.isNaN(Number(savedHub))) {
        this.hubVolume = Math.max(0, Math.min(1, Number(savedHub)));
      } else if (legacyVal !== null) {
        this.hubVolume = legacyVal;
      }

      const savedBattle = window.localStorage.getItem("safiran_battle_music_vol");
      if (savedBattle !== null && !Number.isNaN(Number(savedBattle))) {
        this.battleVolume = Math.max(0, Math.min(1, Number(savedBattle)));
      } else if (legacyVal !== null) {
        this.battleVolume = Math.max(0, Math.min(1, legacyVal * 0.9));
      }

      if (window.localStorage.getItem("safiran_hub_music_muted") === "1") {
        this.hubMuted = true;
      }
      if (window.localStorage.getItem("safiran_battle_music_muted") === "1") {
        this.battleMuted = true;
      }
    } catch {}
  }

  private getEffectiveMood(): MusicMood {
    return this.preview !== null ? this.preview : this.mood;
  }

  public getMood(): MusicMood {
    return this.mood;
  }

  public isMoodMuted(mood: MusicMood): boolean {
    this.ensurePrefsLoaded();
    return mood === "hub" ? this.hubMuted : this.battleMuted;
  }

  public getMoodVolume(mood: MusicMood): number {
    this.ensurePrefsLoaded();
    return mood === "hub" ? this.hubVolume : this.battleVolume;
  }

  private getTargetVolume(mood: MusicMood): number {
    return BASE_GAIN_BY_MOOD[mood] * this.getMoodVolume(mood);
  }

  private clearFade() {
    if (this.fadeTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeInTo(targetVol: number, seq: number) {
    this.clearFade();
    const el = this.audio;
    if (!el || typeof window === "undefined") return;
    if (targetVol <= 0.005) {
      el.volume = 0;
      return;
    }
    const steps = 8;
    let step = 0;
    el.volume = 0;
    this.fadeTimer = window.setInterval(() => {
      if (seq !== this.playSeq || this.stopped || !this.audio) {
        this.clearFade();
        return;
      }
      step += 1;
      const frac = Math.min(1, step / steps);
      this.audio.volume = targetVol * frac;
      if (step >= steps) {
        this.clearFade();
      }
    }, 40);
  }

  public isPlaying(): boolean {
    this.ensurePrefsLoaded();
    if (this.stopped || !isSafiranRouteActive() || this.globalMuted) return false;
    const eff = this.getEffectiveMood();
    if (this.isMoodMuted(eff) || this.getMoodVolume(eff) <= 0) return false;
    return this.audio !== null && (!this.audio.paused || this.playInFlight);
  }

  private pauseAudioOnly() {
    this.clearFade();
    this.playSeq += 1;
    this.playInFlight = false;
    if (this.audio) {
      try {
        this.audio.pause();
      } catch {}
    }
  }

  private syncPlayback() {
    this.ensurePrefsLoaded();
    if (typeof window === "undefined") return;
    if (!isSafiranRouteActive() || document.visibilityState === "hidden") {
      this.stop();
      return;
    }

    const eff = this.getEffectiveMood();
    const shouldPlay =
      !this.stopped &&
      !this.globalMuted &&
      !this.isMoodMuted(eff) &&
      this.getMoodVolume(eff) > 0;

    if (!shouldPlay) {
      this.pauseAudioOnly();
      return;
    }

    const desiredSrc = TRACK_BY_MOOD[eff];
    const targetVol = this.getTargetVolume(eff);

    if (!this.audio) {
      const el = new Audio();
      el.preload = "auto";
      el.loop = true;
      el.playbackRate = 1.0;
      this.audio = el;
      this.activeSrc = "";
    }

    const el = this.audio;
    el.loop = true;
    el.playbackRate = 1.0;
    el.muted = false;

    const needsTrackSwitch = this.activeSrc !== desiredSrc;
    if (needsTrackSwitch) {
      this.clearFade();
      const seq = ++this.playSeq;
      this.playInFlight = true;
      el.onerror = null;
      el.onended = null;
      try {
        el.pause();
      } catch {}

      this.activeSrc = desiredSrc;
      el.src = desiredSrc;
      el.volume = 0;

      el.onerror = () => {
        if (seq !== this.playSeq || this.stopped || !isSafiranRouteActive()) return;
        this.clearFade();
        this.playInFlight = false;
      };

      void el
        .play()
        .then(() => {
          if (seq !== this.playSeq || this.stopped || !isSafiranRouteActive()) {
            try {
              el.pause();
            } catch {}
            return;
          }
          this.playInFlight = false;
          this.fadeInTo(this.getTargetVolume(this.getEffectiveMood()), seq);
        })
        .catch(() => {
          if (seq === this.playSeq) {
            this.playInFlight = false;
          }
        });
      return;
    }

    if (el.paused) {
      if (this.playInFlight) return;
      const seq = ++this.playSeq;
      this.playInFlight = true;
      el.volume = 0;
      void el
        .play()
        .then(() => {
          if (seq !== this.playSeq || this.stopped || !isSafiranRouteActive()) {
            try {
              el.pause();
            } catch {}
            return;
          }
          this.playInFlight = false;
          this.fadeInTo(this.getTargetVolume(this.getEffectiveMood()), seq);
        })
        .catch(() => {
          if (seq === this.playSeq) {
            this.playInFlight = false;
          }
        });
    } else if (this.fadeTimer === null) {
      el.volume = targetVol;
    }
  }

  public unlockAndStart() {
    this.ensurePrefsLoaded();
    if (typeof window === "undefined") return;
    if (!isSafiranRouteActive() || document.visibilityState === "hidden") {
      this.stop();
      return;
    }
    this.stopped = false;
    this.syncPlayback();
  }

  public getHubVolume(): number {
    return this.getMoodVolume("hub");
  }

  public getBattleVolume(): number {
    return this.getMoodVolume("battle");
  }

  public setHubVolume(vol: number) {
    this.ensurePrefsLoaded();
    this.hubVolume = Math.max(0, Math.min(1, vol));
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("safiran_hub_music_vol", String(this.hubVolume));
        window.localStorage.setItem("safiran_music_vol", String(this.hubVolume));
      }
    } catch {}
    if (this.stopped || !isSafiranRouteActive()) return;
    if (this.getEffectiveMood() === "hub") {
      if (this.hubVolume <= 0) {
        this.pauseAudioOnly();
      } else {
        this.syncPlayback();
      }
    }
  }

  public setBattleVolume(vol: number) {
    this.ensurePrefsLoaded();
    this.battleVolume = Math.max(0, Math.min(1, vol));
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("safiran_battle_music_vol", String(this.battleVolume));
      }
    } catch {}
    if (this.stopped || !isSafiranRouteActive()) return;
    if (this.getEffectiveMood() === "battle") {
      if (this.battleVolume <= 0) {
        this.pauseAudioOnly();
      } else {
        this.syncPlayback();
      }
    }
  }

  public isHubMuted(): boolean {
    return this.isMoodMuted("hub");
  }

  public isBattleMuted(): boolean {
    return this.isMoodMuted("battle");
  }

  public setHubMuted(mute: boolean) {
    this.ensurePrefsLoaded();
    this.hubMuted = mute;
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("safiran_hub_music_muted", mute ? "1" : "0");
      }
    } catch {}
    if (this.stopped || !isSafiranRouteActive()) return;
    if (this.getEffectiveMood() === "hub") {
      this.syncPlayback();
    }
  }

  public setBattleMuted(mute: boolean) {
    this.ensurePrefsLoaded();
    this.battleMuted = mute;
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("safiran_battle_music_muted", mute ? "1" : "0");
      }
    } catch {}
    if (this.stopped || !isSafiranRouteActive()) return;
    if (this.getEffectiveMood() === "battle") {
      this.syncPlayback();
    }
  }

  public getVolume(): number {
    return this.getMoodVolume(this.mood);
  }

  public setVolume(vol: number) {
    if (this.mood === "battle") {
      this.setBattleVolume(vol);
    } else {
      this.setHubVolume(vol);
    }
  }

  public setMuted(mute: boolean) {
    this.ensurePrefsLoaded();
    this.globalMuted = mute;
    if (!isSafiranRouteActive()) {
      this.stop();
      return;
    }
    if (mute) {
      this.pauseAudioOnly();
    } else if (!this.stopped) {
      this.syncPlayback();
    }
  }

  public setMood(mood: MusicMood) {
    this.mood = mood;
    if (this.preview !== null) return;
    if (this.stopped || !isSafiranRouteActive()) return;
    this.syncPlayback();
  }

  public previewMood(mood: MusicMood | null) {
    this.preview = mood;
    if (!isSafiranRouteActive()) {
      this.stop();
      return;
    }
    if (mood !== null) {
      this.stopped = false;
    }
    if (this.stopped) return;
    this.syncPlayback();
  }

  public stop() {
    this.stopped = true;
    this.preview = null;
    this.clearFade();
    this.playSeq += 1;
    this.playInFlight = false;
    if (this.audio) {
      const el = this.audio;
      this.audio = null;
      this.activeSrc = "";
      try {
        el.onerror = null;
        el.onended = null;
        el.pause();
        el.removeAttribute("src");
        el.load();
      } catch {}
    }
  }
}

const gMusic = globalThis as unknown as { __safiranMusic?: SafiranMusicEngine };
if (gMusic.__safiranMusic) {
  gMusic.__safiranMusic.stop();
}

export const safiranMusic = new SafiranMusicEngine();
gMusic.__safiranMusic = safiranMusic;
