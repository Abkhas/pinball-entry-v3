// main.js — boot: canvas, state, input, the frame loop, and the ?shot= staging hook for screenshots.
import { createState } from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { initAudio, sfx } from './audio.js';
import { stepGame } from './physics.js';
import { stageShot } from './shots.js';
import { formatScore } from './state.js';

export const CANVAS_ID = 'table';
export const MAX_FRAME = 0.05;
export const STATUS_EVERY = 0.25;

const canvas = document.getElementById(CANVAS_ID);
const ctx = canvas.getContext('2d', { alpha: false });
let state = createState();
const renderer = createRenderer();
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(state, shot);

function restart() {
  const scores = state.highScores;
  const audio = state.audio;
  const fresh = createState();
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
  state.highScores = scores;
  state.audio = audio;
  initAudio(state.audio);
  sfx(state.audio, 'launch', 0.8);
}

createInput({
  getState: () => state,
  canvas,
  onRestart: restart,
});

let last = performance.now();
let statusT = 0;
let lastStatus = '';

function announce(now, dt) {
  statusT += dt;
  if (statusT < STATUS_EVERY) return;
  statusT = 0;
  const text = state.mode === 'over'
    ? 'Game over. Score ' + formatScore(state.score) + '.'
    : 'Ball ' + state.ballNo + ' of 3. Score ' + formatScore(state.score) + '. Multiplier ' + state.multiplier + '.';
  if (text !== lastStatus && statusEl) {
    statusEl.textContent = text;
    lastStatus = text;
  }
}

function frame(now) {
  const dt = Math.min(MAX_FRAME, Math.max(0, (now - last) / 1000));
  last = now;

  if (!state.frozen && !state.paused) {
    stepGame(state, dt);
    announce(now, dt);
  }
  renderer.draw(ctx, state);
  window.__cinderfallReady = true;
  requestAnimationFrame(frame);
}

window.__cinderfall = state;
initAudio(state.audio);
if (document.readyState === 'complete') {
  requestAnimationFrame(frame);
} else {
  window.addEventListener('load', () => requestAnimationFrame(frame));
}
