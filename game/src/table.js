// The Neon Nova table: every wall, bumper, lane, target and ramp as data.
// World units are pixels inside a 560 by 680 playfield. The world module turns
// this geometry into collisions and scores; the renderer draws it. Nothing here
// knows about the canvas or the browser.

export const TABLE = {
  width: 560,
  height: 680,
  drainY: 668,
};

// Static walls, as segments. The top dome is a polyline arc; the plunger lane
// runs down the right, split from the playfield by its divider.
function domeSegments() {
  const cx = 280;
  const cy = 360;
  const r = 268;
  const pts = [];
  for (let deg = 180; deg <= 360; deg += 12) {
    const a = (deg * Math.PI) / 180;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  const segs = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    segs.push({ ax: pts[i].x, ay: pts[i].y, bx: pts[i + 1].x, by: pts[i + 1].y });
  }
  return segs;
}

export const WALLS = [
  ...domeSegments(),
  // Left wall, then the angled guide down to the left outlane.
  { ax: 14, ay: 356, bx: 14, by: 590 },
  { ax: 14, ay: 590, bx: 100, by: 640 },
  // Left inlane/outlane divider.
  { ax: 100, ay: 540, bx: 100, by: 605 },
  // Plunger lane: outer wall and the divider that splits it from the field.
  // The divider stops at y=300 so a launched ball can curve left over its
  // top, under the dome, and into play.
  { ax: 546, ay: 356, bx: 546, by: 648 },
  { ax: 508, ay: 300, bx: 508, by: 610 },
  { ax: 508, ay: 610, bx: 455, by: 645 },
  // Right inlane/outlane divider.
  { ax: 460, ay: 540, bx: 460, by: 605 },
  // Plunger floor: the ball rests here until launch.
  { ax: 508, ay: 648, bx: 546, by: 648 },
];

export const BUMPERS = [
  { x: 185, y: 190, r: 22, name: 'left' },
  { x: 280, y: 155, r: 22, name: 'top' },
  { x: 375, y: 190, r: 22, name: 'right' },
];

// Slingshots: triangles above the flippers. `kick` is the face that fires the
// ball back when it touches it.
export const SLINGS = [
  {
    name: 'left',
    points: [
      { x: 105, y: 505 },
      { x: 190, y: 540 },
      { x: 115, y: 595 },
    ],
    kick: 1,
  },
  {
    name: 'right',
    points: [
      { x: 455, y: 505 },
      { x: 370, y: 540 },
      { x: 445, y: 595 },
    ],
    kick: 1,
  },
];

export function slingSegments(sling) {
  const p = sling.points;
  const segs = [];
  for (let i = 0; i < 3; i += 1) {
    const a = p[i];
    const b = p[(i + 1) % 3];
    segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, kick: i === sling.kick });
  }
  return segs;
}

// Standup targets: small vertical plates that score when hit.
export const TARGETS = [
  { x: 34, y: 300, name: 'L1' },
  { x: 34, y: 345, name: 'L2' },
  { x: 34, y: 390, name: 'L3' },
  { x: 478, y: 300, name: 'R1' },
  { x: 478, y: 345, name: 'R2' },
  { x: 478, y: 390, name: 'R3' },
];

export function targetSegment(t) {
  return { ax: t.x, ay: t.y, bx: t.x, by: t.y + 26 };
}

// Rollover lanes across the top: lighting N, O, V, A starts NOVA mode.
export const LANES = [
  { x: 170, y: 95, r: 10, letter: 'N' },
  { x: 250, y: 82, r: 10, letter: 'O' },
  { x: 330, y: 82, r: 10, letter: 'V' },
  { x: 410, y: 95, r: 10, letter: 'A' },
];

// Orbit gates near the top corners: a fast ball through one scores an orbit.
export const ORBITS = [
  { x: 70, y: 150, r: 13, name: 'left' },
  { x: 465, y: 140, r: 13, name: 'right' },
];

// The jackpot target in the middle of the table, lit only during multiball.
export const JACKPOT = { x: 280, y: 330, r: 14 };

// The ramp: a ball entering the mouth fast enough rides the elevated track
// over the bumpers and drops out above the right inlane.
export const RAMP = {
  mouth: { x: 60, y: 260, r: 26 },
  minSpeed: 380,
  // Cubic bezier: start, control 1, control 2, end.
  p0: { x: 60, y: 260 },
  p1: { x: 70, y: 100 },
  p2: { x: 330, y: 70 },
  p3: { x: 480, y: 180 },
};

export function rampPoint(t) {
  const u = 1 - t;
  const { p0, p1, p2, p3 } = RAMP;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

export function rampTangent(t) {
  const u = 1 - t;
  const { p0, p1, p2, p3 } = RAMP;
  const dx = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const dy = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  const n = Math.hypot(dx, dy) || 1;
  return { x: dx / n, y: dy / n };
}

export const FLIPPERS = {
  left: { px: 170, py: 612 },
  right: { px: 390, py: 612 },
};

export const POSTS = [
  { x: 100, y: 605, r: 6 },
  { x: 460, y: 605, r: 6 },
];
