import "./styles.css";
import { calibration, questions, steering, stops } from "./content";
import type { Stage, View } from "./city/stage";

const $ = <T extends HTMLElement>(q: string, r: ParentNode = document) => r.querySelector<T>(q)!;
const ids = ["top", ...stops.map((s) => s.id), "night"];
const secs = ids.map((id) => document.getElementById(id)!);

/* ---- the sky: one colour per section, and how late it is ---- */
const SKY: Record<string, [string, number]> = {
  top: ["#ffbfae", 0], sprinklr: ["#ffcb57", 0], prefixgate: ["#9bdcf7", 0], vecdex: ["#c9b8f5", 0], orderflow: ["#86e0cc", 0.05],
  nyaya: ["#f9a94b", 0.3], steering: ["#f0806c", 0.55], works: ["#3c4a9c", 0.8], night: ["#1c1d4d", 1],
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// Same query as the stacked layout in styles.css: small screens, but not a phone held sideways.
const stackQ = matchMedia("(max-width: 639px), (max-width: 899px) and (min-height: 481px)");
const wide = () => !stackQ.matches;
const right = (q: string) => $(q).getBoundingClientRect().right;
const view: View = {
  weights: {}, dusk: 0,
  room(id, w, h) {
    if (!wide()) return { x0: w * 0.025, x1: w * 0.975, y0: h * 0.04, y1: h * 0.97 };
    const y0 = h * 0.015, y1 = h * 0.965;
    if (id === "night") return { x0: w * 0.03, x1: w * 0.97, y0: h * 0.12, y1 };
    const x0 = id === "top" ? Math.max(right("h1 span"), right(".hero .lead")) : right(`#${id} .panel`);
    return { x0: x0 + w * 0.028, x1: w * 0.97, y0, y1 };
  },
};
const links = [...document.querySelectorAll<HTMLAnchorElement>(".bar nav a")];
let current = "", tinted = "";
const calm = matchMedia("(prefers-reduced-motion: reduce)");

function flow() {
  const vh = innerHeight, ref = wide() ? vh * 0.5 : vh * 0.68, band = wide() ? vh * 0.24 : vh * 0.14;
  let p = 0;
  for (let i = 1; i < secs.length; i++) {
    const x = Math.min(1, Math.max(0, (ref - secs[i].getBoundingClientRect().top + band) / (2 * band)));
    p += x * x * (3 - 2 * x);
  }
  const c = [0, 0, 0]; let dusk = 0;
  ids.forEach((id, i) => {
    const w = Math.max(0, 1 - Math.abs(p - i)); view.weights[id] = w;
    // the sky changes in the middle of the move, so text never sits long on a half-way colour
    const q = Math.min(1, Math.max(0, (w - 0.3) / 0.4));
    const [h, d] = SKY[id]; rgb(h).forEach((v, k) => { c[k] += v * q; }); dusk += d * w;
  });
  view.dusk = dusk;
  const root = document.documentElement;
  const sky = `rgb(${c.map(Math.round).join(", ")})`; root.style.setProperty("--sky", sky);
  const paper = $("#paper").getBoundingClientRect().top < (wide() ? 60 : ref), now = paper ? "paper" : ids[Math.round(p)];
  if (now !== current) {
    current = now; root.dataset.at = now;
    for (const a of links) {
      const on = a.hash === "#" + now; if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      if (on) a.parentElement!.scrollTo({ left: a.offsetLeft - 60, behavior: calm.matches ? "instant" : "smooth" });
    }
  }
  const tint = now === "paper" ? "#ffffff" : sky; if (tint !== tinted) { tinted = tint; $<HTMLMetaElement & HTMLElement>('meta[name="theme-color"]').setAttribute("content", tint); }
}
let queued = false;
const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; flow(); }); } };
addEventListener("scroll", later, { passive: true }); addEventListener("resize", later); flow();

// jump rather than scroll through everything in between: the city flies there by itself
function go(id: string, push = true) {
  const el = document.getElementById(id); if (!el) return;
  const panel = el.querySelector<HTMLElement>(".panel") ?? el;
  const r = panel.getBoundingClientRect(), stage = wide() ? Math.max(84, (innerHeight - r.height) / 2) : $("#stage").offsetHeight + 24;
  scrollTo({ top: id === "top" ? 0 : id === "paper" ? el.getBoundingClientRect().top + scrollY : r.top + scrollY - stage, behavior: "instant" });
  el.focus({ preventScroll: true }); // so Tab carries on from here
  if (push) try { history.replaceState(null, "", "#" + id); } catch { /* sandboxed preview */ }
}
document.addEventListener("click", (e) => {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab, new window: leave it alone
  const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[href^="#"]'); if (!a) return;
  e.preventDefault(); go(a.hash.slice(1));
});
const reload = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
if (location.hash && !reload) addEventListener("load", () => document.fonts.ready.then(() => go(location.hash.slice(1), false)));
addEventListener("hashchange", () => go(location.hash.slice(1) || "top", false));

