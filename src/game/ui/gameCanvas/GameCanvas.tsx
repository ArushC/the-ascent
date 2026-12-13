import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Game, type GamePhase, type GameUiState } from "../../Game";
import type { GameControls } from "../../Game";
import { createGameAudio, type GameAudio } from "../../audio/gameAudio/gameAudio";
import {
  getStoredMusicEnabled,
  storeMusicEnabled,
} from "../../audio/musicPreference/musicPreference";
import { AscensionBanner } from "../ascensionBanner/AscensionBanner";
import { GameHud } from "../gameHud/GameHud";
import { HelpMenu } from "../helpMenu/HelpMenu";
import { GameMenu, type GameMenuPhase } from "../gameMenu/GameMenu";
import { getOrCreatePlayerId } from "../../leaderboard/playerIdentity/playerIdentity";
import { useGameOverLeaderboard } from "../../leaderboard/useGameOverLeaderboard/useGameOverLeaderboard";
import { DAILY_CHALLENGE_ENABLED } from "../../dailyChallenge/dailyChallengeEnabled/dailyChallengeEnabled";
import { useDailyChallenge } from "../../dailyChallenge/useDailyChallenge/useDailyChallenge";
import {
  getThemeOption,
  getThemePalette,
  type GameThemeOption,
  type GameThemeId,
} from "../../theme/themeCatalog/themeCatalog";
import {
  getStoredThemeId,
  storeThemeId,
} from "../../theme/themePreference/themePreference";
import { getPowerupArmedColor } from "../../theme/powerupArmedColor/powerupArmedColor";
import { applyThemePageBackground } from "../../theme/pageTheme/pageTheme";
import {
  MobileInput,
  type MobileInputStatus,
} from "../../input/mobileInput/MobileInput";
import type { PowerupInputModality } from "../powerupPanel/PowerupPanel";
import "./game-ui.css";

type GameCanvasProps = {
  width: number;
  height: number;
};

export const CANVAS_WIDTH = 400;
export const CANVAS_HEIGHT = 600;

