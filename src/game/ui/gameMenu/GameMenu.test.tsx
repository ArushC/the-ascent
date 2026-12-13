import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { GameControls } from "../../Game";
import { DAILY_CHALLENGE_ENABLED } from "../../dailyChallenge/dailyChallengeEnabled/dailyChallengeEnabled";
import type { DailyChallengeLoadState } from "../../dailyChallenge/useDailyChallenge/useDailyChallenge";
import { createFallbackChallenge } from "../../../../server/dailyChallenge/fallbackChallenge/FallbackChallenge.ts";
import { GameMenu } from "./GameMenu";

const TEST_CHALLENGE_DATE = "2026-07-17";

const CONTROLS: GameControls = {
  beginRun: vi.fn(),
  beginDailyRun: vi.fn(),
  pause: vi.fn(),
  resume: vi.fn(),
  restart: vi.fn(),
  returnHome: vi.fn(),
  toggleHelp: vi.fn(),
  closeHelp: vi.fn(),
  activatePowerup: vi.fn(),
};

describe("GameMenu theme selector", () => {
  it("renders theme options on the ready menu", () => {
    const markup = renderReadyMenu({
      status: "loading",
      challenge: null,
      error: null,
    });

    expect(markup).toContain("Theme");
    expect(markup).toContain("Paper Arcade");
    expect(markup).toContain("Cyber Void");
    expect(markup).toContain("Coral Reef");
    expect(markup).toContain("Clear Sky");
    expect(markup).toContain("Clover Field");
    expect(markup).toContain("Petal Court");
    expect(markup).toContain("Music On");
    expect(markup).toContain("Start");
    expect(markup).toContain("Help");
    expect(markup.includes("Daily Challenge")).toBe(DAILY_CHALLENGE_ENABLED);
    expect(markup.match(/class="theme-selector-swatch"/g)?.length).toBe(72);
  });

  it("shows when music is off", () => {
    const markup = renderToStaticMarkup(
      <GameMenu
        phase="paused"
        score={0}
        controls={CONTROLS}
        leaderboard={{ status: "idle", entries: [] }}
        dailyChallengeState={{ status: "loading", challenge: null, error: null }}
        runMode="classic"
        leaderboardTitle="Your Top Scores"
        selectedThemeId="classic"
        onThemeSelect={vi.fn()}
        musicEnabled={false}
        onToggleMusic={vi.fn()}
      />,
    );

    expect(markup).toContain("Music Off");
    expect(markup).toContain('aria-pressed="false"');
  });
});

describe("GameMenu daily challenge CTA", () => {
  it("hides Daily Challenge while the feature is off", () => {
    const challenge = createFallbackChallenge(TEST_CHALLENGE_DATE);
    const ready = renderReadyMenu(
      {
        status: "error",
        challenge: null,
        error: new Error("offline"),
      },
      false,
    );
    const paused = renderToStaticMarkup(
      <GameMenu
        phase="paused"
        score={0}
        controls={CONTROLS}
        leaderboard={{ status: "idle", entries: [] }}
        dailyChallengeState={{ status: "loaded", challenge, error: null }}
        dailyChallengeEnabled={false}
        runMode="daily"
        leaderboardTitle="Your Top Scores"
        selectedThemeId="classic"
        onThemeSelect={vi.fn()}
        musicEnabled
        onToggleMusic={vi.fn()}
      />,
    );

    expect(ready).toContain("Start");
    expect(ready).toContain("Help");
    expect(ready).not.toContain("Daily Challenge");
    expect(ready).not.toContain("Daily challenge unavailable.");
    expect(paused).not.toContain(challenge.title);
    expect(paused).not.toContain("than normal.");
  });

  it("disables Daily Challenge until the challenge loads", () => {
    const markup = renderReadyMenu(
      {
        status: "loading",
        challenge: null,
        error: null,
      },
      true,
    );

    expect(markup).toContain("Daily Challenge");
    expect(markup).toContain("disabled");
  });

  it("keeps loaded daily details out of the home menu body", () => {
    const challenge = createFallbackChallenge(TEST_CHALLENGE_DATE);
    const markup = renderReadyMenu(
      {
        status: "loaded",
        challenge,
        error: null,
      },
      true,
    );

    expect(markup).not.toContain(challenge.title);
    expect(markup).not.toContain("disabled");
  });

  it("uses clear unavailable copy when the daily request fails", () => {
    const markup = renderReadyMenu(
      {
        status: "error",
        challenge: null,
        error: new Error("offline"),
      },
      true,
    );

    expect(markup).toContain("Daily challenge unavailable.");
  });

  it("adds a vs-normal hint to paused daily challenge copy", () => {
    const challenge = createFallbackChallenge(TEST_CHALLENGE_DATE);
    const markup = renderToStaticMarkup(
      <GameMenu
        phase="paused"
        score={0}
        controls={CONTROLS}
        leaderboard={{ status: "idle", entries: [] }}
        dailyChallengeState={{ status: "loaded", challenge, error: null }}
        dailyChallengeEnabled
        runMode="daily"
        leaderboardTitle="Your Top Scores"
        selectedThemeId="classic"
        onThemeSelect={vi.fn()}
        musicEnabled
        onToggleMusic={vi.fn()}
      />,
    );

    expect(markup).toContain("than normal.");
  });
});

function renderReadyMenu(
  dailyChallengeState: DailyChallengeLoadState,
  dailyChallengeEnabled = DAILY_CHALLENGE_ENABLED,
): string {
  return renderToStaticMarkup(
    <GameMenu
      phase="ready"
      score={0}
      controls={CONTROLS}
      leaderboard={{ status: "idle", entries: [] }}
      dailyChallengeState={dailyChallengeState}
      dailyChallengeEnabled={dailyChallengeEnabled}
      runMode="classic"
      leaderboardTitle="Your Top Scores"
      selectedThemeId="classic"
      onThemeSelect={vi.fn()}
      musicEnabled
      onToggleMusic={vi.fn()}
    />,
  );
}
