// physics.js — fixed-step ball simulation: gravity, wall/rail contact, slings, flippers and drains.
import {
  TABLE_HEIGHT, DRAIN, SLING_VALUE, closestOnSegment, PLAY_RIGHT,
} from './table.js';
import { updateFlippers, collideFlipper } from './flippers.js';
import { collideBumpers, updateBumpers } from './bumpers.js';
import { collideDrops, checkRollovers, checkOutlanes, updateTargets } from './targets.js';
import { collideRamps, updateRamps, collideCrater, updateRampFx } from './ramps.js';
import { collideEmberChannel, updateChannel } from './ember-channel.js';
import { drainBall, updateBonus } from './bonus.js';
import { award } from './scoring.js';
import { updateBallSave } from './ball-save.js';
import { sfx } from './audio.js';
import { updatePlunger, checkSkillShot, updateSkillFx } from './plunger.js';
import { updateScoring } from './scoring.js';
import { updateModes } from './modes.js';
import { TILT_LIMIT } from './state.js';

export const FIXED_DT = 1 / 240;
export const SUBSTEPS = 2;
export const GRAVITY = 1700;
export const RESTITUTION = 0.46;
export const RUBBER_BOUNCE = 0.92;
export const SLOPE_BOUNCE = 0.18;
export const SLING_KICK = 620;
export const SLING_COOLDOWN = 0.28;
export const ROLL_DRAG = 0.06;       // fraction of speed lost per second on the felt
export const MAX_SPEED = 1900;
export const DRAIN_Y = DRAIN.y + 8;
export const STUCK_TIME = 2.4;
export const TRAIL_INTERVAL = 0.022;
export const TRAIL_MAX = 16;

function clampSpeed(ball) {
  const s = Math.hypot(ball.vx, ball.vy);
  if (s > MAX_SPEED) {
    ball.vx = (ball.vx / s) * MAX_SPEED;
    ball.vy = (ball.vy / s) * MAX_SPEED;
  }
}

export function collideWalls(state, ball, dt) {
  for (const w of state.table.walls) {
    if (w.kind === 'gate' && w.oneWayUp && ball.vy < 0) continue;
    const c = closestOnSegment(ball.x, ball.y, w.x1, w.y1, w.x2, w.y2);
    const dx = ball.x - c.x;
    const dy = ball.y - c.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > ball.r * ball.r) continue;

    const d = Math.sqrt(d2);
    let nx, ny;
    if (d > 0.001) {
      nx = dx / d;
      ny = dy / d;
    } else {
      const ex = w.x2 - w.x1;
      const ey = w.y2 - w.y1;
      const el = Math.hypot(ex, ey) || 1;
      nx = -ey / el;
      ny = ex / el;
    }
    const pen = ball.r - d;
    ball.x += nx * pen;
    ball.y += ny * pen;

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn >= 0) continue;

    const rubber = w.kind === 'rubber';
    const bounce = rubber ? RUBBER_BOUNCE : w.kind === 'slope' ? SLOPE_BOUNCE : RESTITUTION;
    ball.vx -= (1 + bounce) * vn * nx;
    ball.vy -= (1 + bounce) * vn * ny;

    // Felt drag along the tangent, stronger on the long rails.
    const tx = -ny;
    const ty = nx;
    const vt = ball.vx * tx + ball.vy * ty;
    const grip = w.kind === 'slope' ? 0.08 : 0.02;
    ball.vx -= vt * grip * tx;
    ball.vy -= vt * grip * ty;

    if (rubber && ball.slingCd <= 0) {
      ball.slingCd = SLING_COOLDOWN;
      ball.vx += nx * SLING_KICK;
      ball.vy += ny * SLING_KICK;
      state.stats.slings++;
      state.lastHit = 'sling';
      for (const s of state.table.slings) {
        if (s.side === w.sling) s.flash = 1;
      }
      award(state, SLING_VALUE, 'SLING', c.x + nx * ball.r, c.y + ny * ball.r);
      sfx(state.audio, 'sling', 0.96 + (w.sling === 'L' ? 0 : 0.08));
    }
  }
}

