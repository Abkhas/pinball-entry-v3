// hud.js — the two side panels: score/ball/multiplier/missions on the left, high scores and stats on the right.
import { formatScore, BALLS_PER_GAME } from './state.js';
import { MISSIONS, activeMission, missionProgress, LOCKS_NEEDED, jackpotValue } from './modes.js';
import { bonusBreakdown, multiplierLadder, COMBO_WINDOW } from './scoring.js';
import { ballSaveActive } from './ball-save.js';

export const PANEL_L = { x: 12, y: 12, w: 208, h: 696 };
export const PANEL_R = { x: 1060, y: 12, w: 208, h: 696 };

export const COL_GOLD = '#ffd27a';
export const COL_EMBER = '#ff8a4a';
export const COL_CREAM = '#ffe7bf';
export const COL_ASH = '#d6c9ba';
export const COL_DIM = '#96857a';
export const COL_SCORE = '#fff3e2';
export const COL_RED = '#ff5c4a';
export const FONT = '"Courier New", ui-monospace, Menlo, monospace';

export function mono(ctx, text, x, y, size, color, weight, align) {
  ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

export function panel(ctx, p, accent) {
  const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
  g.addColorStop(0, 'rgba(38,22,26,0.94)');
  g.addColorStop(0.5, 'rgba(24,15,20,0.94)');
  g.addColorStop(1, 'rgba(16,10,14,0.96)');
  ctx.fillStyle = g;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.strokeStyle = 'rgba(255,140,90,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
  ctx.strokeStyle = accent || 'rgba(255,210,122,0.35)';
  ctx.beginPath();
  ctx.moveTo(p.x + 10, p.y + 8);
  ctx.lineTo(p.x + 10, p.y + p.h - 8);
  ctx.stroke();
}

export function header(ctx, text, x, y, color) {
  mono(ctx, text, x, y, 11, color || COL_DIM, 700);
  ctx.fillStyle = 'rgba(255,140,90,0.25)';
  ctx.fillRect(x, y + 5, 176, 1);
}

export function bar(ctx, x, y, w, h, frac, color, dim) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  const f = Math.max(0, Math.min(1, frac));
  if (f > 0) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(1, w * f), h);
  }
  ctx.strokeStyle = dim ? 'rgba(255,210,122,0.18)' : 'rgba(255,210,122,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function ballPips(ctx, x, y, state) {
  for (let i = 0; i < BALLS_PER_GAME; i++) {
    const left = i >= BALLS_PER_GAME - (BALLS_PER_GAME - state.ballNo + 1);
    ctx.beginPath();
    ctx.arc(x + i * 18, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = left ? COL_GOLD : 'rgba(255,210,122,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,122,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawLeftPanel(ctx, state) {
  const p = PANEL_L;
  panel(ctx, p);
  const x = p.x + 22;

  mono(ctx, 'CINDERFALL', x, p.y + 34, 19, COL_GOLD);
  mono(ctx, 'PLAYER ONE', x, p.y + 52, 9, COL_DIM);

  header(ctx, 'SCORE', x, p.y + 80);
  mono(ctx, formatScore(state.score), x, p.y + 112, 30, COL_SCORE);

  header(ctx, 'BALL', x, p.y + 142);
  mono(ctx, state.ballNo + ' / ' + BALLS_PER_GAME, x, p.y + 162, 14, COL_ASH);
  ballPips(ctx, x + 86, p.y + 157, state);

  header(ctx, 'MULTIPLIER', x, p.y + 190);
  const ladder = multiplierLadder(state);
  ladder.forEach((m, i) => {
    const bx = x + i * 44;
    const by = p.y + 200;
    ctx.fillStyle = m.current ? COL_EMBER : m.on ? 'rgba(255,138,74,0.4)' : 'rgba(255,138,74,0.1)';
    ctx.fillRect(bx, by, 38, 22);
    ctx.strokeStyle = m.current ? COL_GOLD : 'rgba(255,210,122,0.25)';
    ctx.lineWidth = m.current ? 2 : 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, 37, 21);
    mono(ctx, '×' + m.m, bx + 19, by + 16, 13, m.current ? '#1a0f0c' : m.on ? COL_GOLD : COL_DIM, 700, 'center');
  });

  header(ctx, 'MISSIONS', x, p.y + 250);
  MISSIONS.forEach((m, i) => {
    const y = p.y + 268 + i * 19;
    const prog = missionProgress(state, m);
    const active = activeMission(state);
    const isActive = active && active.id === m.id;
    const color = prog.done ? COL_GOLD : isActive ? COL_SCORE : COL_DIM;
    mono(ctx, (prog.done ? '✓' : String(i + 1)) + ' ' + m.name, x, y, 11, color);
    mono(
      ctx,
      prog.done ? 'DONE' : prog.count + '/' + prog.target,
      x + 176, y, 11, prog.done ? COL_GOLD : isActive ? COL_EMBER : COL_DIM, 700, 'right'
    );
  });

  header(ctx, 'ERUPTION LOCKS', x, p.y + 400);
  for (let i = 0; i < LOCKS_NEEDED; i++) {
    const cx = x + 10 + i * 26;
    const cy = p.y + 424;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < state.locks ? COL_EMBER : 'rgba(255,138,74,0.1)';
    ctx.fill();
    ctx.strokeStyle = i < state.locks ? COL_GOLD : 'rgba(255,210,122,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  mono(ctx, state.locks + ' / ' + LOCKS_NEEDED, x + 88, p.y + 429, 13, COL_ASH);

  header(ctx, 'JACKPOT', x, p.y + 456);
  const lit = state.jackpot || state.multiball;
  if (lit) {
    ctx.save();
    ctx.shadowColor = COL_EMBER;
    ctx.shadowBlur = 12;
    mono(ctx, formatScore(jackpotValue(state)), x, p.y + 480, 20, COL_GOLD);
    ctx.restore();
  } else {
    mono(ctx, formatScore(jackpotValue(state)), x, p.y + 480, 20, COL_DIM);
  }
  mono(ctx, state.multiball ? 'MULTIBALL LIVE' : lit ? 'LIT · VOLCANO RAMP' : 'NOT LIT', x, p.y + 495, 9, lit ? COL_EMBER : COL_DIM);

  header(ctx, 'BALL SAVE', x, p.y + 522);
  const saveFrac = state.ballSaveMax > 0 ? state.ballSave / state.ballSaveMax : 0;
  bar(ctx, x, p.y + 532, 176, 10, saveFrac, ballSaveActive(state) ? COL_CREAM : 'rgba(255,231,191,0.18)');
  mono(ctx, ballSaveActive(state) ? (state.ballSave / 1000).toFixed(1) + 's' : 'OFF', x + 176, p.y + 558, 10, ballSaveActive(state) ? COL_CREAM : COL_DIM, 700, 'right');

  header(ctx, 'BONUS BANK', x, p.y + 578);
  const bank = bonusBreakdown(state).total;
  mono(ctx, formatScore(bank) + ' × ' + state.multiplier, x, p.y + 600, 15, COL_ASH);
  mono(ctx, 'PAID AT BALL END', x, p.y + 614, 9, COL_DIM);

  header(ctx, 'COMBO', x, p.y + 638);
  mono(ctx, state.combo > 1 ? '×' + state.combo : '—', x, p.y + 660, 15, state.combo > 1 ? COL_EMBER : COL_DIM);
  bar(ctx, x + 52, p.y + 651, 124, 8, state.comboTimer > 0 ? state.comboTimer / COMBO_WINDOW : 0, COL_EMBER);
  mono(ctx, 'TILT', x, p.y + 682, 9, COL_DIM);
  bar(ctx, x + 40, p.y + 675, 136, 7, state.tilt / 3, state.tilt >= 2 ? COL_RED : COL_ASH);
}

function statRow(ctx, x, y, label, value, color) {
  mono(ctx, label, x, y, 12, COL_DIM);
  mono(ctx, value, x + 176, y, 12, color || COL_ASH, 700, 'right');
}

export function drawRightPanel(ctx, state) {
  const p = PANEL_R;
  panel(ctx, p);
  const x = p.x + 22;

  mono(ctx, 'HIGH SCORES', x, p.y + 34, 14, COL_GOLD);
  const top = state.highScores.slice(0, 5);
  top.forEach((h, i) => {
    const y = p.y + 58 + i * 20;
    mono(ctx, String(i + 1), x, y, 11, COL_DIM);
    mono(ctx, h.name, x + 18, y, 12, h.current ? COL_GOLD : COL_ASH);
    mono(ctx, formatScore(h.score), x + 176, y, 11, h.current ? COL_GOLD : COL_ASH, 700, 'right');
  });

  header(ctx, 'TABLE STATS', x, p.y + 176);
  const s = state.stats;
  const rows = [
    ['EMBER VENTS', s.vents],
    ['CINDER DROPS', s.drops],
    ['BANKS CLEARED', s.banks],
    ['LAVA RAMPS', s.lava],
    ['VOLCANO RAMPS', s.volcano],
    ['ORBITS', s.orbit],
    ['TOP LANES', s.lanes],
    ['SKILL SHOTS', s.skills],
    ['CHANNEL GATES', s.channel],
    ['SLING HITS', s.slings],
    ['BALL SAVES', s.saves],
  ];
  rows.forEach((r, i) => statRow(ctx, x, p.y + 194 + i * 17, r[0], String(r[1])));

  header(ctx, 'THIS BALL', x, p.y + 398);
  const t = state.stats.ballSeconds;
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60);
  statRow(ctx, x, p.y + 416, 'TIME', mm + ':' + String(ss).padStart(2, '0'), COL_SCORE);
  statRow(ctx, x, p.y + 434, 'BEST BALL', Math.floor(state.stats.bestBall) + 's');
  statRow(ctx, x, p.y + 452, 'BEST COMBO', '×' + state.comboBest, COL_EMBER);
  statRow(ctx, x, p.y + 470, 'MISSIONS', state.missionsDone.length + '/6', COL_GOLD);
  statRow(ctx, x, p.y + 488, 'MULTIPLIER', '×' + state.multiplier, COL_EMBER);
  statRow(ctx, x, p.y + 506, 'LAST SHOT', state.lastHit ? state.lastHit.toUpperCase() : '—');

  header(ctx, 'CONTROLS', x, p.y + 546);
  const lines = ['A / ←   LEFT FLIP', 'D / →   RIGHT FLIP', 'SPACE   HOLD TO PLUNGE', 'N       NUDGE', 'P PAUSE   M MUTE'];
  lines.forEach((l, i) => mono(ctx, l, x, p.y + 566 + i * 17, 10, COL_DIM));

  const saveLbl = state.multiball ? 'MULTIBALL' : state.mode === 'bonus' ? 'BONUS' : 'PLAY';
  mono(ctx, saveLbl, x, p.y + 676, 12, COL_EMBER);
  mono(ctx, state.multiplier + '×', p.x + p.w - 22, p.y + 676, 12, COL_GOLD, 700, 'right');
}

