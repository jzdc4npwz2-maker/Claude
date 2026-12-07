// "Diário do Fim — Dia 1": 60 s vertical short, flat characters in a stormy apartment and a ruined VR city, narrated.
// Every time comes from the narration (words.json: one entry per spoken word, seconds). The 3D shots are posed per
// frame from here; the 2D layers (captions, HUD, the two science scenes, the end card) read the same tables.
import WORDS from "./words.json";
export const FPS = 30;
export const TOTAL = 60 * FPS;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const S = (s: number) => Math.round(s * FPS);

/** the apartment is at the origin (back wall z = 3, cameras look +z); the ruined city street sits at x + CX */
export const CX = 1000;

// key times (s), from the narration
export const T = {
  flash1: 4.75, flash2: 7.35, walkIn: 8.75, atTable: 10.1, headset: 18.55, bip: 19.3, white: 19.75,
  logo: 19.9, creator: 22.4, hair: 27.2, shirt: 27.9, hoodie: 28.55, name: 29.3, prize: 31.1, face: 35.9, confirm: 37.95,
  city: 38.8, land: 39.75, stand: 40.9, reveal: 42.0, ruinIn: 45.0, real: 48.4, flicker: 49.35, dark: 49.95, flash3: 51.9, endCard: 54.0,
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night" | "hall" | "ruin";
export type Env = "apt" | "city" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; env: Env };
const SH: [number, number, Light, Env][] = [
  [0, 4.1, "night", "apt"],         // 1 the game box
  [4.1, 8.75, "night", "apt"],      // 2 the VR chair in the dark corner, storm
  [8.75, 12.5, "night", "apt"],     // 3 the kitchen
  [12.5, 15.4, "night", "apt"],     // 4 the fridge door: rent + cut-off notice
  [15.4, 17.5, "night", "apt"],     // 5 "but it came with a game"
  [17.5, 19.9, "night", "apt"],     // 6 sits, headset on
  [19.9, 22.4, "night", "none"],    // 7 logo on white
  [22.4, 31.0, "night", "none"],    // 8 create your character
  [31.0, 35.9, "night", "none"],    // 9 the prize
  [35.9, 38.8, "night", "apt"],     // 10 his face, 50.000 in the visor
  [38.8, 42.0, "ruin", "city"],     // 11 drops into the ruined city
  [42.0, 45.0, "ruin", "city"],     // 12 his building
  [45.0, 48.4, "ruin", "apt"],      // 13 the ruined kitchen, same bills
  [48.4, 54.0, "night", "apt"],     // 14 real world: the power goes, the headset stays on
  [54.0, 60.0, "night", "none"],    // 15 end card
];
export const SHOTS: ShotDef[] = SH.map(([a, b, light, env], i) => ({ id: i + 1, a: S(a), b: S(b), light, env }));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const is3D = (id: number) => SHOTS[id - 1].env !== "none";
export const poseTime = (_id: number, t: number) => t;
/** the in-game copy of the apartment is the same set, ruined */
export const ruined = (id: number) => id === 13;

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
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** every hold creeps in: a slow zoom */
const dolly = (pos: V3, look: V3, f: number, f0: number, rate = 0.0025, rest: Partial<Cam> = {}): Shot => {
  const k = Math.exp(-rate * Math.max(0, f - f0)), fov = rest.fov ?? 40;
  return { pos, look, ...rest, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k) };
};
const C = (x: number, y: number, z: number): V3 => [CX + x, y, z];
const st = (s: number) => S(s);

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => dolly([-0.3, 1.3, -1.75], [-0.3, 1.2, 0.4], f, 0, 0.004, { fov: 40, roll: 0.02 }) }],
  2: [
    { f: st(4.1), s: (f) => dolly([0.6, 1.55, -2.5], [-1.9, 1.05, 2.4], f, st(4.1), 0.0025, { fov: 50, roll: -0.01 }) },
  ],
  3: [{ f: st(8.75), s: (f) => dolly([0.1, 1.5, -2.0], [2.0, 1.15, 2.4], f, st(8.75), 0.002, { fov: 48 }) }],
  4: [{ f: st(12.5), s: (f) => dolly([2.95, 1.3, 0.75], [3.02, 1.28, 2.3], f, st(12.5), 0.004, { fov: 40 }) }],
  5: [{ f: st(15.4), s: (f) => dolly([1.6, 1.42, -0.55], [1.7, 1.25, 1.4], f, st(15.4), 0.004, { fov: 40, roll: 0.02 }) }],
  6: [{ f: st(17.5), s: (f) => dolly([-2.0, 1.3, -0.9], [-2.75, 1.0, 2.0], f, st(17.5), 0.004, { fov: 44 }) }],
  10: [{ f: st(35.9), s: (f) => dolly([-2.61, 1.02, -0.35], [-2.63, 0.98, 2.0], f, st(35.9), 0.005, { fov: 32 }) }],
  11: [
    { f: st(38.8), s: () => ({ pos: C(0.5, 26, -4), look: C(0, 0, 5), fov: 52 }) },
    { f: st(38.85), dur: 30, s: () => ({ pos: C(1.6, 1.5, -2.6), look: C(0, 1.1, 5), fov: 50 }) },
  ],
  12: [{ f: st(42.0), s: (f) => dolly(C(3.2, 1.1, 0.2), C(-0.4, 4.2, 20), f, st(42.0), 0.0025, { fov: 54, roll: -0.02 }) }],
  13: [{ f: st(45.0), s: (f) => dolly([0.7, 1.5, -1.7], [2.5, 1.15, 2.4], f, st(45.0), 0.003, { fov: 48, roll: 0.02 }) }],
  14: [
    { f: st(48.4), s: (f) => dolly([-1.5, 1.45, -1.4], [-2.75, 1.05, 2.0], f, st(48.4), 0.002, { fov: 46 }) },
    { f: st(51.5), dur: 70, s: (f) => dolly([-2.55, 1.3, -0.3], [-2.72, 1.12, 2.0], f, st(51.5), 0.002, { fov: 38 }) },
  ],
};
/** impact kicks: flip sign every frame, decay over 7 frames */
const KICKS = [T.land];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const n = Math.round((t - k) * FPS); if (n >= 0 && n < 7) return (n % 2 ? -1 : 1) * (1 - n / 7) ; }
  return 0;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id] ?? CAMS[1], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a * 2.5;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.006 };
};

