import { describe, expect, it, vi } from "vitest";
import { Game } from "../../Game";
import { drawPowerup } from "../../entities/powerup/Powerup";
import {
  drawPlatformSpring,
  SPRING_ACTIVATION_DURATION_MS,
} from "../../entities/spring/Spring";
import {
  createTestCircularMonster,
  createTestDiagonalMovingPlatform,
  createTestHorizontalMonster,
  createTestHorizontalMovingPlatform,
  createTestPlayer,
  createTestProjectile,
  createTestStaticPlatform,
  createTestTriangularMonster,
  createTestVerticalMovingPlatform,
} from "../../testing/entityFactories";
import { getThemePalette } from "./themeCatalog";

describe("theme rendering", () => {
  const palette = getThemePalette("neon");

  it("passes the active palette through the renderer and themes both world states", () => {
    const normal = renderGame(false);
    expect(normal.ctx.fillRect).toHaveBeenNthCalledWith(1, 0, 0, 400, 600);
    expect(normal.fillStyles[0]).toBe(palette.background);
    expect(normal.draws.platform).toHaveBeenCalledWith(normal.ctx, palette);
    expect(normal.draws.monster).toHaveBeenCalledWith(normal.ctx, palette);
    expect(normal.draws.projectile).toHaveBeenCalledWith(normal.ctx, palette);
    expect(normal.draws.player).toHaveBeenCalledWith(normal.ctx, palette);

    const ascended = renderGame(true);
    expect(ascended.fillStyles[0]).toBe(palette.ascendedBackground);
  });

  it("uses a distinct token for each platform movement type", () => {
    const platforms = [
      [createTestStaticPlatform(), palette.platformStatic],
      [createTestHorizontalMovingPlatform(), palette.platformHorizontal],
      [createTestVerticalMovingPlatform(), palette.platformVertical],
      [createTestDiagonalMovingPlatform(), palette.platformDiagonal],
    ] as const;

    for (const [platform, expected] of platforms) {
      const { ctx, fillStyles } = createContext();
      platform.draw(ctx, palette);
      expect(fillStyles.at(-1)).toBe(expected);
    }
  });

  it("uses danger only on monster spikes and preserves distinct body colors", () => {
    const monsters = [
      [createTestHorizontalMonster(), palette.monsterHorizontal],
      [createTestCircularMonster(), palette.monsterCircular],
      [createTestTriangularMonster(), palette.monsterTriangular],
    ] as const;

    for (const [monster, bodyColor] of monsters) {
      const { ctx, fillStyles } = createContext();
      monster.draw(ctx, palette);
      expect(fillStyles).toContain(palette.danger);
      expect(fillStyles.at(-1)).toBe(bodyColor);
      expect(bodyColor).not.toBe(palette.danger);
    }
  });

  it("themes player, armor, rocket hull, and harmless exhaust independently", () => {
    const player = createTestPlayer();
    player.toggleArmor();
    player.toggleRocket();
    const { ctx, fillStyles, strokeStyles } = createContext();

    player.draw(ctx, palette);

    expect(fillStyles).toEqual([
      palette.player,
      palette.rocketHull,
      palette.rocketThruster,
    ]);
    expect(strokeStyles).toEqual([palette.playerArmor, palette.rocketHull]);
    expect(fillStyles).not.toContain(palette.danger);
  });

  it("uses dedicated projectile and spring-state colors", () => {
    const projectileContext = createContext();
    createTestProjectile().draw(projectileContext.ctx, palette);
    expect(projectileContext.fillStyles).toEqual([palette.projectile]);

    const restingSpring = createTestStaticPlatform({ hasSpring: true });
    const restingContext = createContext();
    drawPlatformSpring(restingContext.ctx, restingSpring, palette);
    expect(restingContext.fillStyles).toEqual([palette.springRest]);

    restingSpring.springActivationMs = SPRING_ACTIVATION_DURATION_MS;
    const activeContext = createContext();
    drawPlatformSpring(activeContext.ctx, restingSpring, palette);
    expect(activeContext.fillStyles).toEqual([
      palette.springFlash,
      palette.springActive,
    ]);
    expect(activeContext.strokeStyles).toEqual([palette.springActive]);
  });

  it("uses explicit collectible fill and outline colors", () => {
    const { ctx, fillStyles, strokeStyles } = createContext();
    drawPowerup(ctx, { x: 10, y: 20, width: 18, height: 18 }, palette);

    expect(fillStyles).toEqual([palette.powerupFill]);
    expect(strokeStyles).toEqual([palette.powerupOutline]);
    expect(fillStyles).not.toContain(palette.danger);
    expect(strokeStyles).not.toContain(palette.player);
  });

  function renderGame(messageReady: boolean) {
    const context = createContext();
    const draws = {
      platform: vi.fn(),
      monster: vi.fn(),
      projectile: vi.fn(),
      player: vi.fn(),
    };
    const render = (Game.prototype as unknown as { render: () => void }).render;

    render.call({
      canvas: { width: 400, height: 600 },
      ctx: context.ctx,
      palette,
      screenTopY: 0,
      platforms: [{ draw: draws.platform }],
      monsters: [{ draw: draws.monster }],
      projectiles: [{ draw: draws.projectile }],
      player: { draw: draws.player },
      getAscensionUiState: () => ({ messageReady }),
    });

    return { ...context, draws };
  }
});

function createContext(): {
  ctx: CanvasRenderingContext2D;
  fillStyles: string[];
  strokeStyles: string[];
} {
  const fillStyles: string[] = [];
  const strokeStyles: string[] = [];
  let fillStyle = "";
  let strokeStyle = "";
  const context = {
    get fillStyle() {
      return fillStyle;
    },
    set fillStyle(value: string | CanvasGradient | CanvasPattern) {
      fillStyle = String(value);
      fillStyles.push(fillStyle);
    },
    get strokeStyle() {
      return strokeStyle;
    },
    set strokeStyle(value: string | CanvasGradient | CanvasPattern) {
      strokeStyle = String(value);
      strokeStyles.push(strokeStyle);
    },
    lineWidth: 0,
    globalAlpha: 1,
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
  };

  return {
    ctx: context as unknown as CanvasRenderingContext2D,
    fillStyles,
    strokeStyles,
  };
}
