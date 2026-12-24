// Exchange, junction, terraces: the first three stops.
import * as THREE from "three";
import { C, Kit, Path, Seq, clamp01, curve, ease, rng, solid } from "./kit";

export type Piece = { group: THREE.Group; tick(dt: number, t: number, on: boolean): void; enter?(): void };
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ---------- The telephone exchange: Sprinklr ---------- */
export type CallState = "dialling" | "ringing" | "confirmed" | "disputed" | "missed";

export function exchange() {
  const k = new Kit().plinth(C.stone, C.coral);
  // the exchange
  k.box(5.4, 0.3, 4.2, C.white, -1.7, 0, -2);
  k.box(5, 3.4, 3.8, C.coral, -1.7, 0.3, -2).box(5.3, 0.25, 4.1, C.white, -1.7, 3.7, -2);
  k.box(5.1, 0.14, 3.9, C.white, -1.7, 1.95, -2);
  k.windows(5, 1, 0.9, 1, 0.5, 0.95, -1.7, 2.85, -0.08).windows(4, 1, 0.85, 1, 0.5, 0.95, 0.82, 2.85, -2, Math.PI / 2);
  k.windows(2, 1, 0.9, 1, 0.5, 0.8, -3.05, 1.2, -0.08).windows(2, 1, 0.9, 1, 0.5, 0.8, -0.35, 1.2, -0.08).windows(4, 1, 0.85, 1, 0.5, 0.8, 0.82, 1.2, -2, Math.PI / 2);
  k.box(0.8, 1.35, 0.12, C.ink, -1.7, 0.3, -0.08).box(1.5, 0.12, 0.7, C.mango, -1.7, 1.75, 0.2);
  // mast
  k.cyl(0.07, 2.6, C.ink, -3.7, 3.95, -3.4).box(1.1, 0.07, 0.07, C.ink, -3.7, 5.9, -3.4).box(0.7, 0.07, 0.07, C.ink, -3.7, 5.4, -3.4);
  // the bank
  k.box(3.6, 0.22, 2.7, C.white, -2.7, 0, 3.1).box(3.2, 0.2, 2.3, C.white, -2.7, 0.22, 3.1).box(2.5, 1.5, 1.6, C.blue, -2.7, 0.42, 2.95);
  for (let i = 0; i < 4; i++) k.cyl(0.13, 1.5, C.white, -3.9 + i * 0.8, 0.42, 4.05);
  k.box(3.1, 0.2, 2.2, C.white, -2.7, 1.92, 3.1).gable(3.1, 0.75, 2.2, C.blue, -2.7, 2.12, 3.1, 0);
  // the customer's house
  k.box(2.5, 1.7, 2.3, C.plaster, 3.1, 0, 0.6).gable(2.9, 1.2, 2.8, C.teal, 3.1, 1.7, 0.6, Math.PI / 2);
  k.box(0.6, 1.1, 0.1, C.brick, 3.1, 0, 1.76).windows(2, 1, 1.4, 1, 0.45, 0.5, 3.1, 1.05, 1.76).windows(2, 1, 1, 1, 0.5, 0.5, 4.36, 1, 0.6, Math.PI / 2);
  k.box(0.6, 0.06, 2.6, C.white, 3.1, 0, 3.2);
  k.tree(1.3, 3.2, 1.2).tree(4.3, 3.6, 0.9, C.moss).tree(4.2, -3.4, 1.5).tree(2.4, -3.9, 1.1, C.moss).tree(-4.4, 0.9, 0.9);
  const group = k.build();

  // the handset on the roof
  const phone = new THREE.Group();
  const bar = solid(new THREE.CapsuleGeometry(0.3, 2.3, 6, 14), C.mango); bar.rotation.z = Math.PI / 2; bar.position.y = 0.72;
  for (const s of [-1, 1]) {
    const cup = solid(new THREE.CylinderGeometry(0.62, 0.52, 0.5, 22), C.mango); cup.position.set(s * 1.2, 0.3, 0); phone.add(cup);
    const mic = solid(new THREE.CylinderGeometry(0.42, 0.42, 0.52, 22), C.ink); mic.position.set(s * 1.2, 0.27, 0); phone.add(mic);
  }
  phone.add(bar); phone.position.set(-1.7, 4, -1.8); phone.rotation.y = 0.35; group.add(phone);

  // wires
  const a = curve([[-2.7, 2.95, 3.1], [-2.9, 3.1, 1.2], [-3.2, 4, -0.5], [-3.7, 5.9, -3.4]]);
  const b = curve([[-3.7, 5.9, -3.4], [-0.6, 4.6, -2.6], [2.2, 3.35, -0.4], [3.1, 2.95, 0.6]]);
  for (const p of [a, b]) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.pts), 40, 0.035, 5);
    group.add(solid(g, C.ink));
  }
  const ball = solid(new THREE.SphereGeometry(0.24, 18, 12), C.white, true); ball.visible = false; group.add(ball);
  const sms = new THREE.Group();
  sms.add(solid(new THREE.BoxGeometry(0.8, 0.52, 0.08), C.white));
  for (const s of [-1, 1]) { const f = solid(new THREE.BoxGeometry(0.5, 0.05, 0.1), C.coral); f.position.set(s * 0.19, 0.06, 0.02); f.rotation.z = s * 0.62; sms.add(f); }
  sms.rotation.y = Math.PI / 4; sms.visible = false; group.add(sms);

  // the timer: a ring of dots over the house, going out one by one
  const N = 24, ring = new THREE.Group(), dots: THREE.Mesh[] = [];
  const onM = new THREE.MeshBasicMaterial({ color: C.coral }), offM = new THREE.MeshBasicMaterial({ color: C.white, transparent: true, opacity: 0.45 });
  const dg = new THREE.SphereGeometry(0.1, 10, 8);
  for (let i = 0; i < N; i++) {
    const d = new THREE.Mesh(dg, onM), an = Math.PI / 2 - (i / N) * Math.PI * 2;
    d.position.set(Math.cos(an) * 0.95, Math.sin(an) * 0.95, 0); ring.add(d); dots.push(d);
  }
  const handset = new THREE.Group();
  const hb = solid(new THREE.CapsuleGeometry(0.11, 0.62, 4, 10), C.ink); handset.add(hb);
  for (const s of [-1, 1]) { const c = solid(new THREE.BoxGeometry(0.34, 0.24, 0.26), C.ink); c.position.set(0.1, s * 0.36, 0); handset.add(c); }
  ring.add(handset); ring.position.set(3.1, 4.5, 0.6); ring.rotation.y = Math.PI / 4; ring.visible = false; group.add(ring);

  // the answer, as a flag on the bank
  const flag = new THREE.Group();
  const pole = solid(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 8), C.ink); pole.position.y = 0.85;
  const fm = new THREE.MeshLambertMaterial({ color: C.leaf, side: THREE.DoubleSide });
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 0.05), fm); cloth.position.set(0.52, 1.36, 0);
  flag.add(pole, cloth); flag.position.set(-2.7, 2.7, 3.1); flag.rotation.y = Math.PI / 4; flag.scale.setScalar(0.001); group.add(flag);

  const seq = new Seq(), RING = 9;
  let state: CallState = "missed", left = 0, started = false;
  const api = { onState: (_: CallState) => {} };
  const set = (s: CallState) => { state = s; api.onState(s); };
  const send = (p: Path, back: boolean, color: number, d = 0.8) =>
    seq.do(() => { ball.visible = true; (ball.material as THREE.MeshBasicMaterial).color.set(color); })
      .add(d, (q) => p.at(back ? 1 - q : q, ball.position)).do(() => { ball.visible = false; });
  const raise = (color: number) => seq.do(() => fm.color.set(color)).add(0.4, (q) => flag.scale.setScalar(Math.max(0.001, q)));

  function call() {
    seq.clear(); flag.scale.setScalar(0.001); sms.visible = false; ring.visible = false; set("dialling");
    send(a, false, C.white, 1); send(b, false, C.white, 1);
    seq.do(() => { left = RING; ring.visible = true; set("ringing"); });
  }
  function answer(n: 1 | 2) {
    if (state !== "ringing") return;
    ring.visible = false; const c = n === 1 ? C.leaf : C.brick; set(n === 1 ? "confirmed" : "disputed");
    seq.clear(); send(b, true, c, 0.8); send(a, true, c, 0.8); raise(c);
  }
  function miss() {
    if (state !== "ringing") return;
    ring.visible = false; set("missed"); seq.clear();
    send(a, true, C.mango, 0.9); raise(C.mango);
    seq.do(() => { sms.visible = true; }).add(1.3, (q) => { b.at(q, sms.position); sms.position.y += 0.5 + Math.sin(q * Math.PI) * 0.8; });
  }
  return Object.assign(api, {
    group, call, answer, miss,
    enter() { started = true; call(); },
    tick(dt: number, t: number, on: boolean) {
      if (on && !started) { started = true; call(); }
      if (!on) { if (started && state !== "ringing") started = false; }
      seq.tick(dt);
      if (state === "ringing" && on) {
        left -= dt;
        const lit = Math.ceil(clamp01(left / RING) * N);
        dots.forEach((d, i) => { d.material = i < lit ? onM : offM; });
        handset.rotation.z = 0.5 + (t % 1.2 < 0.6 && !Seq.instant ? Math.sin(t * 46) * 0.14 : 0);
        if (left <= 0) miss();
      }
      if (!Seq.instant) cloth.rotation.y = Math.sin(t * 3) * 0.16;
    },
  });
}

