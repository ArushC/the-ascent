import { describe, expect, it } from "vitest";
import { THEME_OPTIONS, type GameThemeId } from "../../theme/themeCatalog/themeCatalog";
import {
  createEffectRecipes,
  createLoopCursor,
  getThemeScore,
  getThemeTimbre,
  MENU_SCORE,
  midiToFrequency,
  scheduleScoreWindow,
  SOUND_EFFECTS,
  THEME_SCORES,
  totalBeats,
  type MusicScore,
} from "./themeScore";

describe("theme scores", () => {
  it("converts middle A to 440 Hz", () => {
    expect(midiToFrequency(69)).toBe(440);
  });

  it("gives every theme a looping tune with a matching menu tune", () => {
    expect(Object.keys(THEME_SCORES).sort()).toEqual(
      THEME_OPTIONS.map((option) => option.id).sort(),
    );
    expect(totalBeats(MENU_SCORE.lead)).toBe(totalBeats(MENU_SCORE.bass));
    expect(MENU_SCORE.bpm).toBeLessThan(70);
    expect(MENU_SCORE.waveform).toBe("sine");
    expect(MENU_SCORE.leadGain).toBeLessThan(0.03);
    expect(MENU_SCORE.lead.some((entry) => entry.midi === null)).toBe(true);

    for (const option of THEME_OPTIONS) {
      const score = getThemeScore(option.id);
      expect(totalBeats(score.lead)).toBe(totalBeats(score.bass));
      expect(score.lead.length).toBeGreaterThan(0);
      expect(score.bpm).toBeGreaterThan(0);
      expect(score.hold).toBeGreaterThan(0);
      expect(score.hold).toBeLessThanOrEqual(1);
      for (const entry of [...score.lead, ...score.bass]) {
        expect(entry.beats).toBeGreaterThan(0);
        if (entry.midi !== null) {
          expect(entry.midi).toBeGreaterThanOrEqual(24);
          expect(entry.midi).toBeLessThanOrEqual(96);
        }
      }
    }
  });

  it("matches each theme's look with tempo and tone", () => {
    expect(getThemeScore("classic").waveform).toBe("square");
    expect(getThemeScore("classic").bpm).toBeGreaterThan(getThemeScore("ocean").bpm);
    expect(getThemeScore("neon").waveform).toBe("sawtooth");
    expect(getThemeScore("neon").bpm).toBeGreaterThan(getThemeScore("classic").bpm);
    expect(getThemeScore("ocean").waveform).toBe("sine");
    expect(getThemeScore("ocean").bpm).toBeLessThan(100);
    expect(getThemeScore("clear").waveform).toBe("triangle");
    expect(getThemeScore("clover").waveform).toBe("triangle");
    expect(getThemeScore("petal").waveform).toBe("sine");
    expect(getThemeTimbre("neon").pitch).toBeGreaterThan(getThemeTimbre("ocean").pitch);
  });

  it("schedules the melody in order and then loops", () => {
    const score: MusicScore = {
      bpm: 60,
      waveform: "square",
      filterHz: 1000,
      leadGain: 0.1,
      bassGain: 0.05,
      hold: 0.5,
      lead: [
        { midi: 69, beats: 1 },
        { midi: null, beats: 1 },
      ],
      bass: [{ midi: 45, beats: 2 }],
    };

    const first = scheduleScoreWindow(score, createLoopCursor(10), 11);
    const lead = first.tones.filter((tone) => tone.waveform === "square");
    const bass = first.tones.filter((tone) => tone.waveform === "sine");

    expect(lead).toHaveLength(1);
    expect(lead[0]?.frequency).toBe(440);
    expect(lead[0]?.startTime).toBe(10);
    expect(lead[0]?.duration).toBe(0.5);
    expect(bass).toHaveLength(1);
    expect(bass[0]?.startTime).toBe(10);

    const second = scheduleScoreWindow(score, first.cursor, 12);
    expect(second.tones.filter((tone) => tone.waveform === "square")).toHaveLength(0);

    const third = scheduleScoreWindow(score, second.cursor, 13);
    const looped = third.tones.filter((tone) => tone.waveform === "square");
    expect(looped).toHaveLength(1);
    expect(looped[0]?.startTime).toBe(12);
    expect(looped[0]?.frequency).toBe(440);
  });
});

describe("effect recipes", () => {
  const classic = getThemeTimbre("classic");

  it("builds a recipe for every effect", () => {
    for (const effect of SOUND_EFFECTS) {
      expect(createEffectRecipes(effect, classic).length).toBeGreaterThan(0);
    }
  });

  it("keeps landings quieter than springs and big shots lower than shots", () => {
    const landing = createEffectRecipes("landing", classic)[0];
    const spring = createEffectRecipes("spring", classic)[0];
    const shoot = createEffectRecipes("shoot", classic)[0];
    const shootBig = createEffectRecipes("shootBig", classic)[0];

    expect(landing?.gain).toBeLessThan(spring?.gain ?? 0);
    expect(spring?.slideTo ?? 0).toBeGreaterThan(spring?.frequency ?? 0);
    expect(shootBig?.frequency).toBeLessThan(shoot?.frequency ?? 0);
  });

  it("slides shrink and slow-mo in opposite directions", () => {
    const shrinkDown = createEffectRecipes("shrinkDown", classic)[0];
    const shrinkUp = createEffectRecipes("shrinkUp", classic)[0];
    const slowOn = createEffectRecipes("slowMoOn", classic)[0];
    const slowOff = createEffectRecipes("slowMoOff", classic)[0];

    expect(shrinkDown?.slideTo ?? 0).toBeLessThan(shrinkDown?.frequency ?? 0);
    expect(shrinkUp?.slideTo ?? 0).toBeGreaterThan(shrinkUp?.frequency ?? 0);
    expect(slowOn?.slideTo ?? 0).toBeLessThan(slowOn?.frequency ?? 0);
    expect(slowOff?.slideTo ?? 0).toBeGreaterThan(slowOff?.frequency ?? 0);
  });

  it("descends on game over and rises on ascension", () => {
    const gameOver = createEffectRecipes("gameOver", classic);
    const ascension = createEffectRecipes("ascension", classic);

    expect(gameOver.map((tone) => tone.frequency)).toEqual(
      [...gameOver.map((tone) => tone.frequency)].sort((a, b) => b - a),
    );
    expect(ascension.map((tone) => tone.frequency)).toEqual(
      [...ascension.map((tone) => tone.frequency)].sort((a, b) => a - b),
    );
  });

  it("pitches the same effect with the theme", () => {
    const classicLanding = createEffectRecipes("landing", classic)[0];
    const neonLanding = createEffectRecipes("landing", getThemeTimbre("neon"))[0];

    expect(neonLanding?.frequency).toBeGreaterThan(classicLanding?.frequency ?? 0);
  });
});

describe("theme score ids", () => {
  it("returns the score for a theme id", () => {
    const themeId: GameThemeId = "petal";

    expect(getThemeScore(themeId)).toBe(THEME_SCORES.petal);
  });
});
