// render.js — canvas art for the table: warm basalt playfield, lava veins, rails, ramps, flippers, ball and popups.
import {
  TABLE_WIDTH, TABLE_HEIGHT, TABLE_X, TABLE_Y,
  PLUNGER_LANE, FLIPPER_LENGTH, FLIPPER_THICKNESS,
  CHANNEL_VALUE, CHANNEL_SPILL_VALUE,
} from './table.js';
import { flipperTip } from './flippers.js';
import { drawLeftPanel, drawRightPanel, drawBanner, drawPause, drawProofPanel, mono, COL_GOLD, COL_EMBER, COL_CREAM, COL_ASH, COL_DIM } from './hud.js';
import { formatScore } from './state.js';

export const SCREEN_W = 1280;
export const SCREEN_H = 720;
export const VEIN_COUNT = 12;
export const BALL_HIGHLIGHT = '#fffdf6';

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

  // Warm basalt floor: bright enough that the mid-table never reads as a hole.
  const floor = g.createLinearGradient(0, 0, 0, TABLE_HEIGHT);
  floor.addColorStop(0, '#3b1e23');
  floor.addColorStop(0.42, '#2e171c');
  floor.addColorStop(1, '#1f1218');
  g.fillStyle = floor;
  g.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Heat haze over the whole middle of the playfield.
  const haze = g.createRadialGradient(412, 372, 30, 412, 372, 470);
  haze.addColorStop(0, 'rgba(255,124,58,0.22)');
  haze.addColorStop(0.55, 'rgba(178,58,26,0.12)');
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = haze;
  g.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Crater bloom.
  const glow = g.createRadialGradient(412, 240, 20, 412, 270, 300);
  glow.addColorStop(0, 'rgba(255,132,60,0.30)');
  glow.addColorStop(0.5, 'rgba(190,52,24,0.14)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  // Lower warm wash so the flipper end of the table is lit, not black.
  const low = g.createRadialGradient(412, 596, 40, 412, 560, 400);
  low.addColorStop(0, 'rgba(255,112,50,0.16)');
  low.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = low;
  g.fillRect(0, 300, TABLE_WIDTH, TABLE_HEIGHT - 300);

  // Corner ember pools behind the drop banks.
  for (const px of [128, 696]) {
    const pool = g.createRadialGradient(px, 470, 8, px, 470, 150);
    pool.addColorStop(0, 'rgba(255,106,46,0.14)');
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = pool;
    g.fillRect(px - 150, 320, 300, 320);
  }

  // Lava veins cracking out of the crater, with short branches.
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < VEIN_COUNT; i++) {
    const a = (i / VEIN_COUNT) * Math.PI * 2 + 0.3;
    const sx = 412 + Math.cos(a) * 58;
    const sy = 232 + Math.sin(a) * 44;
    const ex = 412 + Math.cos(a) * (230 + rand() * 210);
    const ey = 300 + Math.sin(a) * (210 + rand() * 170);
    const mx = 412 + Math.cos(a + 0.8) * 150;
    const my = 280 + Math.sin(a + 0.8) * 120;
    g.beginPath();
    g.moveTo(sx, sy);
    g.quadraticCurveTo(mx, my, ex, ey);
    g.strokeStyle = 'rgba(255,96,34,' + (0.16 + rand() * 0.12).toFixed(3) + ')';
    g.lineWidth = 5;
    g.shadowColor = 'rgba(255,96,34,0.6)';
    g.shadowBlur = 16;
    g.stroke();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,196,130,0.20)';
    g.lineWidth = 1.6;
    g.stroke();

    // Branch: a short offshoot that adds crackle without adding brightness noise.
    const t = 0.35 + rand() * 0.35;
    const bx = sx + (ex - sx) * t;
    const by = sy + (ey - sy) * t;
    const ba = a + (rand() - 0.5) * 1.4;
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(bx + Math.cos(ba) * (60 + rand() * 70), by + Math.sin(ba) * (60 + rand() * 70));
    g.strokeStyle = 'rgba(255,110,50,' + (0.10 + rand() * 0.08).toFixed(3) + ')';
    g.lineWidth = 2;
    g.stroke();
  }
  g.restore();

  // Basalt plate seams: faint warm diagonal breaks.
  g.save();
  g.strokeStyle = 'rgba(255,196,150,0.055)';
  g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const y0 = 80 + i * 62;
    g.beginPath();
    g.moveTo(40, y0);
    g.lineTo(560 - i * 24, y0 + 150);
    g.stroke();
    g.beginPath();
    g.moveTo(776, y0 + 20);
    g.lineTo(300 + i * 22, y0 + 170);
    g.stroke();
  }
  g.restore();

  // Felt speckle for texture.
  for (let i = 0; i < 1800; i++) {
    const x = rand() * TABLE_WIDTH;
    const y = rand() * TABLE_HEIGHT;
    g.fillStyle = 'rgba(255,232,204,' + (rand() * 0.05).toFixed(3) + ')';
    g.fillRect(x, y, 1, 1);
  }

  // Plunger lane floor and spring.
  const lane = g.createLinearGradient(712, 300, 796, 620);
  lane.addColorStop(0, '#1b1013');
  lane.addColorStop(1, '#2a171b');
  g.fillStyle = lane;
  g.fillRect(712, 300, 84, 320);
  g.strokeStyle = 'rgba(255,168,112,0.16)';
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

  const halo = ctx.createRadialGradient(640, 360, 140, 640, 360, 720);
  halo.addColorStop(0, 'rgba(96,32,22,0.6)');
  halo.addColorStop(1, 'rgba(4,2,4,0.98)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  // Table bezel.
  ctx.fillStyle = '#050304';
  roundRect(ctx, TABLE_X - 14, TABLE_Y - 10, TABLE_WIDTH + 28, TABLE_HEIGHT + 20, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,158,100,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bolts.
  for (const [bx, by] of [[TABLE_X - 4, TABLE_Y], [TABLE_X + TABLE_WIDTH + 4, TABLE_Y], [TABLE_X - 4, TABLE_Y + TABLE_HEIGHT], [TABLE_X + TABLE_WIDTH + 4, TABLE_Y + TABLE_HEIGHT]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#4a352c';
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
      ctx.strokeStyle = 'rgba(255,126,74,0.95)';
      ctx.lineWidth = 7;
      ctx.shadowColor = 'rgba(255,110,50,0.7)';
      ctx.shadowBlur = 12;
    } else if (w.kind === 'gate') {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255,214,132,0.7)';
      ctx.lineWidth = 2;
    } else if (w.kind === 'slope') {
      ctx.strokeStyle = '#8a7268';
      ctx.lineWidth = 6;
    } else if (w.kind === 'rail') {
      ctx.strokeStyle = '#a8907e';
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = '#93796c';
      ctx.lineWidth = 7;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.setLineDash([]);
    // Top highlight.
    ctx.strokeStyle = 'rgba(255,232,200,0.24)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrater(ctx, state) {
  const c = state.table.crater;
  ctx.save();
  const bowl = ctx.createRadialGradient(c.x, c.y, 6, c.x, c.y, c.r);
  bowl.addColorStop(0, 'rgba(255,148,64,0.7)');
  bowl.addColorStop(0.45, 'rgba(150,44,20,0.66)');
  bowl.addColorStop(1, 'rgba(30,16,14,0.92)');
  ctx.beginPath();
  ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
  ctx.fillStyle = bowl;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,176,104,0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r * (i / 5), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,168,104,' + (0.14 + i * 0.04).toFixed(3) + ')';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (c.pulse > 0) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r + 18 * (1 - c.pulse) + 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,214,132,' + (c.pulse * 0.8).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (!state.banner) {
    mono(ctx, 'CRATER · 25,000', c.x, c.y + c.r - 14, 11, 'rgba(255,222,168,0.8)', 700, 'center');
  }
  ctx.restore();
}

function drawRamps(ctx, state) {
  for (const ramp of state.table.ramps) {
    const lit = ramp.flash > 0.2;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ramp.path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.strokeStyle = lit ? '#573325' : '#46291f';
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,150,84,' + (0.32 + ramp.flash * 0.55).toFixed(2) + ')';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mouth.
    const m = ramp.mouth;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26,13,12,0.9)';
    ctx.fill();
    ctx.strokeStyle = lit ? COL_GOLD : 'rgba(255,164,100,0.75)';
    ctx.lineWidth = 3;
    ctx.stroke();

    const horizontal = ramp.id === 'lava' ? 'right' : 'left';
    const dx = ramp.id === 'lava' ? -6 : 6;
    ctx.save();
    ctx.translate(m.x + dx, m.y + 36);
    ctx.rotate(ramp.id === 'lava' ? -0.32 : 0.32);
    mono(ctx, ramp.label, 0, 0, 11, lit ? COL_GOLD : 'rgba(255,208,164,0.9)', 700, horizontal);
    mono(ctx, formatScore(ramp.value), 0, 14, 10, 'rgba(255,182,132,0.8)', 700, horizontal);
    ctx.restore();
    ctx.restore();
  }
}

