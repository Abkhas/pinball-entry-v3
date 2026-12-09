// scoring.js — every point in the game runs through award(): multiplier, combo chain, floating popup.
import { formatScore, MAX_MULTIPLIER, START_MULTIPLIER } from './state.js';

export const COMBO_WINDOW = 2.4;   // seconds a chain survives between hits
export const COMBO_STEP = 750;     // extra points per chain link
export const COMBO_CAP = 8;
export const POPUP_LIFE = 1.15;
export const POPUP_RISE = 52;
export const MISSION_AWARD = 25000;

export function award(state, base, label, x, y, opts) {
  if (!(base > 0)) return 0;
  const chain = state.comboTimer > 0 ? Math.min(state.combo + 1, COMBO_CAP) : 0;
  const comboBonus = chain > 1 ? (chain - 1) * COMBO_STEP : 0;
  const pts = Math.round(base * state.multiplier + comboBonus);
  state.score += pts;
  state.combo = chain > 0 ? chain : 1;
  state.comboTimer = COMBO_WINDOW;
  state.comboBest = Math.max(state.comboBest, state.combo);
  state.stats.hits++;
  if (!opts || opts.popup !== false) pushPopup(state, x, y, pts, label, base >= 10000);
  return pts;
}

export function pushPopup(state, x, y, pts, label, big) {
  state.popups.push({
    x, y,
    text: '+' + formatScore(pts),
    sub: label || '',
    t: 0,
    life: big ? POPUP_LIFE * 1.5 : POPUP_LIFE,
    big: !!big,
    drift: (state.popups.length % 3) - 1,
  });
  if (state.popups.length > 20) state.popups.shift();
}

export function updateScoring(state, dt) {
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.comboTimer = 0;
      state.combo = 0;
    }
  }
  for (const p of state.popups) p.t += dt;
  if (state.popups.length) state.popups = state.popups.filter((p) => p.t < p.life);
}

export function raiseMultiplier(state) {
  if (state.multiplier < MAX_MULTIPLIER) {
    state.multiplier += 1;
    popupText(state, 412, 300, 'MULTIPLIER ×' + state.multiplier, '#ffd27a');
    return true;
  }
  return false;
}

export function lowerMultiplier(state) {
  if (state.multiplier > START_MULTIPLIER) {
    state.multiplier -= 1;
    return true;
  }
  return false;
}

export function popupText(state, x, y, text, color) {
  state.popups.push({ x, y, text, sub: '', t: 0, life: POPUP_LIFE * 1.6, big: true, drift: 0, color });
  if (state.popups.length > 20) state.popups.shift();
}

// What the ball is worth when it ends: every hit since the last bonus, at its bank rate.
export function bonusBreakdown(state) {
  const s = state.stats;
  const rows = [
    { label: 'EMBER VENTS', hits: s.vents, unit: 50 },
    { label: 'CINDER DROPS', hits: s.drops, unit: 250 },
    { label: 'LAVA RAMPS', hits: s.lava, unit: 500 },
    { label: 'VOLCANO RAMPS', hits: s.volcano, unit: 500 },
    { label: 'TOP LANES', hits: s.lanes, unit: 100 },
    { label: 'ORBITS', hits: s.orbit, unit: 250 },
    { label: 'CHANNEL GATES', hits: s.channel, unit: 250 },
    { label: 'SLINGSHOTS', hits: s.slings, unit: 25 },
  ];
  let total = 0;
  for (const r of rows) {
    r.value = r.hits * r.unit;
    total += r.value;
  }
  return { rows, total };
}

export function multiplierLadder(state) {
  const ladder = [];
  for (let m = START_MULTIPLIER; m <= MAX_MULTIPLIER; m++) {
    ladder.push({ m, on: state.multiplier >= m, current: state.multiplier === m });
  }
  return ladder;
}
