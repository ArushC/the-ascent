import {
  getThemeOption,
  type GameThemeId,
} from "../themeCatalog/themeCatalog";

const PAGE_BACKGROUND_PROPERTY = "--game-page";

export type ThemeStyleTarget = Pick<
  CSSStyleDeclaration,
  "getPropertyValue" | "setProperty" | "removeProperty"
>;

/** Applies the selected surround color and returns an exact restoration hook. */
export function applyThemePageBackground(
  id: GameThemeId,
  style: ThemeStyleTarget = document.documentElement.style,
): () => void {
  const previousValue = style.getPropertyValue(PAGE_BACKGROUND_PROPERTY);
  style.setProperty(PAGE_BACKGROUND_PROPERTY, getThemeOption(id).pageBackground);

  return () => {
    if (previousValue) {
      style.setProperty(PAGE_BACKGROUND_PROPERTY, previousValue);
    } else {
      style.removeProperty(PAGE_BACKGROUND_PROPERTY);
    }
  };
}
