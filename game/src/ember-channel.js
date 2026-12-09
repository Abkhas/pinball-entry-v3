// ember-channel.js — three standup spill gates: each pays, all three lit spill into the lock ladder.
import {
  CHANNEL_VALUE, CHANNEL_SPILL_VALUE, CHANNEL_OVERFLOW_VALUE, CHANNEL_HIT_RADIUS,
} from './table.js';
import { award, popupText } from './scoring.js';
import { lockBall } from './modes.js';
import { sfx } from './audio.js';

export const CHANNEL_FLASH_TIME = 0.9;
export const CHANNEL_BOUNCE = 1.35;
export const PENDING_POPUP = 1.6;

export function channelLit(state) {
  return state.table.channel.filter((g) => g.lit).length;
}

function solidBounce(ball, g) {
  const dx = ball.x - g.x;
  const dy = ball.y - g.y;
  const d = Math.hypot(dx, dy) || 1;
  const min = CHANNEL_HIT_RADIUS + ball.r;
  ball.x = g.x + (dx / d) * min;
  ball.y = g.y + (dy / d) * min;
  const vn = (ball.vx * dx + ball.vy * dy) / d;
  if (vn < 0) {
    ball.vx -= CHANNEL_BOUNCE * vn * (dx / d);
    ball.vy -= CHANNEL_BOUNCE * vn * (dy / d);
  }
}

export function collideEmberChannel(state, ball) {
  for (const g of state.table.channel) {
    const dx = ball.x - g.x;
    const dy = ball.y - g.y;
    const min = CHANNEL_HIT_RADIUS + ball.r;
    if (dx * dx + dy * dy > min * min) continue;

    solidBounce(ball, g);
    if (g.lit) {
      sfx(state.audio, 'drop', 0.8);
      continue;
    }
    hitGate(state, g);
    return true;
  }
  return false;
}

function hitGate(state, g) {
  g.lit = true;
  g.flash = 1;
  state.stats.channel++;
  state.lastHit = 'channel';
  const lit = channelLit(state);
  award(state, CHANNEL_VALUE, 'CHANNEL GATE ' + lit + '/3', g.x, g.y - 22);
  sfx(state.audio, 'drop', 1.02 + lit * 0.05);
  if (lit >= state.table.channel.length) spillChannel(state);
}

export function spillChannel(state) {
  const wasSpilled = state.table.channelSpill > 0;
  state.stats.spills++;
  state.table.channelSpill = CHANNEL_FLASH_TIME;
  award(state, CHANNEL_SPILL_VALUE, 'CHANNEL SPILL', 412, 300);
  for (const g of state.table.channel) {
    g.lit = false;
    g.flash = 0;
  }

  const locked = state.multiball ? false : lockBall(state);
  if (locked) {
    popupText(state, 412, 268, 'SPILL · LOCK +1', '#ffd27a');
  } else {
    award(state, CHANNEL_OVERFLOW_VALUE, 'SPILL OVERFLOW', 412, 268);
    if (!wasSpilled) popupText(state, 412, 268, 'SPILL · LADDER FULL', '#ffd27a');
  }
  sfx(state.audio, 'bank');
  return locked;
}

export function resetChannel(state) {
  state.table.channelSpill = 0;
  for (const g of state.table.channel) {
    g.lit = false;
    g.flash = 0;
  }
}

export function updateChannel(state, dt) {
  const t = state.table;
  if (t.channelSpill > 0) t.channelSpill = Math.max(0, t.channelSpill - dt);
  for (const g of t.channel) if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 2.2);
}
