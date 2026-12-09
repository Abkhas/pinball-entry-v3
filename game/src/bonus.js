// bonus.js — end-of-ball tally, the drain path into it, and the game-over / high-score bookkeeping.
import { BALLS_PER_GAME, newBall, formatScore } from './state.js';
import { PLUNGER_LANE } from './table.js';
import { bonusBreakdown, lowerMultiplier } from './scoring.js';
import { spendBallSave, armBallSave } from './ball-save.js';
import { endMultiball } from './modes.js';
import { resetChannel } from './ember-channel.js';
import { sfx } from './audio.js';

export const BONUS_DELAY = 0.9;
export const BONUS_ROW_TIME = 0.42;
export const BONUS_HOLD = 2.4;
export const BONUS_SKIP_HOLD = 1.2;
export const GAME_OVER_DELAY = 6;
export const INITIALS_BLINK = 0.5;

export function startBonus(state) {
  state.mode = 'bonus';
  const b = bonusBreakdown(state);
  lowerMultiplier(state);
  const mult = state.multiplier;
  state.bonus = {
    rows: b.rows,
    base: b.total,
    mult,
    total: b.total * mult,
    shown: 0,
    row: -1,
    t: 0,
    banked: false,
    holdT: 0,
    running: true,
  };
}

export function updateBonus(state, dt) {
  if (state.mode !== 'bonus') return;
  const b = state.bonus;
  b.t += dt;
  if (b.t < BONUS_DELAY) return;

  const elapsed = b.t - BONUS_DELAY;
  const row = Math.min(b.rows.length, Math.floor(elapsed / BONUS_ROW_TIME));
  if (row > b.row) b.row = row;
  let sum = 0;
  for (let i = 0; i < Math.max(0, b.row); i++) sum += b.rows[i].value;
  b.shown = sum;

  if (!b.banked && b.row >= b.rows.length) {
    b.banked = true;
    b.shown = b.base;
    state.score += b.total;
    sfx(state.audio, 'bonus');
    b.holdT = 0;
  }
  if (b.banked) {
    b.holdT += dt;
    if (b.holdT > BONUS_HOLD) finishBall(state);
  }
}

export function finishBall(state) {
  if (state.ballNo >= BALLS_PER_GAME) {
    gameOver(state);
    return;
  }
  state.mode = 'play';
  state.ballNo++;
  state.ballsLeft = BALLS_PER_GAME - state.ballNo + 1;
  state.balls = [newBall(PLUNGER_LANE.x, PLUNGER_LANE.rest)];
  state.combo = 0;
  state.comboTimer = 0;
  state.ballSave = 0;
  state.ballSaveMax = 0;
  state.plunger.charge = 0;
  state.plunger.held = false;
  state.skillLit = false;
  state.tilt = 0;
  state.ballStartT = 0;
  resetChannel(state);
  state.bonus = { base: 0, total: 0, shown: 0, t: 0, running: false, rows: [], row: 0, mult: 1, banked: true, holdT: 0 };
  state.lastScore = state.score;
  state.banner = { text: 'BALL ' + state.ballNo, sub: 'PLAYER ONE · ' + formatScore(state.score), life: 2.2, kind: 'ball' };
}

export function gameOver(state) {
  state.mode = 'over';
  state.gameOverT = 0;
  const lowest = state.highScores[state.highScores.length - 1];
  state.qualified = state.score > lowest.score;
  state.entryPos = -1;
  state.entryReady = false;
  if (state.qualified) {
    state.initials = [0, 0, 0];
    state.entryBlink = 0;
  }
  state.banner = null;
  sfx(state.audio, 'gameover');
}

export function commitInitials(state) {
  const name = state.initials.map((i) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]).join('');
  const entry = { name, score: Math.round(state.score), current: true };
  state.highScores.push(entry);
  state.highScores.sort((a, b) => b.score - a.score);
  const kept = state.highScores.slice(0, 5);
  state.highScores = kept.map((h) => ({ ...h, current: h === entry }));
  state.qualified = false;
  state.entryReady = true;
}

export function cycleInitial(state, slot, dir) {
  state.initials[slot] = (state.initials[slot] + dir + 26) % 26;
  state.entryBlink = 0;
}

// Called by physics the moment a ball falls past the drain line.
export function drainBall(state, ball) {
  if (!ball.live) return;
  if (spendBallSave(state, ball)) return;
  sfx(state.audio, 'drain');
  ball.live = false;
  ball.trail.length = 0;
  if (state.mode !== 'play') return;
  const live = state.balls.filter((b) => b.live);
  if (live.length > 0) return; // still in multiball: play continues
  if (state.multiball) endMultiball(state);
  startBonus(state);
}

export function launchBall(state) {
  state.ballStartT = 0;
  armBallSave(state);
}
