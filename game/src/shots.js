// shots.js — deterministic staged table states used for the four saved screenshots (?shot=cover|aim|proof|eruption).
import { pushPopup } from './scoring.js';

export const SHOT_NAMES = ['cover', 'aim', 'proof', 'eruption'];
export const SHOT_CLOCK = 12.408;

function put(ball, x, y, vx, vy) {
  ball.x = x;
  ball.y = y;
  ball.vx = vx || 0;
  ball.vy = vy || 0;
  ball.live = true;
  ball.launched = true;
}

function trail(ball, pts) {
  ball.trail = pts.map((p, i) => ({ x: p[0], y: p[1], life: (i + 1) / pts.length }));
}

function newStagedBall(state) {
  return {
    x: 0, y: 0, vx: 0, vy: 0, r: 11, trail: [], trailT: 0,
    ramp: null, rampT: 0, rampLen: 1, outlane: false, orbitCd: 0,
    stuck: 0, live: true, index: state.balls.length,
  };
}

function baseStats(s) {
  return Object.assign({
    vents: 0, drops: 0, banks: 0, lanes: 0, laneSets: 0,
    lava: 0, volcano: 0, orbit: 0, skills: 0, slings: 0,
    channel: 0, spills: 0,
    saves: 0, ballSeconds: 0, bestBall: 0, hits: 0,
  }, s);
}

function stageCover(state) {
  state.score = 128400;
  state.ballNo = 1;
  state.ballsLeft = 3;
  state.multiplier = 2;
  state.missionsDone = ['vents', 'bank'];
  state.progress = { vents: 20, bank: 1, volcano: 1, lava: 1, skills: 0, orbit: 1 };
  state.locks = 1;
  state.jackpot = true;
  state.stats = baseStats({
    vents: 21, drops: 9, banks: 1, lanes: 6, laneSets: 1,
    lava: 1, volcano: 1, orbit: 1, skills: 0, slings: 44,
    channel: 1, spills: 0,
    saves: 1, hits: 78, ballSeconds: 84, bestBall: 84,
  });
  state.table.channel[0].lit = true;
  state.table.channel[1].flash = 0;

  const b = state.balls[0];
  put(b, 538, 542, 226, -352);
  trail(b, [[470, 604], [492, 588], [510, 574], [524, 560], [532, 552]]);

  state.table.bumpers[0].flash = 0.72;
  state.table.bumpers[0].hits = 21;
  state.table.ramps[1].flash = 0.4;
  state.table.drops[0].flash = 0.35;
  state.table.drops[3].down = true;
  state.table.slings[1].flash = 0.5;

  state.popups = [];
  pushPopup(state, 286, 316, 500, 'EMBER VENT', false);
  pushPopup(state, 412, 250, 50000, 'VOLCANO RAMP', true);
  state.lastHit = 'vent';
  state.ballSave = 0;
  state.ballSaveMax = 0;
}

function stageAim(state) {
  state.score = 308000;
  state.ballNo = 2;
  state.ballsLeft = 2;
  state.multiplier = 3;
  state.missionsDone = ['vents', 'bank'];
  state.progress = { vents: 20, bank: 1, volcano: 1, lava: 2, skills: 1, orbit: 2 };
  state.locks = 2;
  state.jackpot = true;
  state.stats = baseStats({
    vents: 38, drops: 15, banks: 2, lanes: 7, laneSets: 1,
    lava: 2, volcano: 1, orbit: 2, skills: 1, slings: 96,
    channel: 2, spills: 0,
    saves: 2, hits: 168, ballSeconds: 148, bestBall: 92,
  });
  state.table.channel[0].lit = true;
  state.table.channel[1].lit = true;
  state.table.channel[1].flash = 0.55;

  const b = state.balls[0];
  put(b, 352, 536, 176, -150);
  trail(b, [[300, 604], [316, 592], [330, 578], [340, 564], [346, 550]]);

  state.table.drops[0].down = true;
  state.table.drops[1].down = true;
  state.table.drops[3].down = true;
  state.table.drops[3].flash = 0.55;
  state.table.rollovers[0].lit = true;
  state.table.rollovers[2].lit = true;
  state.table.lanesLit = [true, false, true];
  state.table.bumpers[2].flash = 0.35;
  state.table.ramps[0].flash = 0.25;

  state.flippers[0].pressed = true;
  state.flippers[0].angle = 0.18;
  state.flippers[0].snapFlash = 0.8;
  state.flippers[0].arc = [{ angle: 0.52, life: 0.5 }, { angle: 0.34, life: 0.8 }];
  state.flippers[1].pressed = false;

  state.popups = [];
  state.lastHit = 'channel';
  state.combo = 2;
  state.comboTimer = 1.8;
  state.comboBest = 5;
  state.ballSave = 4200;
  state.ballSaveMax = 6000;
  state.skillLit = false;
}

