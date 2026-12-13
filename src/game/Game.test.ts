import { describe, expect, it, vi } from "vitest";
import type { Player } from "./entities/player/Player";
import { silentGameAudio, type GameAudio } from "./audio/gameAudio/gameAudio";
import type { SoundEffectId } from "./audio/themeScore/themeScore";
import { Game } from "./Game";
import {
  KeyboardInput,
  type KeyboardEventType,
  type KeyboardListener,
} from "./input/keyboardInput/KeyboardInput";
import type { PowerupInventory } from "./powerups/powerupInventory/PowerupInventory";

class TestKeyboardTarget {
  private readonly listeners: Record<KeyboardEventType, Set<KeyboardListener>> = {
    keydown: new Set(),
    keyup: new Set(),
  };

  addEventListener(type: KeyboardEventType, listener: KeyboardListener): void {
    this.listeners[type].add(listener);
  }

  removeEventListener(type: KeyboardEventType, listener: KeyboardListener): void {
    this.listeners[type].delete(listener);
  }

  dispatch(type: KeyboardEventType, code: string): void {
    const event = {
      code,
      target: null,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent;
    for (const listener of this.listeners[type]) listener(event);
  }
}

type TestGameInternals = {
  powerupInventory: PowerupInventory;
  player: Player;
  timeScale: number;
  applyKeyboardShortcuts: () => void;
};

function createTestGame() {
  const keyboardTarget = new TestKeyboardTarget();
  const keyboardInput = new KeyboardInput(keyboardTarget);
  const canvas = { width: 400, height: 600 } as HTMLCanvasElement;
  const game = new Game(
    canvas,
    {} as CanvasRenderingContext2D,
    vi.fn(),
    null,
    keyboardInput,
  );

  return {
    game,
    internals: game as unknown as TestGameInternals,
    keyboardTarget,
  };
}

function holdPowerup(
  internals: TestGameInternals,
  id: string,
  label: string,
): void {
  internals.powerupInventory = {
    status: "ready",
    powerup: { id, label },
  };
}

describe("Game unified powerup action", () => {
  it("dispatches the held toggle powerup through one action", () => {
    const { game, internals } = createTestGame();
    game.beginRun();

    holdPowerup(internals, "shrink", "Shrink");
    game.activatePowerup();
    expect(internals.player.sizeMode).toBe("small");
    game.activatePowerup();
    expect(internals.player.sizeMode).toBe("default");

    holdPowerup(internals, "slowMo", "Slow-mo");
    game.activatePowerup();
    expect(internals.timeScale).toBe(0.4);

    holdPowerup(internals, "armor", "Armor");
    game.activatePowerup();
    expect(internals.player.armor.equipped).toBe(true);

    holdPowerup(internals, "bigShot", "Big Shot");
    game.activatePowerup();
    expect(internals.player.projectile.sizeMode).toBe("large");

    holdPowerup(internals, "rocket", "Rocket");
    game.activatePowerup();
    expect(internals.player.rocket.active).toBe(true);
  });

  it("performs one double jump until landing refreshes it", () => {
    const { game, internals } = createTestGame();
    game.beginRun();
    holdPowerup(internals, "doubleJump", "Double Jump");

    game.activatePowerup();
    const jumpVelocity = internals.player.velocityY;
    game.activatePowerup();

    expect(internals.player.airJumpAvailable).toBe(false);
    expect(internals.player.velocityY).toBe(jumpVelocity);
    internals.player.refreshAirJump();
    game.activatePowerup();
    expect(internals.player.airJumpAvailable).toBe(false);
  });

  it("routes keyboard E through the same action", () => {
    const { game, internals, keyboardTarget } = createTestGame();
    game.beginRun();
    holdPowerup(internals, "armor", "Armor");

    keyboardTarget.dispatch("keydown", "KeyE");
    internals.applyKeyboardShortcuts();

    expect(internals.player.armor.equipped).toBe(true);
  });

  it("does nothing outside active play", () => {
    const { game, internals } = createTestGame();
    holdPowerup(internals, "armor", "Armor");

    game.activatePowerup();

    expect(internals.player.armor.equipped).toBe(false);
  });
});

describe("Game sound cues", () => {
  it("plays a cue for each powerup use and a heavier shot while big shot is on", () => {
    const effects: SoundEffectId[] = [];
    const audio: GameAudio = {
      ...silentGameAudio,
      playEffect: (effect) => {
        effects.push(effect);
      },
    };
    const { game, internals } = createTestGame();
    game.setAudio(audio);
    game.setRunTheme("neon");
    game.beginRun();

    holdPowerup(internals, "shrink", "Shrink");
    game.activatePowerup();
    game.activatePowerup();

    holdPowerup(internals, "bigShot", "Big Shot");
    game.activatePowerup();
    game.shoot();
    game.activatePowerup();
    game.shoot();

    expect(effects).toEqual(["shrinkDown", "shrinkUp", "bigShotOn", "shootBig", "shoot"]);
  });
});
