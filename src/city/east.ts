// Harbour, library, tower, warehouses, then the two tiles that are only scenery.
import * as THREE from "three";
import { calibration } from "../content";
import { C, Kit, Path, Seq, clamp01, curve, lerp, rng, solid, unit } from "./kit";
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---------- The harbour: orderflow ---------- */
export type Round = { up: boolean; right: boolean; odds: number };

export function harbour() {
  const k = new Kit().plinth(C.stone, C.blue);
  k.box(9.98, 0.05, 3.2, C.water, 0, 0, 3.38).box(9.98, 0.35, 0.3, C.slate, 0, 0, 1.7);
  k.box(9.98, 0.35, 6.5, C.stone, 0, 0, -1.74);
  for (let i = 0; i < 6; i++) k.cyl(0.13, 0.3, C.ink, -4.2 + i * 1.7, 0.35, 1.5);
  // yard markings
  for (const x of [-3, 3]) k.box(3.5, 0.03, 2.3, C.plaster, x, 0.35, -0.6);
  // customs house at the back
  k.box(4.2, 1.6, 1.5, C.plaster, 0, 0.35, -4).gable(4.5, 0.8, 1.9, C.coral, 0, 1.95, -4).windows(5, 1, 0.75, 1, 0.4, 0.6, 0, 1.2, -3.24);
  // the ship
  k.box(5.6, 0.7, 1.7, C.coral, 0.4, 0.1, 3.5).box(5.7, 0.14, 1.8, C.white, 0.4, 0.8, 3.5).box(1.3, 1.3, 1.3, C.white, -1.5, 0.94, 3.5).box(1.5, 0.12, 1.5, C.ink, -1.5, 2.24, 3.5);
  k.cyl(0.24, 0.7, C.mango, -1.6, 2.3, 3.5).windows(1, 1, 1, 1, 0.1, 0.4, -0.83, 1.8, 3.5).windows(3, 1, 0.38, 1, 0.26, 0.3, -1.5, 1.8, 4.17);
  for (let i = 0; i < 3; i++) k.box(0.85, 0.55, 1.1, [C.teal, C.mango, C.pink][i], 0.4 + i * 1, 0.94, 3.5);
  // the price mast
  k.cyl(0.13, 6.4, C.white, 0, 0.35, -0.6).cyl(0.5, 0.25, C.ink, 0, 0.35, -0.6).add(new THREE.SphereGeometry(0.22, 14, 10), C.ink, 0, 6.9, -0.6);
  for (let i = 0; i < 11; i++) k.box(i % 5 ? 0.45 : 0.75, 0.05, 0.05, C.ink, 0, 1.1 + i * 0.52, -0.6, Math.PI / 4);
  const group = k.build();

  const MAX = 10, g = new THREE.BoxGeometry(1.55, 0.7, 0.95);
  const stack = (x: number, color: number) => {
    const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), MAX);
    m.castShadow = true; m.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < MAX; i++) { c.set(color).offsetHSL(0, 0, (i % 3) * 0.035 - 0.03); m.setColorAt(i, c); }
    group.add(m); return { m, x, n: 0 };
  };
  const bid = stack(-3, 0x1fa37a), ask = stack(3, 0xe2503f), mat = new THREE.Matrix4();
  const show = (s: typeof bid, n: number) => {
    s.n = n;
    for (let i = 0; i < MAX; i++) {
      const f = clamp01(n - i), col = i % 2, row = Math.floor(i / 2);
      mat.makeScale(f || 0.0001, f || 0.0001, f || 0.0001);
      mat.setPosition(s.x + (col - 0.5) * 1.66, 0.75 + row * 0.73 + (1 - f) * 1.5, -0.6);
      s.m.setMatrixAt(i, mat);
    }
    s.m.instanceMatrix.needsUpdate = true;
  };
  const ring = solid(new THREE.TorusGeometry(0.62, 0.17, 12, 28), C.mango); ring.rotation.x = Math.PI / 2; ring.position.set(0, 3.7, -0.6); group.add(ring);

  const seq = new Seq(), py = (p: number) => 1.12 + (p + 5) * 0.52;
  let b = 8, a = 3, price = 0, busy = false;
  const api = { onDeal: () => {}, onRound: (_: Round) => {} };
  show(bid, b); show(ask, a); ring.position.y = py(0);
  const odds = () => {
    const x = (b - a) / (b + a), { qi, up } = calibration;
    if (x <= qi[0]) return up[0];
    for (let i = 1; i < qi.length; i++) if (x <= qi[i]) return lerp(up[i - 1], up[i], (x - qi[i - 1]) / (qi[i] - qi[i - 1]));
    return up[up.length - 1];
  };
  const deal = () => {
    do { b = 1 + Math.floor(Math.random() * MAX); a = 1 + Math.floor(Math.random() * MAX); } while (a === b);
    seq.add(0.7, (e) => { show(bid, b * e); show(ask, a * e); }).do(() => { busy = false; api.onDeal(); });
  };
  return Object.assign(api, {
    group,
    guess(up: boolean) {
      if (busy) return; busy = true;
      const p = odds(), went = Math.random() < p, from = price;
      if (Math.abs(price + (went ? 1 : -1)) > 5) price = 0;
      const to = (price += went ? 1 : -1), side = went ? ask : bid, n = side.n;
      seq.add(0.7, (e) => show(side, n * (1 - e))).add(0.45, (e) => { ring.position.y = lerp(py(from), py(to), e); })
        .do(() => api.onRound({ up: went, right: went === up, odds: up ? p : 1 - p })).wait(0.9);
      const other = went ? bid : ask, on = other.n;
      seq.add(0.3, (e) => show(other, on * (1 - e))); deal();
    },
    tick(dt: number, _t: number, _on: boolean) { seq.tick(dt); },
  });
}

