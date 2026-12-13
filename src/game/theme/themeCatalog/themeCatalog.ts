export type GameThemeId = "classic" | "neon" | "ocean";

/** Gameplay colors are role-based so harmless objects never inherit danger paint. */
export type GamePalette = {
  background: string;
  ascendedBackground: string;
  player: string;
  playerArmor: string;
  rocketHull: string;
  rocketThruster: string;
  platformStatic: string;
  platformHorizontal: string;
  platformVertical: string;
  platformDiagonal: string;
  springRest: string;
  springActive: string;
  springFlash: string;
  projectile: string;
  monsterHorizontal: string;
  monsterCircular: string;
  monsterTriangular: string;
  danger: string;
  powerupFill: string;
  powerupOutline: string;
};

export type GameUiPalette = {
  text: string;
  surface: string;
  borderMuted: string;
  backdrop: string;
  noticeBackground: string;
  ascensionBannerBackground: string;
  shadow: string;
};

export type GameThemeOption = {
  id: GameThemeId;
  label: string;
  pageBackground: string;
  palette: GamePalette;
  ui: GameUiPalette;
};

export const DEFAULT_THEME_ID: GameThemeId = "classic";

export const THEME_OPTIONS: readonly GameThemeOption[] = [
  {
    // Stable ids preserve existing localStorage preferences.
    id: "classic",
    label: "Paper Arcade",
    pageBackground: "#eadfca",
    palette: {
      background: "#fff6df",
      ascendedBackground: "#342640",
      player: "#2563c7",
      playerArmor: "#7c3aed",
      rocketHull: "#0f5fa8",
      rocketThruster: "#ff9f1c",
      platformStatic: "#2a9d5b",
      platformHorizontal: "#277da1",
      platformVertical: "#8e44ad",
      platformDiagonal: "#df8500",
      springRest: "#f2c200",
      springActive: "#e83e8c",
      springFlash: "#ffe066",
      projectile: "#5633d7",
      monsterHorizontal: "#00a6c7",
      monsterCircular: "#d63384",
      monsterTriangular: "#495a9b",
      danger: "#d61f2c",
      powerupFill: "#ffd60a",
      powerupOutline: "#6f4700",
    },
    ui: {
      text: "#2c2330",
      surface: "#fffaf0",
      borderMuted: "#9d876e",
      backdrop: "rgba(48, 35, 25, 0.45)",
      noticeBackground: "rgba(255, 250, 240, 0.94)",
      ascensionBannerBackground: "rgba(224, 207, 239, 0.96)",
      shadow: "rgba(44, 35, 48, 0.48)",
    },
  },
  {
    id: "neon",
    label: "Cyber Void",
    pageBackground: "#14001f",
    palette: {
      background: "#08000f",
      ascendedBackground: "#020006",
      player: "#ff3bd4",
      playerArmor: "#ffffff",
      rocketHull: "#00f5ff",
      rocketThruster: "#ffe600",
      platformStatic: "#39ff14",
      platformHorizontal: "#00d9ff",
      platformVertical: "#b84dff",
      platformDiagonal: "#ffe600",
      springRest: "#ff7cf6",
      springActive: "#ffffff",
      springFlash: "#c8ff3d",
      projectile: "#00ffff",
      monsterHorizontal: "#42f5e9",
      monsterCircular: "#ff4fd8",
      monsterTriangular: "#c8ff3d",
      danger: "#ff5a1f",
      powerupFill: "#fff200",
      powerupOutline: "#00f5ff",
    },
    ui: {
      text: "#faf5ff",
      surface: "#190526",
      borderMuted: "#765188",
      backdrop: "rgba(2, 0, 6, 0.76)",
      noticeBackground: "rgba(25, 5, 38, 0.94)",
      ascensionBannerBackground: "rgba(43, 10, 74, 0.94)",
      shadow: "#000000",
    },
  },
  {
    id: "ocean",
    label: "Coral Reef",
    pageBackground: "#073b42",
    palette: {
      background: "#0b6670",
      ascendedBackground: "#082f35",
      player: "#ffd166",
      playerArmor: "#f7fff7",
      rocketHull: "#b8f2e6",
      rocketThruster: "#f6bd60",
      platformStatic: "#7bd389",
      platformHorizontal: "#4cc9f0",
      platformVertical: "#c1a7ff",
      platformDiagonal: "#ffb347",
      springRest: "#ffe66d",
      springActive: "#f7fff7",
      springFlash: "#fff3b0",
      projectile: "#fdfcdc",
      monsterHorizontal: "#40e0d0",
      monsterCircular: "#f78fb3",
      monsterTriangular: "#b8e986",
      danger: "#ff6b5e",
      powerupFill: "#ffe66d",
      powerupOutline: "#6a3d9a",
    },
    ui: {
      text: "#f7fffd",
      surface: "#083f46",
      borderMuted: "#79aeb2",
      backdrop: "rgba(3, 31, 35, 0.68)",
      noticeBackground: "rgba(8, 63, 70, 0.94)",
      ascensionBannerBackground: "rgba(9, 78, 88, 0.96)",
      shadow: "#03282c",
    },
  },
];

export function getThemeOption(id: GameThemeId): GameThemeOption {
  return THEME_OPTIONS.find((option) => option.id === id) ?? THEME_OPTIONS[0];
}

export function getThemePalette(id: GameThemeId): GamePalette {
  return getThemeOption(id).palette;
}