function stageProof(state) {
  state.score = 512000;
  state.ballNo = 2;
  state.ballsLeft = 2;
  state.multiplier = 4;
  state.missionsDone = ['vents', 'bank', 'volcano'];
  state.progress = { vents: 20, bank: 1, volcano: 2, lava: 2, skills: 1, orbit: 2 };
  state.locks = 2;
  state.jackpot = true;
  state.showProof = true;
  state.stats = baseStats({
    vents: 46, drops: 21, banks: 3, lanes: 9, laneSets: 1,
    lava: 2, volcano: 3, orbit: 2, skills: 1, slings: 132,
    channel: 3, spills: 0,
    saves: 2, hits: 219, ballSeconds: 231, bestBall: 96,
  });
  // All three gates lit: the spill is armed and the lock ladder is one step from eruption.
  for (const g of state.table.channel) g.lit = true;
  state.table.channel[2].flash = 1;
  state.table.channel[0].flash = 0.4;
  state.table.channelSpill = 0;

  const b = state.balls[0];
  put(b, 596, 596, -190, -230);
  trail(b, [[648, 646], [628, 630], [614, 614], [604, 604]]);
  state.flippers[0].pressed = true;
  state.flippers[0].angle = 0.24;
  state.flippers[0].snapFlash = 0.9;
  state.flippers[0].arc = [{ angle: 0.5, life: 0.6 }, { angle: 0.3, life: 0.9 }];
  state.flippers[1].pressed = true;
  state.flippers[1].angle = Math.PI - 0.24;
  state.table.ramps[1].flash = 0.3;
  state.table.crater.pulse = 0.35;
  state.table.drops[0].down = true;
  state.table.drops[3].down = true;
  state.table.drops[4].down = true;
  state.table.rollovers[1].lit = true;
  state.popups = [];
  state.ballSave = 0;
  state.ballSaveMax = 0;
  state.combo = 4;
  state.comboTimer = 1.5;
  state.comboBest = 7;
  state.lastHit = 'channel';
}

function stageEruption(state) {
  state.score = 812900;
  state.ballNo = 3;
  state.ballsLeft = 1;
  state.multiplier = 5;
  state.missionsDone = ['vents', 'bank', 'volcano', 'lava', 'skill'];
  state.progress = { vents: 20, bank: 1, volcano: 2, lava: 3, skills: 2, orbit: 2 };
  state.locks = 3;
  state.multiball = true;
  state.jackpot = true;
  state.stats = baseStats({
    vents: 50, drops: 23, banks: 3, lanes: 9, laneSets: 1,
    lava: 3, volcano: 4, orbit: 2, skills: 2, slings: 148,
    channel: 4, spills: 1,
    saves: 3, hits: 262, ballSeconds: 286, bestBall: 104,
  });
  // The spill fired and reset the channel; one gate is already re-lit in multiball.
  state.table.channel[1].lit = true;
  state.table.channel[2].flash = 0;

  const b = state.balls[0];
  put(b, 352, 366, -186, 268);
  trail(b, [[400, 286], [388, 314], [376, 338], [362, 356]]);

  const b2 = newStagedBall(state);
  put(b2, 430, 520, -64, 258);
  trail(b2, [[446, 446], [442, 468], [438, 488], [434, 506]]);
  state.balls.push(b2);

  state.table.bumpers[1].flash = 0.62;
  state.table.bumpers[2].flash = 0.3;
  state.table.crater.pulse = 0.6;
  state.table.ramps[1].flash = 0.8;
  state.table.drops[1].down = true;
  state.table.drops[4].down = true;
  state.table.rollovers[0].lit = true;
  state.table.rollovers[1].lit = true;
  state.table.rollovers[2].lit = true;
  state.table.lanesLit = [true, true, true];
  state.table.slings[0].flash = 0.4;

  state.combo = 3;
  state.comboTimer = 1.2;
  state.comboBest = 9;
  state.lastHit = 'volcano';

  state.ballSave = 3800;
  state.ballSaveMax = 6500;
  state.popups = [];
  pushPopup(state, 412, 570, 0, '', false);
  state.popups[0].text = 'SAVED';
  state.popups[0].t = 0.18;
  state.popups[0].life = 1.4;
  state.banner = {
    text: 'ERUPTION',
    sub: 'MULTIBALL · JACKPOT LIT ON VOLCANO',
    life: 3.1,
    kind: 'eruption',
  };
}

export function stageShot(state, name) {
  state.clock = SHOT_CLOCK;
  state.mode = 'play';
  state.frozen = true;
  switch (name) {
    case 'cover': stageCover(state); break;
    case 'aim': stageAim(state); break;
    case 'proof': stageProof(state); break;
    case 'eruption': stageEruption(state); break;
    default: return false;
  }
  state.frozen = true;
  state.paused = false;
  return true;
}