function stepBall(state, ball, dt) {
  if (!ball.live) return;
  if (ball.orbitCd > 0) ball.orbitCd -= dt;
  if (ball.slingCd > 0) ball.slingCd -= dt;

  if (ball.ramp) {
    updateRamps(state, ball, dt);
    return;
  }

  ball.vy += GRAVITY * dt;
  const drag = 1 - ROLL_DRAG * dt;
  ball.vx *= drag;
  ball.vy *= drag;
  clampSpeed(ball);

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  collideWalls(state, ball, dt);
  collideBumpers(state, ball);
  collideDrops(state, ball);
  collideEmberChannel(state, ball);
  collideCrater(state, ball);
  collideRamps(state, ball);
  for (const f of state.flippers) collideFlipper(ball, f);
  checkRollovers(state, ball);
  checkOutlanes(state, ball);
  checkSkillShot(state, ball);

  // Keep the ball inside the cabinet's outer rails.
  if (ball.x < 16 + ball.r) {
    ball.x = 16 + ball.r;
    ball.vx = Math.abs(ball.vx) * 0.4;
  }
  if (ball.x > PLAY_RIGHT + 96 - ball.r) {
    ball.x = PLAY_RIGHT + 96 - ball.r;
    ball.vx = -Math.abs(ball.vx) * 0.4;
  }
  if (ball.y < 8 + ball.r && ball.vy < 0) {
    ball.y = 8 + ball.r;
    ball.vy = Math.abs(ball.vy) * 0.4;
  }

  if (ball.y - ball.r > DRAIN_Y || ball.y > TABLE_HEIGHT + 30) {
    drainBall(state, ball);
    return;
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 26 && ball.y > 60) {
    ball.stuck += dt;
    if (ball.stuck > STUCK_TIME) {
      ball.stuck = 0;
      ball.vx += (Math.random() - 0.5) * 260;
      ball.vy -= 190;
    }
  } else {
    ball.stuck = 0;
  }
}

function addTrail(state, ball, dt) {
  ball.trailT += dt;
  if (ball.trailT < TRAIL_INTERVAL) return;
  ball.trailT = 0;
  ball.trail.push({ x: ball.x, y: ball.y, life: 1 });
  if (ball.trail.length > TRAIL_MAX) ball.trail.shift();
}

function updateTilt(state, dt) {
  if (state.nudgeCool > 0) state.nudgeCool = Math.max(0, state.nudgeCool - dt);
  if (state.tiltFlash > 0) state.tiltFlash = Math.max(0, state.tiltFlash - dt * 2);
  if (state.tilt >= TILT_LIMIT && state.mode === 'play') {
    state.banner = { text: 'TILT', sub: 'BALL DRAINED', life: 2, kind: 'tilt' };
    sfx(state.audio, 'tilt');
    for (const b of state.balls) if (b.live) drainBall(state, b);
    state.tilt = 0;
    state.tiltFlash = 1;
  }
}

function updateClock(state, dt) {
  state.clock += dt;
  if (state.mode === 'play') {
    state.stats.ballSeconds += dt;
    state.stats.bestBall = Math.max(state.stats.bestBall, state.stats.ballSeconds);
    state.ballStartT += dt;
  }
  if (state.mode === 'over') state.gameOverT += dt;
  if (state.entryBlink > 0 || state.qualified) state.entryBlink = (state.entryBlink || 0) + dt;
}

export function stepGame(state, dt) {
  const frame = Math.min(dt, 0.05);
  updateClock(state, frame);

  if (state.mode === 'play' && !state.frozen) {
    updateFlippers(state, frame);
    updatePlunger(state, frame);
    const n = SUBSTEPS;
    for (let i = 0; i < n; i++) {
      for (const ball of state.balls) stepBall(state, ball, frame / n);
    }
    for (const ball of state.balls) {
      if (ball.live) addTrail(state, ball, frame);
      for (const t of ball.trail) t.life -= frame * 7;
      ball.trail = ball.trail.filter((t) => t.life > 0);
    }
    updateBumpers(state, frame);
    updateTargets(state, frame);
    updateChannel(state, frame);
    updateRampFx(state, frame);
    updateSkillFx(state, frame);
    updateBallSave(state, frame);
    updateScoring(state, frame);
    updateModes(state, frame);
    updateTilt(state, frame);
  } else if (state.frozen) {
    updateFlippers(state, 0);
  }

  updateBonus(state, frame);
}
