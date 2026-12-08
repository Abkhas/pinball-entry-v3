// modes.js — six named missions, the lock ladder, and ERUPTION multiball with the volcano jackpot.
import { award, popupText } from './scoring.js';
import { newBall } from './state.js';
import { sfx } from './audio.js';

export const MISSIONS = [
  { id: 'vents', name: 'VENT RUNNER', target: 20, unit: 'EMBER VENTS', hint: '20 VENT HITS' },
  { id: 'bank', name: 'CINDER BANK', target: 1, unit: 'BANK CLEARED', hint: 'CLEAR C-I-N-D-E-R' },
  { id: 'volcano', name: 'VOLCANO', target: 2, unit: 'VOLCANO RAMPS', hint: '2 VOLCANO RAMPS' },
  { id: 'lava', name: 'LAVA FLOW', target: 3, unit: 'LAVA RAMPS', hint: '3 LAVA RAMPS' },
  { id: 'skill', name: 'SKILL SHOT', target: 2, unit: 'SKILL SHOTS', hint: '2 SKILL SHOTS' },
  { id: 'orbit', name: 'ORBIT', target: 3, unit: 'ORBITS', hint: '3 ORBITS' },
];

export const LOCKS_NEEDED = 3;
export const JACKPOT_BASE = 250000;
export const JACKPOT_MULT = 5;
export const LOCK_MIN_MISSIONS = 2;
export const ERUPTION_TIME = 3.6;
export const MULTIBALL_BALLS = 3;

export function activeMission(state) {
  return MISSIONS[state.missionsDone.length] || null;
}

export function missionProgress(state, m) {
  if (!m) return { done: true, count: m ? m.target : 0, target: 1 };
  if (state.missionsDone.includes(m.id)) return { done: true, count: m.target, target: m.target };
  const count = Math.min(state.progress[m.id] || 0, m.target);
  return { done: false, count, target: m.target };
}

export function noteEvent(state, id) {
  const m = activeMission(state);
  if (!m || m.id !== id) return false;
  state.progress[id] = (state.progress[id] || 0) + 1;
  if (state.progress[id] >= m.target) {
    state.missionsDone.push(m.id);
    award(state, 25000, 'MISSION · ' + m.name, 412, 360, { popup: false });
    popupText(state, 412, 330, 'MISSION COMPLETE', '#ffd27a');
    sfx(state.audio, 'mission');
    state.banner = {
      text: 'MISSION COMPLETE',
      sub: m.name + ' · MISSIONS ' + state.missionsDone.length + '/6',
      life: 2.4,
      kind: 'mission',
    };
    return true;
  }
  return false;
}

export function jackpotValue(state) {
  return JACKPOT_BASE * (state.multiball ? state.multiplier : 1);
}

export function lockBall(state) {
  if (state.locks >= LOCKS_NEEDED) return false;
  state.locks++;
  popupText(state, 412, 258, 'LOCK ' + state.locks + '/' + LOCKS_NEEDED, '#ffd27a');
  sfx(state.audio, 'lock', 0.9 + state.locks * 0.1);
  if (state.locks >= LOCKS_NEEDED) startMultiball(state);
  return true;
}

export function startMultiball(state) {
  state.multiball = true;
  state.jackpot = true;
  state.banner = { text: 'ERUPTION', sub: 'MULTIBALL · JACKPOT LIT ON VOLCANO', life: ERUPTION_TIME, kind: 'eruption' };
  state.table.crater.pulse = 1;
  sfx(state.audio, 'multiball');
  const spawns = [
    { x: 412 - 74, y: 300, vx: 150, vy: 200 },
    { x: 412 + 74, y: 300, vx: -150, vy: 200 },
  ];
  for (const s of spawns) {
    if (state.balls.filter((b) => b.live).length >= MULTIBALL_BALLS) break;
    const b = newBall(s.x, s.y);
    b.vx = s.vx;
    b.vy = s.vy;
    b.launched = true;
    state.balls.push(b);
  }
  state.ballSave = 6500;
  state.ballSaveMax = 6500;
}

export function endMultiball(state) {
  if (!state.multiball) return;
  state.multiball = false;
  state.jackpot = state.missionsDone.length >= 1;
}

export function updateModes(state, dt) {
  if (!state.multiball) state.jackpot = state.missionsDone.length >= 1;
  if (state.banner) {
    state.banner.life -= dt;
    if (state.banner.life <= 0) state.banner = null;
  }
  if (state.toast) {
    state.toast.life -= dt;
    if (state.toast.life <= 0) state.toast = null;
  }
  if (state.table.crater.pulse > 0) state.table.crater.pulse = Math.max(0, state.table.crater.pulse - dt * 0.8);
  if (state.skillPulse > 0) state.skillPulse = Math.max(0, state.skillPulse - dt);
}
