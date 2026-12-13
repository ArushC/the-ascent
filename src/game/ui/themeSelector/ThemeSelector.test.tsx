import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ThemeSelector } from "./ThemeSelector";
import { THEME_OPTIONS } from "../../theme/themeCatalog/themeCatalog";

describe("ThemeSelector", () => {
  it("renders a preview swatch row for every theme option", () => {
    const markup = renderToStaticMarkup(
      <ThemeSelector
        options={THEME_OPTIONS}
        selectedId="classic"
        onSelect={vi.fn()}
      />,
    );

    expect(markup).toContain("Paper Arcade");
    expect(markup).toContain("Cyber Void");
    expect(markup).toContain("Coral Reef");
    expect(markup).toContain("Clear Sky");
    expect(markup).toContain("Clover Field");
    expect(markup).toContain("Petal Court");
    expect(markup.match(/class="theme-selector-swatch"/g)?.length).toBe(
      THEME_OPTIONS.length * 12,
    );
  });

  it("marks the selected option as checked", () => {
    const markup = renderToStaticMarkup(
      <ThemeSelector
        options={THEME_OPTIONS}
        selectedId="neon"
        onSelect={vi.fn()}
      />,
    );

    expect(markup).toContain('value="neon"');
    expect(markup).toContain('checked=""');
    expect(markup).not.toContain('value="classic" checked=""');
    expect(markup).toContain("is-selected");
  });

  it("includes descriptive aria labels for each theme option", () => {
    const markup = renderToStaticMarkup(
      <ThemeSelector
        options={THEME_OPTIONS}
        selectedId="classic"
        onSelect={vi.fn()}
      />,
    );

    expect(markup).toContain(
      'aria-label="Paper Arcade theme: #fff6df background',
    );
    expect(markup).toContain('aria-hidden="true"');
  });
});