/* ---------- The library: nyaya ---------- */
export function library() {
  const k = new Kit().plinth(C.stone, 0x8c3f63);
  const H = 6.2;
  k.box(9.6, 0.14, 9.6, C.wood, 0, 0, 0).box(4.4, 0.04, 3.2, C.brick, 1.3, 0.14, 1.5).box(4, 0.045, 2.8, C.coral, 1.3, 0.14, 1.5);
  k.box(9.6, H, 0.35, C.teal, 0, 0.1, -4.65).box(0.35, H, 9.3, C.teal, -4.65, 0.1, 0);
  k.box(9.9, 0.3, 0.75, C.white, 0, H + 0.1, -4.6).box(0.75, 0.3, 9.6, C.white, -4.6, H + 0.1, 0);
  const row = (i: number) => 0.42 + i * 0.96;
  for (let i = 0; i <= 6; i++) k.box(8.8, 0.09, 0.6, C.plaster, 0.1, row(i) - 0.1, -4.2).box(0.6, 0.09, 8.8, C.plaster, -4.2, row(i) - 0.1, 0.1);
  for (const x of [-1.4, 1.5, 4.45]) k.box(0.1, 5.8, 0.62, C.plaster, x, 0.32, -4.2);
  for (const z of [-1.4, 1.5, 4.45]) k.box(0.62, 5.8, 0.1, C.plaster, -4.2, 0.32, z);
  // reading desk and lamp
  k.box(2.6, 0.14, 1.3, C.wood, 1.5, 0.95, 1.6); for (const x of [0.4, 2.6]) for (const z of [1.1, 2.1]) k.box(0.14, 0.85, 0.14, C.wood, x, 0.14, z);
  k.cyl(0.18, 0.08, C.ink, 2.5, 1.09, 1.3).cyl(0.04, 0.7, C.ink, 2.5, 1.1, 1.3).cyl(0.36, 0.3, C.mango, 2.5, 1.7, 1.3, 0.16);
  k.box(0.75, 0.55, 0.75, C.blue, 1.4, 0.14, 3).box(0.75, 0.75, 0.14, C.blue, 1.4, 0.6, 3.35);
  // ladder
  for (const s of [-0.3, 0.3]) k.add(new THREE.BoxGeometry(0.09, 6, 0.09), C.lemon, 3.4 + s, 3, -3.25, 0, -0.17);
  for (let i = 0; i < 9; i++) k.box(0.6, 0.06, 0.09, C.lemon, 3.4, 0.55 + i * 0.6, -2.82 - i * 0.103);
  k.tree(4.2, 4.2, 0.7);
  const group = k.build();

  // 582 books: 97 to a shelf across two walls, six shelves
  const N = 582, books = new THREE.InstancedMesh(unit, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const r = rng(5), cols = [C.brick, C.mango, C.blue, C.pink, C.plaster, C.coral, C.ink, C.lemon, C.sky], home: { p: THREE.Vector3; s: THREE.Vector3; back: boolean }[] = [];
  const m = new THREE.Matrix4(), q0 = new THREE.Quaternion(), cc = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const shelf = 5 - Math.floor(i / 97), c = i % 97, back = c >= 48, h = 0.56 + r() * 0.24, d = 0.36 + r() * 0.1;
    const at = back ? -4 + (c - 48) * 0.17 + Math.floor((c - 48) / 16.4) * 0.05 : 4.2 - c * 0.17 - Math.floor(c / 16.4) * 0.05;
    const p = back ? v(at, row(shelf) - 0.01 + h / 2, -4.25) : v(-4.25, row(shelf) - 0.01 + h / 2, at);
    const s = back ? v(0.145, h, d) : v(d, h, 0.145);
    home.push({ p, s, back }); books.setMatrixAt(i, m.compose(p, q0, s)); books.setColorAt(i, cc.set(cols[Math.floor(r() * cols.length)]));
  }
  group.add(books);

  const who = new THREE.Group();
  const body = solid(new THREE.CapsuleGeometry(0.33, 0.7, 5, 14), C.mango); body.position.y = 0.72;
  const head = solid(new THREE.SphereGeometry(0.29, 18, 12), 0xc98a5e); head.position.y = 1.62;
  const hair = solid(new THREE.SphereGeometry(0.31, 18, 10, 0, 7, 0, 1.5), C.ink); hair.position.y = 1.66; hair.rotation.x = -0.35;
  who.add(body, head, hair); who.position.set(3, 0.14, 2.9); group.add(who);
  const open = solid(new THREE.BoxGeometry(0.7, 0.9, 0.2), C.lemon); open.visible = false; group.add(open);

  const DESK = v(1.4, 1.25, 1.6), START = v(3, 0.14, 2.9), seq = new Seq();
  const walk = (to: THREE.Vector3, d: number) => {
    let from = v(0, 0, 0);
    seq.do(() => { from = who.position.clone(); who.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); })
      .add(d, (e) => { who.position.lerpVectors(from, to, e); who.position.y = 0.14 + Math.abs(Math.sin(e * d * 9)) * 0.1; });
  };
  let out = -1;
  const put = (i: number, off: number, scale = 1) => {
    const b = home[i], p = b.p.clone(); if (b.back) p.z += off; else p.x += off;
    books.setMatrixAt(i, m.compose(p, q0, b.s.clone().multiplyScalar(scale))); books.instanceMatrix.needsUpdate = true;
  };
  return {
    group,
    /** book: index of the passage to fetch, or null when there is nothing to find */
    fetch(book: number | null, done: () => void) {
      seq.clear(); if (out >= 0) put(out, 0); out = -1; open.visible = false; head.rotation.y = hair.rotation.y = 0;
      if (book === null) {
        walk(v(-3, 0.14, 1.5), 1.1); walk(v(-3, 0.14, -2.8), 0.9); walk(v(2.2, 0.14, -2.9), 1.1); walk(START, 1.1);
        seq.do(() => { who.rotation.y = Math.PI / 4; done(); }).add(0.9, (e) => { head.rotation.y = hair.rotation.y = Math.sin(e * Math.PI * 4) * 0.7; });
        return;
      }
      const b = home[book]; out = book;
      walk(b.back ? v(b.p.x, 0.14, -2.9) : v(-2.9, 0.14, b.p.z), 1.2);
      seq.add(0.4, (e) => put(book, e * 0.9)).do(() => { put(book, 0.9, 0.001); open.visible = true; books.getColorAt(book, cc); (open.material as THREE.MeshLambertMaterial).color.copy(cc); });
      const from = b.p.clone(); if (b.back) from.z += 0.9; else from.x += 0.9;
      seq.add(1, (e) => { open.position.lerpVectors(from, DESK, e); open.position.y += Math.sin(e * Math.PI) * 1.6; open.rotation.set(-e * Math.PI / 2, 0, 0); open.scale.set(1 + e * 0.9, 1 + e * 0.15, 1); });
      seq.do(done); walk(v(3, 0.14, 1.9), 0.9); seq.do(() => { who.rotation.y = -Math.PI / 3; });
    },
    tick(dt: number, _t: number, _on: boolean) { seq.tick(dt); },
  };
}

