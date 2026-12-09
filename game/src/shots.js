// Screenshot shots for Neon Nova Pinball: the game renders its own states
// deterministically from the URL, so the screenshots are real renders of the
// game's code in a browser, never edited or composited. ?shot=start shows the
// title over a live table, ?shot=play a mid-game rally, ?shot=multiball three
// balls with the jackpot lit, ?shot=end the game-over screen. ?seed= fixes
// the randomness so a shot renders the same way every time.
import { mulberry32 } from './random.js';
import { BALL } from './config.js';

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  return {
    name: params.get('shot') || '',
    seed: Number(params.get('seed') || '1'),
  };
}

export function applyShot(world, name, seed) {
  const random = mulberry32(seed);
  const s = world.state;
  if (name === 'play') {
    world.startGame();
    s.score = 247500;
    s.highScore = 512000;
    s.letters.N = true;
    s.letters.O = true;
    s.combo = 3;
    s.comboTimer = 2.5;
    s.ballsLeft = 2;
    s.ballSaveUntil = -1;
    s.rampHits = 2;
    s.bumperFlash[1] = 0.15;
    s.banks.L = [true, true, false];
    const ball = s.balls[0];
    ball.mode = 'play';
    ball.x = 285;
    ball.y = 210;
    ball.vx = -180 + random() * 120;
    ball.vy = 320;
    s.banner = '';
    s.bannerTimer = 0;
    return;
  }
  if (name === 'multiball') {
    world.startGame();
    s.score = 812000;
    s.highScore = 812000;
    s.multiball = true;
    s.jackpotLit = true;
    s.letters.N = true;
    s.letters.O = true;
    s.letters.V = true;
    s.letters.A = true;
    s.novaUntil = s.elapsed + 12;
    s.combo = 5;
    s.comboTimer = 2.5;
    s.ballsLeft = 2;
    s.ballSaveUntil = -1;
    s.bumperFlash[0] = 0.15;
    s.bumperFlash[2] = 0.15;
    s.jackpotFlash = 0.3;
    const spots = [
      { x: 220, y: 300, vx: 240, vy: -180 },
      { x: 350, y: 240, vx: -260, vy: 140 },
      { x: 280, y: 430, vx: 120, vy: -320 },
    ];
    s.balls = spots.map((p) => ({
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      radius: BALL.radius,
      mode: 'play',
      rampT: 0,
      rampSpeed: 0,
    }));
    s.banner = 'MULTIBALL!';
    s.bannerTimer = 2;
    return;
  }
  if (name === 'end') {
    world.startGame();
    s.score = 1240000;
    s.highScore = 1240000;
    s.ballsLeft = 0;
    s.balls = [];
    s.screen = 'gameover';
    s.attract = false;
    return;
  }
  // 'start' and anything else: the title screen over the attract table.
}
