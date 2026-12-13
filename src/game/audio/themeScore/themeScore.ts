import type { GameThemeId } from "../../theme/themeCatalog/themeCatalog";

/**
 * Browser-synthesized loops and effect recipes.
 * Notes are MIDI numbers so each theme can be retuned without audio files.
 */
export const SOUND_EFFECTS = [
  "landing",
  "spring",
  "shoot",
  "shootBig",
  "pickup",
  "shrinkDown",
  "shrinkUp",
  "slowMoOn",
  "slowMoOff",
  "armorOn",
  "armorHit",
  "doubleJump",
  "bigShotOn",
  "rocketOn",
  "gameOver",
  "ascension",
] as const;

export type SoundEffectId = (typeof SOUND_EFFECTS)[number];

export type ScoreNote = {
  midi: number | null;
  beats: number;
};

export type MusicScore = {
  bpm: number;
  waveform: OscillatorType;
  filterHz: number;
  leadGain: number;
  bassGain: number;
  /** Fraction of each beat that stays audible. Lower values sound bouncier. */
  hold: number;
  lead: readonly ScoreNote[];
  bass: readonly ScoreNote[];
};

export type ThemeTimbre = {
  pitch: number;
  waveform: OscillatorType;
  filterHz: number;
};

export type ToneRecipe = {
  frequency: number;
  duration: number;
  waveform: OscillatorType;
  gain: number;
  filterHz: number;
  slideTo?: number;
  delay: number;
};

export type LoopCursor = {
  leadIndex: number;
  bassIndex: number;
  leadTime: number;
  bassTime: number;
};

export type TimedTone = ToneRecipe & {
  startTime: number;
};

const THEME_TIMBRES: Record<GameThemeId, ThemeTimbre> = {
  classic: { pitch: 1, waveform: "square", filterHz: 1600 },
  neon: { pitch: 1.12, waveform: "sawtooth", filterHz: 900 },
  ocean: { pitch: 0.9, waveform: "sine", filterHz: 800 },
  clear: { pitch: 1.05, waveform: "triangle", filterHz: 2200 },
  clover: { pitch: 0.96, waveform: "triangle", filterHz: 1100 },
  petal: { pitch: 1.08, waveform: "sine", filterHz: 1500 },
};

function note(midi: number | null, beats = 1): ScoreNote {
  return { midi, beats };
}

export const MENU_SCORE: MusicScore = {
  bpm: 52,
  waveform: "sine",
  filterHz: 420,
  leadGain: 0.018,
  bassGain: 0.01,
  hold: 0.96,
  lead: [
    note(60, 6),
    note(null, 2),
    note(64, 6),
    note(null, 2),
  ],
  bass: [note(48, 8), note(43, 8)],
};

