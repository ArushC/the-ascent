import { describe, expect, it } from "vitest";
import {
  DEFAULT_THEME_ID,
  getThemePalette,
  THEME_OPTIONS,
  type GamePalette,
  type GameThemeId,
} from "./themeCatalog";

const PALETTE_TOKENS: readonly (keyof GamePalette)[] = [
  "background",
  "ascendedBackground",
  "player",
  "playerArmor",
  "rocketHull",
  "rocketThruster",
  "platformStatic",
  "platformHorizontal",
  "platformVertical",
  "platformDiagonal",
  "springRest",
  "springActive",
  "springFlash",
  "projectile",
  "monsterHorizontal",
  "monsterCircular",
  "monsterTriangular",
  "danger",
  "powerupFill",
  "powerupOutline",
];

describe("themeCatalog", () => {
  it("preserves stable preference ids while exposing the new theme names", () => {
    expect(THEME_OPTIONS.map(({ id }) => id)).toEqual([
      "classic",
      "neon",
      "ocean",
      "clear",
      "clover",
      "petal",
    ]);
    expect(THEME_OPTIONS.map(({ label }) => label)).toEqual([
      "Paper Arcade",
      "Cyber Void",
      "Coral Reef",
      "Clear Sky",
      "Clover Field",
      "Petal Court",
    ]);
    expect(new Set(THEME_OPTIONS.map(({ id }) => id)).size).toBe(6);
  });

  it("uses classic as the compatible default and looks up each palette", () => {
    expect(DEFAULT_THEME_ID).toBe("classic");
    for (const option of THEME_OPTIONS) {
      expect(getThemePalette(option.id)).toBe(option.palette);
    }
  });

  it("populates every gameplay and interface token", () => {
    for (const option of THEME_OPTIONS) {
      expect(option.pageBackground).not.toBe("");
      for (const token of PALETTE_TOKENS) {
        expect(option.palette[token], `${option.id}.${token}`).not.toBe("");
      }
      for (const [token, color] of Object.entries(option.ui)) {
        expect(color, `${option.id}.ui.${token}`).not.toBe("");
      }
    }
  });

  it("makes the three canvas identities strongly different in brightness", () => {
    const paper = relativeLuminance(getThemePalette("classic").background);
    const cyber = relativeLuminance(getThemePalette("neon").background);
    const reef = relativeLuminance(getThemePalette("ocean").background);

    expect(paper).toBeGreaterThan(0.85);
    expect(cyber).toBeLessThan(0.01);
    expect(reef).toBeGreaterThan(0.09);
    expect(reef).toBeLessThan(0.18);
    expect(relativeLuminance(getThemePalette("clear").background)).toBeGreaterThan(0.35);
    expect(relativeLuminance(getThemePalette("clover").background)).toBeGreaterThan(0.35);
    expect(relativeLuminance(getThemePalette("petal").background)).toBeGreaterThan(0.35);
    expect(new Set(THEME_OPTIONS.map(({ pageBackground }) => pageBackground)).size).toBe(6);
    expect(new Set(THEME_OPTIONS.map(({ palette }) => palette.background)).size).toBe(6);
  });

  it("gives every monster shape its own body color in every theme", () => {
    for (const { palette } of THEME_OPTIONS) {
      expect(
        new Set([
          palette.monsterHorizontal,
          palette.monsterCircular,
          palette.monsterTriangular,
        ]).size,
      ).toBe(3);
    }
  });

  it("reserves the red-orange danger token for lethal treatment", () => {
    expect(THEME_OPTIONS.map(({ palette }) => palette.danger)).toEqual([
      "#d61f2c",
      "#ff5a1f",
      "#ff6b5e",
      "#b91c1c",
      "#b91c1c",
      "#9f1239",
    ]);

    const nonLethalTokens: readonly (keyof GamePalette)[] = PALETTE_TOKENS.filter(
      (token) => token !== "danger" && token !== "ascendedBackground" && token !== "background",
    );
    for (const { palette } of THEME_OPTIONS) {
      for (const token of nonLethalTokens) {
        expect(palette[token], token).not.toBe(palette.danger);
      }
    }
  });

  it("keeps power-ups celebratory and independent of player and danger colors", () => {
    for (const { palette } of THEME_OPTIONS) {
      expect(palette.powerupFill).not.toBe(palette.danger);
      expect(palette.powerupOutline).not.toBe(palette.danger);
      expect(palette.powerupOutline).not.toBe(palette.player);
      expect(palette.powerupOutline).not.toBe(palette.powerupFill);
    }
  });

  it("preserves distinct platform movement cues", () => {
    for (const { palette } of THEME_OPTIONS) {
      expect(
        new Set([
          palette.platformStatic,
          palette.platformHorizontal,
          palette.platformVertical,
          palette.platformDiagonal,
        ]).size,
      ).toBe(4);
    }
  });

  it("keeps interface text readable against gameplay and menu surfaces", () => {
    for (const option of THEME_OPTIONS) {
      expect(contrastRatio(option.ui.text, option.palette.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(option.ui.text, option.ui.surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("restricts theme ids to the supported union", () => {
    const supportedIds: GameThemeId[] = [
      "classic",
      "neon",
      "ocean",
      "clear",
      "clover",
      "petal",
    ];
    expect(THEME_OPTIONS.map(({ id }) => id)).toEqual(supportedIds);
  });
});

function contrastRatio(first: string, second: string): number {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

function relativeLuminance(hex: string): number {
  const channels = hex.match(/[\da-f]{2}/gi);
  if (!channels || channels.length !== 3) throw new Error(`Expected hex color: ${hex}`);
  const [red, green, blue] = channels.map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
