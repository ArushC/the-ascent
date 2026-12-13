import { createPlayer, type Player } from "./entities/player/Player";
import type { Platform } from "./entities/platform/Platform";
import {
  getMonsterKillPoints,
  type Monster,
} from "./entities/monster/Monster";
import {
  createProjectile,
  type Projectile,
} from "./entities/projectile/Projectile";
import { updatePlatformSpringAnimations } from "./entities/spring/Spring";
import { KeyboardInput } from "./input/keyboardInput/KeyboardInput";
import {
  createPowerupInventory,
  isArmorPowerupReady,
  isBigShotPowerupReady,
  isRocketPowerupReady,
  isShrinkPowerupReady,
  isSlowMoPowerupReady,
  type PowerupInventory,
} from "./powerups/powerupInventory/PowerupInventory";
import {
  ARMOR_POWERUP_ID,
  BIG_SHOT_POWERUP_ID,
  DOUBLE_JUMP_POWERUP_ID,
  ROCKET_POWERUP_ID,
  SHRINK_POWERUP_ID,
  SLOW_MO_POWERUP_ID,
} from "./powerups/powerupCatalog/PowerupCatalog";
import {
  createPowerupUsageHistory,
  recordPowerupUse,
  type PowerupUsageHistory,
} from "./powerups/powerupUsageHistory/PowerupUsageHistory";
import {
  getPowerupPanelState,
  type PowerupPanelState,
} from "./powerups/powerupPanelState/powerupPanelState";
import {
  playerCollidesWithMonster,
  resolveArmoredMonsterCollision,
  resolveProjectileMonsterCollisions,
  resolvePlatformLanding,
} from "./systems/collisionSystem/CollisionSystem";
import {
  createAscensionUiState,
  createAscensionState,
  hasAscensionUiChanged,
  isBlankSpawnActive,
  removeEntitiesAboveCamera,
  updateAscensionForFrame,
  type AscensionState,
  type AscensionUiState,
} from "./systems/ascensionSystem/AscensionSystem";
import { hasMetAscensionWinConditions } from "./systems/ascensionSystem/ascensionWinConditions/AscensionWinConditions";
import { isPlayerBelowScreen, updateCamera } from "./systems/cameraSystem/CameraSystem";
import { getDifficultyParams } from "./systems/difficultySystem/DifficultySystem";
import {
  createInitialPlatforms,
  updatePlatformsForCamera,
} from "./systems/platformSpawner/PlatformSpawner";
import { updateMovingPlatforms } from "./systems/platformMovementSystem/PlatformMovementSystem";
import { updateMonsters } from "./systems/monsterMovementSystem/MonsterMovementSystem";
import {
  createInitialMonsters,
  updateMonstersForCamera,
} from "./systems/monsterSpawner/MonsterSpawner";
import {
  applyHorizontalWrap,
  updatePlayerPhysics,
} from "./systems/physicsSystem/PhysicsSystem";
import {
  removeOffScreenProjectiles,
  updateProjectiles as moveProjectiles,
} from "./systems/projectileSystem/ProjectileSystem";
import { updatePowerups } from "./systems/powerupSystem/PowerupSystem";
import {
  awardBonusPoints,
  createScoreState,
  getScore,
  updateScore,
  type ScoreState,
} from "./systems/scoreSystem/ScoreSystem";
import {
  createMathRng,
  createSeededRng,
  type Rng,
} from "./rng/seededRng/SeededRng";
import type {
  ChallengeModifiers,
  DailyChallenge,
} from "../../shared/dailyChallenge/types.ts";
import { DAILY_CHALLENGE_ENABLED } from "./dailyChallenge/dailyChallengeEnabled/dailyChallengeEnabled";
import {
  silentGameAudio,
  type GameAudio,
} from "./audio/gameAudio/gameAudio";
import type { SoundEffectId } from "./audio/themeScore/themeScore";
import {
  DEFAULT_THEME_ID,
  getThemePalette,
  type GamePalette,
  type GameThemeId,
} from "./theme/themeCatalog/themeCatalog";

const MAX_DELTA_MS = 50;
const NORMAL_TIME_SCALE = 1;
const SLOW_MO_TIME_SCALE = 0.4 * NORMAL_TIME_SCALE;

export type GamePhase = "ready" | "playing" | "paused" | "over";
/** Classic is the unmodified base game; daily applies a seeded challenge. */
export type RunMode = "classic" | "daily";

