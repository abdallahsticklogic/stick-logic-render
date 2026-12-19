// The lobby: one three.js scene. Floor, walls, the elevator (frame, cab, two sliding doors, call button), a plant,
// a doormat, the giant box, and the cast. update(f, cam) poses everything for frame f (a pure function of time).
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../crane/build";
import { ctex, rep } from "../crane/paint";
import { LIGHTS, LOOK } from "../crane/lights";
import { TONE, CHAR, untone } from "../crane/shade";
import { NOINK } from "../crane/ink";
import { Actor, Fx, Pool } from "../crane/cast";
import { FPS, ROOM, DOOR, PANEL, BOX, camAt, poserAt, boxAt, doorsAt, buttonLit, T } from "./story";
import { walker, blob, Stage, WHO_DEL } from "./cast";

// ---------------- textures ----------------
const tileFloor = () => ctex("lobFloor", 512, 512, (g, r) => {
  g.fillStyle = "#8e8271"; g.fillRect(0, 0, 512, 512);
  const B = 256;
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    const k = 0.94 + r() * 0.10;
    g.fillStyle = `rgb(${Math.round(188 * k)},${Math.round(174 * k)},${Math.round(152 * k)})`;
    g.fillRect(col * B + 4, row * B + 4, B - 8, B - 8);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(160,146,124,${0.05 + r() * 0.07})`;
      g.fillRect(col * B + 8 + r() * (B - 20), row * B + 8 + r() * (B - 20), 3 + r() * 12, 2 + r() * 3);
    }
  }
});
const wallPaint = () => ctex("lobWall", 512, 512, (g, r) => {
  g.fillStyle = "#e9dfcc"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${190 + r() * 40},${178 + r() * 36},${156 + r() * 34},${0.10 + r() * 0.16})`;
    g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 5, 0, 7); g.fill();
  }
});
const wainscot = () => ctex("lobWood", 512, 512, (g, r) => {
  g.fillStyle = "#7d5232"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) {
    const k = 0.92 + r() * 0.16;
    g.fillStyle = `rgb(${Math.round(146 * k)},${Math.round(96 * k)},${Math.round(58 * k)})`;
    g.fillRect(0, y + 3, 512, 122);
    g.strokeStyle = "rgba(80,52,30,0.65)"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, y + 2); g.lineTo(512, y + 2); g.stroke();
    for (let i = 0; i < 5; i++) {
      g.strokeStyle = "rgba(96,64,38,0.30)"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(r() * 512, y + 8); g.lineTo(r() * 512, y + 118); g.stroke();
    }
  }
});
const metalTex = () => ctex("lobMetal", 256, 512, (g, r) => {
  g.fillStyle = "#9aa1a8"; g.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 2) {
    const a = 0.05 + r() * 0.10;
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a * 1.6})` : `rgba(86,94,104,${a * 1.8})`;
    g.fillRect(x, 0, 1, 512);
  }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(150,158,166,${0.05 + r() * 0.08})`; g.fillRect(r() * 256, r() * 512, 2 + r() * 6, 20 + r() * 90); }
});
const cardTex = () => ctex("lobCard", 512, 512, (g, r) => {
  g.fillStyle = "#c79c62"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(${150 + r() * 60},${112 + r() * 46},${64 + r() * 40},${0.06 + r() * 0.14})`;
    g.fillRect(r() * 512, r() * 512, 2 + r() * 10, 1 + r() * 4);
  }
  g.strokeStyle = "rgba(120,86,48,0.55)"; g.lineWidth = 6; g.strokeRect(3, 3, 506, 506);
});

const LOB = {
  floor: () => lam("lobFloor", () => ({ map: rep(tileFloor(), 4, 4) })),
  wall: () => lam("lobWall", () => ({ map: rep(wallPaint(), 4, 2) })),
  wood: () => lam("lobWood", () => ({ map: rep(wainscot(), 3, 1) })),
  metal: () => lam("lobMetal", () => ({ map: metalTex() })),
  metalDark: () => lam("lobMetalDark", () => ({ color: "#6f767d" })),
  accent: () => lam("lobAccent", () => ({ map: rep(ctex("lobAccentTex", 512, 512, (g, r) => {
    g.fillStyle = "#7d8f79"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${96 + r() * 40},${112 + r() * 36},${92 + r() * 30},${0.10 + r() * 0.16})`; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 4, 0, 7); g.fill(); }
  }), 3, 2) })),
  card: () => lam("lobCard", () => ({ map: cardTex() })),
  cardEdge: () => lam("lobCardEdge", () => ({ color: "#9c7442" })),
  tape: () => lam("lobTape", () => ({ color: "#d9c9a4" })),
  leaf: () => lam("lobLeaf", () => ({ color: "#4f8f45" })),
  pot: () => lam("lobPot", () => ({ color: "#b06a42" })),
  mat: () => lam("lobMat", () => ({ color: "#5a5b62" })),
  cab: () => lam("lobCab", () => ({ color: "#b9bec4" })),
  cabFloor: () => lam("lobCabFloor", () => ({ color: "#7d8288" })),
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private doors: THREE.Group[] = [];
  private box = new THREE.Group();
  private button: THREE.Mesh; private buttonMat: THREE.MeshBasicMaterial;
  private ind: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    const b = new Batch();
    const { x0, x1, z0, z1, h } = ROOM;
    // floor + ceiling
    b.add(boxGeo(V(x0, -0.12, z0), V(x1, 0, z1), 1.6), LOB.floor());
    b.add(boxGeo(V(x0, h, z0), V(x1, h + 0.12, z1), 3), LOB.wall());
    // back wall around the elevator opening
    const dz = z0;
    b.add(boxGeo(V(x0, 0, dz - 0.14), V(-DOOR.w / 2, h, dz), 2.4), LOB.accent());
    b.add(boxGeo(V(DOOR.w / 2, 0, dz - 0.14), V(x1, h, dz), 2.4), LOB.accent());
    b.add(boxGeo(V(-DOOR.w / 2, DOOR.h, dz - 0.14), V(DOOR.w / 2, h, dz), 1.2), LOB.accent());
    // side walls + front wall (with the entrance behind the lens)
    b.add(boxGeo(V(x0 - 0.14, 0, z0), V(x0, h, z1), 2.4), LOB.wall());
    b.add(boxGeo(V(x1, 0, z0), V(x1 + 0.14, h, z1), 2.4), LOB.wall());
    b.add(boxGeo(V(x0, 0, z1), V(x1, h, z1 + 0.14), 2.4), LOB.wall());
    // wainscot band on the back and side walls
    b.add(boxGeo(V(x0, 0, dz - 0.05), V(-DOOR.w / 2 - 0.04, 1.20, dz - 0.01), 1.6), LOB.wood());
    b.add(boxGeo(V(DOOR.w / 2 + 0.04, 0, dz - 0.05), V(x1, 1.20, dz - 0.01), 1.6), LOB.wood());
    b.add(boxGeo(V(x0 - 0.01, 0, z0), V(x0 + 0.03, 1.20, z1), 1.6), LOB.wood());
    b.add(boxGeo(V(x1 - 0.03, 0, z0), V(x1 + 0.01, 1.20, z1), 1.6), LOB.wood());
    b.add(boxGeo(V(x0, 0, z1 - 0.03), V(x1, 1.20, z1 + 0.01), 1.6), LOB.wood());
    // skirting
    b.add(boxGeo(V(x0, 0, dz - 0.02), V(x1, 0.12, dz + 0.02), 1), LOB.metalDark());
    // elevator surround: jambs, header, threshold
    const jw = 0.13;
    b.add(boxGeo(V(-DOOR.w / 2 - jw, 0, dz - 0.02), V(-DOOR.w / 2, DOOR.h + 0.12, dz + 0.10), 1), LOB.metal());
    b.add(boxGeo(V(DOOR.w / 2, 0, dz - 0.02), V(DOOR.w / 2 + jw, DOOR.h + 0.12, dz + 0.10), 1), LOB.metal());
    b.add(boxGeo(V(-DOOR.w / 2 - jw, DOOR.h, dz - 0.02), V(DOOR.w / 2 + jw, DOOR.h + 0.12, dz + 0.10), 1), LOB.metal());
    b.add(boxGeo(V(-DOOR.w / 2 - jw, 0.0, dz - 0.02), V(DOOR.w / 2 + jw, 0.03, dz + 0.12), 1), LOB.metalDark());
    // the cab behind the doors
    b.add(boxGeo(V(-DOOR.w / 2 - 0.02, 0, dz - 1.75), V(DOOR.w / 2 + 0.02, DOOR.h, dz - 0.02), 2), LOB.cab());
    b.add(boxGeo(V(-DOOR.w / 2 - 0.02, 0, dz - 1.78), V(DOOR.w / 2 + 0.02, 0.04, dz - 0.02), 1), LOB.cabFloor());
    // doormat, plant, ceiling light strip
    b.add(boxGeo(V(-0.85, 0.0, -4.9), V(0.85, 0.03, -4.15), 1), LOB.mat());
    b.add(boxGeo(V(2.55, 0, -4.85), V(3.15, 0.46, -4.25), 1), LOB.pot());
    b.build(R, true);

    // the plant's leaves
    const leafGeo = new THREE.SphereGeometry(0.30, 10, 8);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(leafGeo, LOB.leaf());
      const a = (i / 6) * Math.PI * 2;
      m.position.set(2.85 + Math.cos(a) * 0.18, 0.62 + (i % 3) * 0.20, -4.55 + Math.sin(a) * 0.16);
      m.scale.set(1, 0.85, 1); m.castShadow = true; m.receiveShadow = true;
      R.add(m);
    }
    // the entrance's daylight: a bright card just inside the front wall (unlit, feeds the bloom)
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.18), fog: false }));
    glow.position.set(-2.6, 1.25, z1 - 0.05); glow.rotation.y = Math.PI; glow.layers.set(NOINK); R.add(glow);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.26, 1.05), fog: false }));
    strip.position.set(-0.4, h - 0.02, -1.2); strip.rotation.x = Math.PI / 2; strip.layers.set(NOINK); R.add(strip);

    // the two sliding doors
    const dGeo = boxGeo(V(-DOOR.w / 2, 0.03, -0.03), V(0, DOOR.h, 0.03), 1);
    const rGeo = boxGeo(V(0, 0.03, -0.03), V(DOOR.w / 2, DOOR.h, 0.03), 1);
    const dl = new THREE.Mesh(dGeo, LOB.metal()), dr = new THREE.Mesh(rGeo, LOB.metal());
    for (const m of [dl, dr]) { m.castShadow = true; m.receiveShadow = true; }
    const gl = new THREE.Group(), gr = new THREE.Group();
    gl.add(dl); gr.add(dr);
    gl.position.set(0, 0, dz + 0.06); gr.position.set(0, 0, dz + 0.06);
    R.add(gl, gr);
    this.doors = [gl, gr];

    // the call panel: plate, button, and the floor indicator above the doors
    const plate = new THREE.Mesh(boxGeo(V(PANEL.x - 0.09, PANEL.y - 0.13, PANEL.z - 0.03), V(PANEL.x + 0.09, PANEL.y + 0.13, PANEL.z + 0.02), 1), LOB.metal());
    plate.castShadow = true; R.add(plate);
    this.buttonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.40, 0.36), fog: false });
    this.button = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16), this.buttonMat);
    this.button.rotation.x = Math.PI / 2; this.button.position.set(PANEL.x, PANEL.y, PANEL.z + 0.04);
    this.button.layers.set(NOINK); R.add(this.button);
    this.ind = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.20, 0.19, 0.17), fog: false }));
    this.ind.position.set(0, DOOR.h + 0.30, dz + 0.10); this.ind.layers.set(NOINK); R.add(this.ind);

    // the box (its own group: carried, then shoved)
    const bb = new Batch();
    bb.add(boxGeo(V(-BOX.w / 2, 0, -BOX.d / 2), V(BOX.w / 2, BOX.h, BOX.d / 2), 1.2), LOB.card());
    bb.build(this.box, true);
    const tapeA = new THREE.Mesh(boxGeo(V(-0.09, BOX.h, -BOX.d / 2 - 0.004), V(0.09, BOX.h + 0.006, BOX.d / 2 + 0.004), 0), LOB.tape());
    const tapeB = new THREE.Mesh(boxGeo(V(-0.09, 0, BOX.d / 2 + 0.002), V(0.09, BOX.h, BOX.d / 2 + 0.008), 0), LOB.tape());
    const tapeC = new THREE.Mesh(boxGeo(V(-BOX.w / 2 - 0.004, BOX.h * 0.62, BOX.d / 2 + 0.002), V(BOX.w / 2 + 0.004, BOX.h * 0.62 + 0.06, BOX.d / 2 + 0.008), 0), LOB.tape());
    this.box.add(tapeA, tapeB, tapeC);
    R.add(this.box);

    // lights
    this.hemi = new THREE.HemisphereLight("#e8f0ff", "#8a7256", 1.4);
    this.sun = new THREE.DirectionalLight("#fff2dc", 3.0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    R.add(this.hemi, this.sun, this.sun.target);
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const L = LIGHTS.day, K = LOOK.day;
    const c = camAt(f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 400; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look);
    cam.layers.enable(NOINK);

    // warm interior daylight: no violet shade, plenty of lift, sun through the entrance
    const sunDir = V(0.32, 0.78, 0.54).normalize();
    this.hemi.color.set("#f2f6ff"); this.hemi.groundColor.set("#b9a184"); this.hemi.intensity = 2.0;
    this.sun.color.set("#fff2dc"); this.sun.intensity = 3.1;
    const Rr = 9;
    this.sun.position.copy(focus).addScaledVector(sunDir, 60); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 140; sc.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02;
    TONE.uLitCol.value.set(1.34, 1.24, 1.04);
    TONE.uShadeCol.value.set(0.60, 0.53, 0.44);
    TONE.uShadeLift.value.set(0.22, 0.18, 0.13);
    TONE.uLambert.value = 0.35; TONE.uSideK.value = 0.86; TONE.uTerm.value = 0.34; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = 1.0;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.fog = null; scene.background = null;

    // doors, button, box
    const dOpen = doorsAt(f) * (DOOR.w / 2 - 0.02);
    this.doors[0].position.x = -dOpen; this.doors[1].position.x = dOpen;
    const lit = buttonLit(f);
    this.buttonMat.color.setRGB(0.42 + lit * 0.85, 0.40 + lit * 0.22, 0.36 - lit * 0.10);
    (this.ind.material as THREE.MeshBasicMaterial).color.setRGB(0.20 + lit * 0.95, 0.19 + lit * 0.78, 0.17 + lit * 0.30);
    const bx = boxAt(f);
    this.box.position.set(...bx.pos);
    this.box.rotation.set(0, bx.yaw, bx.tilt);

    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const p = poserAt(f);
    const st: Stage = { places: [], fx: [] };
    const camInfo = { pos: cam.position, right };
    const moving = p.moving;
    const expr = f >= T.push1 - 20 ? "nervous" : f >= T.ding ? "neutral" : "stern";
    const who = walker(camInfo, WHO_DEL, p.pos[0], 0, p.pos[2], p.dir[0], p.dir[2], p.phase, p.lean, expr, moving ? "stroll" : "stand", 0);
    st.places.push(who);
    blob(st, p.pos[0], 0, p.pos[2], 1);

    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const pl of st.places) {
      const sc2 = pl.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(pl.x, pl.y + 1.1 * sc2, pl.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, hh2, k] = pl.size ?? [300, 500, 0.5];
      a.r = this.pool.req(pl.key, w, hh2, k, pl.draw);
      a.mesh.visible = true;
      a.mesh.position.set(pl.x, pl.y, pl.z);
      a.mesh.rotation.set(0, pl.yaw ?? Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z), pl.roll ?? 0);
      a.mesh.scale.set(pl.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = true;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const pl of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(pl.x, pl.y, pl.z), Math.max(pl.w, pl.h)))) continue;
      const ex = this.fx(fi++);
      ex.r = this.pool.req(pl.key, pl.cw, pl.ch, 1, pl.draw);
      ex.use(!!pl.soft);
      ex.mesh.visible = true;
      ex.mesh.position.set(pl.x, pl.y, pl.z);
      if (pl.flat) ex.mesh.rotation.set(-Math.PI / 2, 0, pl.rot ?? 0);
      else { ex.mesh.quaternion.copy(cam.quaternion); ex.mesh.rotateZ(pl.rot ?? 0); }
      ex.mesh.scale.set(pl.w, pl.h, 1);
      fused.push(ex);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ex of fused) ex.bind();
    return focus;
  }

  private actor(i: number) {
    while (this.actors.length <= i) this.actors.push(new Actor(this.root));
    return this.actors[i];
  }
  private fx(i: number) {
    while (this.fxs.length <= i) this.fxs.push(new Fx(this.root));
    return this.fxs[i];
  }
}
