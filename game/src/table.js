// table.js — CINDERFALL's playfield geometry: every wall, bumper, ramp and target in one place.
// Coordinates are table-local pixels (816 x 696); main.js translates them onto the screen.

export const TABLE_WIDTH = 816;
export const TABLE_HEIGHT = 696;
export const PLAY_LEFT = 28;
export const PLAY_RIGHT = 712;
export const TABLE_X = 232;
export const TABLE_Y = 12;

export const BALL_RADIUS = 11;
export const FLIPPER_LENGTH = 86;
export const FLIPPER_THICKNESS = 12;
export const FLIPPER_REST = 0.62; // radians below horizontal
export const FLIPPER_SNAP = -0.52; // radians above horizontal

export const DRAIN = { x1: 312, x2: 504, y: 648 };
export const OUTLANES = [
  { x1: 96, x2: 160, y: 648, side: 'L' },
  { x1: 600, x2: 664, y: 648, side: 'R' },
];

export const CRATER = { x: 412, y: 212, r: 86 };

export const PLUNGER_LANE = { x: 754, left: 712, right: 796, bottom: 620, rest: 596, top: 340 };

// Payouts. Names first so the dossier outline leads with the values.
export const VOLCANO_VALUE = 25000;
export const LAVA_VALUE = 12500;
export const BUMPER_VALUE = 250;
export const DROP_VALUE = 5000;
export const DROP_BANK_BONUS = 30000;
export const LANE_VALUE = 2500;
export const LANE_SET_BONUS = 10000;
export const ORBIT_VALUE = 7500;
export const SLING_VALUE = 750;
export const SKILL_VALUE = 15000;
export const BALL_SAVE_MS = 6500;
export const OUTLANE_VALUE = 1500;

// The ember channel: three standup gates that pay their own value and feed the lock ladder.
export const CHANNEL_VALUE = 5000;
export const CHANNEL_SPILL_VALUE = 25000;
export const CHANNEL_OVERFLOW_VALUE = 40000;
export const CHANNEL_HIT_RADIUS = 16;

export const BUMPERS = [
  { x: 286, y: 352, r: 26, label: 'EMBER' },
  { x: 538, y: 352, r: 26, label: 'EMBER' },
  { x: 412, y: 434, r: 26, label: 'EMBER' },
];

// Standup spill gates: left, centre under the crater, right. Light all three for the spill.
export const CHANNEL_GATES = [
  { x: 252, y: 400, tilt: -0.22 },
  { x: 412, y: 330, tilt: 0 },
  { x: 572, y: 400, tilt: 0.22 },
];

export const DROP_BANK = [
  { x: 146, y: 300, letter: 'C' },
  { x: 146, y: 342, letter: 'I' },
  { x: 146, y: 384, letter: 'N' },
  { x: 682, y: 300, letter: 'D' },
  { x: 682, y: 342, letter: 'E' },
  { x: 682, y: 384, letter: 'R' },
];

export const ROLLOVERS = [
  { x: 300, y: 110, label: 'ASH' },
  { x: 412, y: 96, label: 'EMBER' },
  { x: 524, y: 110, label: 'LAVA' },
];

export const ORBIT_GATE = { x: 412, y: 62, r: 36 };
export const SKILL_GATE = { x: 754, y: 372, r: 24 };
export const OUTLANE_TRIGGERS = [
  { x: 128, y: 620, r: 20 },
  { x: 632, y: 620, r: 20 },
];

export const SLINGS = [
  {
    side: 'L',
    face: [{ x: 300, y: 462 }, { x: 370, y: 540 }],
    body: [{ x: 300, y: 462 }, { x: 300, y: 500 }, { x: 370, y: 540 }],
  },
  {
    side: 'R',
    face: [{ x: 516, y: 462 }, { x: 446, y: 540 }],
    body: [{ x: 516, y: 462 }, { x: 516, y: 500 }, { x: 446, y: 540 }],
  },
];

export const FLIPPER_PIVOTS = [
  { x: 316, y: 572, rest: FLIPPER_REST, up: FLIPPER_SNAP, side: 'L' },
  { x: 500, y: 572, rest: Math.PI - FLIPPER_REST, up: Math.PI - FLIPPER_SNAP, side: 'R' },
];

// Curved rails that feed each flipper.
export const INLANE_RAILS = [
  { a: { x: 150, y: 470 }, b: { x: 354, y: 566 } },
  { a: { x: 658, y: 470 }, b: { x: 470, y: 566 } },
];

