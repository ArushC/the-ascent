import { afterEach, describe, expect, it, vi } from "vitest";
import { createGameAudio } from "./gameAudio";

describe("gameAudio", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("does nothing when the browser has no audio engine", () => {
    const audio = createGameAudio();

    expect(() => {
      audio.unlock();
      audio.playMenuMusic();
      audio.playThemeMusic("classic");
      audio.playEffect("landing", "ocean");
      audio.setRocketHum(true, "ocean");
      audio.setMusicEnabled(false);
      audio.resumeMusic();
      audio.dispose();
    }).not.toThrow();
  });

  it("returns to the menu tune after the game-over sting", () => {
    vi.useFakeTimers();
    const started: string[] = [];
    const audio = createGameAudio();
    const context = createFakeAudioContext(started);
    vi.stubGlobal("AudioContext", function AudioContext() {
      return context;
    });

    audio.playGameOver("neon");
    expect(started.some((type) => type === "triangle")).toBe(true);

    vi.advanceTimersByTime(2000);
    expect(context.intervals).toBe(1);

    audio.dispose();
  });
});

function createFakeAudioContext(started: string[]) {
  const context = {
    currentTime: 0,
    destination: {},
    intervals: 0,
    state: "running",
    resume: () => Promise.resolve(),
    close: () => Promise.resolve(),
    createGain: () => ({
      gain: {
        value: 1,
        setValueAtTime: () => undefined,
        cancelScheduledValues: () => undefined,
        exponentialRampToValueAtTime: () => undefined,
      },
      connect: () => undefined,
    }),
    createBiquadFilter: () => ({
      type: "lowpass",
      frequency: {
        value: 0,
        setValueAtTime: () => undefined,
      },
      connect: () => undefined,
    }),
    createOscillator: () => {
      const oscillator = {
        type: "sine" as OscillatorType,
        frequency: {
          value: 0,
          setValueAtTime: () => undefined,
          exponentialRampToValueAtTime: () => undefined,
        },
        onended: null as (() => void) | null,
        connect: () => undefined,
        disconnect: () => undefined,
        start: () => {
          started.push(oscillator.type);
        },
        stop: () => undefined,
      };
      return oscillator;
    },
  };

  vi.spyOn(globalThis, "setInterval").mockImplementation(((
    handler: TimerHandler,
  ) => {
    if (typeof handler === "function") handler();
    context.intervals += 1;
    return 1;
  }) as typeof setInterval);

  return context;
}