export function GameCanvas({ width, height }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mobileInputRef = useRef<MobileInput | null>(null);
  const gameRef = useRef<Game | null>(null);
  const audioRef = useRef<GameAudio | null>(null);
  const phaseRef = useRef<GamePhase | null>(null);
  const [musicEnabled, setMusicEnabled] = useState(() => getStoredMusicEnabled());
  const [uiControls, setUiControls] = useState<GameControls | null>(null);
  const [mobileInputStatus, setMobileInputStatus] =
    useState<MobileInputStatus>("inactive");
  const [powerupInputModality, setPowerupInputModality] =
    useState<PowerupInputModality>(() =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches
        ? "touch"
        : "desktop",
    );
  const [playerId] = useState(() => getOrCreatePlayerId());
  const [ascensionBannerDismissed, setAscensionBannerDismissed] =
    useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<GameThemeId>(() =>
    getStoredThemeId(),
  );
  const selectedThemeIdRef = useRef(selectedThemeId);
  selectedThemeIdRef.current = selectedThemeId;

  const getAudio = (): GameAudio => {
    audioRef.current ??= createGameAudio();
    return audioRef.current;
  };

  const dailyChallengeState = useDailyChallenge();
  const [ui, setUi] = useState<GameUiState>({
    phase: "ready",
    runMode: "classic",
    dailyTitle: null,
    dailyChallengeDate: null,
    score: 0,
    powerupPanel: { mode: "empty" },
    helpOpen: false,
    ascension: {
      voidActive: false,
      messageReady: false,
    },
  });
  const { leaderboard } = useGameOverLeaderboard({
    phase: ui.phase,
    playerId,
    score: ui.score,
    mode: ui.runMode,
    challengeDate: ui.dailyChallengeDate,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    let game: Game;
    const mobileInput = new MobileInput(canvas, {
      onShoot: () => game.shoot(),
      onStatusChange: setMobileInputStatus,
    });
    game = new Game(canvas, ctx, setUi, mobileInput);
    const audio = getAudio();
    game.setAudio(audio);
    game.setRunTheme(selectedThemeIdRef.current);
    mobileInputRef.current = mobileInput;
    gameRef.current = game;

    const startMobileRun = () => {
      void mobileInput.startRun();
    };

    setUiControls({
      beginRun: () => {
        startMobileRun();
        game.beginRun();
      },
      beginDailyRun: (challenge) => {
        startMobileRun();
        game.beginDailyRun(challenge);
      },
      pause: () => game.pause(),
      resume: () => game.resume(),
      restart: () => {
        startMobileRun();
        game.restart();
      },
      returnHome: () => {
        mobileInput.endRun();
        game.returnHome();
      },
      toggleHelp: () => game.toggleHelp(),
      closeHelp: () => game.closeHelp(),
      activatePowerup: () => game.activatePowerup(),
    });

    game.start();

    return () => {
      game.stop();
      audio.dispose();
      mobileInput.destroy();
      mobileInputRef.current = null;
      if (gameRef.current === game) {
        gameRef.current = null;
      }
      setUiControls(null);
    };
  }, []);

  useEffect(() => {
    if (ui.phase === "ready" || ui.phase === "over") {
      mobileInputRef.current?.endRun();
    }
  }, [ui.phase]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      getAudio().unlock();
      setPowerupInputModality(
        event.pointerType === "touch" ? "touch" : "desktop",
      );
    };
    const handleKeyDown = () => {
      getAudio().unlock();
      setPowerupInputModality("desktop");
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);

  useEffect(() => {
    gameRef.current?.setThemePalette(getThemePalette(selectedThemeId));
    gameRef.current?.setRunTheme(selectedThemeId);
  }, [selectedThemeId]);

  useEffect(() => {
    const audio = getAudio();
    const previousPhase = phaseRef.current;
    phaseRef.current = ui.phase;
    audio.setMusicEnabled(musicEnabled);
    if (!musicEnabled) return;

    if (ui.phase === "over" && previousPhase !== "over") {
      audio.playGameOver(selectedThemeId);
      return;
    }

    if (ui.phase === "playing") {
      audio.playThemeMusic(selectedThemeId);
      return;
    }

    if (ui.phase !== "over") {
      audio.playMenuMusic();
      return;
    }

    audio.resumeMusic();
  }, [musicEnabled, selectedThemeId, ui.phase]);

  useEffect(() => {
    if (!ui.ascension.voidActive) {
      setAscensionBannerDismissed(false);
    }
  }, [ui.ascension.voidActive]);

  useEffect(
    () => applyThemePageBackground(selectedThemeId),
    [selectedThemeId],
  );

  const menuPhase: GameMenuPhase | null =
    ui.phase === "playing" ? null : ui.phase;
  const themeOption = getThemeOption(selectedThemeId);

  const handleThemeSelect = (id: GameThemeId) => {
    setSelectedThemeId(id);
    storeThemeId(id);
  };

  const handleToggleMusic = () => {
    setMusicEnabled((enabled) => {
      const next = !enabled;
      storeMusicEnabled(next);
      return next;
    });
  };

  return (
    <div className="game-frame">
      <div className="game-shell" style={getThemeStyle(themeOption)}>
        <canvas ref={canvasRef} width={width} height={height} />
        {uiControls ? (
          <GameHud
            phase={ui.phase}
            runMode={ui.runMode}
            dailyTitle={ui.dailyTitle}
            score={ui.score}
            powerupPanel={ui.powerupPanel}
            onOpenMenu={() => uiControls.pause()}
            onActivatePowerup={() => uiControls.activatePowerup()}
            powerupInputModality={powerupInputModality}
          />
        ) : null}
        {mobileInputStatus === "fallback" && ui.phase === "playing" ? (
          <div className="game-mobile-input-notice" role="status">
            Tilt unavailable — drag to steer
          </div>
        ) : null}
        {menuPhase && uiControls ? (
          <GameMenu
            phase={menuPhase}
            score={ui.score}
            controls={uiControls}
            leaderboard={leaderboard}
            dailyChallengeState={dailyChallengeState}
            runMode={ui.runMode}
            leaderboardTitle={
              DAILY_CHALLENGE_ENABLED && ui.runMode === "daily"
                ? "Today’s Daily Runs"
                : "Your Top Scores"
            }
            selectedThemeId={selectedThemeId}
            onThemeSelect={handleThemeSelect}
            musicEnabled={musicEnabled}
            onToggleMusic={handleToggleMusic}
          />
        ) : null}
        {ui.helpOpen && uiControls ? (
          <HelpMenu onClose={() => uiControls.closeHelp()} />
        ) : null}
        {ui.ascension.messageReady && !ascensionBannerDismissed ? (
          <AscensionBanner onDismiss={() => setAscensionBannerDismissed(true)} />
        ) : null}
      </div>
    </div>
  );
}

type ThemeCssProperties = CSSProperties & Record<`--game-${string}`, string>;

function getThemeStyle(option: GameThemeOption): ThemeCssProperties {
  return {
    "--game-page": option.pageBackground,
    "--game-canvas": option.palette.background,
    "--game-text": option.ui.text,
    "--game-surface": option.ui.surface,
    "--game-border-muted-color": option.ui.borderMuted,
    "--game-backdrop": option.ui.backdrop,
    "--game-notice-bg": option.ui.noticeBackground,
    "--game-ascension-banner-bg": option.ui.ascensionBannerBackground,
    "--game-shadow-color": option.ui.shadow,
    "--game-powerup-armed-color": getPowerupArmedColor(option),
  };
}
