// audio.js — a small WebAudio synth: every sound is oscillators and noise made at call time, no assets.
export const MASTER_GAIN = 0.32;
export const NOISE_SECONDS = 1;

const VOICES = {
  flip:      { type: 'triangle', f0: 220, f1: 90, dur: 0.07, gain: 0.30 },
  bumper:    { type: 'square', f0: 620, f1: 190, dur: 0.13, gain: 0.26, noise: 0.16 },
  sling:     { type: 'sawtooth', f0: 340, f1: 150, dur: 0.09, gain: 0.20 },
  drop:      { type: 'square', f0: 880, f1: 440, dur: 0.08, gain: 0.22 },
  bank:      { type: 'triangle', f0: 440, f1: 880, dur: 0.22, gain: 0.26 },
  lane:      { type: 'sine', f0: 1200, f1: 1600, dur: 0.09, gain: 0.18 },
  lanes:     { type: 'sine', f0: 900, f1: 1800, dur: 0.3, gain: 0.22 },
  ramp:      { type: 'sawtooth', f0: 180, f1: 620, dur: 0.26, gain: 0.20 },
  orbit:     { type: 'sine', f0: 520, f1: 1040, dur: 0.2, gain: 0.2 },
  skill:     { type: 'triangle', f0: 660, f1: 1320, dur: 0.28, gain: 0.28 },
  launch:    { type: 'sawtooth', f0: 120, f1: 340, dur: 0.18, gain: 0.24, noise: 0.2 },
  drain:     { type: 'sine', f0: 240, f1: 60, dur: 0.5, gain: 0.28 },
  save:      { type: 'triangle', f0: 300, f1: 900, dur: 0.3, gain: 0.26 },
  lock:      { type: 'square', f0: 300, f1: 600, dur: 0.18, gain: 0.24 },
  mission:   { type: 'triangle', f0: 520, f1: 780, dur: 0.4, gain: 0.26 },
  jackpot:   { type: 'square', f0: 400, f1: 1200, dur: 0.6, gain: 0.3 },
  multiball: { type: 'sawtooth', f0: 90, f1: 420, dur: 0.9, gain: 0.3, noise: 0.3 },
  bonus:     { type: 'sine', f0: 900, f1: 900, dur: 0.05, gain: 0.12 },
  gameover:  { type: 'sine', f0: 320, f1: 70, dur: 1.4, gain: 0.3 },
  tilt:      { type: 'square', f0: 160, f1: 40, dur: 0.7, gain: 0.3 },
};

export function createAudio() {
  return { ctx: null, master: null, muted: false, noise: null };
}

export function initAudio(audio) {
  if (!audio) return null;
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = MASTER_GAIN;
  master.connect(ctx.destination);
  audio.ctx = ctx;
  audio.master = master;
  audio.noise = makeNoise(ctx);
  return ctx;
}

function makeNoise(ctx) {
  const len = Math.floor(ctx.sampleRate * NOISE_SECONDS);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function setMuted(audio, muted) {
  if (!audio) return;
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : MASTER_GAIN;
}

function tone(audio, v, at, pitch) {
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = v.type;
  const f0 = v.f0 * pitch;
  const f1 = v.f1 * pitch;
  const dur = v.dur;
  osc.frequency.setValueAtTime(f0, at);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v.gain), at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(audio.master);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

function noiseBurst(audio, at, amount, dur) {
  if (!amount) return;
  const ctx = audio.ctx;
  const src = ctx.createBufferSource();
  src.buffer = audio.noise;
  const g = ctx.createGain();
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1800;
  g.gain.setValueAtTime(amount, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(bp).connect(g).connect(audio.master);
  src.start(at);
  src.stop(at + dur + 0.02);
}

export function sfx(audio, name, pitch) {
  if (!audio || !audio.ctx || audio.muted) return;
  const v = VOICES[name];
  if (!v) return;
  const at = audio.ctx.currentTime + 0.005;
  tone(audio, v, at, pitch || 1);
  noiseBurst(audio, at, v.noise, v.dur);
}

export function comboPitch(combo) {
  return 1 + Math.min(6, combo) * 0.06;
}
