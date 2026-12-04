// Tuning and layout — one tiny job: every number the game balances on.
// Nothing here reads the DOM or the clock; the self-test imports it directly.
export const VIEW = { w: 1280, h: 800 };

export const LANES = [232, 392, 552];
export const RIVER = { top: 150, bottom: 640 };

export const HERON_X = 1215;
export const STRIKE_ZONE = { min: 1000, max: 1195 };

export const TUNING = {
  feathers: 3,
  rhymesPerRound: 5,
  maxChain: 5,
  fishSpeedBase: 55,
  fishSpeedPerRound: 8,
  spawnIntervalBase: 0.95,
  spawnIntervalMin: 0.55,
  sharkFromRound: 3,
  sharkInterval: 22,
  sharkSpeed: 195,
  roundTimeBase: 60,
  roundTimeMin: 40,
  // Points are scaled so a real game lands in the arcade range: a perfect
  // game tops out near 2,150,000, a strong one beats the 1,180,000 hi-score.
  rhymePoints: 5000,
  goldenPoints: 15000,
  sharkPoints: 25000,
  roundBonus: 25000,
  strikeAnimSeconds: 0.18,
  roundEndPauseSeconds: 1.5,
  hiScoreStart: 1180000,
};

export const FISH_COLORS = ['#ff8a65', '#4db6ac', '#ba68c8', '#fff176', '#f06292', '#64b5f6', '#aed581'];
export const FISH_DARK = ['#e64a19', '#00796b', '#7b1fa2', '#f9a825', '#c2185b', '#1565c0', '#689f38'];
