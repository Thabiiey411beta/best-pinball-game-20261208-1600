// The renderer for Neon Nova Pinball: everything the eye sees, nothing the
// game does. It reads the world state and draws the table, the ball, the
// lights and the side panel onto a 1280 by 720 canvas. Particles live here
// too, spawned by the events the main loop passes in.
import { BALL, FLIPPER, GAME, LETTERS } from './config.js';
import {
  BUMPERS,
  FLIPPERS,
  JACKPOT,
  LANES,
  ORBITS,
  POSTS,
  RAMP,
  SLINGS,
  TARGETS,
  rampPoint,
} from './table.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const TABLE_X = 30;
export const TABLE_Y = 20;

const NEON = {
  bg: '#070716',
  table: '#0e0e26',
  tableEdge: '#2a2a55',
  cyan: '#22d3ee',
  magenta: '#f472b6',
  yellow: '#facc15',
  green: '#4ade80',
  orange: '#fb923c',
  purple: '#a78bfa',
  red: '#f87171',
  white: '#f8fafc',
  dim: '#64748b',
};

const particles = [];

export function spawnBurst(x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 60,
      life: 0.5 + Math.random() * 0.4,
      max: 0.9,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function spawnTrail(x, y, color) {
  particles.push({ x, y, vx: 0, vy: 0, life: 0.25, max: 0.25, color, size: 7 });
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function noGlow(ctx) {
  ctx.shadowBlur = 0;
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawWalls(ctx) {
  ctx.strokeStyle = NEON.tableEdge;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // Dome arc.
  const cx = 280;
  const cy = 360;
  const r = 268;
  for (let deg = 180; deg <= 360; deg += 6) {
    const a = (deg * Math.PI) / 180;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (deg === 180) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 356);
  ctx.lineTo(14, 590);
  ctx.lineTo(100, 640);
  ctx.moveTo(100, 540);
  ctx.lineTo(100, 605);
  ctx.moveTo(546, 356);
  ctx.lineTo(546, 648);
  ctx.moveTo(508, 300);
  ctx.lineTo(508, 610);
  ctx.lineTo(455, 645);
  ctx.moveTo(460, 540);
  ctx.lineTo(460, 605);
  ctx.moveTo(508, 648);
  ctx.lineTo(546, 648);
  ctx.stroke();
  // Lane guide arrows on the plunger lane.
  ctx.fillStyle = NEON.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAUNCH', 527, 420);
}

function drawRamp(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.55)';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const p = rampPoint(t);
    if (t === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.strokeStyle = NEON.purple;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const p = rampPoint(t);
    if (t === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  // Ramp mouth.
  const pulse = 0.6 + 0.4 * Math.sin(time * 5);
  glow(ctx, NEON.purple, 14 * pulse);
  ctx.fillStyle = NEON.purple;
  circle(ctx, RAMP.mouth.x, RAMP.mouth.y, 5);
  noGlow(ctx);
  ctx.fillStyle = NEON.white;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RAMP', RAMP.mouth.x + 22, RAMP.mouth.y + 28);
  ctx.textAlign = 'center';
  ctx.restore();
}

function drawBumpers(ctx, state) {
  const colors = [NEON.cyan, NEON.magenta, NEON.yellow];
  for (let i = 0; i < BUMPERS.length; i += 1) {
    const b = BUMPERS[i];
    const flash = state.bumperFlash[i] > 0;
    const color = colors[i];
    ctx.save();
    if (flash) glow(ctx, color, 26);
    const grad = ctx.createRadialGradient(b.x - 6, b.y - 8, 2, b.x, b.y, b.r + 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    circle(ctx, b.x, b.y, b.r);
    noGlow(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1000', b.x, b.y);
    ctx.restore();
  }
  ctx.textBaseline = 'alphabetic';
}

function drawSlings(ctx, state) {
  const colors = [NEON.orange, NEON.green];
  for (let s = 0; s < SLINGS.length; s += 1) {
    const sling = SLINGS[s];
    const flash = state.slingFlash[s] > 0;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sling.points[0].x, sling.points[0].y);
    for (let i = 1; i < 3; i += 1) ctx.lineTo(sling.points[i].x, sling.points[i].y);
    ctx.closePath();
    ctx.fillStyle = flash ? colors[s] : '#1c1c40';
    if (flash) glow(ctx, colors[s], 18);
    ctx.fill();
    noGlow(ctx);
    ctx.strokeStyle = colors[s];
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawTargets(ctx, state) {
  for (let i = 0; i < TARGETS.length; i += 1) {
    const t = TARGETS[i];
    const bank = i < 3 ? 'L' : 'R';
    const idx = i % 3;
    const lit = state.banks[bank][idx];
    const flash = state.targetFlash[i] > 0;
    const color = lit || flash ? NEON.yellow : '#334155';
    ctx.save();
    if (lit || flash) glow(ctx, NEON.yellow, 12);
    ctx.fillStyle = color;
    ctx.fillRect(t.x - 5, t.y, 10, 26);
    noGlow(ctx);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(t.x - 5, t.y, 10, 26);
    ctx.restore();
  }
  // Jackpot target.
  const lit = state.jackpotLit;
  ctx.save();
  if (lit) glow(ctx, NEON.red, 22 + 10 * Math.sin(Date.now() / 90));
  const grad = ctx.createRadialGradient(JACKPOT.x - 4, JACKPOT.y - 5, 2, JACKPOT.x, JACKPOT.y, JACKPOT.r + 2);
  grad.addColorStop(0, lit ? '#ffffff' : '#7f1d1d');
  grad.addColorStop(0.5, lit ? NEON.red : '#991b1b');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  circle(ctx, JACKPOT.x, JACKPOT.y, JACKPOT.r);
  noGlow(ctx);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JACK', JACKPOT.x, JACKPOT.y);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

function drawLanes(ctx, state, time) {
  for (let i = 0; i < LANES.length; i += 1) {
    const lane = LANES[i];
    const lit = state.letters[lane.letter];
    const flash = state.laneFlash[i] > 0;
    ctx.save();
    if (lit || flash) glow(ctx, NEON.cyan, 14);
    ctx.fillStyle = lit || flash ? NEON.cyan : '#1e293b';
    circle(ctx, lane.x, lane.y, lane.r);
    noGlow(ctx);
    ctx.strokeStyle = lit ? '#ecfeff' : NEON.dim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, lane.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = lit ? '#082f49' : '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lane.letter, lane.x, lane.y + 0.5);
    ctx.restore();
  }
  ctx.textBaseline = 'alphabetic';
  // Orbit gates.
  for (const gate of ORBITS) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, gate.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // NOVA word above the lanes.
  const novaOn = state.elapsed < state.novaUntil;
  ctx.save();
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  if (novaOn) glow(ctx, NEON.magenta, 16 + 8 * Math.sin(time * 6));
  ctx.fillStyle = novaOn ? NEON.magenta : NEON.dim;
  ctx.fillText('N O V A', 280, 52);
  noGlow(ctx);
  ctx.restore();
}

function drawPosts(ctx) {
  for (const p of POSTS) {
    ctx.save();
    ctx.fillStyle = '#e2e8f0';
    circle(ctx, p.x, p.y, p.r);
    ctx.restore();
  }
}

function drawFlipper(ctx, pivot, angle, side) {
  const tipX = pivot.px + FLIPPER.length * Math.cos(angle);
  const tipY = pivot.py + FLIPPER.length * Math.sin(angle);
  const nx = -(tipY - pivot.py);
  const ny = tipX - pivot.px;
  const n = Math.hypot(nx, ny) || 1;
  const w = 9;
  ctx.save();
  ctx.strokeStyle = side === 'left' ? NEON.cyan : NEON.magenta;
  ctx.lineWidth = w * 2;
  ctx.lineCap = 'round';
  glow(ctx, side === 'left' ? NEON.cyan : NEON.magenta, 10);
  ctx.beginPath();
  ctx.moveTo(pivot.px, pivot.py);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  noGlow(ctx);
  ctx.fillStyle = '#e2e8f0';
  circle(ctx, pivot.px, pivot.py, 6);
  ctx.restore();
}

function drawBall(ctx, ball, time) {
  const onRamp = ball.mode === 'ramp';
  const r = onRamp ? ball.radius * 0.85 : ball.radius;
  ctx.save();
  glow(ctx, NEON.cyan, 16);
  const grad = ctx.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, r + 1);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#a5f3fc');
  grad.addColorStop(1, onRamp ? '#7c3aed' : '#0369a1');
  ctx.fillStyle = grad;
  circle(ctx, ball.x, ball.y, r);
  noGlow(ctx);
  ctx.restore();
}

function drawPlunger(ctx, world, time) {
  const ready = world.state.balls.some((b) => b.mode === 'ready');
  if (!ready) return;
  const charge = world.plunger.charge;
  ctx.save();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(518, 560, 18, 80);
  const h = 80 * charge;
  const grad = ctx.createLinearGradient(0, 640, 0, 560);
  grad.addColorStop(0, NEON.green);
  grad.addColorStop(0.6, NEON.yellow);
  grad.addColorStop(1, NEON.red);
  ctx.fillStyle = grad;
  ctx.fillRect(518, 640 - h, 18, h);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(518, 560, 18, 80);
  ctx.fillStyle = NEON.white;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOLD SPACE', 527, 552);
  ctx.restore();
}

function drawSidePanel(ctx, world, time) {
  const s = world.state;
  const x = 640;
  ctx.save();
  ctx.textAlign = 'left';
  // Title.
  ctx.fillStyle = NEON.magenta;
  ctx.font = 'bold 34px sans-serif';
  glow(ctx, NEON.magenta, 12);
  ctx.fillText('NEON NOVA', x, 78);
  noGlow(ctx);
  ctx.fillStyle = NEON.cyan;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('P I N B A L L', x, 102);

  // Score.
  ctx.fillStyle = NEON.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SCORE', x, 150);
  ctx.fillStyle = NEON.white;
  ctx.font = 'bold 44px "Courier New", monospace';
  ctx.fillText(s.score.toLocaleString('en-US'), x, 196);
  ctx.fillStyle = NEON.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('HIGH SCORE', x, 232);
  ctx.fillStyle = NEON.yellow;
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText(Math.max(s.highScore, s.score).toLocaleString('en-US'), x, 258);

  // Combo.
  const comboOn = s.combo > 1;
  ctx.fillStyle = NEON.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('COMBO', x, 300);
  ctx.fillStyle = comboOn ? NEON.orange : NEON.white;
  ctx.font = 'bold 30px "Courier New", monospace';
  if (comboOn) glow(ctx, NEON.orange, 10);
  ctx.fillText(`x${s.combo}`, x, 330);
  noGlow(ctx);

  // NOVA mode.
  const novaOn = s.elapsed < s.novaUntil;
  ctx.fillStyle = NEON.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('MODE', x, 372);
  if (novaOn) {
    ctx.fillStyle = NEON.magenta;
    ctx.font = 'bold 24px sans-serif';
    glow(ctx, NEON.magenta, 12);
    ctx.fillText(`NOVA 2X  ${Math.max(0, s.novaUntil - s.elapsed).toFixed(0)}s`, x, 400);
    noGlow(ctx);
  } else {
    ctx.fillStyle = NEON.white;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Light N-O-V-A for 2X', x, 400);
  }

  // Ramp / multiball progress.
  ctx.fillStyle = NEON.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('RAMP TO MULTIBALL', x, 442);
  for (let i = 0; i < GAME.rampHitsForMultiball; i += 1) {
    const lit = i < s.rampHits || s.multiball;
    ctx.fillStyle = lit ? NEON.purple : '#1e293b';
    if (lit) glow(ctx, NEON.purple, 10);
    circle(ctx, x + 14 + i * 34, 466, 11);
    noGlow(ctx);
  }
  ctx.fillStyle = s.multiball ? NEON.red : NEON.dim;
  ctx.font = 'bold 20px sans-serif';
  if (s.multiball) glow(ctx, NEON.red, 12);
  ctx.fillText(s.multiball ? 'MULTIBALL!' : '3 ramps = multiball', x + 120, 473);
  noGlow(ctx);

  // Balls left.
  ctx.fillStyle = NEON.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('BALLS', x, 522);
  for (let i = 0; i < Math.max(0, s.ballsLeft); i += 1) {
    ctx.fillStyle = NEON.white;
    glow(ctx, NEON.cyan, 8);
    circle(ctx, x + 14 + i * 30, 546, 9);
    noGlow(ctx);
  }
  if (s.elapsed < s.ballSaveUntil && s.screen === 'playing') {
    ctx.fillStyle = NEON.green;
    ctx.font = 'bold 18px sans-serif';
    glow(ctx, NEON.green, 10);
    ctx.fillText(`BALL SAVE ${Math.max(0, s.ballSaveUntil - s.elapsed).toFixed(0)}s`, x, 590);
    noGlow(ctx);
  }

  // Controls.
  ctx.fillStyle = NEON.dim;
  ctx.font = '13px sans-serif';
  ctx.fillText('Z / Left arrow: left flipper', x, 636);
  ctx.fillText('/ / Right arrow: right flipper', x, 658);
  ctx.fillText('Space: hold to charge, release to launch', x, 680);
  ctx.fillText('P: pause    M: mute', x, 702);
  ctx.restore();
}

function drawBanner(ctx, world) {
  const s = world.state;
  if (s.bannerTimer <= 0 || !s.banner) return;
  const alpha = Math.min(1, s.bannerTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  glow(ctx, NEON.yellow, 18);
  ctx.fillStyle = NEON.yellow;
  // Centred on the table, not the canvas, so it never covers the side panel.
  ctx.fillText(s.banner, TABLE_X + 280, 110);
  noGlow(ctx);
  ctx.restore();
}

function drawOverlay(ctx, world, time) {
  const s = world.state;
  // All overlay text is centred on the table (x=310), never on the canvas
  // centre, so it never collides with the side panel.
  const cx = TABLE_X + 280;
  ctx.save();
  ctx.textAlign = 'center';
  if (s.screen === 'title') {
    ctx.fillStyle = 'rgba(4, 4, 20, 0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = NEON.cyan;
    ctx.font = 'bold 64px sans-serif';
    glow(ctx, NEON.cyan, 24);
    ctx.fillText('NEON NOVA', cx, 300);
    noGlow(ctx);
    ctx.fillStyle = NEON.magenta;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('P I N B A L L', cx, 348);
    ctx.fillStyle = NEON.white;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO START', cx, 420);
    ctx.fillStyle = NEON.dim;
    ctx.font = '16px sans-serif';
    ctx.fillText('Flippers: Z and /  —  Launch: hold Space', cx, 470);
    ctx.fillText('Light N-O-V-A, ride the ramp, chase the jackpot', cx, 496);
  } else if (s.screen === 'gameover') {
    ctx.fillStyle = 'rgba(4, 4, 20, 0.62)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = NEON.red;
    ctx.font = 'bold 56px sans-serif';
    glow(ctx, NEON.red, 20);
    ctx.fillText('GAME OVER', cx, 300);
    noGlow(ctx);
    ctx.fillStyle = NEON.white;
    ctx.font = 'bold 30px "Courier New", monospace';
    ctx.fillText(`FINAL SCORE  ${s.score.toLocaleString('en-US')}`, cx, 360);
    if (s.score >= s.highScore && s.score > 0) {
      ctx.fillStyle = NEON.yellow;
      ctx.font = 'bold 24px sans-serif';
      glow(ctx, NEON.yellow, 14);
      ctx.fillText('NEW HIGH SCORE!', cx, 408);
      noGlow(ctx);
    }
    ctx.fillStyle = NEON.white;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PRESS SPACE TO PLAY AGAIN', cx, 470);
  }
  ctx.restore();
}

export function render(ctx, world, dt, time) {
  stepParticles(dt);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  // Background.
  ctx.fillStyle = NEON.bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Faint starfield dots (deterministic positions from a fixed list).
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 337) % CANVAS_W;
    const sy = (i * 211) % CANVAS_H;
    ctx.fillRect(sx, sy, 2, 2);
  }
  // Table body.
  ctx.save();
  ctx.translate(TABLE_X, TABLE_Y);
  const grad = ctx.createLinearGradient(0, 0, 0, 680);
  grad.addColorStop(0, '#12122e');
  grad.addColorStop(1, '#0a0a20');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(14, 356);
  ctx.arc(280, 360, 268, Math.PI, 0);
  ctx.lineTo(546, 648);
  ctx.lineTo(508, 648);
  ctx.lineTo(508, 640);
  ctx.lineTo(100, 640);
  ctx.lineTo(14, 590);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  if (world.state.shake > 0) {
    const m = world.state.shake * 30;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawRamp(ctx, time);
  drawWalls(ctx);
  drawLanes(ctx, world.state, time);
  drawBumpers(ctx, world.state);
  drawSlings(ctx, world.state);
  drawTargets(ctx, world.state);
  drawPosts(ctx);
  // Flippers.
  drawFlipper(ctx, FLIPPERS.left, world.flippers.left.angle, 'left');
  drawFlipper(ctx, FLIPPERS.right, world.flippers.right.angle, 'right');
  // Balls.
  for (const ball of world.state.balls) {
    if (ball.mode === 'play' && Math.hypot(ball.vx, ball.vy) > 500) {
      spawnTrail(ball.x, ball.y, 'rgba(34, 211, 238, 0.5)');
    }
    drawBall(ctx, ball, time);
  }
  // Particles.
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawPlunger(ctx, world, time);
  ctx.restore();
  // Side panel, banner, overlays (screen space, not table space).
  drawSidePanel(ctx, world, time);
  drawBanner(ctx, world);
  drawOverlay(ctx, world, time);
}
