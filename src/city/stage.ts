// The stage: one canvas, one camera, nine tiles. Scroll position arrives as a weight per section;
// the city assembles, comes apart and changes time of day from those weights alone.
import * as THREE from "three";
import { clamp01, ease, lerp, Seq, windowsLit } from "./kit";
import { exchange, junction, terraces, type Piece } from "./west";
import { harbour, library, park, sea, tower, warehouses } from "./east";

const PITCH = 10.5, TILT = 0.56; // distance between tiles; camera angle above the horizon, in radians
// name, column, row, turn in degrees when it is the subject (null: scenery only)
const SPOTS = [
  ["sprinklr", 0, 1, 0], ["prefixgate", 1, 2, -6], ["vecdex", 1, 0, -14], ["orderflow", 2, 1, -8], ["nyaya", 0, 0, 0],
  ["steering", 1, 1, 0], ["works", 0, 2, -12], ["park", 2, 0, null], ["sea", 2, 2, null],
] as const;

/** Free space on the screen for a section's picture, in pixels of the stage. */
export type Room = { x0: number; x1: number; y0: number; y1: number };
export type View = { weights: Record<string, number>; dusk: number; room(id: string, w: number, h: number): Room };

export function createStage(host: HTMLElement, view: () => View, go: (id: string) => void) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  Seq.instant = still.matches; still.addEventListener("change", () => { Seq.instant = still.matches; });

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 1, 400);

  const pieces = { sprinklr: exchange(), prefixgate: junction(), vecdex: terraces(), orderflow: harbour(), nyaya: library(), steering: tower(), works: warehouses(), park: park(), sea: sea() };
  const tiles = SPOTS.map(([id, c, r, turn]) => {
    const piece = pieces[id] as Piece, home = new THREE.Vector3((c - 1) * PITCH, 0, (r - 1) * PITCH);
    piece.group.position.copy(home); scene.add(piece.group);
    piece.group.traverse((o) => { o.userData.id = id; });
    return { id: id as string, piece, home, stop: turn !== null, turn: ((turn ?? 0) * Math.PI) / 180, lift: 0, shown: 0, in: 0 };
  });

  const hemi = new THREE.HemisphereLight(0xffffff, 0xc9b6d8, 2.1), sun = new THREE.DirectionalLight(0xfff2da, 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  scene.add(hemi, sun, sun.target);
  const DAY = { hs: new THREE.Color(0xffffff), hg: new THREE.Color(0xd9c3cf), s: new THREE.Color(0xfff0d6) };
  const DUSK = { hs: new THREE.Color(0x8f9bf0), hg: new THREE.Color(0x4a3f86), s: new THREE.Color(0xffb08a) };
  const W0 = new THREE.Color(0x44578f), W1 = new THREE.Color(0xffd877);

  // labels over the buildings when the whole city is in view
  const labels = [...host.querySelectorAll<HTMLAnchorElement>("[data-label]")].map((el) => ({ el, tile: tiles.find((t) => t.id === el.dataset.label)! }));

  let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 2);
  const size = () => {
    const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); cam.aspect = W / H; measure();
  };
  // Framing: how far back the camera stands so that every corner of the subject lands inside its room.
  type Shot = { at: THREE.Vector3; vh: number; sx: number; sy: number; az: number };
  const shots: Record<string, Shot> = {}, HALF = Math.tan((cam.fov * Math.PI) / 360);
  const whole = tiles.flatMap((t) => (t.piece.group.userData.corners as THREE.Vector3[]).map((c) => c.clone().add(t.home)));
  function fit(points: THREE.Vector3[], home: THREE.Vector3, az: number, room: Room): Shot {
    const rw = Math.max(40, room.x1 - room.x0) / H, rh = Math.max(40, room.y1 - room.y0) / H;
    const ca = Math.cos(az), sa = Math.sin(az), ct = Math.cos(TILT), st = Math.sin(TILT), at = home.clone(); let vh = 30;
    for (let n = 0; n < 14; n++) {
      const D = vh / 2 / HALF; let l = 1e9, r = -1e9, b = 1e9, t = -1e9;
      for (const p of points) {
        const x = p.x - at.x, y = p.y - at.y, z = p.z - at.z, f = sa * x + ca * z, k = D / (D - (f * ct + y * st));
        const u = (ca * x - sa * z) * k, v = (y * ct - f * st) * k;
        if (u < l) l = u; if (u > r) r = u; if (v < b) b = v; if (v > t) t = v;
      }
      at.y += ((t + b) / 2) / ct; at.x += ((l + r) / 2) * ca; at.z -= ((l + r) / 2) * sa;
      vh = Math.max((r - l) / rw, (t - b) / rh);
    }
    return { at, vh, az, sx: (room.x0 + room.x1) / 2 / W - 0.5, sy: (room.y0 + room.y1) / 2 / H - 0.5 };
  }
  function measure() {
    const v = view(), O = new THREE.Vector3();
    for (const id of ["top", "night"]) shots[id] = fit(whole, O, Math.PI / 4, v.room(id, W, H));
    for (const t of tiles) if (t.stop) shots[t.id] = fit((t.piece.group.userData.corners as THREE.Vector3[]).map((c) => c.clone().add(t.home)), t.home, Math.PI / 4 + t.turn, v.room(t.id, W, H));
  }
  new ResizeObserver(size).observe(host); size(); document.fonts?.ready.then(size);

  // drag to turn, click to visit
  let yaw = 0, wantYaw = 0, down: { x: number; y: number; yaw: number } | null = null, moved = false, hover = "", last = "";
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const aim = (e: PointerEvent) => { const r = host.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); };
  const tileAt = (e: PointerEvent) => { aim(e); return (ray.intersectObjects(tiles.filter((t) => t.stop && t.shown > 0.5).map((t) => t.piece.group), true)[0]?.object.userData.id as string) ?? ""; };
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (e) => { if (e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } down = { x: e.clientX, y: e.clientY, yaw: wantYaw }; moved = false; });
  addEventListener("pointermove", (e) => {
    if (down && e.pointerType === "mouse" && !e.buttons) down = null;
    if (down) {
      const dx = e.clientX - down.x; if (Math.hypot(dx, e.clientY - down.y) > 6) moved = true;
      if (moved) { wantYaw = Math.max(-1.1, Math.min(1.1, down.yaw - dx * 0.006)); canvas.style.cursor = "grabbing"; }
    } else if (e.target === canvas && e.pointerType === "mouse") {
      hover = city() > 0.8 ? tileAt(e) : ""; canvas.style.cursor = hover ? "pointer" : "grab";
    } else hover = "";
  });
  addEventListener("pointercancel", () => { down = null; });
  addEventListener("pointerup", (e) => {
    if (!down) return; const click = !moved; down = null; canvas.style.cursor = "grab";
    if (!click) return;
    if (city() > 0.8) { const id = tileAt(e); if (id) go(id); }
    else if (last === "vecdex") { aim(e); const hit = ray.intersectObject(pieces.vecdex.ground)[0]; if (hit) pieces.vecdex.dropAt(pieces.vecdex.group.worldToLocal(hit.point.clone())); }
  });

  const w: Record<string, number> = {}; let dusk = view().dusk, first = true, clock = 0;
  const city = () => (w.top ?? 0) + (w.night ?? 0);
  const look = new THREE.Vector3(), target = new THREE.Vector3(), push = new THREE.Vector3(), d = new THREE.Vector3();
  function frame(dt: number) {
    clock += dt;
    const now = view(), k = first || Seq.instant ? 1 : 1 - Math.exp(-dt * 5.2);
    let sum = 0;
    for (const id in now.weights) { w[id] = (w[id] ?? now.weights[id]) + (now.weights[id] - (w[id] ?? 0)) * k; sum += w[id]; }
    for (const id in w) w[id] /= sum;
    dusk += (now.dusk - dusk) * k; first = false;
    const all = clamp01(city()), top = Object.keys(w).reduce((a, b) => (w[a] > w[b] ? a : b));
    if (top !== last) { last = top; wantYaw = 0; tiles.find((t) => t.id === top)?.piece.enter?.(); }
    yaw += (wantYaw - yaw) * (1 - Math.exp(-dt * 9));

    // frame: a blend of the measured shots
    let vh = 0, sx = 0, sy = 0, az = 0; target.set(0, 0, 0);
    for (const id in w) {
      const q = w[id], s = shots[id]; if (!s || q < 1e-4) continue;
      vh += q * s.vh; sx += q * s.sx; sy += q * s.sy; az += q * s.az; target.addScaledVector(s.at, q);
    }
    const dist = vh / 2 / HALF; az += yaw;
    cam.position.set(target.x + Math.sin(az) * Math.cos(TILT) * dist, target.y + Math.sin(TILT) * dist, target.z + Math.cos(az) * Math.cos(TILT) * dist);
    cam.near = Math.max(1, dist - 70); cam.far = dist + 90;
    cam.setViewOffset(W, H, -sx * W, -sy * H, W, H); cam.lookAt(look.copy(target)); cam.updateMatrixWorld();

    // tiles: at home when the city is whole, gone when something else is the subject
    tiles.forEach((t, i) => {
      const vis = clamp01(all + (w[t.id] ?? 0)); t.shown = vis;
      t.in = Seq.instant ? 1 : Math.min(1, t.in + (clock > i * 0.09 ? dt / 0.9 : 0));
      push.set(0, 0, 0);
      for (const o of tiles) { const q = w[o.id] ?? 0; if (o === t || q < 1e-3) continue; d.subVectors(t.home, o.home).normalize(); push.addScaledVector(d, q * 11); }
      t.lift += ((hover === t.id && all > 0.8 ? 1.1 : 0) - t.lift) * (1 - Math.exp(-dt * 10));
      const b = t.in - 1, pop = 1 + 2.2 * b * b * b + 1.2 * b * b, s = ease(clamp01(vis * 1.15 - 0.12)) * Math.max(0, pop);
      const g = t.piece.group; g.visible = s > 0.02; if (!g.visible) return;
      g.scale.setScalar(s); g.position.copy(t.home).add(push); g.position.y += t.lift - (1 - vis) * 5;
      t.piece.tick(dt, clock, all > 0.5 || (w[t.id] ?? 0) > 0.55);
    });

    // time of day
    hemi.color.copy(DAY.hs).lerp(DUSK.hs, dusk); hemi.groundColor.copy(DAY.hg).lerp(DUSK.hg, dusk); hemi.intensity = lerp(2.0, 1.75, dusk);
    sun.color.copy(DAY.s).lerp(DUSK.s, dusk); sun.intensity = lerp(2.5, 0.75, dusk);
    windowsLit.color.copy(W0).lerp(W1, clamp01(dusk * 1.5));
    const R = lerp(10, 25, all); sun.position.set(target.x - 12, 34 - dusk * 9, target.z + 24); sun.target.position.set(target.x, 0, target.z);
    const sc = sun.shadow.camera; if (Math.abs(sc.right - R) > 0.05) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 5; sc.far = 90; sc.updateProjectionMatrix(); }

    renderer.render(scene, cam);
    for (const { el, tile } of labels) {
      const on = all > 0.93 && tile.in >= 1; el.classList.toggle("on", on); if (!on) continue;
      d.copy(tile.home); d.y = LABEL_Y[tile.id]; d.project(cam);
      el.style.transform = `translate(${((d.x + 1) / 2) * W}px, ${((1 - d.y) / 2) * H}px) translate(-50%, -100%)`;
    }
  }

  // A machine that can't keep up gets fewer pixels, not fewer frames. If fewer pixels don't help
  // (a phone in low-power mode is held at 30 frames a second), the sharp picture comes back.
  const FLOOR = Math.min(1, ratio) * 0.8; let sum = 0, n = 0, before = 0, sharp = ratio, settled = false;
  const pace = (ms: number) => {
    if (settled || ms > 250) return;
    sum += ms; if (++n < 50) return;
    const avg = sum / n; sum = n = 0;
    if (before && avg > before * 0.88) { ratio = sharp; settled = true; size(); return; }
    if (avg < 26) { before = 0; return; }
    if (ratio <= FLOOR) { settled = true; return; }
    before = avg; sharp = ratio; ratio = Math.max(FLOOR, ratio * 0.75); size();
  };

  let raf = 0, prev = 0, onScreen = true, manual = false;
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop);
    const ms = t - prev; prev = t; pace(ms);
    frame(Math.min(0.05, ms / 1000));
  };
  const run = () => { cancelAnimationFrame(raf); if (onScreen && !document.hidden && !manual) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); }).observe(host);
  document.addEventListener("visibilitychange", run); run();

  return { pieces, info: () => renderer.info.render, step(sec: number, n = 1) { manual = true; run(); for (let i = 0; i < n; i++) frame(sec / n); } };
}
const LABEL_Y: Record<string, number> = { sprinklr: 6.4, prefixgate: 4.2, vecdex: 6, orderflow: 7.6, nyaya: 7, steering: 12, works: 5 };
export type Stage = ReturnType<typeof createStage>;
