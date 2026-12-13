import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getStoredMusicEnabled,
  MUSIC_ENABLED_KEY,
  storeMusicEnabled,
} from "./musicPreference";

beforeEach(() => {
  const storage = new Map<string, string>();

  vi.stubGlobal("localStorage", {
    clear: () => storage.clear(),
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("musicPreference", () => {
  it("plays music when nothing is stored", () => {
    expect(getStoredMusicEnabled()).toBe(true);
  });

  it("remembers a stored music toggle", () => {
    localStorage.setItem(MUSIC_ENABLED_KEY, "0");

    expect(getStoredMusicEnabled()).toBe(false);
  });

  it("round-trips the music toggle through storage", () => {
    storeMusicEnabled(false);

    expect(localStorage.getItem(MUSIC_ENABLED_KEY)).toBe("0");
    expect(getStoredMusicEnabled()).toBe(false);

    storeMusicEnabled(true);

    expect(getStoredMusicEnabled()).toBe(true);
  });

  it("plays music for an unknown stored value", () => {
    localStorage.setItem(MUSIC_ENABLED_KEY, "maybe");

    expect(getStoredMusicEnabled()).toBe(true);
  });

  it("plays music when localStorage throws on read", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });

    expect(getStoredMusicEnabled()).toBe(true);
  });
});
