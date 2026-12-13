import type { GameThemeOption } from "../themeCatalog/themeCatalog";

/** Picks the power-up ink that reads on the panel, keeping the brighter star fill when it already does. */
export function getPowerupArmedColor(option: GameThemeOption): string {
  const surface = option.ui.surface;
  const fill = option.palette.powerupFill;
  const outline = option.palette.powerupOutline;

  return contrastRatio(outline, surface) > contrastRatio(fill, surface)
    ? outline
    : fill;
}

function contrastRatio(first: string, second: string): number {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

function relativeLuminance(hex: string): number {
  const channels = hex.match(/[\da-f]{2}/gi);
  if (!channels || channels.length !== 3) {
    throw new Error(`Expected hex color: ${hex}`);
  }

  const [red, green, blue] = channels.map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
