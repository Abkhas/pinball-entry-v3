// ball-save.js — the drain insurance window: arm it, count it down, spend it once on a drain.
import { BALL_SAVE_MS } from './table.js';
import { popupText } from './scoring.js';
import { sfx } from './audio.js';

export const BALL_SAVE_SECONDS = BALL_SAVE_MS / 1000;
export const BALL_SAVE_FLASH = 0.6;
export const SAVE_RETURN_SPEED = 300;

export function armBallSave(state) {
  state.ballSave = BALL_SAVE_MS;
  state.ballSaveMax = BALL_SAVE_MS;
  popupText(state, 412, 470, 'BALL SAVE', '#ff9d5c');
  sfx(state.audio, 'lock');
}

export function ballSaveActive(state) {
  return state.ballSave > 0;
}

export function updateBallSave(state, dt) {
  if (state.ballSave > 0) {
    state.ballSave = Math.max(0, state.ballSave - dt * 1000);
    if (state.ballSave === 0 && state.ballSaveMax > 0) {
      state.ballSaveMax = 0;
    }
  }
}

// Returns true when the save is spent and the ball was put back in play.
export function spendBallSave(state, ball) {
  if (state.ballSave <= 0) return false;
  state.ballSave = 0;
  state.ballSaveMax = 0;
  state.stats.saves++;
  ball.live = true;
  ball.outlane = false;
  ball.ramp = null;
  ball.x = 412 + (Math.random() < 0.5 ? -34 : 34);
  ball.y = 548;
  ball.vx = ball.x < 412 ? 90 : -90;
  ball.vy = -SAVE_RETURN_SPEED;
  popupText(state, 412, 470, 'SAVED', '#7ce8ff');
  sfx(state.audio, 'save');
  state.banner = { text: 'BALL SAVED', sub: 'BACK IN PLAY', life: 1.6, kind: 'save' };
  return true;
}