/* ---------- The 32-storey tower: activation steering ---------- */
export type Mode = "off" | "all" | "gated";
export function tower() {
  const k = new Kit().plinth(C.stone, C.teal);
  const FH = 0.27, Y0 = 0.9;
  k.box(4.6, 0.35, 4.6, C.white, -0.4, 0, -0.4).box(3.9, 0.55, 3.9, C.ink, -0.4, 0.35, -0.4);
  const top = Y0 + 32 * FH;
  k.box(3.1, 0.25, 3.1, C.white, -0.4, top, -0.4).box(1.8, 0.6, 1.8, C.coral, -0.4, top + 0.25, -0.4).cyl(0.06, 1.5, C.ink, -0.4, top + 0.85, -0.4);
  // neighbours, to give it scale
  k.box(1.8, 1.7, 1.5, C.mango, 3.3, 0, 2.9).box(2, 0.14, 1.7, C.white, 3.3, 1.7, 2.9).windows(3, 2, 0.5, 0.65, 0.28, 0.36, 3.3, 0.55, 3.66).windows(2, 2, 0.55, 0.65, 0.28, 0.36, 4.21, 0.55, 2.9, Math.PI / 2);
  k.box(1.6, 2.5, 1.6, C.pink, -3.5, 0, 3.4).box(1.8, 0.14, 1.8, C.white, -3.5, 2.5, 3.4).windows(3, 3, 0.45, 0.72, 0.26, 0.4, -3.5, 0.6, 4.21).windows(3, 3, 0.45, 0.72, 0.26, 0.4, -2.69, 0.6, 3.4, Math.PI / 2);
  k.box(1.7, 1.3, 2, C.sky, 3.6, 0, -2.8).gable(1.9, 0.7, 2.2, C.blue, 3.6, 1.3, -2.8).windows(2, 1, 0.8, 1, 0.4, 0.5, 4.46, 0.7, -2.8, Math.PI / 2);
  k.tree(0.4, 3.9, 1.2).tree(-1.2, 4.2, 0.9, C.moss).tree(3.9, 0.3, 1.2).tree(-4.2, -0.6, 1.1, C.moss).tree(4.2, 1.2, 0.8);
  const group = k.build();

  const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(2.82, 0.05, 2.82), new THREE.MeshLambertMaterial({ color: C.white }), 32);
  const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(2.74, FH - 0.04, 2.74), new THREE.MeshBasicMaterial({ color: 0xffffff }), 32);
  slab.castShadow = glass.castShadow = true;
  const m = new THREE.Matrix4(), dim = new THREE.Color(0x3a3f78), lit = new THREE.Color(0xffd34d), hot = new THREE.Color(0xfff3b8), c = new THREE.Color();
  for (let i = 0; i < 32; i++) {
    glass.setMatrixAt(i, m.makeTranslation(-0.4, Y0 + (i + 0.5) * FH, -0.4)); slab.setMatrixAt(i, m.makeTranslation(-0.4, Y0 + (i + 1) * FH - 0.02, -0.4)); glass.setColorAt(i, dim);
  }
  group.add(glass, slab);
  // the sensor on the 6th floor
  const sensor = new THREE.Group(), arm = solid(new THREE.BoxGeometry(0.9, 0.09, 0.09), C.ink); arm.position.x = 0.4;
  const eye = solid(new THREE.SphereGeometry(0.26, 16, 12), C.white, true); eye.position.x = 0.95; sensor.add(arm, eye);
  sensor.position.set(0.95, Y0 + 5.5 * FH, 0.95); sensor.rotation.y = -Math.PI / 4; group.add(sensor);

  const level = new Float32Array(32); let mode: Mode = "gated", clock = 0;
  const GO = new THREE.Color(0x3ddc84), NO = new THREE.Color(C.white);
  return {
    group, setMode(n: Mode) { mode = n; clock = 0; },
    tick(dt: number, _t: number, _on: boolean) {
      clock += dt;
      // gated: the sensor wakes, then the floors around 16 answer; between requests that need it, everything rests
      const cyc = Seq.instant ? 2 : clock % 5.5, need = mode === "gated" && cyc > 0.5 && cyc < 4.2;
      (eye.material as THREE.MeshBasicMaterial).color.copy(need ? GO : NO);
      sensor.visible = mode === "gated";
      for (let i = 0; i < 32; i++) {
        const g = Math.exp(-(((i - 15) / 4) ** 2) / 2);
        const want = mode === "all" ? 0.7 : need && (Seq.instant || cyc > 0.7 + Math.abs(i - 15) * 0.035) ? g : 0;
        level[i] += (want - level[i]) * Math.min(1, dt * 7);
        c.copy(dim).lerp(lit, clamp01(level[i] * 1.25)); if (level[i] > 0.8) c.lerp(hot, (level[i] - 0.8) * 4);
        glass.setColorAt(i, c);
      }
      glass.instanceColor!.needsUpdate = true;
    },
  };
}

