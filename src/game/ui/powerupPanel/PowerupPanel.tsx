import clsx from "clsx";
import type { PowerupPanelState } from "../../powerups/powerupPanelState/powerupPanelState";
import "./PowerupPanel.css";

type PowerupPanelProps = {
  panel: PowerupPanelState;
  isPaused: boolean;
  onActivate: () => void;
  inputModality: PowerupInputModality;
};

export type PowerupInputModality = "desktop" | "touch";

export function PowerupPanel({
  panel,
  isPaused,
  onActivate,
  inputModality,
}: PowerupPanelProps) {
  if (panel.mode === "empty") return null;

  if (panel.mode === "generating") {
    return (
      <div className={clsx("game-powerup-panel", { "is-paused": isPaused })}>
        <div className="game-powerup-generating">
          <span className="game-powerup-generating-label">
            Generating new powerup...
          </span>
          <PowerupProgressBar progress={panel.progress} />
        </div>
      </div>
    );
  }

  const copy = getPowerupCopy(panel, inputModality);
  const accessibleLabel = getPowerupAccessibleLabel(panel);
  const className = clsx("game-powerup-panel", {
    "is-paused": isPaused,
    "is-armed": panel.active,
  });
  const contents = (
    <>
      {panel.active && panel.label === "Big Shot" ? (
        <span className="game-powerup-shot-glyph" aria-hidden="true" />
      ) : null}
      <span>{copy}</span>
    </>
  );

  if (!isPaused && panel.hasPowerup && panel.available) {
    return (
      <button
        className={className}
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onActivate();
        }}
        onPointerDown={(event) => event.stopPropagation()}
        aria-label={accessibleLabel}
      >
        {contents}
      </button>
    );
  }

  return (
    <div className={className} aria-label={accessibleLabel}>
      {contents}
    </div>
  );
}

function getPowerupCopy(
  panel: Extract<PowerupPanelState, { mode: "ready" }>,
  inputModality: PowerupInputModality,
): string {
  if (panel.action === "refresh") {
    return `${panel.label} used · Refreshes on landing`;
  }

  if (inputModality === "desktop") {
    switch (panel.action) {
      case "disable":
        return `${panel.label} active · Click or press E to disable`;
      case "airborne":
        return `${panel.label} · Click or press E while airborne`;
      case "activate":
        return panel.hasPowerup
          ? `${panel.label} · Click or press E`
          : panel.label;
    }
  }

  switch (panel.action) {
    case "disable":
      return `${panel.label} active · Tap to disable`;
    case "airborne":
      return `${panel.label} · Tap while airborne`;
    case "activate":
      return panel.hasPowerup
        ? `${panel.label} · Tap to activate`
        : panel.label;
  }
}

function getPowerupAccessibleLabel(
  panel: Extract<PowerupPanelState, { mode: "ready" }>,
): string {
  switch (panel.action) {
    case "disable":
      return `Disable active ${panel.label} powerup`;
    case "airborne":
      return `Use ${panel.label} while airborne`;
    case "refresh":
      return `${panel.label} used; refreshes on landing`;
    case "activate":
      return panel.hasPowerup
        ? `Activate ${panel.label} powerup`
        : panel.label;
  }
}

type PowerupProgressBarProps = {
  progress: number;
};

function PowerupProgressBar({ progress }: PowerupProgressBarProps) {
  return (
    <div
      className="game-powerup-progress"
      role="progressbar"
      aria-label="Powerup generation progress"
      aria-valuemin={0}
      aria-valuemax={1}
      aria-valuenow={progress}
    >
      <div
        className="game-powerup-progress-fill"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
