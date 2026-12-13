import type { GameThemeId } from "../../theme/themeCatalog/themeCatalog";
import {
  createEffectRecipes,
  createLoopCursor,
  getEffectDuration,
  getRocketHumFrequency,
  getThemeScore,
  getThemeTimbre,
  MENU_SCORE,
  scheduleScoreWindow,
  type LoopCursor,
  type MusicScore,
  type SoundEffectId,
  type TimedTone,
} from "../themeScore/themeScore";

export type GameAudio = {
  unlock(): void;
  setMusicEnabled(enabled: boolean): void;
  playMenuMusic(): void;
  playThemeMusic(themeId: GameThemeId): void;
  playGameOver(themeId: GameThemeId): void;
  resumeMusic(): void;
  playEffect(effect: SoundEffectId, themeId: GameThemeId): void;
  setRocketHum(active: boolean, themeId: GameThemeId): void;
  dispose(): void;
};

type DesiredMusic =
  | { kind: "menu" }
  | { kind: "theme"; themeId: GameThemeId }
  | { kind: "gameOver"; themeId: GameThemeId };

type PlayingMusic = { kind: "menu" } | { kind: "theme"; themeId: GameThemeId };

const LOOKAHEAD_SECONDS = 0.2;
const SCHEDULER_INTERVAL_MS = 50;

export function createGameAudio(): GameAudio {
  return new WebGameAudio();
}

export const silentGameAudio: GameAudio = {
  unlock() {},
  setMusicEnabled() {},
  playMenuMusic() {},
  playThemeMusic() {},
  playGameOver() {},
  resumeMusic() {},
  playEffect() {},
  setRocketHum() {},
  dispose() {},
};

class WebGameAudio implements GameAudio {
  private context: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicEnabled = true;
  private playbackGeneration = 0;
  private desired: DesiredMusic | null = null;
  private playing: PlayingMusic | null = null;
  private score: MusicScore | null = null;
  private cursor: LoopCursor | null = null;
  private scheduler: ReturnType<typeof setInterval> | null = null;
  private gameOverTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly musicOscillators = new Set<OscillatorNode>();
  private rocketOscillator: OscillatorNode | null = null;
  private rocketGain: GainNode | null = null;
  private rocketThemeId: GameThemeId | null = null;

  unlock(): void {
    const context = this.ensureContext();
    if (!context) return;

    void context.resume().then(() => {
      this.resumeMusic();
    });
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.applyMusicGain();
    if (!enabled) this.stopMusicVoices();
  }

  playMenuMusic(): void {
    this.cancelGameOverFollow();
    this.desired = { kind: "menu" };
    if (!this.musicEnabled) {
      this.stopMusicVoices();
      return;
    }
    if (this.playing?.kind === "menu") return;

    this.startLoop(MENU_SCORE, { kind: "menu" });
  }

  playThemeMusic(themeId: GameThemeId): void {
    this.cancelGameOverFollow();
    this.desired = { kind: "theme", themeId };
    if (!this.musicEnabled) {
      this.stopMusicVoices();
      return;
    }
    if (this.playing?.kind === "theme" && this.playing.themeId === themeId) return;

    this.startLoop(getThemeScore(themeId), { kind: "theme", themeId });
  }

  playGameOver(themeId: GameThemeId): void {
    this.cancelGameOverFollow();
    this.desired = { kind: "gameOver", themeId };
    this.stopMusicVoices();
    this.playEffect("gameOver", themeId);
    if (!this.musicEnabled) return;

    const waitMs =
      (getEffectDuration("gameOver", getThemeTimbre(themeId)) + 0.12) * 1000;
    this.gameOverTimer = setTimeout(() => {
      this.gameOverTimer = null;
      if (!this.musicEnabled) return;
      if (this.desired?.kind !== "gameOver") return;

      this.desired = { kind: "menu" };
      this.startLoop(MENU_SCORE, { kind: "menu" });
    }, waitMs);
  }

  resumeMusic(): void {
    if (!this.musicEnabled || this.playing || this.gameOverTimer !== null) return;
    if (!this.desired) return;

    if (this.desired.kind === "theme") {
      this.startLoop(getThemeScore(this.desired.themeId), this.desired);
      return;
    }

    this.desired = { kind: "menu" };
    this.startLoop(MENU_SCORE, { kind: "menu" });
  }

  playEffect(effect: SoundEffectId, themeId: GameThemeId): void {
    const context = this.ensureContext();
    const output = this.sfxGain;
    if (!context || !output) return;

    void context.resume();
    const now = context.currentTime;
    for (const recipe of createEffectRecipes(effect, getThemeTimbre(themeId))) {
      this.startTone({ ...recipe, startTime: now + recipe.delay }, output, false);
    }
  }

