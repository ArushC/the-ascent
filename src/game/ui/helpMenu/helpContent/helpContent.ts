export type HelpSection = {
  title: string;
  lines: string[];
};

export const HELP_SECTIONS: HelpSection[] = [
  {
    title: "How to play",
    lines: [
      "Keep bouncing up. Don't fall.",
      "Grab stars for powerups.",
      "New powerups replace old ones.",
      "Press E or tap the powerup chip to use it.",
    ],
  },
  {
    title: "Controls",
    lines: [
      "Move left: A or Left",
      "Move right: D or Right",
      "Shoot: Space (Disabled with Armor/Rocket)",
      "Mobile: Tilt to steer and tap the playfield to shoot",
      "If tilt is unavailable, drag to steer",
      "Pause: P or Esc",
      "Help: H",
    ],
  },
];
