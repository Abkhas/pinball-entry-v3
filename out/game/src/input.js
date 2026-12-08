// input.js — keyboard and pointer wiring: flippers, plunge, nudge, pause, and the high-score initials.
import { setFlipper } from './flippers.js';
import { initAudio, sfx, setMuted } from './audio.js';
import { commitInitials, cycleInitial } from './bonus.js';
import { TILT_LIMIT } from './state.js';
import { PLUNGER_LANE } from './table.js';
import { plungerReady } from './plunger.js';

export const FLIP_LEFT_KEYS = ['ArrowLeft', 'KeyA', 'KeyZ', 'ShiftLeft'];
export const FLIP_RIGHT_KEYS = ['ArrowRight', 'KeyD', 'KeyL', 'ShiftRight', 'Slash', 'Period'];
export const LAUNCH_KEYS = ['Space', 'ArrowDown', 'KeyS'];
export const NUDGE_KEYS = ['KeyN', 'ArrowUp'];
export const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const PLUNGER_DRAG_PX = 180;   // screen px of downward drag for a full charge
export const PLUNGER_ZONE_PAD = 10;

export const NUDGE_KICK = 210;
export const NUDGE_COOLDOWN = 0.9;

export function createInput(opts) {
  const { getState, canvas, onRestart } = opts;
  const held = new Set();
  const pointers = new Map();
  let drag = null;

  const fieldPoint = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const wake = () => {
    const s = getState();
    initAudio(s.audio);
  };

  const setLeft = (on) => {
    const s = getState();
    const was = s.flippers[0].pressed;
    setFlipper(s, 'L', on);
    if (on && !was) sfx(s.audio, 'flip');
  };
  const setRight = (on) => {
    const s = getState();
    const was = s.flippers[1].pressed;
    setFlipper(s, 'R', on);
    if (on && !was) sfx(s.audio, 'flip', 1.04);
  };

  const nudge = () => {
    const s = getState();
    if (s.mode !== 'play' || s.nudgeCool > 0) return;
    s.nudgeCool = NUDGE_COOLDOWN;
    s.tilt++;
    if (s.tilt >= TILT_LIMIT) s.tiltFlash = 1;
    for (const b of s.balls) {
      if (!b.live) continue;
      b.vx += (Math.random() - 0.5) * NUDGE_KICK;
      b.vy -= 40;
    }
  };

  const handleInitials = (code) => {
    const s = getState();
    if (code === 'Enter' || code === 'NumpadEnter') {
      commitInitials(s);
      sfx(s.audio, 'mission');
      return;
    }
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Tab') {
      const dir = code === 'ArrowLeft' ? -1 : 1;
      s.entrySlot = (s.entrySlot + dir + 3) % 3;
      return;
    }
    if (code === 'ArrowUp' || code === 'ArrowDown') {
      cycleInitial(s, s.entrySlot, code === 'ArrowUp' ? 1 : -1);
      sfx(s.audio, 'lane');
      return;
    }
    if (code.startsWith('Key') && ALPHA.includes(code.slice(3))) {
      s.initials[s.entrySlot] = ALPHA.indexOf(code.slice(3));
      s.entrySlot = Math.min(2, s.entrySlot + 1);
      sfx(s.audio, 'lane');
    }
  };

  const onKeyDown = (e) => {
    if (e.repeat) return;
    wake();
    const code = e.code;
    const s = getState();
    if (LAUNCH_KEYS.includes(code) || code.startsWith('Arrow') || code === 'Space') e.preventDefault();

    if (s.mode === 'over' && !s.frozen) {
      if (s.qualified && !s.entryReady) {
        handleInitials(code);
        return;
      }
      if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') {
        onRestart();
        return;
      }
    }
    if (code === 'KeyP') {
      s.paused = !s.paused;
      return;
    }
    if (code === 'KeyM') {
      setMuted(s.audio, !s.audio.muted);
      return;
    }
    if (FLIP_LEFT_KEYS.includes(code)) {
      held.add(code);
      setLeft(true);
      return;
    }
    if (FLIP_RIGHT_KEYS.includes(code)) {
      held.add(code);
      setRight(true);
      return;
    }
    if (LAUNCH_KEYS.includes(code)) {
      held.add(code);
      s.plunger.held = true;
      return;
    }
    if (NUDGE_KEYS.includes(code)) nudge();
  };

  const onKeyUp = (e) => {
    const code = e.code;
    const s = getState();
    held.delete(code);
    if (FLIP_LEFT_KEYS.includes(code)) {
      if (!FLIP_LEFT_KEYS.some((k) => held.has(k))) setLeft(false);
      return;
    }
    if (FLIP_RIGHT_KEYS.includes(code)) {
      if (!FLIP_RIGHT_KEYS.some((k) => held.has(k))) setRight(false);
      return;
    }
    if (LAUNCH_KEYS.includes(code)) {
      if (!LAUNCH_KEYS.some((k) => held.has(k))) s.plunger.held = false;
    }
  };

  const onPointerDown = (e) => {
    wake();
    const s = getState();
    if (s.mode === 'over' && !s.frozen) {
      if (s.qualified && !s.entryReady) {
        commitInitials(s);
        return;
      }
      onRestart();
      return;
    }
    const pt = fieldPoint(e);
    const inLane = pt.x > PLUNGER_LANE.left - PLUNGER_ZONE_PAD && pt.y > PLUNGER_LANE.top;
    if (s.mode === 'play' && !drag && inLane && plungerReady(s)) {
      drag = { id: e.pointerId, y0: pt.y };
      s.plunger.held = true;
      canvas.setPointerCapture?.(e.pointerId);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const side = e.clientX - rect.left < rect.width / 2 ? 'L' : 'R';
    pointers.set(e.pointerId, side);
    if (side === 'L') setLeft(true);
    else setRight(true);
    canvas.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const s = getState();
    const pt = fieldPoint(e);
    const pulled = Math.max(0, pt.y - drag.y0) / PLUNGER_DRAG_PX;
    s.plunger.charge = Math.max(s.plunger.charge, Math.min(1, pulled));
  };

  const onPointerUp = (e) => {
    if (drag && drag.id === e.pointerId) {
      drag = null;
      getState().plunger.held = false;
      return;
    }
    const side = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (side === 'L' && ![...pointers.values()].includes('L')) setLeft(false);
    if (side === 'R' && ![...pointers.values()].includes('R')) setRight(false);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    },
  };
}