/* ---- controls ---- */
function controls(st: Stage) {
  const box = (id: string) => {
    const el = $(`[data-play="${id}"]`), say = $(".out", el);
    // read results aloud only once someone is using the controls; the junction and terraces count too fast for it
    if (id !== "prefixgate" && id !== "vecdex") el.addEventListener("click", () => say.setAttribute("aria-live", "polite"), { once: true, capture: true });
    return { el, out: $(".out", el), btn: [...el.querySelectorAll<HTMLButtonElement>("button")] };
  };
  const press = (bs: HTMLButtonElement[], b: HTMLButtonElement) => bs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  const { sprinklr, prefixgate, vecdex, orderflow, nyaya, steering: tower, works } = st.pieces;

  { // the call
    const { out, btn, el } = box("sprinklr");
    const again = document.createElement("button"); again.textContent = "Call again"; again.hidden = true; btn[0].parentElement!.append(again);
    const say = {
      dialling: "Placing the call…", ringing: "It’s ringing. The timer over the house is running.",
      confirmed: "Confirmed. The timer is cancelled and the bank knows.", disputed: "Disputed. The timer is cancelled and the bank is warned.",
      missed: "No answer. The timer ran out, so the bank is told and a text is on its way.",
    };
    sprinklr.onState = (s) => {
      out.textContent = say[s]; const over = s !== "dialling" && s !== "ringing", had = el.contains(document.activeElement);
      btn.forEach((b) => { b.hidden = over; b.disabled = s !== "ringing"; }); again.hidden = !over; if (over && had) again.focus();
    };
    btn.forEach((b) => b.addEventListener("click", () => { const n = Number(b.dataset.act); if (n) sprinklr.answer(n as 1 | 2); else sprinklr.miss(); }));
    btn.forEach((b) => { b.disabled = true; });
    again.addEventListener("click", () => sprinklr.call());
  }
  { // the junction
    const { out, btn } = box("prefixgate");
    prefixgate.onCount = (h, n) => { out.textContent = n ? `${h} of ${n} trains found their cargo waiting.` : "Counting again from zero…"; };
    btn.forEach((b) => b.addEventListener("click", () => { press(btn, b); prefixgate.setRule(b.dataset.act as "cache" | "turns"); }));
  }
  { // the terraces
    const { out, btn } = box("vecdex");
    vecdex.onSearch = (n, of, done) => { out.textContent = done ? `Found it. Checked ${n} of ${of} posts.` : `Checked ${n} of ${of} posts…`; };
    btn[0].addEventListener("click", () => vecdex.drop());
  }
  { // the harbour
    const { out, btn } = box("orderflow"); let n = 0, ok = 0;
    const lock = (v: boolean) => btn.forEach((b) => { b.disabled = v; });
    orderflow.onRound = (r) => {
      n++; if (r.right) ok++;
      const net = (2 * ok - n) * calibration.tick, won = `${net < 0 ? "lost" : "made"} ₹${Math.abs(net).toFixed(2)}`;
      out.innerHTML = `${r.right ? "Right" : "Wrong"}: it went ${r.up ? "up" : "down"}. Your side had ${Math.round(r.odds * 100)}% odds.<br>${ok} of ${n} right. Trading ₹1,00,000 a time, you’d have ${won} on the moves and paid ₹${(n * calibration.fees).toLocaleString("en-IN")} in fees.`;
    };
    orderflow.onDeal = () => lock(false);
    btn.forEach((b) => b.addEventListener("click", () => { lock(true); orderflow.guess(b.dataset.act === "up"); }));
  }
  { // the library
    const { out, btn } = box("nyaya"), shelf: Record<string, number> = { "21": 66, "22": 71 };
    btn.forEach((b, i) => b.addEventListener("click", () => {
      press(btn, b); out.textContent = "Looking…"; const q = questions[i];
      nyaya.fetch(q.articles.length ? shelf[q.articles[0]] : null, () => {
        out.textContent = q.articles.length ? `Article ${q.articles[0]}: “${q.quote}”.` : "The Constitution doesn’t say, so there’s no answer to give.";
      });
    }));
  }
  { // the tower
    const { out, btn } = box("steering");
    const set = (b: HTMLButtonElement) => { const m = b.dataset.act as keyof typeof steering, s = steering[m]; press(btn, b); tower.setMode(m); out.innerHTML = `General ability (MMLU) ${s.mmlu.toFixed(3)}<br>${s.say}`; };
    btn.forEach((b) => b.addEventListener("click", () => set(b))); set(btn[2]);
  }
  { // the warehouses
    const { out, btn } = box("works");
    works.onServe = (s) => {
      const off = btn.flatMap((b, i) => (b.getAttribute("aria-pressed") === "false" ? [i + 1] : []));
      const t = s < 0 ? "All three are down, so there’s nothing left to read from." : !off.length ? "Reading from server 1. Press a server to take it down." : `${off.length > 1 ? `Servers ${off.join(" and ")} are` : `Server ${off[0]} is`} down. Same file, read from server ${s + 1}.`;
      if (out.textContent !== t) out.textContent = t;
    };
    works.onServe(0);
    btn.forEach((b, i) => b.addEventListener("click", () => { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") === "false")); works.toggle(i); }));
  }
}

/* ---- the city itself comes after the text ---- */
const begin = () => import("./city/stage").then(({ createStage }) => {
  const st = createStage($("#stage"), () => view, go); controls(st); document.documentElement.classList.add("ready");
  (window as unknown as { city: Stage }).city = st; // for stepping frames by hand in tests
}).catch((e) => { console.warn("3D view unavailable:", e); document.documentElement.classList.add("flat"); });
if (document.readyState === "complete") begin(); else addEventListener("load", begin);
