// plunger.js — charge the spring, launch up the lane, and reward the skill-shot power window.
import { PLUNGER_LANE, SKILL_GATE, SKILL_VALUE } from './table.js';
import { award } from './scoring.js';
import { noteEvent } from './modes.js';
import { launchBall } from './bonus.js';
import { sfx } from './audio.js';

export const CHARGE_RATE = 2.3;      // full charge in ~0.43 s
export const MIN_LAUNCH = 700;
export const MAX_LAUNCH = 1450;
export const SKILL_MIN = 0.5;
export const SKILL_MAX = 0.7;
export const PLUNGER_COOL = 0.2;
export const SKILL_WIDTH = 30;

export function plungerReady(state) {
  return state.balls.some((b) => b.live && !b.launched && b.x > PLUNGER_LANE.left && b.y > PLUNGER_LANE.top);
}

export function updatePlunger(state, dt) {
  const p = state.plunger;
  if (p.cool > 0) p.cool = Math.max(0, p.cool - dt);
  if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 3);

  if (p.held && !p.charging && p.cool <= 0 && plungerReady(state)) {
    p.charging = true;
    p.charge = 0;
  }
  if (p.charging && p.held) {
    p.charge = Math.min(1, p.charge + CHARGE_RATE * dt);
    state.skillLit = p.charge >= SKILL_MIN && p.charge <= SKILL_MAX;
    state.skillPulse = state.skillLit ? 1 : Math.max(0, state.skillPulse - dt * 4);
  } else if (p.charging) {
    launch(state);
  }
  if (!p.charging) {
    state.skillLit = false;
  }

  // A weak plunge that falls back into the lane is plunger-ready again.
  for (const b of state.balls) {
    if (!b.live || !b.launched || b.ramp) continue;
    if (b.x < PLUNGER_LANE.left || b.y < PLUNGER_LANE.rest - 40) continue;
    if (Math.hypot(b.vx, b.vy) < 45) b.launched = false;
  }
}

export function launch(state) {
  const p = state.plunger;
  const ball = state.balls.find((b) => b.live && !b.launched);
  const charge = p.charge;
  p.charging = false;
  p.charge = 0;
  p.flash = 1;
  p.cool = PLUNGER_COOL;
  if (!ball) return;

  ball.vy = -(MIN_LAUNCH + (MAX_LAUNCH - MIN_LAUNCH) * charge);
  ball.vx = 0;
  ball.launched = true;
  ball.skillArmed = charge >= SKILL_MIN && charge <= SKILL_MAX;
  sfx(state.audio, 'launch', 0.85 + charge * 0.3);
  launchBall(state);
}

export function checkSkillShot(state, ball) {
  const p = state.plunger;
  if (!ball.skillArmed) return false;
  if (ball.vy >= 0) return false;
  if (ball.y > SKILL_GATE.y || Math.abs(ball.x - SKILL_GATE.x) > SKILL_WIDTH) return false;
  ball.skillArmed = false;
  state.table.skill.flash = 1;
  state.stats.skills++;
  state.lastHit = 'skill';
  award(state, SKILL_VALUE, 'SKILL SHOT', SKILL_GATE.x - 20, SKILL_GATE.y - 18);
  noteEvent(state, 'skill');
  sfx(state.audio, 'skill');
  return true;
}

export function updateSkillFx(state, dt) {
  if (state.table.skill.flash > 0) state.table.skill.flash = Math.max(0, state.table.skill.flash - dt * 1.8);
}
