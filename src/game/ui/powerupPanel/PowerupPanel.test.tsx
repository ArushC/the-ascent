import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PowerupPanel } from "./PowerupPanel";

const NOOP = () => undefined;

describe("PowerupPanel", () => {
  it("renders nothing when the slot is empty", () => {
    const markup = renderToStaticMarkup(
      <PowerupPanel
        panel={{ mode: "empty" }}
        isPaused={false}
        onActivate={NOOP}
        inputModality="desktop"
      />,
    );

    expect(markup).toBe("");
  });

  it("shows the generating state without an action button", () => {
    const markup = renderToStaticMarkup(
      <PowerupPanel
        panel={{ mode: "generating", progress: 0.4 }}
        isPaused={false}
        onActivate={NOOP}
        inputModality="desktop"
      />,
    );

    expect(markup).toContain("Generating new powerup...");
    expect(markup).toContain('role="progressbar"');
    expect(markup).not.toContain("<button");
  });

  it("renders desktop copy and activates from a mouse click", () => {
    const onActivate = vi.fn();
    const element = PowerupPanel({
      panel: readyPanel({ label: "Armor" }),
      isPaused: false,
      onActivate,
      inputModality: "desktop",
    });
    const button = findButton(element);
    const markup = renderToStaticMarkup(element);

    expect(markup).toContain("Armor · Click or press E");
    expect(markup).toContain('aria-label="Activate Armor powerup"');
    button?.props.onClick?.({ stopPropagation: vi.fn() });
    expect(onActivate).toHaveBeenCalledOnce();
  });

  it("renders touch-specific action copy", () => {
    const markup = renderToStaticMarkup(
      <PowerupPanel
        panel={readyPanel({ label: "Armor" })}
        isPaused={false}
        onActivate={NOOP}
        inputModality="touch"
      />,
    );

    expect(markup).toContain("Armor · Tap to activate");
    expect(markup).toContain('aria-label="Activate Armor powerup"');
  });

  it("shows active state copy and Big Shot treatment", () => {
    const markup = renderToStaticMarkup(
      <PowerupPanel
        panel={readyPanel({ label: "Big Shot", active: true, action: "disable" })}
        isPaused={false}
        onActivate={NOOP}
        inputModality="touch"
      />,
    );

    expect(markup).toContain("is-armed");
    expect(markup).toContain("game-powerup-shot-glyph");
    expect(markup).toContain("Big Shot active · Tap to disable");
  });

  it("is not interactive while paused", () => {
    const markup = renderToStaticMarkup(
      <PowerupPanel
        panel={readyPanel({ label: "Rocket" })}
        isPaused
        onActivate={NOOP}
        inputModality="desktop"
      />,
    );

    expect(markup).not.toContain("<button");
    expect(markup).toContain("is-paused");
  });

  it("is not interactive while Double Jump refreshes", () => {
    const markup = renderToStaticMarkup(
      <PowerupPanel
        panel={readyPanel({
          label: "Double Jump",
          available: false,
          action: "refresh",
        })}
        isPaused={false}
        onActivate={NOOP}
        inputModality="touch"
      />,
    );

    expect(markup).not.toContain("<button");
    expect(markup).toContain("Refreshes on landing");
  });
});

function readyPanel(
  overrides: Partial<ReadyPanel> = {},
): ReadyPanel {
  return {
    mode: "ready",
    label: "Shrink",
    hasPowerup: true,
    active: false,
    available: true,
    action: "activate",
    ...overrides,
  };
}

type ReadyPanel = Extract<
  Parameters<typeof PowerupPanel>[0]["panel"],
  { mode: "ready" }
>;

function findButton(
  node: ReactNode,
): ReactElement<{
  onClick?: (event: { stopPropagation: () => void }) => void;
}> | null {
  if (!isValidElement<{
    children?: ReactNode;
    onClick?: (event: { stopPropagation: () => void }) => void;
  }>(node)) {
    return null;
  }
  if (node.type === "button") return node;
  const children = Array.isArray(node.props.children)
    ? node.props.children
    : [node.props.children];
  for (const child of children) {
    const button = findButton(child);
    if (button) return button;
  }
  return null;
}
