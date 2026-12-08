// render.js — canvas art for the table: basalt playfield, lava veins, rails, ramps, flippers, ball and popups.
import {
  TABLE_WIDTH, TABLE_HEIGHT, TABLE_X, TABLE_Y,
  BACKDROP_INSERTS, PLUNGER_LANE, FLIPPER_LENGTH, FLIPPER_THICKNESS,
} from './table.js';
import { flipperTip } from './flippers.js';
import { drawLeftPanel, drawRightPanel, drawBanner, drawPause, drawProofPanel, mono, COL_GOLD, COL_EMBER, COL_CYAN, COL_ASH, COL_DIM } from './hud.js';
import { formatScore } from './state.js';

export const SCREEN_W = 1280;
export const SCREEN_H = 720;
export const VEIN_COUNT = 7;
export const BALL_HIGHLIGHT = '#fff6e8';

let backdrop = null;

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function buildBackdrop() {
  const c = document.createElement('canvas');
  c.width = TABLE_WIDTH;
  c.height = TABLE_HEIGHT;
  const g = c.getContext('2d');
  const rand = seeded(20261208);

  const floor = g.createLinearGradient(0, 0, 0, TABLE_HEIGHT);
  floor.addColorStop(0, '#221216');
  floor.addColorStop(0.45, '#1a0f12');
  floor.addColorStop(1, '#120a0d');
  g.fillStyle = floor;
  g.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Ember wash under the crater.
  const glow = g.createRadialGradient(412, 250, 20, 412, 300, 420);
  glow.addColorStop(0, 'rgba(255,110,50,0.20)');
  glow.addColorStop(0.5, 'rgba(160,40,20,0.08)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Lava veins cracking out of the crater.
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < VEIN_COUNT; i++) {
    const a = (i / VEIN_COUNT) * Math.PI * 2 + 0.3;
    const sx = 412 + Math.cos(a) * 60;
    const sy = 230 + Math.sin(a) * 46;
    const ex = 412 + Math.cos(a) * (240 + rand() * 190);
    const ey = 300 + Math.sin(a) * (220 + rand() * 160);
    const mx = 412 + Math.cos(a + 0.8) * 150;
    const my = 280 + Math.sin(a + 0.8) * 120;
    g.beginPath();
    g.moveTo(sx, sy);
    g.quadraticCurveTo(mx, my, ex, ey);
    g.strokeStyle = 'rgba(255,86,30,' + (0.1 + rand() * 0.09).toFixed(3) + ')';
    g.lineWidth = 5;
    g.shadowColor = 'rgba(255,90,30,0.55)';
    g.shadowBlur = 14;
    g.stroke();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,190,120,0.10)';
    g.lineWidth = 1.4;
    g.stroke();
  }
  g.restore();

  // Felt speckle for texture.
  for (let i = 0; i < 1400; i++) {
    const x = rand() * TABLE_WIDTH;
    const y = rand() * TABLE_HEIGHT;
    g.fillStyle = 'rgba(255,235,210,' + (rand() * 0.035).toFixed(3) + ')';
    g.fillRect(x, y, 1, 1);
  }

  // Inlaid legend plates.
  for (const ins of BACKDROP_INSERTS) {
    g.save();
    g.translate(ins.x, ins.y);
    g.fillStyle = 'rgba(255,180,110,0.07)';
    g.strokeStyle = 'rgba(255,190,130,0.22)';
    g.lineWidth = 1;
    roundRect(g, -ins.w / 2, -ins.h / 2, ins.w, ins.h, 4);
    g.fill();
    g.stroke();
    g.restore();
  }

  // Plunger lane floor and spring.
  const lane = g.createLinearGradient(712, 300, 796, 620);
  lane.addColorStop(0, '#0d080a');
  lane.addColorStop(1, '#1c1013');
  g.fillStyle = lane;
  g.fillRect(712, 300, 84, 320);
  g.strokeStyle = 'rgba(255,160,110,0.12)';
  for (let y = 340; y < 600; y += 12) {
    g.beginPath();
    g.moveTo(716, y);
    g.lineTo(792, y);
    g.stroke();
  }
  return c;
}

