// Headless play-test for Neon Nova Pinball: runs the world with no DOM and
// checks the game actually plays — balls launch, bumpers score, the ramp
// rides, balls drain, and nothing produces NaN or escapes the table.
// Usage: node test-world.mjs
import { createWorld, EVENT_BUMPER, EVENT_RAMP, EVENT_DRAIN, EVENT_OVER } from './src/world.js';
import { mulberry32 } from './src/random.js';

const random = mulberry32(42);
const world = createWorld(random);
const input = { left: false, right: false, plungerHold: false, plungerTap: false };

function assert(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exitCode = 1;
  } else {
    console.log(`ok: ${msg}`);
  }
}

world.startGame();
assert(world.state.screen === 'playing', 'game starts in playing screen');
assert(world.state.balls.length === 1 && world.state.balls[0].mode === 'ready', 'one ball ready on the plunger');

// Launch at full power and play for 90 simulated seconds with a simple bot:
// flip when the ball is low and falling, relaunch when a ball is ready.
let events = 0;
let bumpers = 0;
let drains = 0;
let launched = 0;
let nanSeen = false;
let escaped = false;
for (let step = 0; step < 90 * 60; step += 1) {
  const s = world.state;
  const ball = s.balls.find((b) => b.mode === 'play');
  if (s.balls.some((b) => b.mode === 'ready')) {
    input.plungerHold = step % 90 < 45;
    input.plungerTap = step % 90 === 45;
    if (input.plungerTap) launched += 1;
  } else {
    input.plungerHold = false;
    input.plungerTap = false;
  }
  if (ball) {
    input.left = ball.x < 280 && ball.y > 470 && ball.vy > 0;
    input.right = ball.x >= 280 && ball.y > 470 && ball.vy > 0;
  } else {
    input.left = false;
    input.right = false;
  }
  const ev = world.step(1 / 60, input);
  events |= ev;
  if (ev & EVENT_BUMPER) bumpers += 1;
  if (ev & EVENT_DRAIN) drains += 1;
  for (const b of s.balls) {
    if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || !Number.isFinite(b.vx) || !Number.isFinite(b.vy)) nanSeen = true;
    if (b.x < -40 || b.x > 600 || b.y < -40 || b.y > 760) escaped = true;
  }
  if (s.screen === 'gameover') break;
}
assert(launched >= 1, `launched at least once (launched=${launched})`);
assert(bumpers >= 1, `bumpers hit at least once (bumpers=${bumpers})`);
assert(drains >= 1, `at least one ball drained (drains=${drains})`);
assert(!nanSeen, 'no NaN in any ball');
assert(!escaped, 'no ball escaped the table bounds');
assert(world.state.score > 0, `score is positive (score=${world.state.score})`);
console.log(`final: score=${world.state.score} ballsLeft=${world.state.ballsLeft} screen=${world.state.screen}`);

// Ramp ride: put a fast ball into the mouth and check it rides and exits.
const w2 = createWorld(mulberry32(7));
w2.startGame();
const rb = w2.state.balls[0];
rb.mode = 'play';
rb.x = 60;
rb.y = 280;
rb.vx = -50;
rb.vy = -500;
let rode = false;
let exited = false;
for (let i = 0; i < 600; i += 1) {
  w2.step(1 / 60, { left: false, right: false, plungerHold: false, plungerTap: false });
  if (rb.mode === 'ramp') rode = true;
  if (rode && rb.mode === 'play') {
    exited = true;
    break;
  }
}
assert(rode, 'fast ball into the ramp mouth latches onto the ramp');
assert(exited, 'ramp ride ends with the ball released back into play');
assert(w2.state.rampHits === 1, `ramp hit counted (rampHits=${w2.state.rampHits})`);
console.log('done');