function drawBumpers(ctx, state) {
  for (const b of state.table.bumpers) {
    const lit = b.flash > 0;
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();

    const g = ctx.createRadialGradient(b.x - 6, b.y - 8, 4, b.x, b.y, b.r);
    g.addColorStop(0, lit ? '#ffe4b4' : '#9c4a30');
    g.addColorStop(0.6, lit ? '#ff8640' : '#4d271e');
    g.addColorStop(1, '#180d0b');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = lit ? COL_GOLD : 'rgba(255,166,112,0.8)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = 'rgba(255,124,64,0.9)';
    ctx.shadowBlur = lit ? 24 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = lit ? 'rgba(255,244,210,0.95)' : 'rgba(255,198,150,0.28)';
    ctx.fill();
    // Side vents print their value above the cap so the channel gates below stay legible.
    const labelY = b.index === 2 ? b.y + b.r + 16 : b.y - b.r - 11;
    mono(ctx, formatScore(250), b.x, labelY, 11, 'rgba(255,208,164,0.85)', 700, 'center');
    ctx.restore();
  }
}

function drawDrops(ctx, state) {
  for (const d of state.table.drops) {
    ctx.save();
    const w = 30, h = 26;
    roundRect(ctx, d.x - w / 2, d.y - h / 2, w, h, 5);
    if (d.down) {
      ctx.fillStyle = 'rgba(16,9,10,0.92)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,136,0.22)';
    } else {
      ctx.fillStyle = d.flash > 0.2 ? 'rgba(255,214,132,0.92)' : 'rgba(154,74,48,0.85)';
      ctx.fill();
      ctx.strokeStyle = d.flash > 0.2 ? COL_GOLD : 'rgba(255,196,148,0.8)';
      if (d.flash > 0.2) {
        ctx.shadowColor = 'rgba(255,206,130,0.9)';
        ctx.shadowBlur = 18;
      }
    }
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    mono(ctx, d.letter, d.x, d.y + 7, 16, d.down ? 'rgba(255,196,156,0.3)' : '#170b09', 700, 'center');
    ctx.restore();
  }

  // One payoff label per bank.
  mono(ctx, formatScore(5000), 146, 418, 11, 'rgba(255,208,164,0.85)', 700, 'center');
  mono(ctx, 'BANK 30,000', 146, 432, 9, 'rgba(255,186,140,0.6)', 700, 'center');
  mono(ctx, formatScore(5000), 682, 418, 11, 'rgba(255,208,164,0.85)', 700, 'center');
  mono(ctx, 'BANK 30,000', 682, 432, 9, 'rgba(255,186,140,0.6)', 700, 'center');
}

