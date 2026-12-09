// The world of Neon Nova Pinball: game state and one fixed step of it. No
// drawing and no browser here, only the ball, the flippers, the table and the
// score. step() returns what happened as bit flags so the caller can flash,
// sound and banner without the world knowing about screens or sound.
import { BALL, FLIPPER, GAME, LETTERS, PLUNGER, SCORE } from './config.js';
import { collideCircle, collideSegment, clampSpeed, inCircle } from './physics.js';
import {
  BUMPERS,
  FLIPPERS,
  JACKPOT,
  LANES,
  ORBITS,
  POSTS,
  RAMP,
  SLINGS,
  TABLE,
  TARGETS,
  WALLS,
  rampPoint,
  rampTangent,
  slingSegments,
  targetSegment,
} from './table.js';

export const EVENT_NONE = 0;
export const EVENT_BUMPER = 1;
export const EVENT_SLING = 2;
export const EVENT_TARGET = 4;
export const EVENT_LANE = 8;
export const EVENT_ORBIT = 16;
export const EVENT_RAMP = 32;
export const EVENT_JACKPOT = 64;
export const EVENT_DRAIN = 128;
export const EVENT_LAUNCH = 256;
export const EVENT_NOVA = 512;
export const EVENT_MULTIBALL = 1024;
export const EVENT_SAVE = 2048;
export const EVENT_EXTRA = 4096;
export const EVENT_OVER = 8192;
export const EVENT_SKILL = 16384;
export const EVENT_FLIP = 32768;
export const EVENT_BANK = 65536;

const SUBSTEPS = 4;

