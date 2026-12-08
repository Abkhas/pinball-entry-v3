// targets.js — the C-I-N-D-E-R drop banks, the three top rollover lanes, and the outlane rollovers.
import { DROP_VALUE, DROP_BANK_BONUS, LANE_VALUE, LANE_SET_BONUS, OUTLANE_VALUE } from './table.js';
import { award, popupText } from './scoring.js';
import { noteEvent } from './modes.js';
import { sfx } from './audio.js';

export const DROP_HIT_RADIUS = 19;
export const DROP_BANK_RESET = 2.6;   // seconds the cleared bank stays down
export const ROLLOVER_RADIUS = 26;
export const LANE_FLASH_TIME = 1.2;
export const OUTLANE_Y = 606;

export function collideDrops(state, ball) {
  for (const d of state.table.drops) {
    if (d.down) continue;
    const dx = ball.x - d.x;
    const dy = ball.y - d.y;
    const min = DROP_HIT_RADIUS + ball.r;
    if (dx * dx + dy * dy > min * min) continue;

    const dist = Math.hypot(dx, dy) || 1;
    ball.x = d.x + (dx / dist) * min;
    ball.y = d.y + (dy / dist) * min;
    const vn = (ball.vx * dx + ball.vy * dy) / dist;
    if (vn < 0) {
      ball.vx -= 1.4 * vn * (dx / dist);
      ball.vy -= 1.4 * vn * (dy / dist);
    }

    d.down = true;
    d.flash = 1;
    state.stats.drops++;
    state.lastHit = 'drop';
    award(state, DROP_VALUE, 'DROP · ' + d.letter, d.x, d.y - 16);
    sfx(state.audio, 'drop', 1 + (d.letter.charCodeAt(0) % 6) * 0.03);
    if (state.table.drops.every((t) => t.down)) clearBank(state);
    return true;
  }
  return false;
}

function clearBank(state) {
  state.stats.banks++;
  state.table.bankTimer = DROP_BANK_RESET;
  award(state, DROP_BANK_BONUS, 'BANK CLEARED', 412, 342);
  popupText(state, 412, 286, 'BANK CLEARED', '#ffd27a');
  noteEvent(state, 'bank');
  sfx(state.audio, 'bank');
}

export function checkRollovers(state, ball) {
  const lanes = state.table.rollovers;
  for (let i = 0; i < lanes.length; i++) {
    const l = lanes[i];
    if (l.lit) continue;
    const dx = ball.x - l.x;
    const dy = ball.y - l.y;
    if (dx * dx + dy * dy > ROLLOVER_RADIUS * ROLLOVER_RADIUS) continue;

    l.lit = true;
    l.pulse = 1;
    state.table.lanesLit[i] = true;
    state.stats.lanes++;
    state.lastHit = 'lane';
    award(state, LANE_VALUE, 'LANE · ' + l.label, l.x, l.y - 18);
    noteEvent(state, 'lane');
    sfx(state.audio, 'lane', 1 + i * 0.05);
    if (state.table.rollovers.every((r) => r.lit)) {
      state.stats.laneSets++;
      state.table.laneFlash = LANE_FLASH_TIME;
      award(state, LANE_SET_BONUS, 'LANES COMPLETE', 412, 96);
      noteEvent(state, 'lanes');
      sfx(state.audio, 'lanes');
      for (const r of state.table.rollovers) r.lit = false;
      state.table.lanesLit = [false, false, false];
    }
    return true;
  }
  return false;
}

export function checkOutlanes(state, ball) {
  if (ball.outlane || ball.y < OUTLANE_Y) return;
  if (ball.x > 168 && ball.x < 592) return;
  ball.outlane = true;
  const right = ball.x > 400;
  state.table.outlanes[right ? 1 : 0].flash = 1;
  state.lastHit = 'outlane';
  award(state, OUTLANE_VALUE, 'OUTLANE', ball.x, ball.y - 10);
  sfx(state.audio, 'sling');
}

export function updateTargets(state, dt) {
  const t = state.table;
  if (t.bankTimer > 0) {
    t.bankTimer -= dt;
    if (t.bankTimer <= 0) {
      for (const d of t.drops) {
        d.down = false;
        d.flash = 1;
      }
    }
  }
  for (const d of t.drops) if (d.flash > 0) d.flash = Math.max(0, d.flash - dt * 2.4);
  for (const l of t.rollovers) if (l.pulse > 0) l.pulse = Math.max(0, l.pulse - dt * 1.4);
  for (const o of t.outlanes) if (o.flash > 0) o.flash = Math.max(0, o.flash - dt * 2);
  if (t.laneFlash > 0) t.laneFlash = Math.max(0, t.laneFlash - dt);
}
