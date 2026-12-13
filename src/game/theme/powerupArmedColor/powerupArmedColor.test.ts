import { describe, expect, it } from "vitest";
import { THEME_OPTIONS, type GameThemeId } from "../themeCatalog/themeCatalog";
import { getPowerupArmedColor } from "./powerupArmedColor";

const ARMED_PANEL_COLORS: Record<GameThemeId, string> = {
  classic: "#6f4700",
  neon: "#fff200",
  ocean: "#ffe66d",
  clear: "#5c3b00",
  clover: "#5c3b00",
  petal: "#5c3b00",
};

describe("getPowerupArmedColor", () => {
  it.each(THEME_OPTIONS.map((option) => [option.label, option] as const))(
    "inks the %s armed panel in the readable power-up color",
    (_label, option) => {
      const color = getPowerupArmedColor(option);

      expect(color).toBe(ARMED_PANEL_COLORS[option.id]);
      expect(contrastRatio(color, option.ui.surface)).toBeGreaterThanOrEqual(4.5);
    },
  );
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
