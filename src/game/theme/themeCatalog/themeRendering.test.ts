import { describe, expect, it, vi } from "vitest";
import { Game } from "../../Game";
import { drawPowerup } from "../../entities/powerup/Powerup";
import { drawPlatformSpring } from "../../entities/spring/Spring";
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

  it("passes the active palette through the game renderer", () => {
    const ctx = createContext();
    const platformDraw = vi.fn();
    const monsterDraw = vi.fn();
    const projectileDraw = vi.fn();
    const playerDraw = vi.fn();
    const render = (
      Game.prototype as unknown as { render: () => void }
    ).render;

    render.call({
      canvas: { width: 400, height: 600 },
      ctx,
      palette,
      screenTopY: 0,
      platforms: [{ draw: platformDraw }],
      monsters: [{ draw: monsterDraw }],
      projectiles: [{ draw: projectileDraw }],
      player: { draw: playerDraw },
      getAscensionUiState: () => ({ messageReady: false }),
    });

    expect(ctx.fillRect).toHaveBeenNthCalledWith(1, 0, 0, 400, 600);
    expect(ctx.fillStyle).toBe(palette.background);
    expect(platformDraw).toHaveBeenCalledWith(ctx, palette);
    expect(monsterDraw).toHaveBeenCalledWith(ctx, palette);
    expect(projectileDraw).toHaveBeenCalledWith(ctx, palette);
    expect(playerDraw).toHaveBeenCalledWith(ctx, palette);
  });

  it("applies the platform token to every platform kind", () => {
    const platforms = [
      createTestStaticPlatform(),
      createTestHorizontalMovingPlatform(),
      createTestVerticalMovingPlatform(),
      createTestDiagonalMovingPlatform(),
    ];

    for (const platform of platforms) {
      const ctx = createContext();
      platform.draw(ctx, palette);
      expect(ctx.fillStyle).toBe(palette.platform);
    }
  });

  it("applies the hazard token to every monster kind", () => {
    const monsters = [
      createTestHorizontalMonster(),
      createTestCircularMonster(),
      createTestTriangularMonster(),
    ];

    for (const monster of monsters) {
      const ctx = createContext();
      monster.draw(ctx, palette);
      expect(ctx.fillStyle).toBe(palette.hazard);
    }
  });

  it("applies player and accent tokens to the remaining game objects", () => {
    const playerContext = createContext();
    createTestPlayer().draw(playerContext, palette);
    expect(playerContext.fillStyle).toBe(palette.player);

    const projectileContext = createContext();
    createTestProjectile().draw(projectileContext, palette);
    expect(projectileContext.fillStyle).toBe(palette.accent);

    const springContext = createContext();
    drawPlatformSpring(
      springContext,
      createTestStaticPlatform({ hasSpring: true }),
      palette,
    );
    expect(springContext.fillStyle).toBe(palette.accent);

    const powerupContext = createContext();
    drawPowerup(
      powerupContext,
      { x: 10, y: 20, width: 18, height: 18 },
      palette,
    );
    expect(powerupContext.fillStyle).toBe(palette.accent);
    expect(powerupContext.strokeStyle).toBe(palette.player);
  });
});

function createContext(): CanvasRenderingContext2D {
  return {
    fillStyle: "",
    strokeStyle: "",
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
  } as unknown as CanvasRenderingContext2D;
}