export const THEME_SCORES: Record<GameThemeId, MusicScore> = {
  classic: {
    bpm: 136,
    waveform: "square",
    filterHz: 1600,
    leadGain: 0.04,
    bassGain: 0.03,
    hold: 0.42,
    lead: [
      note(72), note(76), note(79), note(81),
      note(79), note(76), note(74), note(72),
      note(76), note(79), note(81), note(84),
      note(81), note(79), note(76), note(72),
    ],
    bass: [
      note(48, 2), note(48, 2), note(43, 2), note(43, 2),
      note(45, 2), note(45, 2), note(43, 2), note(48, 2),
    ],
  },
  neon: {
    bpm: 164,
    waveform: "sawtooth",
    filterHz: 720,
    leadGain: 0.045,
    bassGain: 0.03,
    hold: 0.62,
    lead: [
      note(57), note(60), note(64), note(67),
      note(65), note(64), note(60), note(57),
      note(60), note(63), note(65), note(67),
      note(64), note(60), note(57), note(64),
    ],
    bass: [
      note(45, 2), note(40, 2), note(41, 2), note(40, 2),
      note(45, 2), note(44, 2), note(41, 2), note(40, 2),
    ],
  },
  ocean: {
    bpm: 78,
    waveform: "sine",
    filterHz: 780,
    leadGain: 0.07,
    bassGain: 0.045,
    hold: 0.92,
    lead: [
      note(62), note(66), note(69), note(73),
      note(71), note(69), note(66), note(62),
      note(64), note(67), note(71), note(74),
      note(73), note(69), note(66), note(62),
    ],
    bass: [note(38, 4), note(43, 4), note(45, 4), note(38, 4)],
  },
  clear: {
    bpm: 124,
    waveform: "triangle",
    filterHz: 2400,
    leadGain: 0.055,
    bassGain: 0.035,
    hold: 0.5,
    lead: [
      note(67), note(71), note(74), note(79),
      note(78), note(74), note(71), note(67),
      note(72), note(76), note(79), note(84),
      note(83), note(79), note(76), note(74),
    ],
    bass: [
      note(43, 2), note(50, 2), note(52, 2), note(47, 2),
      note(48, 2), note(43, 2), note(45, 2), note(50, 2),
    ],
  },
  clover: {
    bpm: 102,
    waveform: "triangle",
    filterHz: 1100,
    leadGain: 0.06,
    bassGain: 0.04,
    hold: 0.78,
    lead: [
      note(65), note(69), note(72), note(69),
      note(67), note(65), note(62), note(60),
      note(65), note(67), note(69), note(72),
      note(74), note(72), note(69), note(65),
    ],
    bass: [note(41, 4), note(48, 4), note(46, 4), note(41, 4)],
  },
  petal: {
    bpm: 108,
    waveform: "sine",
    filterHz: 1500,
    leadGain: 0.065,
    bassGain: 0.04,
    hold: 0.7,
    lead: [
      note(64), note(68), note(71),
      note(73), note(71), note(68),
      note(69), note(66), note(68),
      note(64), note(59), note(64),
    ],
    bass: [note(40, 3), note(45, 3), note(42, 3), note(40, 3)],
  },
};

export function getThemeScore(themeId: GameThemeId): MusicScore {
  return THEME_SCORES[themeId];
}

export function getThemeTimbre(themeId: GameThemeId): ThemeTimbre {
  return THEME_TIMBRES[themeId];
}

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function totalBeats(notes: readonly ScoreNote[]): number {
  return notes.reduce((sum, entry) => sum + entry.beats, 0);
}

export function createLoopCursor(startTime: number): LoopCursor {
  return {
    leadIndex: 0,
    bassIndex: 0,
    leadTime: startTime,
    bassTime: startTime,
  };
}

export function scheduleScoreWindow(
  score: MusicScore,
  cursor: LoopCursor,
  untilTime: number,
): { cursor: LoopCursor; tones: TimedTone[] } {
  if (score.lead.length === 0) return { cursor, tones: [] };

  const tones: TimedTone[] = [];
  const beatSeconds = 60 / score.bpm;
  let leadIndex = cursor.leadIndex;
  let bassIndex = cursor.bassIndex;
  let leadTime = cursor.leadTime;
  let bassTime = cursor.bassTime;

  while (leadTime < untilTime) {
    const entry = score.lead[leadIndex];
    if (!entry || entry.beats <= 0) break;

    if (entry.midi !== null) {
      tones.push(scoreTone(score, entry.midi, leadTime, entry.beats * beatSeconds, false));
    }

    leadTime += entry.beats * beatSeconds;
    leadIndex = (leadIndex + 1) % score.lead.length;
  }

  while (score.bass.length > 0 && bassTime < untilTime) {
    const entry = score.bass[bassIndex];
    if (!entry || entry.beats <= 0) break;

    if (entry.midi !== null) {
      tones.push(scoreTone(score, entry.midi, bassTime, entry.beats * beatSeconds, true));
    }

    bassTime += entry.beats * beatSeconds;
    bassIndex = (bassIndex + 1) % score.bass.length;
  }

  return {
    cursor: { leadIndex, bassIndex, leadTime, bassTime },
    tones,
  };
}