// ---------------- lens blur per beat (cInf px at 1080; 0 = sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 14, focus: () => [-0.3, 1.1, 0.0] },
  { f: st(4.1), cInf: 8, focus: () => [-2.4, 1.0, 2.0] },
  { f: st(8.75), cInf: 9, focus: () => [1.6, 1.2, 1.2] },
  { f: st(12.5), cInf: 12, focus: () => [3.0, 1.3, 2.3] },
  { f: st(15.4), cInf: 14, focus: () => [1.7, 1.3, 1.3] },
  { f: st(17.5), cInf: 10, focus: () => [-2.55, 1.0, 1.75] },
  { f: st(35.9), cInf: 16, focus: () => [-2.58, 1.15, 1.75] },
  { f: st(38.8), cInf: 4 },
  { f: st(42.0), cInf: 6, focus: () => C(0.8, 1.2, 3.5) },
  { f: st(45.0), cInf: 9, focus: () => [2.2, 1.2, 1.4] },
  { f: st(48.4), cInf: 9, focus: () => [-2.55, 1.0, 1.75] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// ---------------- captions: 1-3 spoken words per card, keywords in yellow ----------------
type Word = { w: string; s: number; e: number };
export const WORDS_: Word[] = (WORDS as { words: Word[] }).words;
const KEY = new Set(["RIFA", "NADA", "CADEIRA", "REALIDADE", "VIRTUAL", "METADE", "GELADEIRA", "ALUGUEL", "LUZ", "DOIS", "JOGO", "PARTIDA",
  "PERSONAGEM", "IGUALZINHO", "CABELO", "MOLETOM", "FURADO", "PRÊMIO", "CINQUENTA", "MIL", "SETE", "DIAS", "ESQUECE", "DESTRUÍDA", "PRÉDIO",
  "BOLETOS", "CORTARAM", "DESLIGOU"]);
const SMALL = new Set(["O", "A", "E", "UM", "UMA", "DE", "DA", "DO", "NO", "NA", "PRA", "PRO", "QUE", "OS", "AS", "EM", "DAS", "AOS"]);
export type Line = { a: number; b: number; text: string };
export const CAPTIONS: Line[] = (() => {
  const cards: Word[][] = [];
  let cur: Word[] = [];
  WORDS_.forEach((w, i) => {
    cur.push(w);
    const up = w.w.toUpperCase(), next = WORDS_[i + 1], len = cur.map((x) => x.w).join(" ").length;
    const punct = /[.,:?!]$/.test(w.w), gap = next ? next.s - w.e : 9;
    const nextSmall = next && SMALL.has(next.w.toUpperCase().replace(/[.,:?!]/g, ""));
    if (!next || punct || gap > 0.25 || cur.length >= 3 || (len >= 11 && !SMALL.has(up)) || (cur.length === 2 && nextSmall && len >= 8)) { cards.push(cur); cur = []; }
  });
  return cards.map((c, i) => {
    const a = c[0].s - 0.04, nx = cards[i + 1]?.[0].s ?? c[c.length - 1].e + 0.6;
    const b = Math.min(nx - 0.04, c[c.length - 1].e + 0.55);
    const text = c.map((w) => { const u = w.w.toUpperCase(), bare = u.replace(/[.,:?!]/g, ""); return KEY.has(bare) ? `*${u}*` : u; }).join(" ");
    return { a, b, text };
  });
})();
