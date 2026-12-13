import { describe, expect, it } from "vitest";
import { getPalettePreviewSwatches } from "./palettePreview";
import {
  THEME_OPTIONS,
  type GamePalette,
} from "../themeCatalog/themeCatalog";

const SWATCH_ORDER: readonly (keyof GamePalette)[] = [
  "background",
  "player",
  "platformStatic",
  "platformHorizontal",
  "platformVertical",
  "platformDiagonal",
  "monsterHorizontal",
  "monsterCircular",
  "monsterTriangular",
  "danger",
  "powerupFill",
  "powerupOutline",
];

function createTestPalette(overrides: Partial<GamePalette> = {}): GamePalette {
  return {
    background: "bg-token",
    ascendedBackground: "ascended-token",
    player: "player-token",
    playerArmor: "armor-token",
    rocketHull: "rocket-hull-token",
    rocketThruster: "rocket-thruster-token",
    platformStatic: "platform-static-token",
    platformHorizontal: "platform-horizontal-token",
    platformVertical: "platform-vertical-token",
    platformDiagonal: "platform-diagonal-token",
    springRest: "spring-rest-token",
    springActive: "spring-active-token",
    springFlash: "spring-flash-token",
    projectile: "projectile-token",
    monsterHorizontal: "monster-horizontal-token",
    monsterCircular: "monster-circular-token",
    monsterTriangular: "monster-triangular-token",
    danger: "danger-token",
    powerupFill: "powerup-fill-token",
    powerupOutline: "powerup-outline-token",
    ...overrides,
  };
}

describe("getPalettePreviewSwatches", () => {
  it("returns twelve colors in role-preview order", () => {
    const palette = createTestPalette();

    expect(getPalettePreviewSwatches(palette)).toEqual(
      SWATCH_ORDER.map((token) => palette[token]),
    );
  });

  it("maps the classic catalog palette to its role tokens", () => {
    const classic = THEME_OPTIONS.find((option) => option.id === "classic")!;

    expect(getPalettePreviewSwatches(classic.palette)).toEqual(
      SWATCH_ORDER.map((token) => classic.palette[token]),
    );
  });

  it.each(THEME_OPTIONS.map((option) => [option.id, option.palette] as const))(
    "returns twelve swatches for the %s theme",
    (_id, palette) => {
      expect(getPalettePreviewSwatches(palette)).toHaveLength(12);
    },
  );

  it("preserves duplicate colors when present in the palette", () => {
    const palette = createTestPalette({
      background: "black",
      player: "black",
      platformStatic: "green",
      danger: "green",
      powerupFill: "yellow",
    });

    const swatches = getPalettePreviewSwatches(palette);

    expect(swatches[0]).toBe("black");
    expect(swatches[1]).toBe("black");
    expect(swatches[2]).toBe("green");
    expect(swatches[9]).toBe("green");
    expect(swatches[10]).toBe("yellow");
  });

  it("derives swatches from token keys, not object insertion order", () => {
    const palette = {
      powerupOutline: "powerup-outline-token",
      danger: "danger-token",
      player: "player-token",
      platformStatic: "platform-static-token",
      background: "bg-token",
      ascendedBackground: "ascended-token",
      playerArmor: "armor-token",
      rocketHull: "rocket-hull-token",
      rocketThruster: "rocket-thruster-token",
      platformHorizontal: "platform-horizontal-token",
      platformVertical: "platform-vertical-token",
      platformDiagonal: "platform-diagonal-token",
      springRest: "spring-rest-token",
      springActive: "spring-active-token",
      springFlash: "spring-flash-token",
      projectile: "projectile-token",
      monsterHorizontal: "monster-horizontal-token",
      monsterCircular: "monster-circular-token",
      monsterTriangular: "monster-triangular-token",
      powerupFill: "powerup-fill-token",
    } satisfies GamePalette;

    expect(getPalettePreviewSwatches(palette)).toEqual(
      SWATCH_ORDER.map((token) => palette[token]),
    );
  });

  it("returns the same swatch values on repeated calls", () => {
    const palette = THEME_OPTIONS[1].palette;
    const first = getPalettePreviewSwatches(palette);
    const second = getPalettePreviewSwatches(palette);

    expect(first).toEqual(second);
    expect(first).toHaveLength(12);
  });

  it("returns a new array on each call", () => {
    const palette = THEME_OPTIONS[0].palette;
    const first = getPalettePreviewSwatches(palette);
    const second = getPalettePreviewSwatches(palette);

    expect(first).not.toBe(second);
    expect(first).toEqual(second);
  });
});