/* ---------- The warehouses: network file system ---------- */
export function warehouses() {
  const k = new Kit().plinth(0xb9b4d6, C.slate);
  const X = [-3.1, 0.1, 3.3], Z = -2.6;
  k.box(9.9, 0.04, 2.2, C.road, 0, 0, 0.9); for (let i = 0; i < 8; i++) k.box(0.6, 0.045, 0.1, C.lemon, -4.3 + i * 1.25, 0.01, 0.9);
  X.forEach((x, i) => {
    const col = [C.coral, C.teal, C.mango][i];
    k.box(2.8, 2.3, 3.4, col, x, 0, Z);
    k.add(new THREE.CylinderGeometry(1.45, 1.45, 3.5, 24, 1, false, -Math.PI / 2, Math.PI), C.white, x, 2.2, Z, 0, -Math.PI / 2, 0);
    k.box(1.9, 1.7, 0.1, C.ink, x, 0, Z + 1.7);
    k.windows(1, 1, 1, 1, 1.4, 0.34, x, 2.72, Z + 1.77);
  });
  // the naming server: the office that knows where everything is
  k.box(1.7, 1.9, 1.5, C.plaster, -3.7, 0, 3.9).box(2, 0.2, 1.8, C.blue, -3.7, 1.9, 3.9).windows(2, 2, 0.75, 0.8, 0.42, 0.45, -3.7, 0.65, 4.66).windows(2, 2, 0.7, 0.8, 0.42, 0.45, -2.84, 0.65, 3.9, Math.PI / 2);
  k.cyl(0.05, 1, C.ink, -3.7, 2.1, 3.9).tree(4.2, 3.9, 1.1, C.moss).tree(2.9, 4.2, 0.8);
  k.box(1.5, 0.9, 1, C.pink, 1, 0, 3.5).box(1.7, 0.1, 1.2, C.white, 1, 0.9, 3.5);
  const group = k.build();

  const doors = X.map((x) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.6), new THREE.MeshBasicMaterial({ color: 0xffdf8a })); g.position.set(x, 0.82, Z + 1.78); group.add(g); return g; });
  const shut = X.map((x) => { const g = new THREE.Group(); for (const s of [-1, 1]) { const b = solid(new THREE.BoxGeometry(2.3, 0.24, 0.1), C.brick); b.rotation.z = s * 0.65; b.position.set(0, 0.95, s * 0.02); g.add(b); } g.position.set(x, 0, Z + 1.9); g.visible = false; group.add(g); return g; });
  // the same file in each warehouse
  const file = (c: number) => { const g = new THREE.Group(); g.add(solid(new THREE.BoxGeometry(0.62, 0.8, 0.16), C.white, true)); for (let i = 0; i < 3; i++) { const l = solid(new THREE.BoxGeometry(0.4, 0.06, 0.18), c, true); l.position.y = 0.2 - i * 0.18; g.add(l); } return g; };
  X.forEach((x) => { const f = file(C.blue); f.position.set(x, 0.75, Z + 1.95); f.scale.setScalar(0.8); group.add(f); });

  const van = new THREE.Group();
  const bx = solid(new THREE.BoxGeometry(1.1, 0.75, 0.75), C.white); bx.position.set(-0.2, 0.72, 0);
  const cab = solid(new THREE.BoxGeometry(0.5, 0.52, 0.72), C.coral); cab.position.set(0.6, 0.6, 0); van.add(bx, cab);
  for (const x of [-0.45, 0.5]) for (const z of [-0.36, 0.36]) { const w = solid(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), C.ink); w.rotation.x = Math.PI / 2; w.position.set(x, 0.2, z); van.add(w); }
  const cargo = file(C.blue); cargo.position.set(-0.2, 1.5, 0); cargo.rotation.y = Math.PI / 4; cargo.visible = false; van.add(cargo); group.add(van);

  const up = [true, true, true], seq = new Seq(), pos = v(0, 0, 0), nxt = v(0, 0, 0);
  const api = { onServe: (_: number) => {} };
  const drive = (p: Path, back: boolean, d: number) => seq.add(d, (e) => {
    const q = back ? 1 - e : e; p.at(q, pos); p.at(back ? q - 0.02 : q + 0.02, nxt); van.position.copy(pos);
    if (nxt.distanceTo(pos) > 0.01) van.rotation.y = -Math.atan2(nxt.z - pos.z, nxt.x - pos.x);
  });
  const roads = X.map((x) => curve([[-1.2, 0, 3.3], [-1, 0, 2.2], [x * 0.4 - 0.5, 0, 1], [x, 0, 0.6], [x, 0, 0.1]], 36));
  van.position.set(-1.2, 0, 3.3);
  const serving = () => up.indexOf(true);
  const trip = () => {
    const s = serving(); api.onServe(s);
    if (s < 0) { seq.wait(0.5); return; }
    drive(roads[s], false, 1.3);
    seq.do(() => { cargo.visible = up[s]; }).wait(0.35); drive(roads[s], true, 1.3); seq.do(() => { cargo.visible = false; }).wait(0.7);
  };
  return Object.assign(api, {
    group,
    toggle(i: number) { up[i] = !up[i]; doors[i].visible = up[i]; shut[i].visible = !up[i]; api.onServe(serving()); return up[i]; },
    tick(dt: number, _t: number, on: boolean) { if (!on) return; if (seq.idle) trip(); seq.tick(dt); },
  });
}

