import type { Player } from "../../entities/player/Player";

export const GRAVITY = 0.0004;
export const HORIZONTAL_SPEED = 0.35;
export const HORIZONTAL_ACCELERATION = 0.0035;
export const HORIZONTAL_DECELERATION = 0.005;
export const INITIAL_JUMP_VELOCITY = 0.45;
export const ROCKET_VELOCITY_MULTIPLIER = 0.75;
export const SPRING_JUMP_VELOCITY_MULTIPLIER = 1.6;
export const SPRING_JUMP_VELOCITY =
  INITIAL_JUMP_VELOCITY * SPRING_JUMP_VELOCITY_MULTIPLIER;

export function updatePlayerPhysics(
  player: Player,
  deltaTime: number,
  horizontalIntent: number,
  smoothHorizontalMovement = false,
): void {
  if (player.armor.pendingKnockbackVx !== null) {
    player.velocityX = player.armor.pendingKnockbackVx;
    player.armor.pendingKnockbackVx = null;
  } else {
    const clampedIntent = Math.max(-1, Math.min(1, horizontalIntent));
    const targetVelocityX = clampedIntent * HORIZONTAL_SPEED;
    if (smoothHorizontalMovement) {
      const rate =
        targetVelocityX === 0
          ? HORIZONTAL_DECELERATION
          : HORIZONTAL_ACCELERATION;
      player.velocityX = moveToward(
        player.velocityX,
        targetVelocityX,
        rate * deltaTime,
      );
    } else {
      player.velocityX = targetVelocityX;
    }
  }
  if (player.rocket.active) {
    player.velocityY = -(ROCKET_VELOCITY_MULTIPLIER * INITIAL_JUMP_VELOCITY);
  } else {
    player.velocityY += GRAVITY * deltaTime;
  }
  player.x += player.velocityX * deltaTime;
  player.y += player.velocityY * deltaTime;
}

function moveToward(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

export function applyHorizontalWrap(player: Player, canvasWidth: number): void {
  if (player.x + player.width <= 0) {
    player.x += canvasWidth;
  } else if (player.x >= canvasWidth) {
    player.x -= canvasWidth;
  }
}
