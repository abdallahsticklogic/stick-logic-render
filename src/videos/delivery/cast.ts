// The delivery film's cast: flat drawn characters billboarded in the 3D lobby (the same library as the crane short:
// one canvas per distinct drawing, lit by cardShade, contact blob under the feet, cards on the NOINK layer).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, SKINS } from "../crane/toon";
import { NOINK } from "../crane/ink";
import { cardShade, blobMaterial } from "../crane/cardshade";

const q = (v: number, n = 120) => Math.round(v * n) / n;
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const tier = (d: number): [number, number, number] => (d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4]);

/** the lobby's key light comes from the entrance behind the lens and above: warm daylight */
const SUN = new THREE.Vector3(0.30, 0.80, 0.52).normalize();
const tmp = new THREE.Vector3();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3 };
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type Stage = { places: Place[]; fx: FxPlace[] };

/** front / side view and mirroring for someone at (x, z) facing (dx, dz) */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

export type Who = { i: number; o: Outfit; okey: string };

/** one character drawing in the 600 x 1000 design space, sized by distance */
export const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return { key, x, y, z, scale, mirror, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)), size: [w, h, k] };
};

const toSrgb = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const TAIL: [number, number, number] = [0.44, 0.45, 0.60];
const CONTACT: [number, number, number] = [0.22, 0.23, 0.32];

/** contact blob + a soft tail stretched away from the sun, so nobody floats */
export const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
  const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
  out.fx.push({ key: `blob|shadow|${hexOf(TAIL, k)}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, hexOf(TAIL, k)), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  out.fx.push({ key: `blob|contact|${hexOf(CONTACT, k)}`, cw: 128, ch: 128, draw: (p) => fxContact(p, hexOf(CONTACT, k)), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- the two men ----------------
export const DEL: Outfit = { jacket: "#3f7a63", pants: "#3a4256", boots: "#241726", hat: "cap", cap: "#d24b3e", belt: "#2a2f3a", buttons: "#efe9dc", skin: SKINS[1], build: "adult" };
export const NEIGH: Outfit = { jacket: "#c98a3a", pants: "#4a4a52", boots: "#4a3524", hat: "hair", hair: "#4a3524", belt: "#3a2f22", buttons: "#efe4cc", skin: SKINS[0], build: "stout" };
export const WHO_DEL: Who = { i: 1, o: DEL, okey: "del" };
export const WHO_NEIGH: Who = { i: 2, o: NEIGH, okey: "neigh" };

/** walk / stand / shove, with the phase coming from the distance covered */
export const walker = (cam: CamInfo, who: Who, x: number, y: number, z: number, dirx: number, dirz: number,
  phase: number, lean: number, expr: Expr, mode: "stroll" | "stand" | "march" = "stroll", look = 0, scale = 1): Place => {
  const view = viewOf(cam, x, z, dirx, dirz);
  const moving = mode !== "stand";
  const fo: FrontOpts = { expr, look, mode: moving ? mode : "stand", phase, blink: false, tilt: 0.05 + lean };
  const so: SideOpts = { expr, look, mode: moving ? "march" : "stand", phase, blink: false, stride: 0.85 };
  return person(cam, who, x, y, z, view, fo, so, scale);
};
