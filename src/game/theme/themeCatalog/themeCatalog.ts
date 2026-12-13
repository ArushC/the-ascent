export type GameThemeId =
  | "classic"
  | "neon"
  | "ocean"
  | "clear"
  | "clover"
  | "petal";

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
  {
    id: "clear",
    label: "Clear Sky",
    pageBackground: "#d7eef8",
    palette: {
      background: "#5eb3e4",
      ascendedBackground: "#0d3354",
      player: "#4c1d95",
      playerArmor: "#ffffff",
      rocketHull: "#163a5f",
      rocketThruster: "#ff7a1a",
      platformStatic: "#0d5c2c",
      platformHorizontal: "#1d4e89",
      platformVertical: "#86198f",
      platformDiagonal: "#8a4500",
      springRest: "#f2c200",
      springActive: "#e83e8c",
      springFlash: "#fff1a8",
      projectile: "#243b73",
      monsterHorizontal: "#0c5e58",
      monsterCircular: "#9d174d",
      monsterTriangular: "#1e1b4b",
      danger: "#b91c1c",
      powerupFill: "#ffe14a",
      powerupOutline: "#5c3b00",
    },
    ui: {
      text: "#102033",
      surface: "#f3f8fc",
      borderMuted: "#5d87a3",
      backdrop: "rgba(16, 40, 64, 0.45)",
      noticeBackground: "rgba(243, 248, 252, 0.94)",
      ascensionBannerBackground: "rgba(198, 224, 240, 0.96)",
      shadow: "rgba(16, 32, 51, 0.48)",
    },
  },
  {
    id: "clover",
    label: "Clover Field",
    pageBackground: "#e5f2b8",
    palette: {
      background: "#8fbf2e",
      ascendedBackground: "#1a3d12",
      player: "#1d4e89",
      playerArmor: "#ffffff",
      rocketHull: "#163a5f",
      rocketThruster: "#ff7a1a",
      platformStatic: "#0d5c2c",
      platformHorizontal: "#163a7a",
      platformVertical: "#6b21a8",
      platformDiagonal: "#8a4500",
      springRest: "#f2c200",
      springActive: "#e83e8c",
      springFlash: "#fff6c2",
      projectile: "#243b73",
      monsterHorizontal: "#0c5e58",
      monsterCircular: "#9d174d",
      monsterTriangular: "#1e1b4b",
      danger: "#b91c1c",
      powerupFill: "#fff4b0",
      powerupOutline: "#5c3b00",
    },
    ui: {
      text: "#14210c",
      surface: "#f4f8e4",
      borderMuted: "#6d8540",
      backdrop: "rgba(20, 40, 8, 0.45)",
      noticeBackground: "rgba(244, 248, 228, 0.94)",
      ascensionBannerBackground: "rgba(210, 228, 170, 0.96)",
      shadow: "rgba(20, 33, 12, 0.48)",
    },
  },
  {
    id: "petal",
    label: "Petal Court",
    pageBackground: "#f8d5e4",
    palette: {
      background: "#f0a0c0",
      ascendedBackground: "#6e2448",
      player: "#1d4e89",
      playerArmor: "#ffffff",
      rocketHull: "#163a5f",
      rocketThruster: "#ffb703",
      platformStatic: "#0d5c2c",
      platformHorizontal: "#163a7a",
      platformVertical: "#6b21a8",
      platformDiagonal: "#8a4500",
      springRest: "#f2c200",
      springActive: "#c2410c",
      springFlash: "#fff6c2",
      projectile: "#243b73",
      monsterHorizontal: "#0c5e58",
      monsterCircular: "#4c1d95",
      monsterTriangular: "#1e1b4b",
      danger: "#9f1239",
      powerupFill: "#ffe14a",
      powerupOutline: "#5c3b00",
    },
    ui: {
      text: "#2a1020",
      surface: "#fff5f8",
      borderMuted: "#c48aa0",
      backdrop: "rgba(60, 16, 36, 0.45)",
      noticeBackground: "rgba(255, 245, 248, 0.94)",
      ascensionBannerBackground: "rgba(248, 210, 224, 0.96)",
      shadow: "rgba(42, 16, 32, 0.48)",
    },
  },
];

export function getThemeOption(id: GameThemeId): GameThemeOption {
  return THEME_OPTIONS.find((option) => option.id === id) ?? THEME_OPTIONS[0];
}

export function getThemePalette(id: GameThemeId): GamePalette {
  return getThemeOption(id).palette;
}