export function createWorld(random) {
  const state = {
    screen: 'title',
    score: 0,
    highScore: 0,
    ballsLeft: GAME.ballsPerGame,
    balls: [],
    combo: 1,
    comboTimer: 0,
    letters: { N: false, O: false, V: false, A: false },
    banks: { L: [false, false, false], R: [false, false, false] },
    rampHits: 0,
    multiball: false,
    jackpotLit: false,
    jackpotCooldown: 0,
    ballSaveUntil: 0,
    novaUntil: 0,
    elapsed: 0,
    launchTime: -99,
    extraBallGiven: false,
    banner: '',
    bannerTimer: 0,
    bumperFlash: [0, 0, 0],
    slingFlash: [0, 0],
    targetFlash: [0, 0, 0, 0, 0, 0],
    jackpotFlash: 0,
    laneFlash: [0, 0, 0, 0],
    shake: 0,
    attract: true,
  };

  const flippers = {
    left: { angle: FLIPPER.restLeft, pressed: false, omega: 0 },
    right: { angle: FLIPPER.restRight, pressed: false, omega: 0 },
  };

  const plunger = { charge: 0, charging: false };

  function makeBall(x, y) {
    return { x, y, vx: 0, vy: 0, radius: BALL.radius, mode: 'ready', rampT: 0, rampSpeed: 0 };
  }

  function readyBall() {
    state.balls = [makeBall(PLUNGER.x, PLUNGER.restY - BALL.radius)];
  }

  function resetGame() {
    state.score = 0;
    state.ballsLeft = GAME.ballsPerGame;
    state.combo = 1;
    state.comboTimer = 0;
    state.letters = { N: false, O: false, V: false, A: false };
    state.banks = { L: [false, false, false], R: [false, false, false] };
    state.rampHits = 0;
    state.multiball = false;
    state.jackpotLit = false;
    state.extraBallGiven = false;
    state.novaUntil = 0;
    state.banner = '';
    state.bannerTimer = 0;
    readyBall();
  }

  function startGame() {
    resetGame();
    state.screen = 'playing';
    state.attract = false;
  }

  function showBanner(text, seconds) {
    state.banner = text;
    state.bannerTimer = seconds;
  }

  function multiplier() {
    return state.combo * (state.elapsed < state.novaUntil ? 2 : 1);
  }

  function addScore(base, x, y) {
    const pts = base * multiplier();
    state.score += pts;
    if (!state.extraBallGiven && state.score >= SCORE.extraBallAt) {
      state.extraBallGiven = true;
      state.ballsLeft += 1;
      showBanner('EXTRA BALL!', 2.5);
      return EVENT_EXTRA;
    }
    return EVENT_NONE;
  }

  function bumpCombo() {
    state.combo = Math.min(GAME.comboMax, state.combo + 1);
    state.comboTimer = GAME.comboWindow;
  }

  function flipperSegment(side) {
    const f = flippers[side];
    const p = FLIPPERS[side];
    const tipX = p.px + FLIPPER.length * Math.cos(f.angle);
    const tipY = p.py + FLIPPER.length * Math.sin(f.angle);
    return { ax: p.px, ay: p.py, bx: tipX, by: tipY };
  }

  function flipperSurfaceVel(side, closestT) {
    const f = flippers[side];
    const d = closestT * FLIPPER.length;
    const px = -Math.sin(f.angle) * f.omega * d;
    const py = Math.cos(f.angle) * f.omega * d;
    return { x: px, y: py };
  }

  function stepFlipper(side, dt, pressed) {
    const f = flippers[side];
    const target = pressed
      ? side === 'left'
        ? FLIPPER.activeLeft
        : FLIPPER.activeRight
      : side === 'left'
        ? FLIPPER.restLeft
        : FLIPPER.restRight;
    const speed = pressed ? 1 / FLIPPER.swingSeconds : 1 / FLIPPER.returnSeconds;
    const prev = f.angle;
    const diff = target - f.angle;
    const step = Math.max(-speed * dt, Math.min(speed * dt, diff));
    f.angle = prev + step;
    f.omega = dt > 0 ? (f.angle - prev) / dt : 0;
    f.pressed = pressed;
    return Math.abs(step) > 0.0001 && pressed ? EVENT_FLIP : EVENT_NONE;
  }

  function launchBall(power) {
    const ball = state.balls.find((b) => b.mode === 'ready');
    if (!ball) return EVENT_NONE;
    ball.mode = 'play';
    ball.vx = 0;
    ball.vy = -(BALL.plungerMin + power * (BALL.plungerMax - BALL.plungerMin));
    state.launchTime = state.elapsed;
    state.ballSaveUntil = state.elapsed + GAME.ballSaveSeconds;
    return EVENT_LAUNCH;
  }

  function drainBall(ball, events) {
    state.balls = state.balls.filter((b) => b !== ball);
    // Attract mode: the demo ball just comes back, it never costs a ball.
    if (state.attract) {
      const demo = makeBall(280, 300);
      demo.mode = 'play';
      demo.vx = 160;
      demo.vy = -260;
      state.balls.push(demo);
      return events | EVENT_DRAIN;
    }
    if (state.elapsed < state.ballSaveUntil) {
      showBanner('BALL SAVED', 2);
      state.balls.push(makeBall(PLUNGER.x, PLUNGER.restY - BALL.radius));
      return events | EVENT_SAVE;
    }
    if (state.balls.length > 0) return events | EVENT_DRAIN;
    if (state.multiball) {
      state.multiball = false;
      state.jackpotLit = false;
    }
    state.ballsLeft -= 1;
    if (state.ballsLeft > 0) {
      readyBall();
      return events | EVENT_DRAIN;
    }
    state.screen = 'gameover';
    state.attract = false;
    if (state.score > state.highScore) state.highScore = state.score;
    return events | EVENT_DRAIN | EVENT_OVER;
  }

  function startMultiball() {
    state.multiball = true;
    state.jackpotLit = true;
    state.rampHits = 0;
    showBanner('MULTIBALL!', 2.5);
    for (let i = 0; i < GAME.multiballBalls - 1; i += 1) {
      const b = makeBall(PLUNGER.x, PLUNGER.restY - BALL.radius - i * 26);
      b.mode = 'play';
      b.vx = (random() - 0.5) * 120;
      b.vy = -(700 + random() * 500);
      state.balls.push(b);
    }
  }

  function stepBall(ball, dt) {
    let events = EVENT_NONE;
    if (ball.mode === 'ready') return events;
    if (ball.mode === 'ramp') {
      const pathLen = 620;
      ball.rampT += (ball.rampSpeed * dt) / pathLen;
      if (ball.rampT >= 1) {
        const tan = rampTangent(1);
        ball.mode = 'play';
        ball.vx = tan.x * ball.rampSpeed * 0.9;
        ball.vy = Math.abs(tan.y) * ball.rampSpeed * 0.9 + 120;
      } else {
        const p = rampPoint(ball.rampT);
        ball.x = p.x;
        ball.y = p.y;
        ball.vx = 0;
        ball.vy = 0;
      }
      return events;
    }

    ball.vy += BALL.gravity * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    clampSpeed(ball, BALL.maxSpeed);

    for (const wall of WALLS) {
      collideSegment(ball, wall, BALL.restitution, null, 0);
    }
    for (const post of POSTS) {
      collideCircle(ball, post.x, post.y, post.r, 0.5, 0);
    }

    // Flippers.
    for (const side of ['left', 'right']) {
      const seg = flipperSegment(side);
      const f = flippers[side];
      const near = closestT(ball, seg);
      const sv = flipperSurfaceVel(side, near);
      const kick = Math.abs(f.omega) > 6 ? FLIPPER.power * 0.35 : 0;
      collideSegment(ball, seg, 0.25, sv, kick);
    }

    // Bumpers.
    for (let i = 0; i < BUMPERS.length; i += 1) {
      const b = BUMPERS[i];
      if (collideCircle(ball, b.x, b.y, b.r, 0.35, 430)) {
        state.bumperFlash[i] = 0.18;
        bumpCombo();
        events |= addScore(SCORE.bumper) | EVENT_BUMPER;
        state.shake = Math.max(state.shake, 0.12);
      }
    }

    // Slingshots: only the kick face fires.
    for (let s = 0; s < SLINGS.length; s += 1) {
      const segs = slingSegments(SLINGS[s]);
      for (const seg of segs) {
        if (collideSegment(ball, seg, 0.3, null, seg.kick ? 300 : 0)) {
          if (seg.kick) {
            state.slingFlash[s] = 0.15;
            bumpCombo();
            events |= addScore(SCORE.sling) | EVENT_SLING;
          }
          break;
        }
      }
    }

    // Standup targets.
    for (let i = 0; i < TARGETS.length; i += 1) {
      const seg = targetSegment(TARGETS[i]);
      if (collideSegment(ball, seg, 0.4, null, 60)) {
        if (state.targetFlash[i] <= 0) {
          state.targetFlash[i] = 0.25;
          const bank = i < 3 ? 'L' : 'R';
          const idx = i % 3;
          state.banks[bank][idx] = true;
          bumpCombo();
          events |= addScore(SCORE.target) | EVENT_TARGET;
          if (state.banks[bank].every(Boolean)) {
            state.banks[bank] = [false, false, false];
            events |= addScore(SCORE.ramp) | EVENT_BANK;
            showBanner('BANK BONUS +25,000', 1.8);
          }
        }
      }
    }

    // Jackpot target.
    if (collideCircle(ball, JACKPOT.x, JACKPOT.y, JACKPOT.r, 0.45, 120)) {
      if (state.jackpotLit && state.jackpotCooldown <= 0) {
        state.jackpotFlash = 0.4;
        state.jackpotCooldown = 3;
        events |= addScore(SCORE.jackpot) | EVENT_JACKPOT;
        showBanner('JACKPOT +250,000', 2);
      } else if (state.jackpotFlash <= 0) {
        state.jackpotFlash = 0.2;
        events |= addScore(SCORE.target) | EVENT_TARGET;
      }
    }

    // Rollover lanes.
    for (let i = 0; i < LANES.length; i += 1) {
      const lane = LANES[i];
      if (inCircle(ball.x, ball.y, lane.x, lane.y, lane.r + BALL.radius)) {
        if (!lane._inside) {
          lane._inside = true;
          state.laneFlash[i] = 0.3;
          if (!state.letters[lane.letter]) {
            state.letters[lane.letter] = true;
            events |= addScore(SCORE.lane) | EVENT_LANE;
            if (LETTERS.every((l) => state.letters[l])) {
              state.letters = { N: false, O: false, V: false, A: false };
              state.novaUntil = state.elapsed + GAME.novaSeconds;
              events |= addScore(SCORE.novaBonus) | EVENT_NOVA;
              showBanner('NOVA MODE: 2X SCORING!', 2.5);
            }
          }
          if (lane.letter === 'N' && state.elapsed - state.launchTime < 3) {
            events |= addScore(SCORE.skill) | EVENT_SKILL;
            showBanner('SKILL SHOT +50,000', 2);
          }
        }
      } else {
        lane._inside = false;
      }
    }

    // Orbit gates.
    for (let i = 0; i < ORBITS.length; i += 1) {
      const gate = ORBITS[i];
      if (inCircle(ball.x, ball.y, gate.x, gate.y, gate.r + BALL.radius)) {
        if (!gate._inside) {
          gate._inside = true;
          events |= addScore(SCORE.orbit) | EVENT_ORBIT;
        }
      } else {
        gate._inside = false;
      }
    }

    // Ramp mouth: a fast ball moving up latches onto the track.
    const mouth = RAMP.mouth;
    if (
      inCircle(ball.x, ball.y, mouth.x, mouth.y, mouth.r) &&
      ball.vy < -120 &&
      Math.hypot(ball.vx, ball.vy) > RAMP.minSpeed
    ) {
      ball.mode = 'ramp';
      ball.rampT = 0;
      ball.rampSpeed = Math.hypot(ball.vx, ball.vy);
      state.rampHits += 1;
      events |= addScore(SCORE.ramp) | EVENT_RAMP;
      showBanner(`RAMP +25,000  (${state.rampHits}/${GAME.rampHitsForMultiball})`, 1.6);
      if (state.rampHits >= GAME.rampHitsForMultiball && !state.multiball) {
        startMultiball();
        events |= EVENT_MULTIBALL;
      }
    }

    // A ball that rolls back down the plunger lane comes to rest on the
    // plunger: snap it to ready so the player can launch again.
    if (ball.mode === 'play' && ball.x > 508 && ball.y > 620 && Math.hypot(ball.vx, ball.vy) < 80) {
      ball.mode = 'ready';
      ball.x = PLUNGER.x;
      ball.y = PLUNGER.restY - BALL.radius;
      ball.vx = 0;
      ball.vy = 0;
      return events;
    }

    // Drain.
    if (ball.y - ball.radius > TABLE.drainY && ball.x < 508) {
      events |= EVENT_DRAIN;
      ball._drained = true;
    }
    // Failsafe: a ball that ever leaves the table is drained, never lost.
    if (ball.x < -20 || ball.x > TABLE.width + 20 || ball.y < -20 || ball.y > TABLE.height + 20) {
      ball._drained = true;
    }
    return events;
  }

  function closestT(ball, seg) {
    const abx = seg.bx - seg.ax;
    const aby = seg.by - seg.ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) return 0;
    const t = ((ball.x - seg.ax) * abx + (ball.y - seg.ay) * aby) / lenSq;
    return Math.max(0, Math.min(1, t));
  }

  function step(dt, input) {
    let events = EVENT_NONE;
    const sub = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s += 1) {
      events |= stepOnce(sub, input);
    }
    return events;
  }

  function stepOnce(dt, input) {
    let events = EVENT_NONE;
    state.elapsed += dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.jackpotCooldown > 0) state.jackpotCooldown -= dt;
    if (state.shake > 0) state.shake -= dt;
    for (let i = 0; i < state.bumperFlash.length; i += 1) state.bumperFlash[i] = Math.max(0, state.bumperFlash[i] - dt);
    for (let i = 0; i < state.slingFlash.length; i += 1) state.slingFlash[i] = Math.max(0, state.slingFlash[i] - dt);
    for (let i = 0; i < state.targetFlash.length; i += 1) state.targetFlash[i] = Math.max(0, state.targetFlash[i] - dt);
    for (let i = 0; i < state.laneFlash.length; i += 1) state.laneFlash[i] = Math.max(0, state.laneFlash[i] - dt);
    state.jackpotFlash = Math.max(0, state.jackpotFlash - dt);

    // Title attract mode: flippers fire on their own and a demo ball bounces.
    let left = input.left;
    let right = input.right;
    if (state.attract) {
      const ball = state.balls[0];
      if (ball && ball.mode === 'play') {
        left = ball.x < 280 && ball.y > 480 && ball.vy > 0;
        right = ball.x >= 280 && ball.y > 480 && ball.vy > 0;
      }
    }
    events |= stepFlipper('left', dt, left);
    events |= stepFlipper('right', dt, right);

    // Plunger.
    const ready = state.balls.find((b) => b.mode === 'ready');
    if (ready) {
      if (input.plungerHold) {
        plunger.charging = true;
        plunger.charge = Math.min(1, plunger.charge + PLUNGER.chargeRate * dt);
      } else if (plunger.charging || input.plungerTap) {
        events |= launchBall(plunger.charging ? plunger.charge : 0.45);
        plunger.charge = 0;
        plunger.charging = false;
      }
    }

    for (const ball of [...state.balls]) {
      events |= stepBall(ball, dt);
      if (ball._drained) {
        events |= drainBall(ball, EVENT_NONE);
      }
    }
    return events;
  }

  function startAttract() {
    state.screen = 'title';
    state.attract = true;
    state.balls = [makeBall(280, 300)];
    const ball = state.balls[0];
    ball.mode = 'play';
    ball.vx = 160;
    ball.vy = -260;
  }

  startAttract();

  return {
    state,
    flippers,
    plunger,
    startGame,
    resetGame,
    step,
    readyBall,
  };
}