// Raised ramps: the ball is captured at the mouth and rides the curve into the crater.
export const RAMPS = [
  {
    id: 'lava',
    label: 'LAVA-FLOW',
    value: LAVA_VALUE,
    mouth: { x: 230, y: 470, ax: -0.35, ay: -1 },
    path: [
      { x: 230, y: 470 }, { x: 198, y: 414 }, { x: 182, y: 344 },
      { x: 188, y: 284 }, { x: 216, y: 234 }, { x: 262, y: 198 },
      { x: 322, y: 178 }, { x: 368, y: 180 },
    ],
  },
  {
    id: 'volcano',
    label: 'VOLCANO',
    value: VOLCANO_VALUE,
    mouth: { x: 594, y: 470, ax: 0.35, ay: -1 },
    path: [
      { x: 594, y: 470 }, { x: 626, y: 414 }, { x: 642, y: 344 },
      { x: 636, y: 284 }, { x: 608, y: 234 }, { x: 562, y: 198 },
      { x: 502, y: 178 }, { x: 456, y: 180 },
    ],
  },
];

export const WALLS = buildWalls();

function buildWalls() {
  const walls = [];
  const add = (x1, y1, x2, y2, kind) => walls.push({ x1, y1, x2, y2, kind: kind || 'wall' });

  // The top arc: one continuous shoulder from the left wall over to the plunger lane.
  const cx = 412, cy = 300, rx = 384, ry = 240, steps = 34;
  let prev = null;
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI + (i / steps) * Math.PI;
    const p = { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
    if (prev) add(prev.x, prev.y, p.x, p.y, 'arc');
    prev = p;
  }

  // Left wall and the funnel into the left outlane.
  add(28, 300, 28, 612);
  add(28, 612, 96, 644);
  // Left outlane mouth 96..160; the apron falls away toward it.
  add(160, 648, 312, 634, 'slope');
  // Center drain gap 312..504.
  add(504, 634, 600, 648, 'slope');
  // Right outlane mouth 600..664.
  add(664, 644, 700, 628);
  add(700, 628, 712, 620);

  // Plunger lane box.
  add(796, 300, 796, 620);
  add(796, 620, 712, 620);
  add(712, 620, 712, 340);

  // One-way gate at the lane's top: a launched ball rises through it, playfield balls do not.
  walls.push({ x1: 712, y1: 340, x2: 786, y2: 296, kind: 'gate', oneWayUp: true });

  // Inlane rails above each flipper.
  for (const rail of INLANE_RAILS) add(rail.a.x, rail.a.y, rail.b.x, rail.b.y, 'rail');

  // Slingshot faces behave like rubber; bodies are solid.
  for (const s of SLINGS) {
    add(s.face[0].x, s.face[0].y, s.face[1].x, s.face[1].y, 'rubber');
    walls[walls.length - 1].sling = s.side;
    const b = s.body;
    add(b[0].x, b[0].y, b[1].x, b[1].y);
    add(b[1].x, b[1].y, b[2].x, b[2].y);
  }

  return walls;
}

// Closest point on a segment — shared by wall, sling and flipper contact.
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return { x: ax + dx * t, y: ay + dy * t, t };
}

export function buildTable() {
  return {
    widths: { width: TABLE_WIDTH, height: TABLE_HEIGHT },
    walls: WALLS,
    bumpers: BUMPERS.map((b, i) => ({ ...b, flash: 0, hits: 0, cool: 0, index: i })),
    drops: DROP_BANK.map((d, i) => ({ ...d, down: false, flash: 0, index: i, side: d.x < 400 ? 'L' : 'R' })),
    rollovers: ROLLOVERS.map((l) => ({ ...l, lit: false, pulse: 0 })),
    lanesLit: [false, false, false],
    laneFlash: 0,
    slings: SLINGS.map((s) => ({ ...s, flash: 0 })),
    ramps: RAMPS.map((r) => ({ ...r, flash: 0, hits: 0 })),
    channel: CHANNEL_GATES.map((g, i) => ({ ...g, lit: false, flash: 0, index: i })),
    channelSpill: 0,
    orbit: { ...ORBIT_GATE, lit: false, flash: 0 },
    skill: { ...SKILL_GATE, lit: false, flash: 0 },
    outlanes: OUTLANES.map((o) => ({ ...o, flash: 0 })),
    bankTimer: 0,
    laneTimer: 0,
    crater: { ...CRATER, pulse: 0 },
    plungerLane: PLUNGER_LANE,
  };
}