function drawCabinet(ctx) {
  ctx.save();
  ctx.fillStyle = '#0a0608';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  const halo = ctx.createRadialGradient(640, 360, 120, 640, 360, 700);
  halo.addColorStop(0, 'rgba(80,26,18,0.55)');
  halo.addColorStop(1, 'rgba(4,2,4,0.98)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  // Table bezel.
  ctx.fillStyle = '#050304';
  roundRect(ctx, TABLE_X - 14, TABLE_Y - 10, TABLE_WIDTH + 28, TABLE_HEIGHT + 20, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,150,96,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bolts.
  for (const [bx, by] of [[TABLE_X - 4, TABLE_Y], [TABLE_X + TABLE_WIDTH + 4, TABLE_Y], [TABLE_X - 4, TABLE_Y + TABLE_HEIGHT], [TABLE_X + TABLE_WIDTH + 4, TABLE_Y + TABLE_HEIGHT]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#3a2a24';
    ctx.fill();
  }
  ctx.restore();
}

function strokeWalls(ctx, state) {
  const walls = state.table.walls;
  ctx.save();
  ctx.lineCap = 'round';
  for (const w of walls) {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 9;
    ctx.stroke();
  }
  for (const w of walls) {
    ctx.beginPath();
    ctx.moveTo(w.x1, w.y1);
    ctx.lineTo(w.x2, w.y2);
    if (w.kind === 'rubber') {
      ctx.strokeStyle = 'rgba(255,120,70,0.9)';
      ctx.lineWidth = 7;
      ctx.shadowColor = 'rgba(255,110,50,0.6)';
      ctx.shadowBlur = 10;
    } else if (w.kind === 'gate') {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255,210,122,0.6)';
      ctx.lineWidth = 2;
    } else if (w.kind === 'slope') {
      ctx.strokeStyle = '#6d5a52';
      ctx.lineWidth = 6;
    } else if (w.kind === 'rail') {
      ctx.strokeStyle = '#8d7a6c';
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = '#7a655c';
      ctx.lineWidth = 7;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);
    // Top highlight.
    ctx.strokeStyle = 'rgba(255,225,190,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrater(ctx, state) {
  const c = state.table.crater;
  ctx.save();
  const bowl = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, c.r);
  bowl.addColorStop(0, 'rgba(255,120,40,0.55)');
  bowl.addColorStop(0.45, 'rgba(120,30,14,0.55)');
  bowl.addColorStop(1, 'rgba(18,10,10,0.9)');
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fillStyle = bowl;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,160,90,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * (i / 5), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,150,90,' + (0.10 + i * 0.03) + ')';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (c.pulse > 0) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r + 18 * (1 - c.pulse) + 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,210,122,' + (c.pulse * 0.7).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  mono(ctx, 'CRATER', c.x, c.y + c.r - 14, 9, 'rgba(255,210,150,0.55)', 700, 'center');
  ctx.restore();
}

function drawRamps(ctx, state) {
  for (const ramp of state.table.ramps) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ramp.path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.strokeStyle = '#33211e';
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,140,80,' + (0.18 + ramp.flash * 0.6).toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mouth.
    const m = ramp.mouth;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,10,10,0.8)';
    ctx.fill();
    ctx.strokeStyle = ramp.flash > 0.2 ? COL_GOLD : 'rgba(255,150,90,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const label = ramp.label;
    ctx.save();
    ctx.translate(m.x + (ramp.id === 'lava' ? -6 : 6), m.y + 34);
    ctx.rotate(ramp.id === 'lava' ? -0.32 : 0.32);
    mono(ctx, label, 0, 0, 9, ramp.flash > 0.2 ? COL_GOLD : 'rgba(255,180,130,0.7)', 700, ramp.id === 'lava' ? 'right' : 'left');
    mono(ctx, formatScore(ramp.value), 0, 12, 9, 'rgba(255,150,110,0.55)', 700, ramp.id === 'lava' ? 'right' : 'left');
    ctx.restore();
    ctx.restore();
  }
}

function drawBumpers(ctx, state) {
  for (const b of state.table.bumpers) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();

    const g = ctx.createRadialGradient(b.x - 6, b.y - 8, 4, b.x, b.y, b.r);
    g.addColorStop(0, b.flash > 0 ? '#ffd9a0' : '#7d3a26');
    g.addColorStop(0.6, b.flash > 0 ? '#ff7a35' : '#3a1d17');
    g.addColorStop(1, '#140b0a');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = b.flash > 0 ? COL_GOLD : 'rgba(255,150,100,0.6)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = 'rgba(255,120,60,0.8)';
    ctx.shadowBlur = b.flash * 22;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = b.flash > 0 ? 'rgba(255,240,200,0.9)' : 'rgba(255,190,140,0.22)';
    ctx.fill();
    mono(ctx, '250', b.x, b.y + b.r + 13, 9, 'rgba(255,190,140,0.6)', 700, 'center');
    ctx.restore();
  }
}

