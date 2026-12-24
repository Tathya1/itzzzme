// The building kit: everything in the city is made here from boxes, cylinders and prisms.
// Static parts of a building are merged into one mesh with vertex colours, so a building is one draw call.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const C = {
  plaster: 0xfff4e2, white: 0xffffff, stone: 0xe9d9c0, sand: 0xf3cf93,
  coral: 0xf2614b, brick: 0xc9432f, pink: 0xf79aa5, mango: 0xffb42e, lemon: 0xffd95a,
  teal: 0x128c84, mint: 0x74d3ae, leaf: 0x3f9d5b, grass: 0x8ccf6b, moss: 0x5fae58,
  sky: 0x57b8e8, water: 0x2f9fd0, blue: 0x2c5fc4, ink: 0x242449, slate: 0x565a86, steel: 0xa9b4cf,
  wood: 0xb9713f, road: 0x4a4b78,
} as const;

export const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });

/** Shared by every building: the sun going down turns these on. */
export const windowsLit = new THREE.MeshBasicMaterial({ color: 0x3c4a7a });
export const windowsDark = new THREE.MeshBasicMaterial({ color: 0x3c4a7a });

const tmp = new THREE.Object3D();
const col = new THREE.Color();

export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  private wins: THREE.Matrix4[] = [];
  private corners: THREE.Vector3[] = [];

  add(g: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    let q = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k);
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    q.applyMatrix4(tmp.matrix); q.computeBoundingBox();
    const { min, max } = q.boundingBox!;
    for (const cx of [min.x, max.x]) for (const cy of [min.y, max.y]) for (const cz of [min.z, max.z]) this.corners.push(new THREE.Vector3(cx, cy, cz));
    col.set(color);
    const n = q.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    q.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.parts.push(q);
    return this;
  }
  /** A box standing on y. */
  box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, ry = 0) {
    const m = Math.min(w, h, d);
    const g = m > 0.25 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(0.07, m * 0.2)) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, color, x, y + h / 2, z, ry);
  }
  cyl(r: number, h: number, color: number, x = 0, y = 0, z = 0, r2 = r, seg = 20) {
    return this.add(new THREE.CylinderGeometry(r2, r, h, seg), color, x, y + h / 2, z);
  }
  dome(r: number, color: number, x = 0, y = 0, z = 0) {
    return this.add(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), color, x, y, z);
  }
  /** A gabled roof: ridge along x. */
  gable(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, ry = 0) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    return this.add(g, color, x, y, z, ry);
  }
  tree(x: number, z: number, s = 1, color: number = C.leaf) {
    this.cyl(0.07 * s, 0.4 * s, C.wood, x, 0, z, 0.06 * s, 8);
    this.add(new THREE.IcosahedronGeometry(0.42 * s, 1), color, x, 0.72 * s, z);
    this.add(new THREE.IcosahedronGeometry(0.3 * s, 1), color, x + 0.12 * s, 1.05 * s, z - 0.06 * s);
    return this;
  }
  /** The slab every building stands on. */
  plinth(top: number, side: number, size = 10) {
    this.box(size, 1.1, size, side, 0, -1.36, 0);
    this.box(size, 0.26, size, top, 0, -0.26, 0);
    return this;
  }
  /** A grid of windows on a wall facing +z (ry = 0) or +x (ry = PI / 2). */
  windows(cols: number, rows: number, dx: number, dy: number, w: number, h: number, x: number, y: number, z: number, ry = 0) {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const o = (i - (cols - 1) / 2) * dx;
      tmp.position.set(x + Math.cos(ry) * o, y + j * dy, z - Math.sin(ry) * o);
      tmp.rotation.set(0, ry, 0); tmp.scale.set(w, h, 0.05); tmp.updateMatrix();
      this.wins.push(tmp.matrix.clone());
    }
    return this;
  }
  build(): THREE.Group {
    const g = new THREE.Group();
    const m = new THREE.Mesh(mergeGeometries(this.parts, false)!, lambert);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    const r = rng(this.wins.length + 3);
    const lit: THREE.Matrix4[] = [], dark: THREE.Matrix4[] = [];
    for (const w of this.wins) (r() < 0.68 ? lit : dark).push(w);
    for (const [list, mat] of [[lit, windowsLit], [dark, windowsDark]] as const) {
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(unit, mat, list.length);
      list.forEach((mm, i) => im.setMatrixAt(i, mm));
      g.add(im);
    }
    g.userData.corners = this.corners;
    this.parts = []; this.wins = []; this.corners = [];
    return g;
  }
}

export const unit = new THREE.BoxGeometry(1, 1, 1);

export function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A solid single-colour moving part. */
export function solid(g: THREE.BufferGeometry, color: number, glow = false) {
  const m = new THREE.Mesh(g, glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));
  m.castShadow = !glow;
  return m;
}

export const ease = (k: number) => k * k * (3 - 2 * k);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Steps that run one after another. */
export class Seq {
  static instant = false; // reduced motion: jump to the end of every step
  private q: { d: number; f?: (k: number) => void; end?: () => void }[] = [];
  private t = 0;
  get idle() { return this.q.length === 0; }
  clear() { this.q = []; this.t = 0; return this; }
  add(d: number, f?: (k: number) => void, end?: () => void) { this.q.push({ d: Seq.instant ? 0.001 : d, f, end }); return this; }
  wait(d: number) { return this.add(d); }
  do(end: () => void) { return this.add(0.001, undefined, end); }
  tick(dt: number) {
    let guard = 0;
    this.t += dt;
    while (this.q.length && guard++ < 60) {
      const s = this.q[0];
      if (this.t < s.d) { s.f?.(ease(this.t / s.d)); return; }
      this.t -= s.d; this.q.shift(); s.f?.(1); s.end?.();
    }
    if (!this.q.length) this.t = 0;
  }
}

/** Follows a polyline at constant speed; k runs 0 to 1. */
export class Path {
  private len: number[] = [0];
  constructor(public pts: THREE.Vector3[]) {
    for (let i = 1; i < pts.length; i++) this.len.push(this.len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  }
  get length() { return this.len[this.len.length - 1]; }
  at(k: number, out: THREE.Vector3) {
    const d = clamp01(k) * this.length;
    let i = 1;
    while (i < this.len.length - 1 && this.len[i] < d) i++;
    const seg = this.len[i] - this.len[i - 1] || 1;
    return out.lerpVectors(this.pts[i - 1], this.pts[i], (d - this.len[i - 1]) / seg);
  }
}
export const curve = (pts: [number, number, number][], n = 40) =>
  new Path(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal").getSpacedPoints(n));
