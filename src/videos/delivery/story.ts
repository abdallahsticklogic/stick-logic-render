// "The Package That Wouldn't Fit" — beat 1 (the lobby, the box, the doorway that is too narrow).
// One beat = 15 s = 450 frames. Every beat is a pure function of time: camera, characters, box, doors.
export const FPS = 30;
export const BEAT1 = 450;
export const TOTAL = BEAT1;

export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const seg = (f: number, a: number, b: number) => clamp01((f - a) / Math.max(1, b - a));

// ---------------- the set (metres) ----------------
export const ROOM = { x0: -4.2, x1: 4.2, z0: -6.0, z1: 5.0, h: 3.0 };
export const DOOR = { x: 0, w: 1.24, h: 2.28, z: -5.94 };      // elevator opening in the back wall
export const PANEL = { x: 0.98, y: 1.22, z: -5.9 };              // call button on the wall right of the doors
export const BOX = { w: 1.52, d: 1.18, h: 1.78 };                // wider than the 1.24 m opening
export const BOX_FLOOR: V3 = [0, 0.02, -4.55];                   // where he puts it down
export const BOX_END: V3 = [0, 0.02, -5.29];                     // how far it gets before the frame stops it

// ---------------- timeline of the beat ----------------
export const T = {
  walk0: 0, walk1: 116,        // he carries it in and stops in front of the doors
  set0: 122, set1: 166,        // lowers it to the floor, straightens
  step0: 170, step1: 196,      // steps to the panel
  press0: 202, press1: 232,    // presses the button
  ding: 240,                   // ding, doors start
  open0: 246, open1: 292,      // doors slide open
  push0: 300, push1: 402,      // he pushes; the corners hit the frame
  hold: 402,                   // stands there, box jammed
};

/** walk phase from distance covered: 1 stride = 0.8 m, so the feet never slide */
const STRIDE = 0.8;
export const phaseFrom = (dist: number) => dist / STRIDE;

// ---------------- where he is ----------------
const A0: V3 = [0.55, 0, 1.55], A1: V3 = [0.18, 0, -3.28];      // the carry walk, in through the lobby
const B1: V3 = [0.18, 0, -3.28];                                  // stood in front of the doors (box in front)
const C1: V3 = [1.05, 0, -5.15];                                  // at the panel
const D1: V3 = [0.18, 0, -3.62];                                  // behind the box again, pushing

const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export type Poser = { pos: V3; dir: V3; phase: number; lean: number; moving: boolean };

export const poserAt = (f: number): Poser => {
  if (f < T.walk1) {                                   // carrying it in
    const k = smooth(seg(f, T.walk0, T.walk1));
    const p = lerp3(A0, A1, k);
    return { pos: p, dir: [A1[0] - A0[0], 0, A1[2] - A0[2]], phase: phaseFrom(dist3(A0, p) * 1.0), lean: 0.10, moving: true };
  }
  if (f < T.step0) {                                   // stood, lowering the box
    return { pos: B1, dir: [0, 0, -1], phase: 0, lean: 0.10 + 0.16 * Math.sin(Math.PI * seg(f, T.set0, T.set1)), moving: false };
  }
  if (f < T.press0) {                                  // step to the panel
    const k = smooth(seg(f, T.step0, T.step1));
    const p = lerp3(B1, C1, k);
    return { pos: p, dir: [C1[0] - B1[0], 0, C1[2] - B1[2]], phase: phaseFrom(dist3(B1, p)), lean: 0.04, moving: true };
  }
  if (f < T.push0) {                                   // press the button
    return { pos: C1, dir: [-0.25, 0, -1], phase: 0, lean: 0.04, moving: false };
  }
  if (f < T.push1) {                                   // back behind the box and shove
    const k = smooth(seg(f, T.push0, T.push0 + 26));
    const p = lerp3(C1, D1, k);
    const shove = smooth(seg(f, T.push0 + 30, T.push1));
    return { pos: p, dir: [0, 0, -1], phase: phaseFrom(dist3(C1, p)) + shove * 1.6, lean: 0.16 + 0.14 * shove, moving: f < T.push0 + 30 };
  }
  return { pos: D1, dir: [0, 0, -1], phase: 0, lean: 0.30, moving: false };
};

// ---------------- the box ----------------
export type BoxState = { pos: V3; yaw: number; tilt: number };
export const boxAt = (f: number): BoxState => {
  if (f < T.set0) {
    // carried: in front of his chest, bobbing with the walk
    const p = poserAt(f);
    const bob = Math.cos(2 * Math.PI * 2 * p.phase) * 0.022;
    const fwd: V3 = [0, 0, -1];
    return { pos: [p.pos[0] + fwd[0] * 0.88, 0.34 + bob, p.pos[2] + fwd[2] * 0.88], yaw: 0, tilt: 0.02 };
  }
  if (f < T.set1) {                                     // lowered to the floor
    const k = smooth(seg(f, T.set0, T.set1));
    const carryY = 0.34, floorY = BOX_FLOOR[1];
    return { pos: [BOX_FLOOR[0], carryY + (floorY - carryY) * k, BOX_FLOOR[2] + 0.30 * (1 - k)], yaw: 0, tilt: 0.02 * (1 - k) };
  }
  if (f < T.push0) return { pos: BOX_FLOOR, yaw: 0, tilt: 0 };
  const k = smooth(seg(f, T.push0 + 24, T.push1 - 18));
  const z = BOX_FLOOR[2] + (BOX_END[2] - BOX_FLOOR[2]) * k;
  return { pos: [0, BOX_FLOOR[1], z], yaw: 0, tilt: 0 };
};

/** how far the doors are apart: 0 closed, 1 fully open (0.62 m each side) */
export const doorsAt = (f: number) => smooth(seg(f, T.open0, T.open1));
export const buttonLit = (f: number) => (f >= T.press1 - 6 ? 1 : 0);

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
type Key = { f: number; dur?: number; s: Cam };
const CAM: Key[] = [
  // A: a long side truck beside the carry walk, ending on the doors
  { f: 0, s: { pos: [3.20, 1.45, 2.20], look: [0.30, 1.05, -0.6], fov: 62, roll: 0 } },
  { f: 102, dur: 102, s: { pos: [2.90, 1.35, -0.90], look: [0.15, 1.0, -2.9], fov: 60, roll: 0.01 } },
  // B: drops low behind his shoulder while he puts it down, then turns to the panel
  { f: T.set0, dur: 26, s: { pos: [2.75, 1.10, -1.15], look: [0.0, 0.72, -4.3], fov: 62, roll: -0.015 } },
  { f: T.press0, dur: 34, s: { pos: [2.05, 1.32, -2.10], look: [0.95, 1.25, -5.86], fov: 48, roll: 0 } },
  // C: pulls back and swings across the front as the doors open on the too-wide box
  { f: T.open0, dur: 40, s: { pos: [2.85, 1.20, -1.60], look: [0.0, 1.02, -5.2], fov: 62, roll: 0.01 } },
  { f: T.push0, dur: 60, s: { pos: [-1.35, 1.02, -1.55], look: [0.15, 1.0, -4.9], fov: 64, roll: -0.02 } },
  { f: T.push1, dur: 48, s: { pos: [-2.60, 1.42, -1.90], look: [0.30, 1.05, -4.55], fov: 62, roll: 0 } },
];

export const camAt = (f: number): Cam => {
  let cur = CAM[0].s;
  for (let i = 1; i < CAM.length; i++) {
    const k = CAM[i];
    if (f < k.f) break;
    cur = mix(cur, k.s, smooth((f - k.f) / (k.dur ?? 30)));
  }
  return cur;
};
