import type { GamePalette } from "../themeCatalog/themeCatalog";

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

export function getPalettePreviewSwatches(
  palette: GamePalette,
): readonly string[] {
  return SWATCH_ORDER.map((token) => palette[token]);
}
