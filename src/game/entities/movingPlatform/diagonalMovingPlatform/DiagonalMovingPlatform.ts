import {
  DEFAULT_PLATFORM_HEIGHT,
  DEFAULT_PLATFORM_WIDTH,
  type DiagonalMovingPlatform as DiagonalMovingPlatformEntity,
} from "../../platform/Platform";
import { drawPlatformPowerup } from "../../powerup/Powerup";
import { drawPlatformSpring } from "../../spring/Spring";
import {
  constrainHorizontalMovementToBounds,
  constrainVerticalMovementToBounds,
} from "../movementBounds/movementBounds";
import {
  generateRandomMovingPlatformTravelDistance,
  generateRandomMovingPlatformVelocity,
} from "../random/random";
import { createMathRng, type Rng } from "../../../rng/seededRng/SeededRng";
import type { GamePalette } from "../../../theme/themeCatalog/themeCatalog";

const DIAGONAL_MOVING_PLATFORM_COLOR = "orange";

export class DiagonalMovingPlatform implements DiagonalMovingPlatformEntity {
  readonly kind = "diagonalMoving";
  x: number;
  y: number;
  previousY: number;
  width: number;
  height: number;
  velocityX: number;
  velocityY: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  readonly hasSpring: boolean;
  springActivationMs: number;
  hasPowerup: boolean;

  constructor(
    x: number,
    y: number,
    width: number,
    height: number,
    velocityX: number,
    velocityY: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    hasSpring = false,
    hasPowerup = false,
  ) {
    this.x = x;
    this.y = y;
    this.previousY = y;
    this.width = width;
    this.height = height;
    this.velocityX = velocityX;
    this.velocityY = velocityY;
    this.minX = minX;
    this.maxX = maxX;
    this.minY = minY;
    this.maxY = maxY;
    this.hasSpring = hasSpring;
    this.springActivationMs = 0;
    this.hasPowerup = hasPowerup;
  }

  update(deltaTime: number, canvasWidth: number): void {
    this.x += this.velocityX * deltaTime;
    this.previousY = this.y;
    this.y += this.velocityY * deltaTime;

    constrainHorizontalMovementToBounds(this, canvasWidth);
    constrainVerticalMovementToBounds(this);
  }

  draw(ctx: CanvasRenderingContext2D, palette?: GamePalette): void {
    ctx.fillStyle = palette?.platformDiagonal ?? DIAGONAL_MOVING_PLATFORM_COLOR;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    drawPlatformSpring(ctx, this, palette);
    drawPlatformPowerup(ctx, this, palette);
  }
}

export function createDiagonalMovingPlatform(
  x: number,
  y: number,
  velocityX?: number,
  velocityY?: number,
  travelDistance?: number,
  hasSpring = false,
  hasPowerup = false,
  width = DEFAULT_PLATFORM_WIDTH,
  rng: Rng = createMathRng(),
): DiagonalMovingPlatform {
  // Provided values win, missing movement uses rng
  const resolvedVelocityX =
    velocityX ?? generateRandomMovingPlatformVelocity(rng);
  const resolvedVelocityY =
    velocityY ?? generateRandomMovingPlatformVelocity(rng);
  const resolvedTravelDistance =
    travelDistance ?? generateRandomMovingPlatformTravelDistance(rng);
  const halfTravelDistance = resolvedTravelDistance / 2;

  return new DiagonalMovingPlatform(
    x,
    y,
    width,
    DEFAULT_PLATFORM_HEIGHT,
    resolvedVelocityX,
    resolvedVelocityY,
    x - halfTravelDistance,
    x + halfTravelDistance,
    y - halfTravelDistance,
    y + halfTravelDistance,
    hasSpring,
    hasPowerup,
  );
}