/* ---------- The railway junction: PrefixGate ---------- */
const CARGO = [C.coral, C.mango, C.teal, C.blue, C.pink, C.leaf, 0x8c5bd0, C.white];
export type Rule = "cache" | "turns";

export function junction() {
  const k = new Kit().plinth(C.grass, C.wood);
  const PZ = [-3.45, -1.15, 1.15, 3.45], PX = 2.1;
  const rail = (p: Path) => {
    for (let i = 0; i <= p.length / 0.42; i++) {
      const q = v(0, 0, 0), r = v(0, 0, 0); p.at((i * 0.42) / p.length, q); p.at((i * 0.42 + 0.05) / p.length, r);
      const an = -Math.atan2(r.z - q.z, r.x - q.x);
      k.box(0.13, 0.06, 0.95, C.wood, q.x, 0.02, q.z, an);
    }
    const pts = p.pts;
    for (let i = 1; i < pts.length; i++) {
      const m = pts[i].clone().add(pts[i - 1]).multiplyScalar(0.5), d = pts[i].clone().sub(pts[i - 1]), an = -Math.atan2(d.z, d.x);
      for (const s of [-0.28, 0.28]) k.box(d.length() + 0.03, 0.07, 0.07, C.steel, m.x + Math.sin(an) * s, 0.08, m.z + Math.cos(an) * s, an);
    }
  };
  const paths = PZ.map((z) => curve([[-4.9, 0, 0], [-3.4, 0, 0], [-1.9, 0, z * 0.42], [-0.7, 0, z * 0.95], [0.3, 0, z], [2.5, 0, z], [4.9, 0, z]], 46));
  k.box(9.98, 0.03, 9.98, C.grass, 0, 0, 0);
  paths.forEach(rail);
  // platforms: a slab beside each track with room for three crates, and a canopy
  PZ.forEach((z) => {
    k.box(4.3, 0.36, 0.85, C.stone, 2.4, 0, z - 0.98).box(4.3, 0.08, 0.14, C.lemon, 2.4, 0.36, z - 0.62);
  });
  // the signal box: the gateway
  k.box(1.5, 1.7, 1.5, C.brick, -3.1, 0, -2.3).box(1.9, 0.12, 1.9, C.white, -3.1, 1.7, -2.3).box(1.6, 1, 1.6, C.plaster, -3.1, 1.82, -2.3);
  k.windows(3, 1, 0.48, 1, 0.38, 0.6, -3.1, 2.35, -1.49).windows(3, 1, 0.48, 1, 0.38, 0.6, -2.29, 2.35, -2.3, Math.PI / 2).gable(2, 0.7, 2, C.teal, -3.1, 2.82, -2.3);
  k.tree(-4.3, 2.4, 1.2).tree(-3.4, 3.7, 1.5, C.moss).tree(-1.9, 4.2, 1).tree(-4.4, -4.2, 1.2, C.moss).tree(-1.6, -4.2, 1.1);
  k.cyl(0.05, 1.9, C.ink, -2.3, 0, 0.95);
  const group = k.build();
  const lamp = solid(new THREE.SphereGeometry(0.2, 14, 10), C.leaf, true); lamp.position.set(-2.3, 2, 0.95); group.add(lamp);

  const mats = CARGO.map((c) => new THREE.MeshLambertMaterial({ color: c }));
  const crateG = new THREE.BoxGeometry(0.62, 0.62, 0.62);
  type Crate = { color: number; mesh: THREE.Mesh; used: number; grow: number };
  const yards: Crate[][] = PZ.map(() => []);
  const slot = (p: number, i: number) => v(1.0 + i * 1.3, 0.68, PZ[p] - 0.98);

  // trains: an engine and one wagon that carries a flag of cargo colour
  type Train = { g: THREE.Group; load: THREE.Mesh; busy: boolean; p: number; d: number; color: number; dwell: number; hit: boolean; served: boolean };
  const trains: Train[] = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    const eng = solid(new THREE.BoxGeometry(0.95, 0.5, 0.6), C.ink); eng.position.set(0.55, 0.45, 0);
    const cab = solid(new THREE.BoxGeometry(0.42, 0.42, 0.6), C.coral); cab.position.set(0.3, 0.88, 0);
    const ch = solid(new THREE.CylinderGeometry(0.1, 0.08, 0.3, 10), C.ink); ch.position.set(0.85, 0.82, 0);
    const car = solid(new THREE.BoxGeometry(0.95, 0.24, 0.6), C.slate); car.position.set(-0.62, 0.32, 0);
    const load = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.46), mats[0]); load.position.set(-0.62, 0.66, 0); load.castShadow = true;
    g.add(eng, cab, ch, car, load); g.visible = false; group.add(g);
    trains.push({ g, load, busy: false, p: 0, d: 0, color: 0, dwell: 0, hit: false, served: false });
  }
  const r = rng(11), stop = PX / 1, tmp = v(0, 0, 0), tmp2 = v(0, 0, 0);
  const stopAt = paths.map((p) => { let best = 0; for (let i = 0; i <= 200; i++) { p.at(i / 200, tmp); if (tmp.x <= stop) best = i / 200; } return best * p.length; });
  let rule: Rule = "cache", clock = 0, next = 0, turn = 0, seen = 0, hits = 0;
  const api = { onCount: (_h: number, _n: number) => {} };
  const pick = () => { const x = r(); return Math.min(7, Math.floor(Math.pow(x, 1.35) * 8)); };
  const load = (p: number) => trains.filter((t) => t.busy && t.p === p && !t.served).length;
  const route = (c: number) => {
    if (rule === "turns") return turn++ % 4;
    const own = yards.findIndex((y) => y.some((q) => q.color === c));
    if (own >= 0) return own;
    let best = 0, bs = 1e9;
    yards.forEach((y, i) => { const s = y.length + load(i) * 2 + i * 0.01; if (s < bs) { bs = s; best = i; } });
    return best;
  };
  const reset = (n: Rule) => { rule = n; seen = hits = 0; api.onCount(0, 0); };
  return Object.assign(api, {
    group, setRule: reset,
    tick(dt: number, _t: number, on: boolean) {
      if (!on) return;
      clock += dt;
      if (clock >= next) {
        const t = trains.find((q) => !q.busy);
        if (t) {
          t.color = pick(); t.p = route(t.color); t.d = 0; t.busy = true; t.served = false; t.dwell = 0; t.g.visible = true; t.load.material = mats[t.color];
          next = clock + 1.45;
        }
      }
      for (const t of trains) {
        if (!t.busy) continue;
        const L = paths[t.p].length, s = stopAt[t.p];
        if (!t.served && t.d >= s) {
          const y = yards[t.p];
          if (t.dwell === 0) {
            const c = y.find((q) => q.color === t.color);
            t.hit = !!c; seen++; if (c) { hits++; c.used = clock; }
            else {
              if (y.length >= 3) { y.sort((m, n) => m.used - n.used); const old = y.shift()!; group.remove(old.mesh); }
              const mesh = new THREE.Mesh(crateG, mats[t.color]); mesh.castShadow = true; mesh.scale.setScalar(0.01); group.add(mesh);
              y.push({ color: t.color, mesh, used: clock, grow: 0 });
              y.forEach((q, i) => q.mesh.position.copy(slot(t.p, i)));
            }
            (lamp.material as THREE.MeshBasicMaterial).color.set(t.hit ? 0x3ddc84 : C.coral);
            api.onCount(hits, seen);
          }
          t.dwell += dt;
          const c = y.find((q) => q.color === t.color);
          if (c && t.hit) c.mesh.position.y = 0.68 + Math.sin(clamp01(t.dwell / 0.45) * Math.PI) * 0.7;
          else if (c) { c.grow = clamp01(t.dwell / 1.5); c.mesh.scale.setScalar(Math.max(0.01, ease(c.grow))); }
          if (t.dwell > (t.hit ? 0.45 : 1.6)) { t.served = true; if (c) { c.mesh.scale.setScalar(1); c.mesh.position.y = 0.68; } }
        } else {
          t.d += dt * 3.6;
          if (t.d >= L - 0.05) { t.busy = false; t.g.visible = false; continue; }
        }
        paths[t.p].at(t.d / L, tmp); paths[t.p].at((t.d + 0.3) / L, tmp2);
        t.g.position.copy(tmp);
        if (tmp2.distanceTo(tmp) > 0.05) t.g.rotation.y = -Math.atan2(tmp2.z - tmp.z, tmp2.x - tmp.x);
        const e = Math.min(1, t.d / 0.8, (L - t.d) / 0.8); t.g.scale.setScalar(Math.max(0.01, e));
      }
    },
  });
}