/* ---------- Scenery: the park with its kites, and the sea ---------- */
export function park() {
  const k = new Kit().plinth(C.grass, C.leaf);
  k.cyl(2.1, 0.05, C.water, -1.2, 0, -1, 2.1, 40).cyl(2.3, 0.03, C.stone, -1.2, 0, -1, 2.3, 40);
  const r = rng(8); for (let i = 0; i < 17; i++) { const a = r() * 6.28, d = 3.3 + r() * 1.3; k.tree(-0.3 + Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 0.8, i % 2 ? C.leaf : C.moss); }
  const people: [number, number, number][] = [[2.4, 1.6, C.coral], [0.8, 2.8, C.blue], [3, -0.9, C.mango]];
  people.forEach(([x, z, c]) => { k.add(new THREE.CapsuleGeometry(0.16, 0.36, 4, 10), c, x, 0.4, z).add(new THREE.SphereGeometry(0.16, 12, 8), 0xc98a5e, x, 0.86, z); });
  const group = k.build();
  const kites = people.map(([x, z, c], i) => {
    const g = new THREE.Group(), sh = new THREE.Shape([new THREE.Vector2(0, 0.75), new THREE.Vector2(0.62, 0), new THREE.Vector2(0, -0.75), new THREE.Vector2(-0.62, 0)]);
    const face = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshLambertMaterial({ color: [C.pink, C.lemon, C.coral][i], side: THREE.DoubleSide, emissive: [C.pink, C.lemon, C.coral][i], emissiveIntensity: 0.35 }));
    const tail = solid(new THREE.BoxGeometry(0.34, 0.3, 0.03), c); tail.position.y = -0.92; g.add(face, tail); group.add(g);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([v(0, 0, 0), v(0, 1, 0)]), new THREE.LineBasicMaterial({ color: C.white })); group.add(line);
    return { g, line, x, z, i };
  });
  return {
    group,
    tick(_dt: number, t: number, _on: boolean) {
      if (Seq.instant) t = 1.4;
      for (const { g, line, x, z, i } of kites) {
        g.position.set(x - 0.8 + Math.sin(t * 0.6 + i * 2) * 1.1, 5.4 + i * 1.3 + Math.sin(t * 0.9 + i) * 0.5, z - 1.5 + Math.cos(t * 0.5 + i) * 0.7);
        g.rotation.set(0, Math.PI / 4, Math.sin(t * 1.3 + i) * 0.35);
        const a = line.geometry.attributes.position as THREE.BufferAttribute; a.setXYZ(0, x, 0.8, z); a.setXYZ(1, g.position.x, g.position.y, g.position.z); a.needsUpdate = true;
      }
    },
  };
}

