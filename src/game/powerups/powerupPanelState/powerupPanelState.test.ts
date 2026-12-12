import { describe, expect, it } from "vitest";
import { POWERUP_GENERATION_DURATION_MS } from "../powerupInventory/PowerupInventory";
import { getPowerupPanelState } from "./powerupPanelState";

describe("getPowerupPanelState", () => {
  it("maps empty inventory to an empty panel", () => {
    expect(getPowerupPanelState({ status: "empty" })).toEqual({
      mode: "empty",
    });
  });

  it("maps generating inventory to progress", () => {
    expect(
      getPowerupPanelState({
        status: "generating",
        remainingMs: POWERUP_GENERATION_DURATION_MS,
        previousPowerup: null,
      }),
    ).toEqual({ mode: "generating", progress: 0 });

    expect(
      getPowerupPanelState({
        status: "generating",
        remainingMs: POWERUP_GENERATION_DURATION_MS / 2,
        previousPowerup: null,
      }),
    ).toEqual({ mode: "generating", progress: 0.5 });

    expect(
      getPowerupPanelState({
        status: "generating",
        remainingMs: 0,
        previousPowerup: null,
      }),
    ).toEqual({ mode: "generating", progress: 1 });
  });

  it("maps a ready powerup to its label", () => {
    expect(
      getPowerupPanelState({
        status: "ready",
        powerup: {
          id: "shrink",
          label: "Shrink",
        },
      }),
    ).toEqual({
      mode: "ready",
      label: "Shrink",
      hasPowerup: true,
      active: false,
      available: true,
      action: "activate",
    });
  });

  it("maps a ready missing powerup to the fallback label", () => {
    expect(
      getPowerupPanelState({
        status: "ready",
        powerup: null,
      }),
    ).toEqual({
      mode: "ready",
      label: "No powerups found",
      hasPowerup: false,
      active: false,
      available: true,
      action: "activate",
    });
  });

  it("includes active state only in the ready panel state", () => {
    expect(getPowerupPanelState({ status: "empty" }, { active: true })).toEqual({
      mode: "empty",
    });
    expect(
      getPowerupPanelState(
        {
          status: "generating",
          remainingMs: POWERUP_GENERATION_DURATION_MS,
          previousPowerup: null,
        },
        { active: true },
      ),
    ).toEqual({ mode: "generating", progress: 0 });
    expect(
      getPowerupPanelState(
        {
          status: "ready",
          powerup: {
            id: "bigShot",
            label: "Big Shot",
          },
        },
        { active: true },
      ),
    ).toEqual({
      mode: "ready",
      label: "Big Shot",
      hasPowerup: true,
      active: true,
      available: true,
      action: "disable",
    });
  });

  it("describes double jump availability", () => {
    const inventory = {
      status: "ready" as const,
      powerup: { id: "doubleJump", label: "Double Jump" },
    };

    expect(getPowerupPanelState(inventory)).toMatchObject({
      action: "airborne",
    });
    expect(
      getPowerupPanelState(inventory, { doubleJumpAvailable: false }),
    ).toMatchObject({ action: "refresh" });
  });
});