/* ---------- The three terraces: vecdex ---------- */
export function terraces() {
  const k = new Kit().plinth(C.leaf, 0x7a4fb5);
  const LV = [{ y: 4, z: -3.33, n: 5, top: 0xbfe89a }, { y: 2, z: 0, n: 17, top: 0x9bd98a }, { y: 0.05, z: 3.33, n: 70, top: 0x74c47c }];
  k.box(9.9, 3.9, 3.3, 0x9068cf, 0, 0, LV[0].z).box(9.9, 0.16, 3.3, LV[0].top, 0, 3.86, LV[0].z);
  k.box(9.9, 1.9, 3.3, 0x9068cf, 0, 0, LV[1].z).box(9.9, 0.16, 3.3, LV[1].top, 0, 1.86, LV[1].z);
  k.box(9.9, 0.1, 3.3, LV[2].top, 0, -0.04, LV[2].z);
  // steps down the sides
  for (let i = 0; i < 7; i++) {
    k.box(0.9, 2 - i * 0.28, 0.24, C.white, -4.35, 2, -1.55 + i * 0.24);
    k.box(0.9, 1.96 - i * 0.28, 0.24, C.white, -4.35, 0, 1.78 + i * 0.24);
  }
  // points: every level holds the ones above it
  const r = rng(29), W = 8.2, D = 2.5, pts: [number, number][] = [];
  while (pts.length < 70) {
    let best: [number, number] = [0, 0], bd = -1;
    for (let c = 0; c < 7; c++) {
      const q: [number, number] = [r(), r()];
      const d = Math.min(1e9, ...pts.map((p) => Math.hypot((p[0] - q[0]) * W, (p[1] - q[1]) * D)));
      if (d > bd) { bd = d; best = q; }
    }
    pts.push(best);
  }
  const pos = (l: number, u: number, w: number) => v((u - 0.5) * W + 0.55, LV[l].y, LV[l].z + (w - 0.5) * D);
  const dist = (p: [number, number], q: [number, number]) => Math.hypot((p[0] - q[0]) * W, (p[1] - q[1]) * D);
  // neighbours: Delaunay, so walking to the closest neighbour always ends at the true nearest post
  const graph = LV.map(({ n }) => {
    const P = pts.slice(0, n).map((p) => [p[0] * W, p[1] * D]), e = P.map(() => new Set<number>());
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
      const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(d) < 1e-9) continue;
      const A = ax * ax + ay * ay, B = bx * bx + by * by, Q = cx * cx + cy * cy;
      const ux = (A * (by - cy) + B * (cy - ay) + Q * (ay - by)) / d, uy = (A * (cx - bx) + B * (ax - cx) + Q * (bx - ax)) / d;
      const R = (ax - ux) ** 2 + (ay - uy) ** 2 - 1e-9;
      if (P.every(([x, y], i) => i === a || i === b || i === c || (x - ux) ** 2 + (y - uy) ** 2 > R)) {
        e[a].add(b).add(c); e[b].add(a).add(c); e[c].add(a).add(b);
      }
    }
    return e.map((s) => [...s]);
  });
  graph.forEach((g, l) => g.forEach((ns, i) => ns.forEach((j) => {
    if (j < i) return;
    const p = pos(l, ...pts[i]), q = pos(l, ...pts[j]), d = q.clone().sub(p);
    if (l === 2 && d.length() > 2.4) return;
    k.box(d.length(), 0.03, 0.045, C.white, (p.x + q.x) / 2, LV[l].y + 0.03, (p.z + q.z) / 2, -Math.atan2(d.z, d.x));
  })));
  const group = k.build();

  const count = LV.reduce((s, l) => s + l.n, 0);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.17, 0.42, 12), new THREE.MeshLambertMaterial({ color: 0xffffff }), count);
  posts.castShadow = true;
  const base = [0, LV[0].n, LV[0].n + LV[1].n], m = new THREE.Matrix4(), cc = new THREE.Color();
  LV.forEach((lv, l) => { for (let i = 0; i < lv.n; i++) { const p = pos(l, ...pts[i]); posts.setMatrixAt(base[l] + i, m.makeTranslation(p.x, p.y + 0.21, p.z)); } });
  const paint = (l: number, i: number, c: number) => { posts.setColorAt(base[l] + i, cc.set(c)); posts.instanceColor!.needsUpdate = true; };
  const wipe = () => { for (let i = 0; i < count; i++) posts.setColorAt(i, cc.set(C.ink)); posts.instanceColor!.needsUpdate = true; };
  wipe(); group.add(posts);

  const flags = LV.map((_, l) => {
    const g = new THREE.Group(), p = solid(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), C.ink); p.position.y = 0.85;
    const f = solid(new THREE.BoxGeometry(0.85, 0.52, 0.05), C.coral); f.position.set(0.44, 1.42, 0); g.add(p, f); g.rotation.y = Math.PI / 4;
    g.scale.setScalar(l === 2 ? 1 : 0.62); group.add(g); return g;
  });
  const walker = new THREE.Group();
  const body = solid(new THREE.CapsuleGeometry(0.22, 0.34, 4, 12), C.mango); body.position.y = 0.85;
  const head = solid(new THREE.SphereGeometry(0.2, 14, 10), C.plaster); head.position.y = 1.38; walker.add(body, head); group.add(walker);

  // clicking the lowest terrace drops the flag there
  const ground = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.1, 3.3), new THREE.MeshBasicMaterial({ visible: false })); ground.position.set(0, 0.05, LV[2].z); group.add(ground);

  const seq = new Seq(); let started = false;
  const api = { onSearch: (_looked: number, _of: number, _done: boolean) => {} };
  function drop(u = 0.06 + Math.random() * 0.88, w = 0.1 + Math.random() * 0.8) {
    const q: [number, number] = [u, w];
    seq.clear(); wipe();
    flags.forEach((f, l) => { f.position.copy(pos(l, u, w)); });
    seq.add(0.35, (e) => flags.forEach((f, l) => { f.position.y = LV[l].y + (1 - e) * 2.5; }));
    // start from the post farthest from the flag, so the walk is worth watching
    let at = 0; for (let i = 1; i < LV[0].n; i++) if (dist(pts[i], q) > dist(pts[at], q)) at = i;
    const looked = new Set<number>([at]); walker.position.copy(pos(0, ...pts[at]));
    api.onSearch(1, LV[2].n, false);
    const hop = (from: THREE.Vector3, to: THREE.Vector3, d: number, h: number) => seq.add(d, (e) => { walker.position.lerpVectors(from, to, e); walker.position.y += Math.sin(e * Math.PI) * h; });
    for (let l = 0; l < 3; l++) {
      const s = at; seq.do(() => paint(l, s, C.lemon));
      for (;;) {
        const here = at, near = graph[l][here]; near.forEach((n) => looked.add(n)); const c = looked.size;
        seq.do(() => { near.forEach((n) => paint(l, n, C.white)); paint(l, here, C.lemon); api.onSearch(c, LV[2].n, false); }).wait(0.28);
        let best = here; for (const n of near) if (dist(pts[n], q) < dist(pts[best], q)) best = n;
        if (best === here) break;
        hop(pos(l, ...pts[here]), pos(l, ...pts[best]), 0.42, 0.55);
        seq.do(() => paint(l, best, C.lemon)); at = best;
      }
      if (l < 2) hop(pos(l, ...pts[at]), pos(l + 1, ...pts[at]), 0.6, 1);
    }
    const end = at, total = looked.size;
    seq.do(() => { paint(2, end, C.coral); api.onSearch(total, LV[2].n, true); });
  }
  drop(0.9, 0.55); seq.clear();
  return Object.assign(api, {
    group, drop, ground,
    enter() { started = true; drop(0.88, 0.6); },
    dropAt(p: THREE.Vector3) { drop(clamp01((p.x - 0.55) / W + 0.5), clamp01((p.z - LV[2].z) / D + 0.5)); },
    tick(dt: number, _t: number, on: boolean) {
      if (on && !started) { started = true; drop(0.88, 0.6); }
      if (!on) started = false; else seq.tick(dt);
    },
  });
}