export function sea() {
  const k = new Kit(); k.box(10, 1.1, 10, C.blue, 0, -1.36, 0).box(10, 0.2, 10, C.water, 0, -0.26, 0);
  k.cyl(1.5, 0.5, C.stone, 2.2, -0.1, -2.2, 1.2).cyl(0.62, 3.4, C.white, 2.2, 0.4, -2.2, 0.44).cyl(0.565, 0.6, C.coral, 2.2, 1.4, -2.2, 0.53).cyl(0.5, 0.6, C.coral, 2.2, 2.7, -2.2, 0.48);
  k.cyl(0.62, 0.12, C.ink, 2.2, 3.8, -2.2).cyl(0.42, 0.24, C.ink, 2.2, 4.5, -2.2, 0.05);
  const group = k.build();
  const lamp = solid(new THREE.CylinderGeometry(0.32, 0.32, 0.6, 14), 0xffe79a, true); lamp.position.set(2.2, 4.2, -2.2); group.add(lamp);
  const boats = [C.coral, C.white, C.mango].map((c, i) => {
    const g = new THREE.Group(), hull = solid(new THREE.BoxGeometry(1.2, 0.32, 0.55), i === 1 ? C.teal : C.wood); hull.position.y = 0.1;
    const s = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.75, 0), new THREE.Vector2(0, 1.5)])), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
    s.position.set(-0.1, 0.35, 0); g.add(hull, s); group.add(g); return g;
  });
  return {
    group,
    tick(_dt: number, t: number, _on: boolean) {
      if (Seq.instant) t = 3;
      boats.forEach((b, i) => { const a = t * 0.09 + i * 2.1; b.position.set(-0.8 + Math.cos(a) * 3, 0 + Math.sin(t * 1.6 + i) * 0.05, 1 + Math.sin(a) * 2.7); b.rotation.y = -a - Math.PI / 2; });
    },
  };
}
