// Circle physics for Neon Nova Pinball: the only collision shapes the table
// needs are segments (walls, flippers, slings, targets) and circles (bumpers,
// posts). Everything here is pure math, no DOM, so the world can be stepped
// and tested in Node as well as in the browser.

export function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  let t = lenSq === 0 ? 0 : ((px - ax) * abx + (py - ay) * aby) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + abx * t, y: ay + aby * t, t };
}

// Resolve a ball against a segment. Returns the push-out depth (> 0 on contact)
// and reflects the velocity when the ball moves into the surface. `surfaceVel`
// is the velocity of the contact point itself (a moving flipper); `extra` is an
// extra kick along the normal (a bumper's thump). Restitution scales the bounce.
export function collideSegment(ball, seg, restitution, surfaceVel, extra) {
  const c = closestPointOnSegment(ball.x, ball.y, seg.ax, seg.ay, seg.bx, seg.by);
  let nx = ball.x - c.x;
  let ny = ball.y - c.y;
  const distSq = nx * nx + ny * ny;
  const r = ball.radius;
  if (distSq >= r * r) return 0;
  let dist = Math.sqrt(distSq);
  if (dist < 0.0001) {
    // Dead centre on the segment: push out along the normal the ball is
    // moving into, so a ball exactly on a wall never gets shoved through it.
    let nx0 = -(seg.by - seg.ay);
    let ny0 = seg.bx - seg.ax;
    const n0 = Math.hypot(nx0, ny0) || 1;
    nx0 /= n0;
    ny0 /= n0;
    if (ball.vx * nx0 + ball.vy * ny0 > 0) {
      nx0 = -nx0;
      ny0 = -ny0;
    }
    nx = nx0;
    ny = ny0;
    dist = 0;
  } else {
    nx /= dist;
    ny /= dist;
  }
  const depth = r - dist;
  ball.x += nx * depth;
  ball.y += ny * depth;
  const rvx = ball.vx - (surfaceVel ? surfaceVel.x : 0);
  const rvy = ball.vy - (surfaceVel ? surfaceVel.y : 0);
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const bounce = -(1 + restitution) * vn + (extra || 0);
    ball.vx += nx * bounce;
    ball.vy += ny * bounce;
  }
  return depth;
}

// Resolve a ball against a fixed circle (a bumper or a post). Returns true on
// contact. `kick` shoves the ball away from the centre on top of the bounce.
export function collideCircle(ball, cx, cy, cr, restitution, kick) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  let dist = Math.hypot(nx, ny);
  const minDist = cr + ball.radius;
  if (dist >= minDist) return false;
  if (dist < 0.0001) {
    nx = 0;
    ny = -1;
    dist = 0;
  } else {
    nx /= dist;
    ny /= dist;
  }
  ball.x += nx * (minDist - dist);
  ball.y += ny * (minDist - dist);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const bounce = -(1 + restitution) * vn + (kick || 0);
    ball.vx += nx * bounce;
    ball.vy += ny * bounce;
  }
  return true;
}

// Point-in-circle test, for lane sensors and targets that score without a bounce.
export function inCircle(px, py, cx, cy, cr) {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= cr * cr;
}

export function clampSpeed(ball, max) {
  const speedSq = ball.vx * ball.vx + ball.vy * ball.vy;
  if (speedSq > max * max) {
    const s = max / Math.sqrt(speedSq);
    ball.vx *= s;
    ball.vy *= s;
  }
}