export function createEffectRecipes(
  effect: SoundEffectId,
  timbre: ThemeTimbre,
): ToneRecipe[] {
  switch (effect) {
    case "landing":
      return [tone(timbre, 196, 0.045, 0.03, { waveform: "triangle", filterHz: 900 })];
    case "spring":
      return [tone(timbre, 170, 0.2, 0.1, { waveform: "sine", slideTo: 680, filterHz: 1400 })];
    case "shoot":
      return [
        tone(timbre, 520, 0.04, 0.05, { waveform: "square" }),
        tone(timbre, 980, 0.06, 0.06, { waveform: "square", delay: 0.03 }),
      ];
    case "shootBig":
      return [tone(timbre, 160, 0.14, 0.1, { waveform: "sawtooth", slideTo: 70, filterHz: 500 })];
    case "pickup":
      return [
        tone(timbre, 523, 0.09, 0.07, { waveform: "triangle" }),
        tone(timbre, 784, 0.12, 0.07, { waveform: "triangle", delay: 0.08 }),
      ];
    case "shrinkDown":
      return [tone(timbre, 640, 0.16, 0.07, { waveform: "triangle", slideTo: 180 })];
    case "shrinkUp":
      return [tone(timbre, 180, 0.16, 0.07, { waveform: "triangle", slideTo: 640 })];
    case "slowMoOn":
      return [tone(timbre, 480, 0.32, 0.07, { waveform: "sine", slideTo: 120, filterHz: 800 })];
    case "slowMoOff":
      return [tone(timbre, 140, 0.22, 0.07, { waveform: "sine", slideTo: 520 })];
    case "armorOn":
      return [
        tone(timbre, 196, 0.12, 0.08, { waveform: "square" }),
        tone(timbre, 311, 0.14, 0.06, { waveform: "square", delay: 0.04 }),
      ];
    case "armorHit":
      return [tone(timbre, 98, 0.1, 0.11, { waveform: "square", slideTo: 60, filterHz: 400 })];
    case "doubleJump":
      return [tone(timbre, 740, 0.08, 0.07, { waveform: "triangle", slideTo: 980 })];
    case "bigShotOn":
      return [tone(timbre, 220, 0.16, 0.09, { waveform: "sawtooth", slideTo: 90, filterHz: 600 })];
    case "rocketOn":
      return [tone(timbre, 120, 0.24, 0.08, { waveform: "sawtooth", slideTo: 540, filterHz: 900 })];
    case "gameOver":
      return [494, 392, 330, 247].map((frequency, index) =>
        tone(timbre, frequency, index === 3 ? 0.45 : 0.18, 0.09, {
          waveform: "triangle",
          delay: index * 0.16,
        }),
      );
    case "ascension":
      return [523, 659, 784, 1046].map((frequency, index) =>
        tone(timbre, frequency, 0.22, 0.07, {
          waveform: "triangle",
          delay: index * 0.09,
        }),
      );
  }
}

export function getEffectDuration(
  effect: SoundEffectId,
  timbre: ThemeTimbre,
): number {
  return createEffectRecipes(effect, timbre).reduce(
    (max, recipe) => Math.max(max, recipe.delay + recipe.duration),
    0,
  );
}

export function getRocketHumFrequency(timbre: ThemeTimbre): number {
  return 55 * timbre.pitch;
}

function scoreTone(
  score: MusicScore,
  midi: number,
  startTime: number,
  beatSpan: number,
  bass: boolean,
): TimedTone {
  return {
    frequency: midiToFrequency(midi),
    duration: beatSpan * score.hold,
    waveform: bass ? "sine" : score.waveform,
    gain: bass ? score.bassGain : score.leadGain,
    filterHz: bass ? Math.min(score.filterHz, 500) : score.filterHz,
    delay: 0,
    startTime,
  };
}

function tone(
  timbre: ThemeTimbre,
  frequency: number,
  duration: number,
  gain: number,
  options?: Partial<Pick<ToneRecipe, "waveform" | "slideTo" | "delay" | "filterHz">>,
): ToneRecipe {
  return {
    frequency: frequency * timbre.pitch,
    duration,
    waveform: options?.waveform ?? timbre.waveform,
    gain,
    filterHz: options?.filterHz ?? timbre.filterHz,
    slideTo:
      options?.slideTo === undefined ? undefined : options.slideTo * timbre.pitch,
    delay: options?.delay ?? 0,
  };
}