function drawSlings(ctx, state) {
  for (const s of state.table.slings) {
    const lit = s.flash > 0.2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(s.body[0].x, s.body[0].y);
    for (let i = 1; i < s.body.length; i++) ctx.lineTo(s.body[i].x, s.body[i].y);
    ctx.closePath();
    const g = ctx.createLinearGradient(s.body[0].x, s.body[0].y, s.body[2].x, s.body[2].y);
    g.addColorStop(0, lit ? 'rgba(255,164,86,0.9)' : 'rgba(96,46,33,0.95)');
    g.addColorStop(1, 'rgba(34,18,17,0.96)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,164,110,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(s.face[0].x, s.face[0].y);
    ctx.lineTo(s.face[1].x, s.face[1].y);
    ctx.strokeStyle = lit ? COL_GOLD : 'rgba(255,128,76,0.95)';
    ctx.lineWidth = 7;
    ctx.stroke();

    const cx = (s.body[0].x + s.body[1].x + s.body[2].x) / 3;
    const cy = (s.body[0].y + s.body[1].y + s.body[2].y) / 3;
    mono(ctx, formatScore(750), cx, cy + 4, 10, lit ? '#2a1208' : 'rgba(255,214,172,0.8)', 700, 'center');
    ctx.restore();
  }
}

function drawChannel(ctx, state) {
  const gates = state.table.channel;
  const lit = gates.filter((g) => g.lit).length;
  const spill = state.table.channelSpill;
  const heat = Math.min(1, 0.16 + lit * 0.26 + spill * 0.5);

  // The duct that ties the three gates into one system.
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gates[0].x, gates[0].y);
  ctx.lineTo(gates[1].x, gates[1].y);
  ctx.lineTo(gates[2].x, gates[2].y);
  ctx.strokeStyle = 'rgba(255,158,86,' + heat.toFixed(2) + ')';
  ctx.lineWidth = 3 + spill * 3;
  ctx.setLineDash([9, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  for (const g of gates) {
    const on = g.lit;
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.tilt * 0.35);

    if (on) {
      ctx.shadowColor = 'rgba(255,196,110,0.95)';
      ctx.shadowBlur = 20;
    }
    roundRect(ctx, -16, -10, 32, 20, 5);
    const plate = ctx.createLinearGradient(0, -10, 0, 10);
    plate.addColorStop(0, on ? '#ffe6b0' : '#6b3a2a');
    plate.addColorStop(1, on ? '#ff9a3c' : '#3a1d18');
    ctx.fillStyle = plate;
    ctx.fill();
    ctx.strokeStyle = on ? COL_GOLD : 'rgba(255,186,134,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Cold gates still carry a faint heat ring so they read as targets, not blanks.
    if (!on) {
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,142,86,0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Spill slit across the plate: dark when cold, blazing when lit.
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.strokeStyle = on ? '#7a2c08' : 'rgba(255,142,86,0.45)';
    ctx.lineWidth = on ? 4 : 2;
    ctx.stroke();

    if (g.flash > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, 24 + (1 - g.flash) * 16, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,222,150,' + (g.flash * 0.8).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    mono(ctx, formatScore(CHANNEL_VALUE), g.x, g.y + 26, 10, on ? COL_GOLD : 'rgba(255,200,152,0.75)', 700, 'center');
  }

  // Rule line under the centre gate: what completing the channel buys.
  const complete = lit >= gates.length;
  mono(ctx, 'EMBER CHANNEL', 412, 372, 11, 'rgba(255,222,178,0.95)', 700, 'center');
  mono(
    ctx,
    complete ? '3 / 3 · SPILL ' + formatScore(CHANNEL_SPILL_VALUE) + ' → LOCK' : lit + ' / 3 · ALL THREE → LOCK',
    412, 388, 11, complete ? COL_GOLD : COL_CREAM, 700, 'center'
  );
}

function drawFlipper(ctx, f) {
  const tip = flipperTip(f);
  ctx.save();
  ctx.lineCap = 'round';
  for (const a of f.arc) {
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.lineTo(f.x + Math.cos(a.angle) * FLIPPER_LENGTH, f.y + Math.sin(a.angle) * FLIPPER_LENGTH);
    ctx.strokeStyle = 'rgba(255,214,132,' + (a.life * 0.3).toFixed(2) + ')';
    ctx.lineWidth = 12;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.lineWidth = FLIPPER_THICKNESS + 8;
  ctx.stroke();

  const g = ctx.createLinearGradient(f.x, f.y, tip.x, tip.y);
  g.addColorStop(0, f.pressed ? '#fff0cc' : '#efdfc8');
  g.addColorStop(0.45, f.pressed ? '#ffbe76' : '#d0b79a');
  g.addColorStop(1, '#6d5544');
  ctx.strokeStyle = g;
  ctx.lineWidth = FLIPPER_THICKNESS + 4;
  ctx.stroke();
  ctx.strokeStyle = f.pressed ? COL_GOLD : 'rgba(255,234,206,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(f.x, f.y, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#2f1e19';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,166,0.7)';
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
    ctx.fillStyle = l.lit ? '#ffd48a' : 'rgba(48,25,22,0.95)';
    ctx.fill();
    ctx.strokeStyle = l.lit ? COL_GOLD : 'rgba(255,196,146,0.75)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(255,206,130,0.85)';
    ctx.shadowBlur = l.lit ? 16 : l.pulse * 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
    mono(ctx, l.label, l.x, l.y + 32, 11, l.lit ? COL_GOLD : 'rgba(255,206,164,0.85)', 700, 'center');
    ctx.restore();
  }
  mono(ctx, formatScore(2500), 300, 152, 10, 'rgba(255,196,150,0.8)', 700, 'center');
  mono(ctx, formatScore(2500), 524, 152, 10, 'rgba(255,196,150,0.8)', 700, 'center');
  mono(ctx, 'SET 10,000', 412, 170, 9, 'rgba(255,186,142,0.6)', 700, 'center');

  // Orbit: one clear warm circle, not a ghost.
  ctx.save();
  ctx.beginPath();
  ctx.arc(t.orbit.x, t.orbit.y, t.orbit.r, 0, Math.PI * 2);
  ctx.setLineDash([9, 7]);
  ctx.strokeStyle = t.orbit.flash > 0 ? COL_GOLD : 'rgba(255,198,142,0.62)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.setLineDash([]);
  mono(ctx, 'ORBIT', t.orbit.x, t.orbit.y - 2, 10, 'rgba(255,206,164,0.9)', 700, 'center');
  mono(ctx, formatScore(7500), t.orbit.x, t.orbit.y + 12, 10, t.orbit.flash > 0 ? COL_GOLD : 'rgba(255,190,148,0.75)', 700, 'center');
  ctx.restore();

  // Skill shot ring in the plunger lane.
  ctx.save();
  ctx.beginPath();
  ctx.arc(t.skill.x, t.skill.y, t.skill.r, 0, Math.PI * 2);
  ctx.strokeStyle = state.skillLit || t.skill.flash > 0 ? COL_GOLD : 'rgba(255,196,146,0.55)';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(255,200,120,0.8)';
  ctx.shadowBlur = state.skillLit ? 14 : 0;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.save();
  ctx.translate(734, 292);
  ctx.rotate(-Math.PI / 2);
  mono(ctx, 'SKILL ' + formatScore(15000), 0, 0, 10, state.skillLit ? COL_GOLD : 'rgba(255,206,164,0.8)', 700, 'center');
  ctx.restore();
  ctx.restore();

  // Outlane payoffs.
  for (const ox of [128, 632]) {
    mono(ctx, 'OUTLANE', ox, 628, 9, 'rgba(255,186,142,0.65)', 700, 'center');
    mono(ctx, formatScore(1500), ox, 641, 10, 'rgba(255,206,164,0.85)', 700, 'center');
  }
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
  ctx.strokeStyle = charged > 0 ? COL_GOLD : 'rgba(226,200,176,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(lane.x + (charged > 0 ? 0 : 0), lane.rest + 16, 10, 0, Math.PI * 2);
  ctx.fillStyle = charged > 0 ? 'rgba(255,190,104,0.6)' : 'rgba(104,92,86,0.7)';
  ctx.fill();

  if (charged > 0) {
    mono(ctx, Math.round(charged * 100) + '%', lane.x, lane.rest + 42, 12, COL_GOLD, 700, 'center');
  }
  ctx.save();
  ctx.translate(726, 500);
  ctx.rotate(-Math.PI / 2);
  mono(ctx, 'PLUNGER', 0, 0, 10, 'rgba(255,206,164,0.7)', 700, 'center');
  ctx.restore();
  ctx.restore();
}

function drawBall(ctx, state, ball) {
  for (const t of ball.trail) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, ball.r * (0.3 + t.life * 0.6), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,150,76,' + (t.life * 0.18).toFixed(3) + ')';
    ctx.fill();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(ball.x, ball.y + 3, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();

  // Bloom so the ball is the brightest thing on the table.
  const bloom = ctx.createRadialGradient(ball.x, ball.y, ball.r * 0.6, ball.x, ball.y, ball.r + 14);
  bloom.addColorStop(0, 'rgba(255,246,226,0.55)');
  bloom.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r + 14, 0, Math.PI * 2);
  ctx.fillStyle = bloom;
  ctx.fill();

  const g = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 1, ball.x, ball.y, ball.r);
  g.addColorStop(0, BALL_HIGHLIGHT);
  g.addColorStop(0.3, '#fffaf0');
  g.addColorStop(0.7, '#e6d3b8');
  g.addColorStop(1, '#7d6a58');
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,252,240,0.75)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ball.x - 3.5, ball.y - 4, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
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
    if (p.sub) mono(ctx, p.sub, p.x + p.drift * 12, p.y - rise + 12, 10, COL_ASH, 700, 'center');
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
    mono(ctx, 'PRESS ENTER TO PLAY AGAIN', 640, 420, 14, COL_CREAM, 700, 'center');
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
      drawChannel(ctx, state);
      drawBumpers(ctx, state);
      for (const f of state.flippers) drawFlipper(ctx, f);
      for (const b of state.balls) if (b.live) drawBall(ctx, state, b);
      drawPopups(ctx, state);

      mono(ctx, 'DRAIN', 412, 682, 11, 'rgba(255,146,110,0.6)', 700, 'center');
      mono(ctx, 'CINDERFALL · TABLE 01', 412, 694, 9, 'rgba(255,216,186,0.28)', 700, 'center');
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
