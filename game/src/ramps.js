// ramps.js — the two raised ramps (LAVA-FLOW and VOLCANO) and the crater they feed.
import { award } from './scoring.js';
import { noteEvent, lockBall, jackpotValue, JACKPOT_BASE, LOCK_MIN_MISSIONS, LOCKS_NEEDED } from './modes.js';
import { ORBIT_VALUE } from './table.js';
import { sfx } from './audio.js';

export const RAMP_SPEED = 430;        // px/s along the path
export const CAPTURE_RADIUS = 22;
export const CAPTURE_MIN_SPEED = 70;
export const CRATER_BOUNCE = 0.7;
export const EXIT_SPEED = 330;
export const ORBIT_COOLDOWN = 2.0;
export const ORBIT_RADIUS = 30;

const PATH_CACHE = new Map();

function cached(ramp) {
  if (!PATH_CACHE.has(ramp.id)) {
    const pts = ramp.path;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    PATH_CACHE.set(ramp.id, { cum, len: cum[cum.length - 1] });
  }
  return PATH_CACHE.get(ramp.id);
}

export function rampLength(ramp) {
  return cached(ramp).len;
}

export function sampleRamp(ramp, t) {
  const { cum, len } = cached(ramp);
  const d = Math.max(0, Math.min(1, t)) * len;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const a = ramp.path[i - 1];
  const b = ramp.path[i];
  const seg = cum[i] - cum[i - 1] || 1;
  const k = (d - cum[i - 1]) / seg;
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

export function captureRamp(ball, ramp) {
  ball.ramp = ramp;
  ball.rampT = 0;
  ball.rampLen = rampLength(ramp);
  const p = sampleRamp(ramp, 0);
  ball.x = p.x;
  ball.y = p.y;
  ball.vx = 0;
  ball.vy = 0;
}

export function collideRamps(state, ball) {
  if (ball.ramp) return false;
  for (const ramp of state.table.ramps) {
    const dx = ball.x - ramp.mouth.x;
    const dy = ball.y - ramp.mouth.y;
    if (dx * dx + dy * dy > CAPTURE_RADIUS * CAPTURE_RADIUS) continue;
    const into = ball.vx * ramp.mouth.ax + ball.vy * ramp.mouth.ay;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (into < CAPTURE_MIN_SPEED || speed < CAPTURE_MIN_SPEED) continue;

    captureRamp(ball, ramp);
    ramp.flash = 1;
    ramp.hits++;
    state.stats[ramp.id]++;
    state.lastHit = ramp.id;
    award(state, ramp.value, ramp.label + ' RAMP', ramp.mouth.x, ramp.mouth.y - 24);
    noteEvent(state, ramp.id);
    sfx(state.audio, 'ramp', ramp.id === 'lava' ? 0.92 : 1.08);
    return true;
  }
  return false;
}

export function updateRamps(state, ball, dt) {
  if (!ball.ramp) return;
  const ramp = ball.ramp;
  ball.rampT += (RAMP_SPEED * dt) / (ball.rampLen || 1);
  const t = Math.min(1, ball.rampT);
  const p = sampleRamp(ramp, t);
  ball.x = p.x;
  ball.y = p.y;
  if (t >= 1) arrive(state, ball, ramp);
}

function arrive(state, ball, ramp) {
  const crater = state.table.crater;
  ball.ramp = null;
  ball.rampT = 0;
  crater.pulse = 1;
  ramp.flash = 1;

  const dir = ramp.id === 'lava' ? { x: 0.66, y: 0.75 } : { x: -0.66, y: 0.75 };
  const rim = crater.r + ball.r + 2;
  ball.x = crater.x + dir.x * rim;
  ball.y = crater.y + dir.y * rim;
  ball.vx = dir.x * EXIT_SPEED;
  ball.vy = dir.y * EXIT_SPEED;

  if (ramp.id !== 'volcano') return;

  if (state.multiball) {
    award(state, jackpotValue(state), 'JACKPOT', crater.x, crater.y);
    sfx(state.audio, 'jackpot');
    return;
  }
  if (state.missionsDone.length >= LOCK_MIN_MISSIONS && state.locks < LOCKS_NEEDED) {
    ball.live = false;
    ball.ramp = null;
    lockBall(state);
  }
}

// The crater is a solid rim: balls bounce around it, and circling it banks an ORBIT.
export function collideCrater(state, ball) {
  const crater = state.table.crater;
  const dx = ball.x - crater.x;
  const dy = ball.y - crater.y;
  const min = crater.r + ball.r;
  const d2 = dx * dx + dy * dy;
  if (d2 > min * min) return false;

  const d = Math.sqrt(d2) || 1;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = crater.x + nx * min;
  ball.y = crater.y + ny * min;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + CRATER_BOUNCE) * vn * nx;
    ball.vy -= (1 + CRATER_BOUNCE) * vn * ny;
  }
  crater.pulse = Math.max(crater.pulse, 0.55);

  if (ball.orbitCd <= 0) {
    ball.orbitCd = ORBIT_COOLDOWN;
    state.stats.orbit++;
    state.table.orbit.flash = 1;
    state.lastHit = 'orbit';
    award(state, ORBIT_VALUE, 'ORBIT', crater.x, crater.y - crater.r - 6);
    noteEvent(state, 'orbit');
    sfx(state.audio, 'orbit');
  }
  return true;
}

export function updateRampFx(state, dt) {
  for (const r of state.table.ramps) if (r.flash > 0) r.flash = Math.max(0, r.flash - dt * 1.8);
  if (state.table.orbit.flash > 0) state.table.orbit.flash = Math.max(0, state.table.orbit.flash - dt * 1.6);
}

export function jackpotLit(state) {
  return state.multiball || (state.jackpot && state.missionsDone.length >= LOCK_MIN_MISSIONS && state.locks < LOCKS_NEEDED);
}

export function jackpotDisplay(state) {
  return state.multiball ? JACKPOT_BASE * state.multiplier : JACKPOT_BASE;
}
