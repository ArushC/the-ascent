export const MUSIC_ENABLED_KEY = "the-ascent:music-enabled";

export function getStoredMusicEnabled(): boolean {
  try {
    const stored = localStorage.getItem(MUSIC_ENABLED_KEY);

    if (stored === "0") return false;
    if (stored === "1") return true;
  } catch {
    // localStorage may be unavailable in tests or private browsing.
  }

  return true;
}

export function storeMusicEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(MUSIC_ENABLED_KEY, enabled ? "1" : "0");
  } catch {
    // localStorage may be unavailable in tests or private browsing.
  }
}
