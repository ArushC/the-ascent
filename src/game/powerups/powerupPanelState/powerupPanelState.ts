import {
  getPowerupGenerationProgress,
  type PowerupInventory,
} from "../powerupInventory/PowerupInventory";

export type PowerupPanelState =
  | { mode: "empty" }
  | { mode: "generating"; progress: number }
  | {
      mode: "ready";
      label: string;
      hasPowerup: boolean;
      active: boolean;
      available: boolean;
      action: "activate" | "disable" | "airborne" | "refresh";
    };

export type PowerupPanelOptions = {
  active?: boolean;
  doubleJumpAvailable?: boolean;
};

export function getPowerupPanelState(
  inventory: PowerupInventory,
  options: PowerupPanelOptions = {},
): PowerupPanelState {
  switch (inventory.status) {
    case "empty":
      return { mode: "empty" };
    case "generating":
      return {
        mode: "generating",
        progress: getPowerupGenerationProgress(inventory.remainingMs),
      };
    case "ready":
      const isDoubleJump = inventory.powerup?.id === "doubleJump";
      const available = !isDoubleJump || options.doubleJumpAvailable !== false;
      const active = options.active === true;
      return {
        mode: "ready",
        label: inventory.powerup?.label ?? "No powerups found",
        hasPowerup: inventory.powerup !== null,
        active,
        available,
        action: isDoubleJump
          ? available
            ? "airborne"
            : "refresh"
          : active
            ? "disable"
            : "activate",
      };
  }
}
