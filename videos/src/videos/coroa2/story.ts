// "Coroa de Ferro — Parte 2: a Pantera de Sombra". ~80 s vertical short: Léo walks through the hole in the hall wall
// into a dark cave, a shadow panther whose eyes shine in the dark hunts him, and he blinds it with a torch.
// Every time comes from the narration (words.json: one entry per spoken word, seconds). The 3D shots are posed per
// frame from here; the 2D layers (captions, HUD, the science scene, the door + end card) read the same tables.
import WORDS from "./words.json";
export const FPS = 30;
export const TOTAL = 80 * FPS;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const S = (s: number) => Math.round(s * FPS);

/** the castle hall is at the origin (back wall at z = WALL_Z, with the hole from Part 1); the cave sits at z + CZ */
export const WALL_Z = 16;
export const COLS: [number, number][] = [[-4.2, -4], [4.2, -4], [-4.2, 2], [4.2, 2], [-4.2, 8], [4.2, 8]];
export const CZ = 100;
/** cave chamber (local): x -7..7, z 0..DOOR_Z, the iron door in the far wall */
export const DOOR_Z = 34;
export const RX = 1000; // unused (Part 1 bedroom), kept for shared modules

// key times (s), from the narration
export const T = {
  enter: 4.2, inHole: 7.4,
  eyes: 13.75, bossCard: 15.0,
  leap1: 17.75, hit1: 18.3, hpDrop: 19.7,
  leap2: 22.25, dive: 22.6,
  swipe: 24.45, pass3: 24.8,
  notice: 26.6, shine: 27.95,
  wait: 53.9, stalk: 55.05, shut: 56.85, ignite: 57.9,
  blind: 59.95, timer: 60.5, lunge: 63.25, stab: 63.6, crit: 64.55, poof: 65.75, lvl: 66.8,
  door: 70.7, knock1: 74.75, knock2: 75.15, knock3: 75.55, end: 76.4,
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night" | "hall" | "cave" | "torch";
export type Env = "room" | "hall" | "cave" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; env: Env };
const SH: [number, number, Light, Env][] = [
  [0, 3.75, "torch", "cave"],      // 1 hook: flash-forward, Léo's torch in the panther's face
  [3.75, 7.95, "hall", "hall"],    // 2 the hole in the hall wall; Léo walks in
  [7.95, 12.3, "cave", "cave"],    // 3 total darkness: dagger + an unlit torch
  [12.3, 14.8, "cave", "cave"],    // 4 two red eyes open in the dark
  [14.8, 17.4, "cave", "cave"],    // 5 the Shadow Panther, level 50
  [17.4, 21.3, "cave", "cave"],    // 6 first attack from the dark: half his life
  [21.3, 23.6, "cave", "cave"],    // 7 second: he dives to the floor
  [23.6, 26.2, "cave", "cave"],    // 8 third: the claws scrape past
  [26.2, 29.5, "cave", "cave"],    // 9 he notices: her eyes shine
  [29.5, 51.15, "cave", "none"],   // 10 science: the mirror in the eye, pupils, the cinema
  [51.15, 54.95, "cave", "cave"],  // 11 the plan: he waits
  [54.95, 57.9, "cave", "cave"],   // 12 she creeps close; he shuts his eyes
  [57.9, 59.9, "torch", "cave"],   // 13 the torch flares in her face
  [59.9, 61.7, "torch", "cave"],   // 14 blind: three seconds
  [61.7, 64.5, "torch", "cave"],   // 15 the dagger
  [64.5, 65.7, "torch", "cave"],   // 16 CRÍTICO
  [65.7, 68.85, "torch", "cave"],  // 17 beast defeated, level 15 -> 22
  [68.85, 72.6, "torch", "cave"],  // 18 the iron door at the back of the cave
  [72.6, 80.0, "torch", "none"],   // 19 three knocks + end card
];
export const SHOTS: ShotDef[] = SH.map(([a, b, light, env], i) => ({ id: i + 1, a: S(a), b: S(b), light, env }));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const is3D = (id: number) => SHOTS[id - 1].env !== "none";
/** story time the world is posed at: the hook borrows the torch flare */
export const poseTime = (id: number, t: number) => (id === 1 ? 58.15 + t * 0.12 : t);
/** torch state for story time t: 0 none, 1 unlit, 2 burning */
export const torchAt = (t: number) => (t < 7.95 ? 0 : t < T.ignite ? 1 : 2);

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
/** cave coordinates -> world */
export const C = (x: number, y: number, z: number): V3 => [x, y, CZ + z];
const st = (s: number) => S(s);

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => dolly(C(-5.0, 1.4, 7.0), C(-0.4, 1.3, 8.5), f, 0, 0.003, { fov: 60, roll: 0.04 }) }],
  2: [
    { f: st(3.75), s: (f) => dolly([-4.8, 1.55, 11.6], [-0.9, 1.6, 15.4], f, st(3.75), 0.002, { fov: 48 }) },
    { f: st(5.2), dur: 60, s: (f) => dolly([-3.6, 1.6, 12.8], [0.1, 1.7, 15.8], f, st(5.2), 0.002, { fov: 46 }) },
  ],
  3: [{ f: st(7.95), s: (f) => dolly(C(0.6, 1.35, 10.6), C(-0.1, 1.15, 3.0), f, st(7.95), 0.0025, { fov: 46, roll: 0.02 }) }],
  4: [{ f: st(12.3), s: (f) => dolly(C(0.2, 1.4, 7.2), C(0.35, 1.05, 19.5), f, st(12.3), 0.005, { fov: 44 }) }],
  5: [
    { f: st(14.8), s: (f) => dolly(C(0.5, 0.8, 8.8), C(0, 1.2, 14.2), f, st(14.8), 0.003, { fov: 50, roll: -0.03 }) },
  ],
  6: [
    { f: st(17.4), s: (f) => dolly(C(5.6, 1.5, 5.0), C(-0.2, 1.2, 8.4), f, st(17.4), 0.0015, { fov: 56 }) },
    { f: st(T.hpDrop - 0.1), cut: true, s: (f) => dolly(C(0.5, 1.2, 4.9), C(0, 1.0, 7.6), f, st(T.hpDrop), 0.003, { fov: 44, roll: 0.03 }) },
  ],
  7: [{ f: st(21.3), s: (f) => dolly(C(4.8, 1.0, 5.4), C(-0.2, 0.8, 8.4), f, st(21.3), 0.002, { fov: 52, roll: -0.02 }) }],
  8: [{ f: st(23.6), s: (f) => dolly(C(0.2, 0.5, 4.6), C(-0.2, 0.9, 9.6), f, st(23.6), 0.002, { fov: 62, roll: 0.05 }) }],
  9: [
    { f: st(26.2), s: (f) => dolly(C(1.4, 1.5, 4.6), C(0.2, 1.3, 8.4), f, st(26.2), 0.003, { fov: 44, roll: 0.02 }) },
    { f: st(T.shine - 0.05), cut: true, s: (f) => dolly(C(0.15, 1.0, 10.4), C(0, 1.05, 13.2), f, st(T.shine), 0.005, { fov: 40 }) },
  ],
  11: [
    { f: st(51.15), s: (f) => dolly(C(1.8, 1.1, 4.4), C(0.0, 0.85, 8.5), f, st(51.15), 0.003, { fov: 48, roll: -0.02 }) },
  ],
  12: [
    { f: st(54.95), s: (f) => dolly(C(-2.6, 0.9, 6.0), C(0.2, 0.8, 9.4), f, st(54.95), 0.002, { fov: 50 }) },
    { f: st(T.shut - 0.05), cut: true, s: (f) => dolly(C(0.6, 1.35, 5.6), C(0, 1.3, 8.2), f, st(T.shut), 0.004, { fov: 40, roll: 0.02 }) },
  ],
  13: [{ f: st(57.9), s: (f) => dolly(C(-5.0, 1.4, 7.0), C(-0.4, 1.3, 8.5), f, st(57.9), 0.003, { fov: 60, roll: 0.04 }) }],
  14: [{ f: st(59.9), s: (f) => dolly(C(3.6, 1.3, 5.4), C(0.2, 1.1, 10.3), f, st(59.9), 0.003, { fov: 50, roll: -0.03 }) }],
  15: [
    { f: st(61.7), s: (f) => dolly(C(-5.2, 1.5, 5.4), C(0.1, 1.1, 9.4), f, st(61.7), 0.0015, { fov: 56 }) },
    { f: st(T.lunge), dur: 10, s: (f) => dolly(C(-4.4, 1.4, 6.6), C(0.2, 1.1, 9.8), f, st(T.lunge), 0.002, { fov: 52 }) },
  ],
  16: [{ f: st(64.5), s: (f) => dolly(C(-2.6, 1.3, 6.6), C(0.2, 1.2, 10.2), f, st(64.5), 0.006, { fov: 48, roll: 0.05 }) }],
  17: [{ f: st(65.7), s: (f) => dolly(C(2.6, 1.4, 6.0), C(0.2, 1.2, 9.8), f, st(65.7), 0.002, { fov: 50 }) }],
  18: [
    { f: st(68.85), s: () => ({ pos: C(0, 1.7, 9.0), look: C(0, 1.9, DOOR_Z), fov: 46 }) },
    { f: st(69.1), dur: 100, s: () => ({ pos: C(0, 1.75, 22.0), look: C(0, 1.85, DOOR_Z), fov: 46 }) },
  ],
};
/** impact kicks: flip sign every frame, decay over 7 frames */
const KICKS = [T.hit1, T.dive + 0.25, T.ignite, T.stab];
export const kickAt = (t: number) => {
  for (const k of KICKS) { const n = Math.round((t - k) * FPS); if (n >= 0 && n < 7) return (n % 2 ? -1 : 1) * (1 - n / 7) * (k === T.stab ? 1.6 : 1); }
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
  { f: 0, cInf: 8, focus: () => C(0, 1.3, 8.4) },
  { f: st(3.75), cInf: 6, focus: () => [0, 1.4, 15.0] },
  { f: st(7.95), cInf: 9, focus: (f) => C(0, 1.2, 0.6 + 6.8 * smooth((f / FPS - 7.95) / 3.9)) },
  { f: st(12.3), cInf: 12, focus: () => C(0, 1.0, 18) },
  { f: st(14.8), cInf: 10, focus: () => C(0, 1.2, 14) },
  { f: st(17.4), cInf: 5 },
  { f: st(T.hpDrop - 0.1), cInf: 14, focus: () => C(0, 1.2, 7.4) },
  { f: st(21.3), cInf: 6 },
  { f: st(23.6), cInf: 8, focus: () => C(0, 0.8, 8) },
  { f: st(26.2), cInf: 15, focus: () => C(0, 1.4, 8.0) },
  { f: st(T.shine - 0.05), cInf: 12, focus: () => C(0, 1.0, 13) },
  { f: st(51.15), cInf: 13, focus: () => C(0, 0.9, 8.0) },
  { f: st(54.95), cInf: 7, focus: () => C(0, 0.8, 9) },
  { f: st(T.shut - 0.05), cInf: 16, focus: () => C(0, 1.35, 8.0) },
  { f: st(57.9), cInf: 8, focus: () => C(0, 1.3, 8.4) },
  { f: st(59.9), cInf: 10, focus: () => C(0, 1.0, 10.0) },
  { f: st(61.7), cInf: 6 },
  { f: st(64.5), cInf: 12, focus: () => C(0, 1.2, 10.0) },
  { f: st(65.7), cInf: 10, focus: () => C(0, 1.4, 8.0) },
  { f: st(68.85), cInf: 4 },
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
const KEY = new Set(["LÉO", "FERA", "CINQUENTA", "TOCHA", "PASSAGEM", "PAREDE", "CAVALEIRO", "FERRO", "ENTROU", "ESCURO", "ADAGA", "APAGADA",
  "OLHOS", "VERMELHOS", "PANTERA", "SOMBRA", "ATACOU", "METADE", "VIDA", "CHÃO", "GARRAS", "RASPANDO", "BRILHAVAM", "ESPELHO", "OLHO",
  "DUAS", "RETINA", "FAROL", "PUPILA", "GATO", "CENTO", "TRINTA", "CINCO", "QUINZE", "MÁXIMO", "LUZ", "CEGO", "CINEMA", "SOL", "BIOLOGIA",
  "ESPEROU", "PERTO", "FECHOU", "ACENDEU", "CEGA", "TRÊS", "SEGUNDOS", "CRÍTICO", "DERROTADA", "VINTE", "DOIS", "PORTA", "ALGUÉM", "BATEU"]);
const SMALL = new Set(["O", "A", "E", "UM", "UMA", "DE", "DA", "DO", "NO", "NA", "PRA", "PRO", "QUE", "OS", "AS", "EM", "DAS", "AOS", "SÓ", "SE"]);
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
