// The Shadow Panther (Pantera de Sombra): a flat boss drawn in a 1000 x 1000 design space (soles at y = 975, centre
// x = 500), shown on the WIDE card. Side view facing +x (mirror the card to face the other way) for prowling,
// stalking, leaping, swiping, the blind recoil and the knock-out; a front view for the eye close-ups. Near-black
// violet body with a cold violet rim on the light side, smoky wisps along the back, eyes that shine red.
import { Pen, INK, mix } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const ell = (cx: number, cy: number, rx: number, ry: number, n = 40, a0 = 0): P2[] =>
  Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const lerp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const bez = (a: P2, c: P2, b: P2, n = 14): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return lerp(lerp(a, c, t), lerp(c, b, t), t); });

const FUR = "#2c2540", FUR_D = "#17131f", FUR_L = "#4a3f66", RIM = "#8c7cc4", EYE = "#ff3b2a", EYE_HOT = "#ffd0b0";

export type PantherPose = "stand" | "walk" | "stalk" | "leap" | "swipe" | "front" | "blind" | "down";
export type PantherOpts = { pose: PantherPose; phase?: number; eyes?: number; light?: number; hurt?: number };

/** shaded fill + ink ring */
const body = (p: Pen, pts: P2[], light: number, ol = 8, base = FUR) => {
  p.gradFill(pts, mix(base, FUR_L, 0.55), mix(base, FUR_D, 0.6), light, 0.3);
  p.poly(pts, null, ol);
};
const leg = (p: Pen, a: P2, k: P2, b: P2, w: number, far: boolean) => {
  const col = far ? "#1c1828" : FUR;
  p.band(bez(a, k, b, 10), col, w, 7, "round");
  p.ell(b[0] + 10, b[1] - 8, w * 0.62, w * 0.38, col, 7);
};
const glowEye = (p: Pen, x0: number, y0: number, r: number, open: number, spiral = false) => {
  const g = p.g, [x, y] = p.P(x0, y0), rs = p.rot; p.rot = null;
  try { eyeAt(p, g, x, y, r, open, spiral); } finally { p.rot = rs; }
};
const eyeAt = (p: Pen, g: CanvasRenderingContext2D, x: number, y: number, r: number, open: number, spiral: boolean) => {
  if (spiral) {
    g.save(); g.strokeStyle = "#f4ead2"; g.lineWidth = 5; g.beginPath();
    for (let i = 0; i < 60; i++) { const a = i * 0.35, rr = (i / 60) * r * 1.1; const px = x + rr * Math.cos(a), py = y + rr * Math.sin(a); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke(); g.restore();
    return;
  }
  if (open <= 0.02) { p.stroke([[x - r, y], [x + r, y]], 5, INK); return; }
  const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 2.2);
  gr.addColorStop(0, `rgba(255,90,50,${0.6 * open})`); gr.addColorStop(1, "rgba(255,60,30,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, 7); g.fill();
  const h = r * 0.62 * open;
  p.poly([[x - r, y + 2], [x - r * 0.3, y - h], [x + r * 0.6, y - h * 0.8], [x + r, y], [x + r * 0.2, y + h * 0.7], [x - r * 0.5, y + h * 0.55]], EYE, 4);
  p.ell(x + r * 0.1, y - h * 0.05, r * 0.14, h * 0.8, "#4a0a08");
  p.dot(x + r * 0.3, y - h * 0.35, r * 0.16, EYE_HOT);
};
const wisps = (p: Pen, pts: P2[], phase: number) => {
  // smoky flicks rising off the back line
  for (let i = 0; i < pts.length; i += 3) {
    const [x, y] = pts[i], s = 18 + 10 * Math.sin(i * 1.7 + phase * 6.28);
    p.poly([[x - s * 0.6, y + 6], [x - s * 0.2, y - s * 1.2], [x + s * 0.1, y - s * 2.0 - 6 * Math.sin(phase * 6.28 + i)], [x + s * 0.5, y - s * 0.8], [x + s * 0.6, y + 6]], "#211b30", 0);
  }
};

/** side-view head at (hx, hy), facing +x */
const head = (p: Pen, hx: number, hy: number, light: number, eyes: number, o: { open?: number; spiral?: boolean; x?: boolean; tilt?: number } = {}) => {
  const tl = rad(o.tilt ?? 0), R = (q: P2): P2 => [hx + (q[0] - hx) * Math.cos(tl) - (q[1] - hy) * Math.sin(tl), hy + (q[0] - hx) * Math.sin(tl) + (q[1] - hy) * Math.cos(tl)];
  const ear = (dx: number, s: number) => body(p, [[hx + dx - 26 * s, hy - 40], [hx + dx - 6 * s, hy - 102], [hx + dx + 22 * s, hy - 44]].map(R), light, 7);
  ear(-30, 1); ear(14, 0.9);
  const skull = ell(hx, hy, 82, 66, 36).map(R);
  body(p, skull, light);
  const snout: P2[] = [[hx + 40, hy - 28], [hx + 108, hy - 8], [hx + 118, hy + 18], [hx + 100, hy + 44], [hx + 46, hy + 50]].map(R);
  body(p, snout, light, 7);
  p.ell(...R([hx + 112, hy - 2]), 13, 9, "#120e18", 4);
  const jaw = o.open ?? 0;
  if (jaw > 0.05) {
    const m = [[hx + 52, hy + 40], [hx + 108, hy + 34], [hx + 96, hy + 40 + 46 * jaw], [hx + 50, hy + 54]].map(R) as P2[];
    p.poly(m, "#6a1420", 6);
    for (const f of [0.25, 0.75]) { const a = lerp(m[0], m[1], f); p.poly([[a[0] - 6, a[1]], [a[0] + 6, a[1]], [a[0], a[1] + 18]], "#f4ead2", 3); }
  }
  p.stroke([R([hx + 60, hy + 30]), R([hx + 102, hy + 30])], 5, INK);
  if (o.x) { const [ex, ey] = R([hx + 34, hy - 12]); p.stroke([[ex - 14, ey - 14], [ex + 14, ey + 14]], 7, "#f4ead2"); p.stroke([[ex - 14, ey + 14], [ex + 14, ey - 14]], 7, "#f4ead2"); }
  else glowEye(p, ...R([hx + 34, hy - 14]), 22, eyes, o.spiral);
  // rim light along the top of the skull
  p.arc(...R([hx, hy]), 76, 60, 200, 300, 7, RIM);
};

export const panther = (p: Pen, o: PantherOpts) => {
  const { pose, phase = 0, eyes = 1, light = rad(-120), hurt = 0 } = o;
  const two = Math.PI * 2, s = Math.sin(two * phase), c = Math.cos(two * phase);
  if (pose === "front") return front(p, eyes, light, phase);
  if (pose === "down") return down(p, light);
  // body attitude: lift (canvas px), tilt (deg about the hips) and crouch
  const at = pose === "stalk" ? { lift: -70, tilt: 4, crouch: 1 } : pose === "leap" ? { lift: 60, tilt: -8, crouch: 0 }
    : pose === "swipe" ? { lift: 10, tilt: -26, crouch: 0.3 } : pose === "blind" ? { lift: 10, tilt: -34, crouch: 0.4 } : { lift: 0, tilt: 0, crouch: 0 };
  const hipY = 700 - at.lift, hip: P2 = [330, hipY + 20];
  p.rot = at.tilt ? [rad(at.tilt), hip[0], hip[1] + 60] : null;
  const walk = pose === "walk" || pose === "stalk" ? 1 : 0;
  // far legs first (darker), then tail, torso, near legs, head
  const groundY = 975 - (pose === "leap" ? 140 : 0);
  if (pose === "leap") {
    leg(p, [640, hipY + 40], [760, hipY + 80], [880, hipY + 60], 44, true);
    leg(p, [350, hipY + 50], [250, hipY + 120], [140, hipY + 150], 50, true);
  } else {
    leg(p, [640, hipY + 50], [650 - 20 * walk * s, hipY + 160 + 20 * at.crouch], [660 - 50 * walk * s, groundY], 42, true);
    leg(p, [350, hipY + 50], [280 + 30 * walk * c, hipY + 150 + 30 * at.crouch], [320 + 50 * walk * s, groundY], 48, true);
  }
  const tailY = hipY - 10, tw = pose === "leap" ? 0 : 30 * Math.sin(two * phase + 1);
  p.band(bez([250, tailY], [120, tailY - 140 + tw], [30, tailY - 40 + tw * 1.5], 16), FUR, 30, 7, "round");
  // torso: deep chest in front, tucked belly at the hips
  const back = bez([240, hipY - 40], [500, hipY - 110 + 20 * at.crouch], [720, hipY - 60], 18);
  const belly = bez([730, hipY + 70], [520, hipY + 70], [260, hipY + 60], 18);
  const torso: P2[] = [...back, [770, hipY - 10], [760, hipY + 50], ...belly, [215, hipY + 30], [220, hipY - 10]];
  body(p, torso, light, 9);
  wisps(p, back, phase);
  p.stroke(back.slice(3, 15).map(([x, y]) => [x, y + 10] as P2), 8, RIM);
  if (hurt > 0) { p.g.save(); p.g.globalAlpha = 0.5 * hurt; p.poly(torso, "#ff6a5a", 0); p.g.restore(); }
  // near legs
  if (pose === "leap") {
    leg(p, [680, hipY + 30], [800, hipY + 50], [920, hipY + 20], 50, false);
    leg(p, [300, hipY + 40], [210, hipY + 100], [90, hipY + 120], 56, false);
  } else if (pose === "swipe") {
    // the striking paw up and forward, claws out
    const paw: P2 = [910, hipY - 150];
    p.band(bez([700, hipY + 20], [820, hipY - 40], paw, 10), FUR, 52, 7, "round");
    p.ell(paw[0], paw[1], 34, 30, FUR, 7);
    for (let i = 0; i < 4; i++) { const a = rad(-60 + i * 28), x = paw[0] + 30 * Math.cos(a), y = paw[1] + 30 * Math.sin(a); p.poly([[x - 5, y], [x + 5, y], [x + 34 * Math.cos(a) + 6, y + 34 * Math.sin(a)]], "#f4ead2", 3); }
    leg(p, [300, hipY + 40], [260, hipY + 160], [300, 975], 56, false);
  } else if (pose === "blind") {
    // the near paw clawing at the eyes
    p.band(bez([700, hipY + 20], [860, hipY - 20], [800, hipY - 150], 10), FUR, 52, 7, "round");
    leg(p, [300, hipY + 40], [250, hipY + 160], [290, 975], 56, false);
  } else {
    leg(p, [680, hipY + 40], [700 + 20 * walk * s, hipY + 160 + 20 * at.crouch], [700 + 50 * walk * s, 975], 50, false);
    leg(p, [300, hipY + 40], [250 - 30 * walk * c, hipY + 160 + 30 * at.crouch], [290 - 50 * walk * s, 975], 56, false);
  }
  // head
  const hd: P2 = pose === "stalk" ? [800, hipY - 10] : pose === "leap" ? [800, hipY - 60] : [790, hipY - 120];
  head(p, hd[0], hd[1], light, eyes, { open: pose === "leap" || pose === "swipe" ? 0.9 : pose === "blind" ? 0.7 : 0, spiral: pose === "blind", tilt: pose === "blind" ? -25 : pose === "stalk" ? 10 : 0 });
  if (pose === "blind") {
    // paw over the eyes
    p.ell(hd[0] + 30, hd[1] - 30, 38, 32, FUR, 7);
  }
  p.rot = null;
};

/** front view for the eye close-ups: head and shoulders, centred */
const front = (p: Pen, eyes: number, light: number, phase: number) => {
  const cx = 500, cy = 560;
  const sh: P2[] = [[220, 975], [250, 780], [360, 690], [640, 690], [750, 780], [780, 975]];
  body(p, sh, light, 9);
  wisps(p, bez([260, 760], [500, 640], [740, 760], 12), phase);
  for (const sd of [-1, 1]) body(p, [[cx + sd * 120, cy - 110], [cx + sd * 165, cy - 240], [cx + sd * 50, cy - 150]], light, 8);
  const face = ell(cx, cy, 190, 165, 48);
  body(p, face, light, 10);
  p.arc(cx, cy, 180, 155, 200, 340, 9, RIM);
  const mz = ell(cx, cy + 75, 95, 70, 32);
  body(p, mz, light, 8, "#3a3150");
  p.poly([[cx - 26, cy + 30], [cx + 26, cy + 30], [cx, cy + 58]], "#120e18", 5);
  p.stroke([[cx, cy + 58], [cx, cy + 90]], 6, INK);
  p.stroke(bez([cx - 46, cy + 104], [cx - 20, cy + 118], [cx, cy + 90], 8), 6, INK);
  p.stroke(bez([cx + 46, cy + 104], [cx + 20, cy + 118], [cx, cy + 90], 8), 6, INK);
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) p.stroke([[cx + sd * 70, cy + 80 + i * 14], [cx + sd * (190 + i * 6), cy + 64 + i * 26]], 3, "#8c7cc4");
  for (const sd of [-1, 1]) {
    const ex = cx + sd * 78, ey = cy - 30, r = 46;
    const g = p.g, gr = g.createRadialGradient(ex, ey, r * 0.6, ex, ey, r * 1.7);
    gr.addColorStop(0, `rgba(255,90,50,${0.55 * eyes})`); gr.addColorStop(1, "rgba(255,60,30,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(ex, ey, r * 1.7, 0, 7); g.fill();
    if (eyes < 0.03) { p.stroke([[ex - r, ey], [ex + r, ey]], 7, INK); continue; }
    const h = r * 0.66 * eyes;
    p.poly([[ex - sd * r, ey + 4], [ex - sd * r * 0.2, ey - h], [ex + sd * r * 0.7, ey - h * 0.7], [ex + sd * r, ey - 4], [ex + sd * r * 0.3, ey + h * 0.75], [ex - sd * r * 0.5, ey + h * 0.6]], EYE, 6);
    p.ell(ex, ey, 9, h * 0.85, "#4a0a08");
    p.dot(ex + 14, ey - h * 0.4, 9, EYE_HOT);
  }
};

/** knocked out on its side: limp, X eyes, tongue out */
const down = (p: Pen, light: number) => {
  const y = 860;
  p.band(bez([250, y + 40], [120, y + 80], [30, y + 100], 12), FUR, 28, 7, "round");
  const torso: P2[] = [...bez([230, y - 20], [500, y - 90], [740, y - 20], 16), [760, y + 60], ...bez([740, y + 100], [500, y + 120], [240, y + 100], 16), [210, y + 40]];
  body(p, torso, light, 9);
  for (const [a, b] of [[[650, y + 90], [760, y + 120]], [[600, y + 95], [700, y + 130]], [[320, y + 95], [220, y + 125]], [[370, y + 100], [300, y + 130]]] as [P2, P2][])
    p.band([a, b], FUR, 40, 7, "round");
  head(p, 820, y + 10, light, 0, { x: true, open: 0.4, tilt: 20 });
  p.poly([[880, y + 70], [905, y + 72], [900, y + 105], [884, y + 100]], "#e0607a", 4);
};
