import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { GameHud } from "./GameHud";
import { PowerupPanel } from "../powerupPanel/PowerupPanel";

describe("GameHud powerup activation", () => {
  it("wires a desktop chip click to the shared game action", () => {
    const onActivatePowerup = vi.fn();
    const tree = GameHud({
      phase: "playing",
      runMode: "classic",
      dailyTitle: null,
      score: 10,
      powerupPanel: {
        mode: "ready",
        label: "Big Shot",
        hasPowerup: true,
        active: false,
        available: true,
        action: "activate",
      },
      onOpenMenu: vi.fn(),
      onActivatePowerup,
      powerupInputModality: "desktop",
    });
    const panel = findPowerupPanel(tree);
    const button = panel
      ? findButtonByClass(PowerupPanel(panel.props), "game-powerup-panel")
      : null;

    expect(button).not.toBeNull();
    button?.props.onClick?.({ stopPropagation: vi.fn() });
    expect(onActivatePowerup).toHaveBeenCalledOnce();
  });
});

function findPowerupPanel(
  node: ReactNode,
): ReactElement<Parameters<typeof PowerupPanel>[0]> | null {
  if (!isValidElement<Parameters<typeof PowerupPanel>[0]>(node)) return null;
  if (node.type === PowerupPanel) return node;
  const nodeWithChildren = node as ReactElement<{ children?: ReactNode }>;
  const children = Array.isArray(nodeWithChildren.props.children)
    ? nodeWithChildren.props.children
    : [nodeWithChildren.props.children];
  for (const child of children) {
    const result = findPowerupPanel(child);
    if (result) return result;
  }
  return null;
}

function findButtonByClass(
  node: ReactNode,
  className: string,
): ReactElement<{
  className?: string;
  children?: ReactNode;
  onClick?: (event: { stopPropagation: () => void }) => void;
}> | null {
  if (!isValidElement<{
    className?: string;
    children?: ReactNode;
    onClick?: (event: { stopPropagation: () => void }) => void;
  }>(node)) {
    return null;
  }
  if (
    node.type === "button" &&
    node.props.className?.split(" ").includes(className)
  ) {
    return node;
  }
  const children = Array.isArray(node.props.children)
    ? node.props.children
    : [node.props.children];
  for (const child of children) {
    const result = findButtonByClass(child, className);
    if (result) return result;
  }
  return null;
}
