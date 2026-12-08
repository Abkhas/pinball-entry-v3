// bumpers.js — three EMBER VENT pop bumpers: flash, kick, and the 250-point hit that feeds VENT RUNNER.
import { BUMPER_VALUE } from './table.js';
import { award } from './scoring.js';
import { noteEvent } from './modes.js';
import { sfx, comboPitch } from './audio.js';

export const BUMPER_KICK = 470;        // px/s added along the contact normal
export const BUMPER_BOUNCE = 0.55;
export const BUMPER_FLASH_TIME = 0.5;
export const BUMPER_COOLDOWN = 0.06;   // stops a resting ball double-scoring
export const POP_BUMPER_HITS = 150;

export function collideBumpers(state, ball) {
  for (const b of state.table.bumpers) {
    if (b.cool > 0) continue;
    const dx = ball.x - b.x;
    const dy = ball.y - b.y;
    const min = b.r + ball.r;
    if (dx * dx + dy * dy > min * min) continue;

    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;
    ball.x = b.x + nx * min;
    ball.y = b.y + ny * min;

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= (1 + BUMPER_BOUNCE) * vn * nx;
      ball.vy -= (1 + BUMPER_BOUNCE) * vn * ny;
    }
    ball.vx += nx * BUMPER_KICK;
    ball.vy += ny * BUMPER_KICK;

    b.flash = BUMPER_FLASH_TIME;
    b.cool = BUMPER_COOLDOWN;
    b.hits++;
    state.stats.vents++;
    state.lastHit = 'vent';
    award(state, BUMPER_VALUE, 'EMBER VENT', b.x, b.y - b.r - 4);
    noteEvent(state, 'vent');
    sfx(state.audio, 'bumper', comboPitch(state.combo));
    return true;
  }
  return false;
}

export function updateBumpers(state, dt) {
  for (const b of state.table.bumpers) {
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 2.2);
    if (b.cool > 0) b.cool = Math.max(0, b.cool - dt);
  }
}