function drawDrops(ctx, state) {
  for (const d of state.table.drops) {
    ctx.save();
    const w = 30, h = 26;
    roundRect(ctx, d.x - w / 2, d.y - h / 2, w, h, 5);
    if (d.down) {
      ctx.fillStyle = 'rgba(10,6,8,0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,180,120,0.18)';
    } else {
      ctx.fillStyle = d.flash > 0.2 ? 'rgba(255,210,122,0.85)' : 'rgba(120,60,40,0.55)';
      ctx.fill();
      ctx.strokeStyle = d.flash > 0.2 ? COL_GOLD : 'rgba(255,190,140,0.6)';
    }
    ctx.lineWidth = 2;
    ctx.stroke();
    mono(ctx, d.letter, d.x, d.y + 7, 16, d.down ? 'rgba(255,190,150,0.25)' : '#1a0d09', 700, 'center');
    ctx.restore();
  }
}

function drawSlings(ctx, state) {
  for (const s of state.table.slings) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(s.body[0].x, s.body[0].y);
    for (let i = 1; i < s.body.length; i++) ctx.lineTo(s.body[i].x, s.body[i].y);
    ctx.closePath();
    const g = ctx.createLinearGradient(s.body[0].x, s.body[0].y, s.body[2].x, s.body[2].y);
    g.addColorStop(0, s.flash > 0.2 ? 'rgba(255,150,70,0.8)' : 'rgba(70,34,26,0.9)');
    g.addColorStop(1, 'rgba(26,14,14,0.95)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,150,100,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(s.face[0].x, s.face[0].y);
    ctx.lineTo(s.face[1].x, s.face[1].y);
    ctx.strokeStyle = s.flash > 0.2 ? COL_GOLD : 'rgba(255,120,70,0.85)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }
}

function drawFlipper(ctx, f) {
  const tip = flipperTip(f);
  ctx.save();
  ctx.lineCap = 'round';
  for (const a of f.arc) {
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(f.x + Math.cos(a.angle) * FLIPPER_LENGTH, f.y + Math.sin(a.angle) * FLIPPER_LENGTH);
    ctx.strokeStyle = 'rgba(255,210,122,' + (a.life * 0.25).toFixed(2) + ')';
    ctx.lineWidth = 10;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = FLIPPER_THICKNESS + 8;
  ctx.stroke();

  const g = ctx.createLinearGradient(f.x, f.y, tip.x, tip.y);
  g.addColorStop(0, f.pressed ? '#ffe3b0' : '#cfc2b4');
  g.addColorStop(0.5, f.pressed ? '#ffb066' : '#8e7f74');
  g.addColorStop(1, '#5b4a42');
  ctx.strokeStyle = g;
  ctx.lineWidth = FLIPPER_THICKNESS + 4;
  ctx.stroke();
  ctx.strokeStyle = f.pressed ? COL_GOLD : 'rgba(255,220,190,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(f.x, f.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#2a1c18';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,150,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawTargets(ctx, state) {
  const t = state.table;
  for (const l of t.rollovers) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(l.x, l.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = l.lit ? 'rgba(255,210,122,0.85)' : 'rgba(24,14,14,0.9)';
    ctx.fill();
    ctx.strokeStyle = l.lit ? COL_GOLD : 'rgba(255,190,140,0.4)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(255,200,120,0.8)';
    ctx.shadowBlur = l.lit ? 14 : l.pulse * 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
    mono(ctx, l.label, l.x, l.y + 30, 9, l.lit ? COL_GOLD : 'rgba(255,190,150,0.5)', 700, 'center');
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(t.orbit.x, t.orbit.y, t.orbit.r, 0, Math.PI * 2);
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = t.orbit.flash > 0 ? COL_GOLD : 'rgba(255,190,140,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  mono(ctx, 'ORBIT', t.orbit.x, t.orbit.y + 4, 9, 'rgba(255,190,140,0.5)', 700, 'center');
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(t.skill.x, t.skill.y, t.skill.r, 0, Math.PI * 2);
  ctx.strokeStyle = state.skillLit || t.skill.flash > 0 ? COL_CYAN : 'rgba(124,232,255,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawLane(ctx, state) {
  const lane = PLUNGER_LANE;
  ctx.save();
  const charged = state.plunger.charge;
  ctx.beginPath();
  ctx.moveTo(lane.x, lane.rest + 22);
  for (let i = 0; i < 5; i++) {
    const y = lane.rest + 22 - i * 5;
    ctx.lineTo(lane.x + (i % 2 ? 9 : -9), y);
  }
  ctx.strokeStyle = charged > 0 ? COL_GOLD : 'rgba(200,180,160,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(lane.x + (charged > 0 ? 0 : 0), lane.rest + 16, 10, 0, Math.PI * 2);
  ctx.fillStyle = charged > 0 ? 'rgba(255,180,90,0.5)' : 'rgba(90,80,75,0.6)';
  ctx.fill();

  if (charged > 0) {
    mono(ctx, Math.round(charged * 100) + '%', lane.x, lane.rest + 40, 11, COL_GOLD, 700, 'center');
  }
  ctx.save();
  ctx.translate(726, 470);
  ctx.rotate(-Math.PI / 2);
  mono(ctx, 'PLUNGER', 0, 0, 9, 'rgba(255,190,140,0.45)', 700, 'center');
  ctx.restore();
  ctx.restore();
}

function drawBall(ctx, state, ball) {
  for (const t of ball.trail) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, ball.r * (0.3 + t.life * 0.6), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,140,70,' + (t.life * 0.16).toFixed(3) + ')';
    ctx.fill();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(ball.x, ball.y + 3, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();

  const g = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 1, ball.x, ball.y, ball.r);
  g.addColorStop(0, BALL_HIGHLIGHT);
  g.addColorStop(0.35, '#e8d9c8');
  g.addColorStop(0.75, '#9c8b7c');
  g.addColorStop(1, '#4c4038');
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,220,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ball.x - 3.5, ball.y - 4, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
  ctx.restore();
}

function drawPopups(ctx, state) {
  for (const p of state.popups) {
    const k = p.t / p.life;
    const alpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    const rise = p.t * 46;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    mono(ctx, p.text, p.x + p.drift * 12, p.y - rise, p.big ? 20 : 14, p.color || COL_GOLD, 700, 'center');
    ctx.shadowBlur = 0;
    if (p.sub) mono(ctx, p.sub, p.x + p.drift * 12, p.y - rise + 12, 9, COL_ASH, 700, 'center');
    ctx.restore();
  }
}

function drawOverlay(ctx, state) {
  if (state.mode !== 'over') return;
  ctx.save();
  ctx.fillStyle = 'rgba(6,3,6,0.72)';
  ctx.fillRect(TABLE_X, TABLE_Y, TABLE_WIDTH, TABLE_HEIGHT);
  mono(ctx, 'GAME OVER', 640, 300, 48, COL_GOLD, 700, 'center');
  mono(ctx, 'FINAL SCORE ' + formatScore(state.score), 640, 336, 18, COL_ASH, 700, 'center');

  if (state.qualified && !state.entryReady) {
    mono(ctx, 'NEW HIGH SCORE — ENTER INITIALS', 640, 380, 12, COL_EMBER, 700, 'center');
    const alpha = state.entryBlink % 0.5 < 0.25 ? 1 : 0.35;
    for (let i = 0; i < 3; i++) {
      const x = 640 + (i - 1) * 34;
      mono(ctx, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[state.initials[i]], x, 428, 30, i === state.entrySlot ? COL_GOLD : COL_ASH, 700, 'center');
      if (i === state.entrySlot && alpha > 0.5) {
        ctx.fillStyle = COL_GOLD;
        ctx.fillRect(x - 12, 438, 24, 3);
      }
    }
    mono(ctx, '↑/↓ LETTER   ←/→ SLOT   ENTER CONFIRM', 640, 472, 10, COL_DIM, 700, 'center');
  } else {
    mono(ctx, 'PRESS ENTER TO PLAY AGAIN', 640, 420, 14, COL_CYAN, 700, 'center');
  }
  ctx.restore();
}

export function createRenderer() {
  if (!backdrop) backdrop = buildBackdrop();
  return {
    draw(ctx, state) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawCabinet(ctx);

      ctx.save();
      ctx.translate(TABLE_X, TABLE_Y);
      ctx.drawImage(backdrop, 0, 0);

      drawCrater(ctx, state);
      strokeWalls(ctx, state);
      drawLane(ctx, state);
      drawTargets(ctx, state);
      drawRamps(ctx, state);
      drawSlings(ctx, state);
      drawDrops(ctx, state);
      drawBumpers(ctx, state);
      for (const f of state.flippers) drawFlipper(ctx, f);
      for (const b of state.balls) if (b.live) drawBall(ctx, state, b);
      drawPopups(ctx, state);

      mono(ctx, 'DRAIN', 412, 680, 9, 'rgba(255,120,90,0.35)', 700, 'center');
      mono(ctx, 'CINDERFALL · TABLE 01', 412, 692, 8, 'rgba(255,210,180,0.22)', 700, 'center');
      ctx.restore();

      drawLeftPanel(ctx, state);
      drawRightPanel(ctx, state);
      if (state.showProof) drawProofPanel(ctx, state);
      drawBanner(ctx, state);
      drawOverlay(ctx, state);
      drawPause(ctx, state);
    },
  };
}