export type GameUiState = {
  phase: GamePhase;
  runMode: RunMode;
  dailyTitle: string | null;
  dailyChallengeDate: string | null;
  score: number;
  powerupPanel: PowerupPanelState;
  helpOpen: boolean;
  ascension: AscensionUiState;
};

export type GameControls = {
  beginRun: () => void;
  beginDailyRun: (challenge: DailyChallenge) => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  returnHome: () => void;
  toggleHelp: () => void;
  closeHelp: () => void;
  activatePowerup: () => void;
};

export type HorizontalInput = {
  getHorizontalIntent: () => number;
};

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private readonly publishUiState: (uiState: GameUiState) => void;
  private running = false;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private player: Player;
  private platforms: Platform[];
  private monsters: Monster[];
  private projectiles: Projectile[] = [];
  private powerupInventory: PowerupInventory = createPowerupInventory();
  private powerupUsageHistory: PowerupUsageHistory =
    createPowerupUsageHistory();
  private readonly keyboardInput: KeyboardInput;
  private readonly horizontalInput: HorizontalInput | null;
  private timeScale = NORMAL_TIME_SCALE;
  private screenTopY = 0;
  private scoreState: ScoreState;
  private ascensionState: AscensionState = createAscensionState();
  private hasBouncedOnSpring = false;
  private armorBumpActive = false;
  private runThemeId: GameThemeId = DEFAULT_THEME_ID;
  private audio: GameAudio = silentGameAudio;
  private phase: GamePhase = "ready";
  private helpOpen = false;
  private rng: Rng = createMathRng();
  private runMode: RunMode = "classic";
  private activeChallenge: DailyChallenge | null = null;
  private palette: GamePalette = getThemePalette(DEFAULT_THEME_ID);

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    publishUiState: (uiState: GameUiState) => void,
    horizontalInput: HorizontalInput | null = null,
    keyboardInput: KeyboardInput = new KeyboardInput(),
  ) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.publishUiState = publishUiState;
    this.horizontalInput = horizontalInput;
    this.keyboardInput = keyboardInput;
    this.player = createPlayer(canvas);
    this.scoreState = createScoreState(this.player.y);
    this.platforms = createInitialPlatforms(
      canvas.width,
      canvas.height,
      getDifficultyParams(0),
      this.rng,
    );
    this.monsters = createInitialMonsters();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    this.keyboardInput.destroy();
    this.audio.setRocketHum(false, this.runThemeId);

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setThemePalette(palette: GamePalette): void {
    this.palette = palette;
  }

  setRunTheme(themeId: GameThemeId): void {
    this.runThemeId = themeId;
  }

  setAudio(audio: GameAudio): void {
    this.audio.setRocketHum(false, this.runThemeId);
    this.audio = audio;
  }

  beginRun(): void {
    if (this.phase !== "ready") return;

    this.runMode = "classic";
    this.activeChallenge = null;
    this.rng = createMathRng();
    this.timeScale = NORMAL_TIME_SCALE;
    this.helpOpen = false;
    this.setPhase("playing");
  }

  beginDailyRun(challenge: DailyChallenge): void {
    if (!DAILY_CHALLENGE_ENABLED || this.phase !== "ready") return;

    this.runMode = "daily";
    this.activeChallenge = challenge;
    this.rng = createSeededRng(challenge.seed);
    this.helpOpen = false;
    this.resetWorld();
    this.setPhase("playing");
  }

  pause(): void {
    if (this.phase !== "playing") return;

    this.setPhase("paused");
  }

  resume(): void {
    if (this.phase !== "paused") return;

    this.helpOpen = false;
    this.setPhase("playing");
  }

  restart(): void {
    if (this.phase !== "paused" && this.phase !== "over") return;

    this.rng =
      this.runMode === "daily" && this.activeChallenge
        ? createSeededRng(this.activeChallenge.seed)
        : createMathRng();
    this.helpOpen = false;
    this.resetWorld();
    this.setPhase("playing");
  }

  returnHome(): void {
    if (this.phase === "ready") return;

    this.runMode = "classic";
    this.activeChallenge = null;
    this.rng = createMathRng();
    this.helpOpen = false;
    this.resetWorld();
    this.setPhase("ready");
  }

  toggleHelp(): void {
    if (this.phase === "playing") {
      this.pause();
      this.helpOpen = true;
      this.publishCurrentUiState();
      return;
    }

    this.helpOpen = !this.helpOpen;
    this.publishCurrentUiState();
  }

  closeHelp(): void {
    if (!this.helpOpen) return;

    this.helpOpen = false;
    this.publishCurrentUiState();
  }

  shoot(): void {
    if (
      this.phase !== "playing" ||
      this.player.armor.equipped ||
      this.player.rocket.active ||
      !this.player.canShoot()
    ) {
      return;
    }

    this.projectiles.push(createProjectile(this.player));
    this.player.recordShot();
    if (this.player.projectile.sizeMode === "large") {
      recordPowerupUse(this.powerupUsageHistory, BIG_SHOT_POWERUP_ID);
    }
    this.playEffect(
      this.player.projectile.sizeMode === "large" ? "shootBig" : "shoot",
    );
  }

  activatePowerup(): void {
    if (
      this.phase !== "playing" ||
      this.powerupInventory.status !== "ready" ||
      !this.powerupInventory.powerup
    ) {
      return;
    }

    switch (this.powerupInventory.powerup.id) {
      case SHRINK_POWERUP_ID:
        this.player.toggleSize();
        recordPowerupUse(this.powerupUsageHistory, SHRINK_POWERUP_ID);
        this.playEffect(this.player.sizeMode === "small" ? "shrinkDown" : "shrinkUp");
        break;
      case SLOW_MO_POWERUP_ID:
        this.toggleTimeScale();
        recordPowerupUse(this.powerupUsageHistory, SLOW_MO_POWERUP_ID);
        this.playEffect(
          this.timeScale === NORMAL_TIME_SCALE ? "slowMoOff" : "slowMoOn",
        );
        break;
      case ARMOR_POWERUP_ID:
        this.player.toggleArmor();
        recordPowerupUse(this.powerupUsageHistory, ARMOR_POWERUP_ID);
        if (this.player.armor.equipped) this.playEffect("armorOn");
        break;
      case DOUBLE_JUMP_POWERUP_ID:
        if (!this.player.tryAirJump()) return;
        recordPowerupUse(this.powerupUsageHistory, DOUBLE_JUMP_POWERUP_ID);
        this.playEffect("doubleJump");
        break;
      case BIG_SHOT_POWERUP_ID:
        this.player.toggleProjectileSize();
        if (this.player.projectile.sizeMode === "large") this.playEffect("bigShotOn");
        break;
      case ROCKET_POWERUP_ID:
        this.player.toggleRocket();
        recordPowerupUse(this.powerupUsageHistory, ROCKET_POWERUP_ID);
        if (this.player.rocket.active) this.playEffect("rocketOn");
        this.syncRocketHum();
        break;
      default:
        return;
    }

    this.publishCurrentUiState();
  }

  private tick = (timestamp: number): void => {
    const deltaTime = Math.min(timestamp - this.lastTimestamp, MAX_DELTA_MS);
    this.lastTimestamp = timestamp;

    this.applyKeyboardShortcuts();
    this.update(deltaTime);
    this.render();

    if (this.running) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private applyKeyboardShortcuts(): void {
    const keyPresses = this.keyboardInput.consumePhaseKeyPresses();

    const startedFromReady = keyPresses.start && this.phase === "ready";

    if (keyPresses.help) {
      this.toggleHelp();
    }

    if (keyPresses.start) {
      this.beginRun();
    }

    if (keyPresses.shoot && !startedFromReady) this.shoot();
    if (keyPresses.powerup) this.activatePowerup();

    if (keyPresses.pauseOrResume && !startedFromReady) {
      if (this.helpOpen) {
        this.closeHelp();
        return;
      }

      this.applyPauseOrResumeShortcut();
    }
  }

  private applyPauseOrResumeShortcut(): void {
    switch (this.phase) {
      case "ready":
        this.beginRun();
        break;
      case "playing":
        this.pause();
        break;
      case "paused":
        this.resume();
        break;
      case "over":
        break;
    }
  }

  private update(deltaTime: number): void {
    if (this.phase !== "playing") return;

    const simDt = deltaTime * this.timeScale;
    const mobileIntent = this.horizontalInput?.getHorizontalIntent() ?? 0;
    const keyboardIntent = this.keyboardInput.getHorizontalIntent();
    const horizontalIntent =
      mobileIntent === 0
        ? keyboardIntent
        : mobileIntent;
    const smoothHorizontalMovement =
      this.horizontalInput !== null &&
      (mobileIntent !== 0 || keyboardIntent === 0);
    const airJumpAvailableBeforeUpdate = this.player.airJumpAvailable;
    const scoreBeforeUpdate = getScore(this.scoreState);
    const ascensionBeforeUpdate = this.getAscensionUiState();

    this.player.updateShootCooldown(simDt);
    this.updateProjectiles(simDt);

    updateMonsters(this.monsters, simDt, this.canvas.width);
    updateMovingPlatforms(this.platforms, simDt, this.canvas.width);
    updatePlatformSpringAnimations(this.platforms, simDt);
    const previousY = this.player.y;
    updatePlayerPhysics(
      this.player,
      simDt,
      horizontalIntent,
      smoothHorizontalMovement,
    );
    applyHorizontalWrap(this.player, this.canvas.width);
    const powerupUpdate = updatePowerups(
      this.player,
      this.platforms,
      this.powerupInventory,
      simDt,
      this.rng,
    );
    this.powerupInventory = powerupUpdate.inventory;
    if (powerupUpdate.didLoseReadyShrinkPowerup) {
      this.player.resetSize();
    }
    if (powerupUpdate.didLoseReadySlowMoPowerup) {
      this.timeScale = NORMAL_TIME_SCALE;
    }
    if (powerupUpdate.didLoseReadyArmorPowerup) {
      this.player.resetArmor();
    }
    if (powerupUpdate.didLoseReadyBigShotPowerup) {
      this.player.resetProjectileSize();
    }
    if (powerupUpdate.didLoseReadyRocketPowerup) {
      this.player.resetRocket();
    }
    if (powerupUpdate.didCollectPowerup) {
      this.playEffect("pickup");
    }
    const landing = resolvePlatformLanding(
      this.player,
      this.platforms,
      previousY,
    );
    if (landing === "spring") {
      this.hasBouncedOnSpring = true;
      this.playEffect("spring");
    } else if (landing === "platform") {
      this.playEffect("landing");
    }

    if (this.player.armor.equipped) {
      const bumped = resolveArmoredMonsterCollision(this.player, this.monsters);
      if (bumped && !this.armorBumpActive) this.playEffect("armorHit");
      this.armorBumpActive = bumped;
    } else {
      this.armorBumpActive = false;
      if (
        this.monsters.some((monster) =>
          playerCollidesWithMonster(this.player, monster),
        )
      ) {
        this.setPhase("over");
        return;
      }
    }

    this.screenTopY = updateCamera(
      this.screenTopY,
      this.player.y,
      this.canvas.height,
    );
    this.scoreState = updateScore(this.scoreState, this.player.y);
    this.updateAscension();
    const difficultyParams = getDifficultyParams(
      getScore(this.scoreState),
      this.getActiveModifiers(),
    );
    const spawnEnabled = !isBlankSpawnActive(this.ascensionState);
    this.monsters = updateMonstersForCamera(
      this.monsters,
      this.screenTopY,
      this.canvas.width,
      this.canvas.height,
      difficultyParams,
      spawnEnabled,
      this.rng,
    );
    this.platforms = updatePlatformsForCamera(
      this.platforms,
      this.screenTopY,
      this.canvas.width,
      this.canvas.height,
      difficultyParams,
      spawnEnabled,
      this.rng,
      this.getActiveModifiers(),
    );
    this.projectiles = removeOffScreenProjectiles(this.projectiles, {
      screenTopY: this.screenTopY,
      canvasWidth: this.canvas.width,
      canvasHeight: this.canvas.height,
    });

    if (
      isPlayerBelowScreen(this.player.y, this.screenTopY, this.canvas.height)
    ) {
      this.setPhase("over");
      return;
    }

    if (
      getScore(this.scoreState) !== scoreBeforeUpdate ||
      this.player.airJumpAvailable !== airJumpAvailableBeforeUpdate ||
      powerupUpdate.didPanelStateChange ||
      hasAscensionUiChanged(ascensionBeforeUpdate, this.getAscensionUiState())
    ) {
      this.publishCurrentUiState();
    }

    this.syncRocketHum();
  }

  private updateAscension(): void {
    const update = updateAscensionForFrame(
      this.ascensionState,
      hasMetAscensionWinConditions({
        powerupUsageHistory: this.powerupUsageHistory,
        powerupInventory: this.powerupInventory,
        score: getScore(this.scoreState),
        hasBouncedOnSpring: this.hasBouncedOnSpring,
      }),
      this.scoreState.peakY,
      this.canvas.height,
    );

    this.ascensionState = update.state;

    if (update.didBegin) {
      this.clearEntitiesAboveCamera();
      this.playEffect("ascension");
    }
  }

  private clearEntitiesAboveCamera(): void {
    this.platforms = removeEntitiesAboveCamera(
      this.platforms,
      this.screenTopY,
    );
    this.monsters = removeEntitiesAboveCamera(this.monsters, this.screenTopY);
  }

  private updateProjectiles(deltaTime: number): void {
    moveProjectiles(this.projectiles, deltaTime);
    const projectileCollisionResult = resolveProjectileMonsterCollisions(
      this.projectiles,
      this.monsters,
    );
    this.projectiles = projectileCollisionResult.projectiles;
    this.monsters = projectileCollisionResult.monsters;
    this.scoreState = awardBonusPoints(
      this.scoreState,
      getMonsterKillPoints(projectileCollisionResult.killCount),
    );
  }

  private toggleTimeScale(): void {
    this.timeScale =
      this.timeScale === NORMAL_TIME_SCALE
        ? SLOW_MO_TIME_SCALE
        : NORMAL_TIME_SCALE;
  }

  private render(): void {
    const { ctx, canvas } = this;

    ctx.fillStyle = this.getAscensionUiState().messageReady
      ? this.palette.ascendedBackground
      : this.palette.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Save the unshifted canvas state before applying the camera offset.
    ctx.save();
    ctx.translate(0, -this.screenTopY);

    for (const platform of this.platforms) {
      platform.draw(ctx, this.palette);
    }

    for (const monster of this.monsters) {
      monster.draw(ctx, this.palette);
    }

    for (const projectile of this.projectiles) {
      projectile.draw(ctx, this.palette);
    }

    this.player.draw(ctx, this.palette);

    ctx.restore();
  }

  private resetWorld(): void {
    this.player = createPlayer(this.canvas);
    this.scoreState = createScoreState(this.player.y);
    this.platforms = createInitialPlatforms(
      this.canvas.width,
      this.canvas.height,
      getDifficultyParams(0, this.getActiveModifiers()),
      this.rng,
      this.getActiveModifiers(),
    );
    this.monsters = createInitialMonsters();
    this.projectiles = [];
    this.powerupInventory = createPowerupInventory();
    this.powerupUsageHistory = createPowerupUsageHistory();
    this.ascensionState = createAscensionState();
    this.hasBouncedOnSpring = false;
    this.armorBumpActive = false;
    this.timeScale = NORMAL_TIME_SCALE;
    this.screenTopY = 0;
  }

  private setPhase(phase: GamePhase): void {
    if (this.phase === phase) return;

    this.phase = phase;
    this.syncRocketHum();
    this.publishCurrentUiState();
  }

  private playEffect(effect: SoundEffectId): void {
    this.audio.playEffect(effect, this.runThemeId);
  }

  private syncRocketHum(): void {
    this.audio.setRocketHum(
      this.phase === "playing" && this.player.rocket.active,
      this.runThemeId,
    );
  }

  private publishCurrentUiState(): void {
    this.publishUiState({
      phase: this.phase,
      runMode: this.runMode,
      dailyTitle: this.activeChallenge?.title ?? null,
      dailyChallengeDate: this.activeChallenge?.challengeDate ?? null,
      score: getScore(this.scoreState),
      powerupPanel: getPowerupPanelState(this.powerupInventory, {
        active: this.isCurrentPowerupActive(),
        doubleJumpAvailable: this.player.airJumpAvailable,
      }),
      helpOpen: this.helpOpen,
      ascension: this.getAscensionUiState(),
    });
  }

  private getAscensionUiState(): GameUiState["ascension"] {
    return createAscensionUiState(this.ascensionState);
  }

  private isCurrentPowerupActive(): boolean {
    if (isShrinkPowerupReady(this.powerupInventory)) {
      return this.player.sizeMode === "small";
    }
    if (isSlowMoPowerupReady(this.powerupInventory)) {
      return this.timeScale !== NORMAL_TIME_SCALE;
    }
    if (isArmorPowerupReady(this.powerupInventory)) {
      return this.player.armor.equipped;
    }
    if (isBigShotPowerupReady(this.powerupInventory)) {
      return this.player.projectile.sizeMode === "large";
    }
    if (isRocketPowerupReady(this.powerupInventory)) {
      return this.player.rocket.active;
    }
    return false;
  }

  private getActiveModifiers(): ChallengeModifiers | undefined {
    return this.activeChallenge?.modifiers;
  }
}
