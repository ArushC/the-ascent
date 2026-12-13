import { describe, expect, it, vi } from "vitest";
import { applyThemePageBackground, type ThemeStyleTarget } from "./pageTheme";

function createStyleTarget(initialValue = "") {
  let value = initialValue;
  const style: ThemeStyleTarget = {
    getPropertyValue: vi.fn(() => value),
    setProperty: vi.fn((_property: string, nextValue: string | null) => {
      value = nextValue ?? "";
    }),
    removeProperty: vi.fn(() => {
      const previous = value;
      value = "";
      return previous;
    }),
  };

  return { style, getValue: () => value };
}

describe("applyThemePageBackground", () => {
  it("applies the selected surround color immediately", () => {
    const target = createStyleTarget();

    applyThemePageBackground("neon", target.style);

    expect(target.getValue()).toBe("#14001f");
  });

  it("restores the prior document style during cleanup", () => {
    const target = createStyleTarget("#123456");
    const restore = applyThemePageBackground("ocean", target.style);

    expect(target.getValue()).toBe("#073b42");
    restore();

    expect(target.getValue()).toBe("#123456");
  });

  it("removes the inline property when none existed before", () => {
    const target = createStyleTarget();
    const restore = applyThemePageBackground("classic", target.style);

    restore();

    expect(target.style.removeProperty).toHaveBeenCalledWith("--game-page");
    expect(target.getValue()).toBe("");
  });
});
