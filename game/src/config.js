// Tuning for Neon Nova Pinball: every number the table, the physics and the
// scoring share. World units are pixels inside the playfield box; the renderer
// scales that box onto the canvas. One place to tune the game, no magic numbers
// scattered through the world or the renderer.
export const FIELD = {
  width: 560,
  height: 680,
  wall: 14,
  topY: 16,
};

export const BALL = {
  radius: 11,
  gravity: 950,
  maxSpeed: 1500,
  restitution: 0.42,
  plungerMin: 620,
  plungerMax: 1500,
};

export const FLIPPER = {
  length: 90,
  restLeft: 0.52,
  activeLeft: -0.62,
  restRight: Math.PI - 0.52,
  activeRight: Math.PI + 0.62,
  swingSeconds: 0.07,
  returnSeconds: 0.16,
  power: 1350,
};

export const PLUNGER = {
  x: 530,
  restY: 648,
  chargeRate: 1.6,
};

export const SCORE = {
  bumper: 1000,
  sling: 500,
  target: 2500,
  lane: 5000,
  orbit: 5000,
  ramp: 25000,
  skill: 50000,
  jackpot: 250000,
  novaBonus: 100000,
  extraBallAt: 500000,
};

export const GAME = {
  ballsPerGame: 3,
  ballSaveSeconds: 12,
  novaSeconds: 20,
  comboWindow: 3,
  comboMax: 5,
  rampHitsForMultiball: 3,
  multiballBalls: 3,
};

export const LETTERS = ['N', 'O', 'V', 'A'];
