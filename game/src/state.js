// state.js — the one object that is a game of CINDERFALL: score, balls, multiplier, missions, locks.
import { buildTable, PLUNGER_LANE } from './table.js';
import { createFlippers } from './flippers.js';
import { createAudio } from './audio.js';

export const BALLS_PER_GAME = 3;
export const START_MULTIPLIER = 2;
export const MAX_MULTIPLIER = 5;
export const BALL_RADIUS = 11;
export const TILT_LIMIT = 3;

export const HIGH_SCORES = [
  { name: 'KHA', score: 1240500 },
  { name: 'EMB', score: 908400 },
  { name: 'MAG', score: 540000 },
  { name: 'RUX', score: 402500 },
  { name: 'ASH', score: 268000 },
];

// 812900 -> "812,900". Monospace digits, no locale surprises.
export function formatScore(n) {
  const s = String(Math.max(0, Math.round(n)));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ',';
    out += s[i];
  }
  return out;
}

export function newBall(x, y) {
  return {
    x, y, vx: 0, vy: 0, r: BALL_RADIUS,
    trail: [], trailT: 0,
    ramp: null, rampT: 0, rampLen: 1,
    outlane: false, orbitCd: 0, stuck: 0, live: true, index: 0,
  };
}

export function createState() {
  const table = buildTable();
  return {
    clock: 0,
    mode: 'play', // play | bonus | over
    paused: false,
    frozen: false,
    showProof: false,
    ballNo: 1,
    ballsLeft: BALLS_PER_GAME,
    score: 0,
    multiplier: START_MULTIPLIER,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    table,
    balls: [newBall(PLUNGER_LANE.x, PLUNGER_LANE.rest)],
    flippers: createFlippers(),
    plunger: { charge: 0, charging: false, held: false, flash: 0, cool: 0 },
    skillLit: false,
    skillPulse: 0,
    lastHit: '',
    stats: {
      vents: 0, drops: 0, banks: 0, lanes: 0, laneSets: 0,
      lava: 0, volcano: 0, orbit: 0, skills: 0, slings: 0,
      channel: 0, spills: 0,
      saves: 0, ballSeconds: 0, bestBall: 0, hits: 0,
    },
    missionsDone: [],
    progress: {},
    locks: 0,
    multiball: false,
    jackpot: false,
    ballSave: 0,
    ballSaveMax: 0,
    tilt: 0,
    tiltFlash: 0,
    nudgeCool: 0,
    popups: [],
    banner: null,
    toast: null,
    bonus: { base: 0, total: 0, shown: 0, t: 0, running: false, label: '' },
    highScores: HIGH_SCORES.map((h) => ({ ...h })),
    qualified: false,
    initials: [0, 0, 0],
    entrySlot: 0,
    entryReady: false,
    entryPos: -1,
    entryBlink: 0,
    audio: createAudio(),
    gameOverT: 0,
    ballStartT: 0,
    lastScore: 0,
  };
}

export function liveBalls(state) {
  return state.balls.filter((b) => b.live);
}
