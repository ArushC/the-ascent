export type GameThemeId = "classic" | "neon" | "ocean";

export type GamePalette = {
  background: string;
  player: string;
  platform: string;
  hazard: string;
  accent: string;
};

export type GameThemeOption = {
  id: GameThemeId;
  label: string;
  pageBackground: string;
  palette: GamePalette;
};

export const DEFAULT_THEME_ID: GameThemeId = "classic";

export const THEME_OPTIONS: readonly GameThemeOption[] = [
  {
    id: "classic",
    label: "Classic",
    pageBackground: "#111111",
    palette: {
      background: "black",
      player: "red",
      platform: "green",
      hazard: "cyan",
      accent: "yellow",
    },
  },
  {
    id: "neon",
    label: "Neon",
    pageBackground: "#22002f",
    palette: {
      background: "#16001e",
      player: "#ff2bd6",
      platform: "#39ff14",
      hazard: "#7b2cff",
      accent: "#00e5ff",
    },
  },
  {
    id: "ocean",
    label: "Ocean",
    pageBackground: "#082f49",
    palette: {
      background: "#06283d",
      player: "#ff8c42",
      platform: "#2ec4b6",
      hazard: "#2d6cdf",
      accent: "#f4f1de",
    },
  },
];

export function getThemeOption(id: GameThemeId): GameThemeOption {
  return THEME_OPTIONS.find((option) => option.id === id) ?? THEME_OPTIONS[0];
}

export function getThemePalette(id: GameThemeId): GamePalette {
  return getThemeOption(id).palette;
}
