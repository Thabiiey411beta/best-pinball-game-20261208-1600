// Neon Nova Pinball: the main loop. It owns the canvas, the clock, the
// screens and the wiring between the world, the renderer, the input and the
// sound. The game itself lives in world.js; this file only runs it.
import { CANVAS_W, CANVAS_H, render, spawnBurst } from './render.js';
import { createWorld, EVENT_BUMPER, EVENT_SLING, EVENT_TARGET, EVENT_LANE, EVENT_ORBIT, EVENT_RAMP, EVENT_JACKPOT, EVENT_DRAIN, EVENT_LAUNCH, EVENT_NOVA, EVENT_MULTIBALL, EVENT_SAVE, EVENT_OVER, EVENT_SKILL, EVENT_BANK } from './world.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { mulberry32 } from './random.js';
import { parseShot, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || String(Date.now() % 2147483647));
const random = mulberry32(seed);
const world = createWorld(random);
const input = createInput();
const sound = createSound();
input.attach(canvas);

const HIGH_KEY = 'neon-nova-highscore';
try {
  const saved = Number(window.localStorage.getItem(HIGH_KEY) || '0');
  if (Number.isFinite(saved)) world.state.highScore = saved;
} catch {
  // Private mode: no storage, no high score kept.
}

const shot = parseShot();
if (shot.name) applyShot(world, shot.name, shot.seed);
// A ?shot= render is a frozen frame of the staged state, so a screenshot
// shows exactly the state the shot describes instead of a later one.
const frozen = shot.name !== '';

let paused = false;
let last = performance.now();
let time = 0;
let frames = 0;

function saveHighScore() {
  try {
    window.localStorage.setItem(HIGH_KEY, String(world.state.highScore));
  } catch {
    // Ignore storage failures.
  }
}

function handleEvents(events, prevScreen) {
  const s = world.state;
  const ball = s.balls[0];
  if (events & EVENT_BUMPER) {
    sound.bumper();
    if (ball) spawnBurst(ball.x + 30, ball.y + 20, '#22d3ee', 10, 260);
  }
  if (events & EVENT_SLING) sound.sling();
  if (events & EVENT_TARGET) {
    sound.target();
    if (ball) spawnBurst(ball.x + 30, ball.y + 20, '#facc15', 8, 220);
  }
  if (events & EVENT_LANE) sound.lane();
  if (events & EVENT_ORBIT) sound.tick();
  if (events & EVENT_RAMP) {
    sound.ramp();
    if (ball) spawnBurst(ball.x + 30, ball.y + 20, '#a78bfa', 14, 300);
  }
  if (events & EVENT_JACKPOT) {
    sound.jackpot();
    if (ball) spawnBurst(ball.x + 30, ball.y + 20, '#f87171', 22, 380);
  }
  if (events & EVENT_DRAIN) sound.drain();
  if (events & EVENT_LAUNCH) sound.launch();
  if (events & EVENT_NOVA) sound.nova();
  if (events & EVENT_MULTIBALL) sound.multiball();
  if (events & EVENT_SAVE) sound.save();
  if (events & EVENT_SKILL) sound.lane();
  if (events & EVENT_BANK) sound.jackpot();
  if (events & EVENT_OVER) {
    sound.over();
    saveHighScore();
  }
  if (prevScreen !== 'gameover' && s.screen === 'gameover') saveHighScore();
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 1 / 20) dt = 1 / 20;
  if (dt <= 0) dt = 0.0001;
  time += dt;
  frames += 1;

  if (input.input.pause) {
    input.input.pause = false;
    if (world.state.screen === 'playing') paused = !paused;
  }
  if (input.input.mute) {
    input.input.mute = false;
    sound.toggleMute();
  }

  const s = world.state;
  if (!paused && !frozen) {
    if (s.screen === 'title' && (input.consumeAnyKey() || input.input.plungerHold)) {
      sound.unlock();
      world.startGame();
    } else if (s.screen === 'gameover' && input.consumeAnyKey()) {
      sound.unlock();
      world.startGame();
    } else if (s.screen === 'playing') {
      const prevScreen = s.screen;
      const events = world.step(dt, input.input);
      handleEvents(events, prevScreen);
    } else if (s.screen === 'title') {
      // Attract mode: the demo ball keeps bouncing behind the title.
      world.step(dt, input.input);
    }
  }
  // A tap launches at most one ball: clear it once the frame is stepped.
  input.input.plungerTap = false;
  input.consumeAnyKey();

  render(ctx, world, dt, time);
  if (frames === 3) window.__ready = true;
}

window.__game = { world, input, sound };
requestAnimationFrame(frame);
