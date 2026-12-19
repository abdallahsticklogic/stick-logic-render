// "The Wheel That Lifted Ships" — Gdańsk treadwheel crane. Shots timed to the voice words (words.json);
// the wheel angle, the rope length and the load height are a pure function of time so every shot agrees.
export const FPS = 30;
export const D0 = 3.2;            // quay top above the water
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- the crane ----------------
export const WC: V3 = [0, 9.2, 0];   // treadwheel centre
export const WR = 2.8;               // treadwheel radius
export const WW = 2.0;               // treadwheel width along z
export const CRANE = { x: 0, z: 0, w: 15, d: 13, h: 12.8 };  // the timber building
export const DECK = 3.2;             // quay level
export const SHIPX = 9.5;            // the cog lies alongside at +x
/** wheel angle (rad) at time t: the walkers push it round at ~0.55 rad/s */
export const wheelAt = (t: number) => 0.55 * t;
/** rope wound on the drum (m) and the load height above the water */
export const ropeAt = (t: number) => 0.55 * t * 0.42;      // drum r 0.42
export const loadY = (t: number) => 1.2 + 0.55 * t * 0.42 * 1.0;

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: "wheel" | "none" | "outside" };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 110, light: "day", crowd: "wheel" },
  { id: 2, a: 110, b: 215, light: "day", crowd: "wheel" },
  { id: 3, a: 215, b: 300, light: "day", crowd: "wheel" },
  { id: 4, a: 300, b: 420, light: "day", crowd: "outside" },
];
export const TOTAL = 420;   // 14 s
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -1;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) { const k = keys[i]; if (f < k.f) break; cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24))); }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return s;
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: pos.map((v, i) => v + (look[i] - v) * k) as V3, look, ...rest,
});

// inside: the wheel fills the frame; the lens sits low so the walkers are at eye level
const S1 = (f: number) => dolly([5.4, 7.4, -5.6], [0.0, 9.2, 0], pushK(f, 0, 0.0020), { fov: 70, roll: 0.03 });
const S2 = (f: number) => dolly([3.4, 6.2, -4.2], [0.1, 6.9, 0], pushK(f, 110, 0.0018, 0.005, 30), { fov: 50, roll: -0.04 });
const S3 = (f: number) => dolly([3.6, 9.9, -4.4], [0.6, 9.3, 0], pushK(f, 215, 0.0020), { fov: 44 });
const S4 = (f: number) => dolly([36.0, 12.0, -50.0], [5.0, 8.5, -1.0], pushK(f, 300, 0.0022), { fov: 40, roll: 0.02 });

export const camAt = (id: number, f: number): Cam => {
  switch (id) {
    case 1: return run([{ f: 0, s: S1 }], f);
    case 2: return run([{ f: 110, s: S2 }], f);
    case 3: return run([{ f: 215, s: S3 }], f);
    default: return run([{ f: 300, s: S4 }], f);
  }
};

export const DOF: Record<number, number> = { 1: 8, 2: 13, 3: 10, 4: 6 };
export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  const id = shotAt(f).id;
  if (id === 2) return { cInf: DOF[id], focus: () => [0.2, 6.9, 0] };
  if (id === 3) return { cInf: DOF[id], focus: () => [0.6, 9.3, 0] };
  return { cInf: DOF[id] };
};