export function drawProofPanel(ctx, state) {
  const w = 372;
  const h = 352;
  const x = 452;
  const y = 196;
  const proofBg = ctx.createLinearGradient(x, y, x, y + h);
  proofBg.addColorStop(0, '#170e12');
  proofBg.addColorStop(0.55, '#100a0d');
  proofBg.addColorStop(1, '#080507');
  ctx.fillStyle = proofBg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COL_GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  mono(ctx, 'TABLE PROOF', x + 18, y + 28, 14, COL_GOLD);
  mono(ctx, 'CINDERFALL · PLAYER ONE', x + w - 18, y + 28, 9, COL_DIM, 700, 'right');

  const s = state.stats;
  const rows = [
    ['SCORE', formatScore(state.score)],
    ['BALL', state.ballNo + ' / ' + BALLS_PER_GAME],
    ['MULTIPLIER', '×' + state.multiplier],
    ['MISSIONS', state.missionsDone.length + ' / 6'],
    ['BEST COMBO', '×' + state.comboBest],
    ['EMBER VENTS', s.vents],
    ['CINDER DROPS', s.drops],
    ['BANKS CLEARED', s.banks],
    ['LAVA RAMPS', s.lava],
    ['VOLCANO RAMPS', s.volcano],
    ['ORBITS', s.orbit],
    ['TOP LANES', s.lanes],
    ['SKILL SHOTS', s.skills],
    ['CHANNEL GATES', s.channel],
    ['CHANNEL SPILLS', s.spills],
    ['BONUS BANK', formatScore(bonusBreakdown(state).total)],
  ];
  rows.forEach((r, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = x + 18 + col * 182;
    const cy = y + 54 + row * 19;
    mono(ctx, r[0], cx, cy, 10, COL_DIM);
    mono(ctx, String(r[1]), cx + 164, cy, 12, i === 0 ? COL_GOLD : COL_SCORE, 700, 'right');
  });

  // EMBER CHANNEL arithmetic, tied to the gates that are lit right now.
  const lit = state.table.channel.filter((g) => g.lit).length;
  const gatesPaid = lit * 5000;
  mono(ctx, 'EMBER CHANNEL', x + 18, y + 222, 9, COL_DIM);
  mono(ctx, lit + ' GATES × 5,000 = ' + formatScore(gatesPaid), x + 18, y + 242, 12, COL_SCORE, 700);
  mono(ctx, '+ SPILL 25,000 = ' + formatScore(gatesPaid + 25000), x + w - 18, y + 242, 12, COL_GOLD, 700, 'right');
  mono(
    ctx,
    lit >= 3
      ? 'SPILL → LOCK +1   (' + state.locks + '/3 → ' + Math.min(3, state.locks + 1) + '/3)'
      : 'LIGHT ALL 3 → SPILL',
    x + 18, y + 260, 10, COL_EMBER, 700
  );

  // The ball-end arithmetic, spelled out.
  const bank = bonusBreakdown(state).total;
  const paid = bank * state.multiplier;
  mono(ctx, 'BALL-END BONUS', x + 18, y + h - 46, 9, COL_DIM);
  mono(ctx, formatScore(bank) + ' × ' + state.multiplier + ' = ' + formatScore(paid), x + 18, y + h - 26, 16, COL_GOLD, 700);
  mono(ctx, 'BALL SAVE ' + (state.ballSave > 0 ? (state.ballSave / 1000).toFixed(1) + 's' : 'OFF'), x + w - 18, y + h - 14, 10, COL_CREAM, 700, 'right');
}

export function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b) return;
  const alpha = Math.min(1, b.life * 2.2);
  const y = 300;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(232, y - 52, 816, 84);
  const size = b.kind === 'eruption' ? 42 : 30;
  ctx.shadowColor = b.kind === 'save' ? COL_CREAM : COL_EMBER;
  ctx.shadowBlur = 18;
  mono(ctx, b.text, 640, y - 16, size, b.kind === 'save' ? COL_CREAM : COL_GOLD, 700, 'center');
  ctx.shadowBlur = 0;
  if (b.sub) mono(ctx, b.sub, 640, y + 12, 12, COL_ASH, 700, 'center');
  ctx.restore();
}

export function drawPause(ctx, state) {
  if (!state.paused) return;
  ctx.fillStyle = 'rgba(8,5,8,0.6)';
  ctx.fillRect(232, 12, 816, 696);
  mono(ctx, 'PAUSED', 640, 356, 40, COL_GOLD, 700, 'center');
  mono(ctx, 'PRESS P TO RESUME', 640, 386, 12, COL_ASH, 700, 'center');
}
