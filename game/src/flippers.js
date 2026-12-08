// flippers.js — snap timing, cradle friction, and the capsule that throws the ball.
import { FLIPPER_PIVOTS, FLIPPER_LENGTH, FLIPPER_THICKNESS, closestOnSegment } from './table.js';

export const SNAP_SPEED = 27;        // rad/s up-stroke: full arc in ~50 ms
export const RETURN_SPEED = 11.5;    // rad/s lazy drop back to rest
export const FLIPPER_RADIUS = FLIPPER_THICKNESS / 2;
export const FLIPPER_BOUNCE = 0.38;
export const SNAP_BOOST = 1.45;      // extra shove from the moving surface
export const CRADLE_FRICTION = 0.90; // tangential grip while held up
export const SNAP_TRAIL_STEPS = 5;

export function createFlippers() {
  return FLIPPER_PIVOTS.map((p, i) => ({
    ...p,
    index: i,
    angle: p.rest,
    prevAngle: p.rest,
    omega: 0,
    pressed: false,
    snapFlash: 0,
    arc: [],
  }));
}

export function flipperTip(f) {
  return {
    x: f.x + Math.cos(f.angle) * FLIPPER_LENGTH,
    y: f.y + Math.sin(f.angle) * FLIPPER_LENGTH,
  };
}

export function setFlipper(state, side, pressed) {
  for (const f of state.flippers) {
    if (f.side === side) f.pressed = pressed;
  }
}

export function updateFlippers(state, dt) {
  for (const f of state.flippers) {
    const target = f.pressed ? f.up : f.rest;
    const speed = f.pressed ? SNAP_SPEED : RETURN_SPEED;
    const diff = target - f.angle;
    f.prevAngle = f.angle;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
    f.angle += step;
    f.omega = dt > 0 ? (f.angle - f.prevAngle) / dt : 0;
    if (Math.abs(f.omega) > 9) {
      f.snapFlash = Math.min(1, f.snapFlash + dt * 9);
      f.arc.push({ angle: f.angle, life: 1 });
      if (f.arc.length > SNAP_TRAIL_STEPS) f.arc.shift();
    } else {
      f.snapFlash = Math.max(0, f.snapFlash - dt * 3.5);
      for (const a of f.arc) a.life -= dt * 4.5;
      f.arc = f.arc.filter((a) => a.life > 0);
    }
  }
}

// Push the ball out of the flipper capsule and transfer the surface velocity into it.
export function collideFlipper(ball, f) {
  const tip = flipperTip(f);
  const c = closestOnSegment(ball.x, ball.y, f.x, f.y, tip.x, tip.y);
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const minD = ball.r + FLIPPER_RADIUS;
  const d2 = dx * dx + dy * dy;
  if (d2 > minD * minD) return false;

  const d = Math.sqrt(d2);
  const nx = d > 0.0001 ? dx / d : 0;
  const ny = d > 0.0001 ? dy / d : -1;
  ball.x = c.x + nx * minD;
  ball.y = c.y + ny * minD;

  const rx = c.x - f.x;
  const ry = c.y - f.y;
  const svx = -f.omega * ry;     // v = omega x r in 2D
  const svy = f.omega * rx;
  const rvx = ball.vx - svx;
  const rvy = ball.vy - svy;
  const vn = rvx * nx + rvy * ny;

  if (vn < 0) {
    const j = -(1 + FLIPPER_BOUNCE) * vn;
    ball.vx += j * nx;
    ball.vy += j * ny;
    const sn = svx * nx + svy * ny;
    if (sn > 0) {
      ball.vx += sn * nx * SNAP_BOOST;
      ball.vy += sn * ny * SNAP_BOOST;
    }
  }

  // Tangential grip: a held flipper cradles the ball instead of letting it roll off.
  const tx = -ny;
  const ty = nx;
  const vt = ball.vx * tx + ball.vy * ty;
  const grip = f.pressed ? 0.12 : 0.03;
  ball.vx -= vt * grip * tx;
  ball.vy -= vt * grip * ty;

  return true;
}