  setRocketHum(active: boolean, themeId: GameThemeId): void {
    if (!active) {
      this.stopRocketHum();
      return;
    }
    if (this.rocketOscillator && this.rocketThemeId === themeId) return;

    this.stopRocketHum();
    const context = this.ensureContext();
    const output = this.sfxGain;
    if (!context || !output) return;

    void context.resume();
    const timbre = getThemeTimbre(themeId);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    oscillator.type = "sawtooth";
    oscillator.frequency.value = getRocketHumFrequency(timbre);
    filter.type = "lowpass";
    filter.frequency.value = 240;
    gain.gain.value = 0.035;
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    oscillator.start();
    this.rocketOscillator = oscillator;
    this.rocketGain = gain;
    this.rocketThemeId = themeId;
  }

  dispose(): void {
    this.cancelGameOverFollow();
    this.stopMusicVoices();
    this.stopRocketHum();
    void this.context?.close();
    this.context = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.desired = null;
    this.playing = null;
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;

    const AudioContextCtor = readAudioContextConstructor();
    if (!AudioContextCtor) return null;

    try {
      this.context = new AudioContextCtor();
    } catch {
      this.context = null;
      return null;
    }

    this.musicGain = this.context.createGain();
    this.sfxGain = this.context.createGain();
    this.sfxGain.gain.value = 1;
    this.applyMusicGain();
    this.musicGain.connect(this.context.destination);
    this.sfxGain.connect(this.context.destination);
    return this.context;
  }

  private startLoop(score: MusicScore, playing: PlayingMusic): void {
    const context = this.ensureContext();
    if (!context || !this.musicEnabled || !this.musicGain) return;

    void context.resume();
    this.stopMusicVoices();
    this.applyMusicGain();
    const generation = this.playbackGeneration;
    this.score = score;
    this.playing = playing;
    this.cursor = createLoopCursor(context.currentTime + 0.05);
    this.scheduler = setInterval(() => {
      if (generation !== this.playbackGeneration) return;
      this.pumpMusic();
    }, SCHEDULER_INTERVAL_MS);
    this.pumpMusic();
  }

  private pumpMusic(): void {
    const context = this.context;
    const output = this.musicGain;
    if (!context || !output || !this.score || !this.cursor || !this.musicEnabled) return;

    const scheduled = scheduleScoreWindow(
      this.score,
      this.cursor,
      context.currentTime + LOOKAHEAD_SECONDS,
    );
    this.cursor = scheduled.cursor;
    for (const tone of scheduled.tones) {
      this.startTone(tone, output, true);
    }
  }

  private startTone(
    tone: TimedTone,
    output: AudioNode,
    trackAsMusic: boolean,
  ): void {
    const context = this.context;
    if (!context) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    const start = tone.startTime;
    const end = start + tone.duration;
    const peak = Math.max(tone.gain, 0.0001);
    const attack = Math.min(0.02, tone.duration * 0.3);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(tone.filterHz, start);
    oscillator.type = tone.waveform;
    oscillator.frequency.setValueAtTime(Math.max(tone.frequency, 1), start);
    if (tone.slideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(tone.slideTo, 1),
        end,
      );
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    oscillator.start(start);
    oscillator.stop(end + 0.03);

    if (!trackAsMusic) return;

    this.musicOscillators.add(oscillator);
    oscillator.onended = () => {
      this.musicOscillators.delete(oscillator);
    };
  }

  private applyMusicGain(): void {
    if (!this.musicGain) return;

    const now = this.context?.currentTime ?? 0;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicEnabled ? 0.9 : 0, now);
  }

  private stopMusicVoices(): void {
    this.playbackGeneration += 1;
    if (this.scheduler !== null) {
      clearInterval(this.scheduler);
      this.scheduler = null;
    }

    const now = this.context?.currentTime ?? 0;
    for (const oscillator of this.musicOscillators) {
      try {
        oscillator.disconnect();
      } catch {
        // Already disconnected.
      }
      try {
        // Stop after any note that was scheduled ahead, so stop() does not throw.
        oscillator.stop(now + LOOKAHEAD_SECONDS);
      } catch {
        // Oscillators throw if they have already stopped.
      }
    }
    this.musicOscillators.clear();
    this.score = null;
    this.cursor = null;
    this.playing = null;
  }

  private stopRocketHum(): void {
    const oscillator = this.rocketOscillator;
    const gain = this.rocketGain;
    const now = this.context?.currentTime;
    this.rocketOscillator = null;
    this.rocketGain = null;
    this.rocketThemeId = null;
    if (!oscillator) return;

    try {
      if (gain && now !== undefined) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
        oscillator.stop(now + 0.05);
        return;
      }
      oscillator.stop();
    } catch {
      // Oscillators throw if they have already stopped.
    }
  }

  private cancelGameOverFollow(): void {
    if (this.gameOverTimer === null) return;

    clearTimeout(this.gameOverTimer);
    this.gameOverTimer = null;
  }
}

function readAudioContextConstructor(): typeof AudioContext | null {
  if (typeof globalThis.AudioContext === "function") return globalThis.AudioContext;

  const webkit = (globalThis as { webkitAudioContext?: typeof AudioContext })
    .webkitAudioContext;
  return typeof webkit === "function" ? webkit : null;
}
