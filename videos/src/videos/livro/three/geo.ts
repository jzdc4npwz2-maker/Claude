// "O Livro -1" in 3D: procedural storybook vegetation and props. Everything is built from code (no model files):
// lumpy displaced spheres for canopies, tapered tubes along curves for trunks/branches/roots/logs, skirted cones for
// firs, fronds for ferns, instanced grass tufts and flowers. Colour lives in vertex colours (height gradients, fake
// occlusion, moss on up-facing faces) and every world material goes through shade.ts' two-tone light.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";
import { rng, ctex } from "./paint";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export type R = () => number;
export const U = (r: R, a: number, b: number) => a + (b - a) * r();

// ---------------- noise ----------------
const hash = (x: number, y: number, z: number) => {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t: number) => t * t * (3 - 2 * t);
export const noise3 = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf), l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf), zf) * 2 - 1;
};
export const fbm = (x: number, y: number, z: number, o = 3) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise3(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };

// ---------------- materials ----------------
const mats = new Map<string, THREE.Material>();
/** vertex-coloured two-tone Lambert (shared by key) */
export const vcol = (key = "vc", extra: THREE.MeshLambertMaterialParameters = {}) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ vertexColors: true, ...extra })); mats.set(key, m); }
  return m;
};

// leaf and bark detail (greyscale, multiplied by the vertex colours)
const leafTex = () => ctex("leafDetail", 512, 512, (g, r) => {
  g.fillStyle = "#e8e8e8"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = r() * 512, y = r() * 512, a = r() * 6.28, L = 10 + r() * 14, w = L * 0.45, k = r();
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = k < 0.45 ? `rgba(40,50,30,${0.25 + r() * 0.25})` : k < 0.8 ? `rgba(255,255,255,${0.25 + r() * 0.3})` : `rgba(150,160,120,.35)`;
    g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -w, L / 2, 0); g.quadraticCurveTo(0, w, -L / 2, 0); g.fill();
    g.restore();
  }
});
const barkTex = () => ctex("barkDetail", 256, 512, (g, r) => {
  g.fillStyle = "#e0e0e0"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 140; i++) {
    const x = r() * 256, y = r() * 512, h = 30 + r() * 120;
    g.strokeStyle = r() < 0.7 ? `rgba(30,20,15,${0.25 + r() * 0.3})` : `rgba(255,240,220,${0.25 + r() * 0.2})`; g.lineWidth = 2 + r() * 4;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (r() - 0.5) * 16, y + h * 0.3, x + (r() - 0.5) * 16, y + h * 0.6, x + (r() - 0.5) * 10, y + h); g.stroke();
  }
});
export const leafMat = () => vcol("leaf", { map: leafTex() });
export const barkMat = () => vcol("bark", { map: barkTex() });

// ---------------- colour helpers ----------------
const _c = new THREE.Color(), _d = new THREE.Color();
export const col = (h: string) => new THREE.Color(h);
/** writes a colour attribute from fn(position, normal) */
export const paint = (g: THREE.BufferGeometry, fn: (p: THREE.Vector3, n: THREE.Vector3, i: number) => THREE.Color) => {
  const P = g.attributes.position, N = g.attributes.normal, a = new Float32Array(P.count * 3), p = V(0, 0, 0), n = V(0, 1, 0);
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P as THREE.BufferAttribute, i); if (N) n.fromBufferAttribute(N as THREE.BufferAttribute, i);
    const c = fn(p, n, i); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(a, 3));
  return g;
};
export const flat = (g: THREE.BufferGeometry, h: string) => { const c = col(h); return paint(g, () => c); };
const mixc = (a: THREE.Color, b: THREE.Color, t: number) => _c.copy(a).lerp(b, Math.max(0, Math.min(1, t)));

// ---------------- batch: merge per material, keep vertex colours ----------------
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo.clone();
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", src.attributes.position);
    if (!src.attributes.normal) src.computeVertexNormals();
    x.setAttribute("normal", src.attributes.normal);
    x.setAttribute("uv", src.attributes.uv ?? new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    x.setAttribute("color", src.attributes.color ?? new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 3).fill(1), 3));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true, layer?: number) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
      if (layer !== undefined) mesh.layers.set(layer);
      parent.add(mesh);
    }
    this.g.clear();
  }
}
export const at = (x: number, y: number, z: number, ry = 0, s: number | THREE.Vector3 = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), typeof s === "number" ? V(s, s, s) : s);

// ---------------- shapes ----------------
/** displaced icosphere (smooth normals): canopy clumps, rocks, bushes */
export const lumpy = (rad: number, seed: number, amp = 0.22, detail = 3, freq = 1.6, squash = 1) => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(rad, detail);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g);
  const P = g.attributes.position as THREE.BufferAttribute, p = V(0, 0, 0), o = seed * 17.3, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    const n = p.clone().normalize(), d = 1 + amp * fbm(n.x * freq + o, n.y * freq, n.z * freq - o, 3);
    p.copy(n).multiplyScalar(rad * d); p.y *= squash;
    P.setXYZ(i, p.x, p.y, p.z);
    uv[i * 2] = (Math.atan2(n.z, n.x) / (Math.PI * 2) + 0.5) * Math.max(1, Math.round(rad * 2.2)); uv[i * 2 + 1] = (Math.acos(Math.max(-1, Math.min(1, n.y))) / Math.PI) * Math.max(1, Math.round(rad * 1.2));
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};
/** tapered tube along points: radius r0 at the start, r1 at the end, closed caps */
export const tube = (pts: THREE.Vector3[], r0: number, r1: number, radial = 10, seg = 0, wob = 0, seed = 0) => {
  const curve = new THREE.CatmullRomCurve3(pts), n = seg || Math.max(4, pts.length * 4);
  const fr = curve.computeFrenetFrames(n, false), pos: number[] = [], idx: number[] = [], uvs: number[] = [], len = curve.getLength(), ur = Math.max(1, Math.round(r0 * 9));
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = curve.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], r = r0 + (r1 - r0) * Math.pow(t, 0.8);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, w = 1 + wob * noise3(Math.cos(a) * 1.5 + seed, t * 6, Math.sin(a) * 1.5);
      const cx = Math.cos(a) * r * w, cy = Math.sin(a) * r * w;
      pos.push(c.x + N.x * cx + B.x * cy, c.y + N.y * cx + B.y * cy, c.z + N.z * cx + B.z * cy);
      uvs.push((j / radial) * ur, (t * len) / 1.2);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  // caps
  const cap = (i: number, flip: boolean) => {
    const c = curve.getPointAt(i / n), base = pos.length / 3; pos.push(c.x, c.y, c.z); uvs.push(0, 0);
    for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j; if (flip) idx.push(base, a + 1, a); else idx.push(base, a, a + 1); }
  };
  cap(0, false); cap(n, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
/** points of a gently bending stem from a to a + dir*len */
export const bend = (a: THREE.Vector3, dir: THREE.Vector3, len: number, k: number, r: R, steps = 4) => {
  const out = [a.clone()], d = dir.clone().normalize(), p = a.clone();
  for (let i = 1; i <= steps; i++) {
    d.add(V(U(r, -k, k), U(r, -k * 0.3, k * 0.6), U(r, -k, k))).normalize();
    p.addScaledVector(d, len / steps); out.push(p.clone());
  }
  return out;
};

// ---------------- palettes ----------------
export type Leaf = { dark: string; mid: string; light: string; tip?: string };
export const LEAF: Record<string, Leaf> = {
  oak: { dark: "#1f4a2c", mid: "#3f8a3a", light: "#9ad35a", tip: "#d4f07a" },
  oak2: { dark: "#24502a", mid: "#4f9a3c", light: "#a8d860", tip: "#e2f28a" },
  autumn: { dark: "#6a2f1a", mid: "#c4652a", light: "#f2b447", tip: "#ffe08a" },
  birch: { dark: "#3e6a24", mid: "#7fb840", light: "#c8e670", tip: "#f2fa9a" },
  fir: { dark: "#0f2f2a", mid: "#22584a", light: "#4f8f63", tip: "#7fb878" },
  forest: { dark: "#142e22", mid: "#2c5f38", light: "#6aa548", tip: "#a8d068" },
};
const BARK = { dark: "#5a3c26", mid: "#8a6242", light: "#b08a62" };

/** canopy clump coloured top-light / bottom-dark, plus speckles */
const clump = (b: Batch, c: THREE.Vector3, rad: number, pal: Leaf, seed: number, yTop: number, yBot: number, squash = 0.82) => {
  const g = lumpy(rad, seed, 0.28, 3, 1.8, squash);
  const D = col(pal.dark), M = col(pal.mid), L = col(pal.light), T = col(pal.tip ?? pal.light), sp = V(0, 0, 0);
  paint(g, (p, n) => {
    sp.copy(p).add(c);
    const h = (sp.y - yBot) / Math.max(0.01, yTop - yBot);         // whole-tree height 0..1
    const up = n.y * 0.5 + 0.5;                                    // local up-facing
    const k = 0.45 * h + 0.55 * up + 0.18 * fbm(sp.x * 1.3, sp.y * 1.3, sp.z * 1.3);
    let out = k < 0.45 ? mixc(D, M, k / 0.45) : mixc(M, L, (k - 0.45) / 0.45);
    if (k > 0.9) out = mixc(L, T, (k - 0.9) * 6);
    _d.copy(out); return _d;
  });
  b.add(g, leafMat(), at(c.x, c.y, c.z));
};
const barkPaint = (g: THREE.BufferGeometry, moss = 0, seed = 0, birch = false) => {
  const D = col(BARK.dark), M = col(BARK.mid), L = col(BARK.light), MO = col("#5f8a34"), W = col("#ece6d6"), K = col("#2a2420");
  return paint(g, (p, n) => {
    if (birch) {
      const s = noise3(p.x * 3 + seed, p.y * 7, p.z * 3);
      _d.copy(s > 0.45 ? K : mixc(W, col("#c9c1ae"), 0.3 + 0.3 * noise3(p.x * 9, p.y * 2, p.z * 9))); return _d;
    }
    const s = 0.5 + 0.5 * noise3(Math.atan2(p.z, p.x) * 6 + seed, p.y * 0.8, 0);
    _d.copy(s < 0.5 ? mixc(D, M, s * 2) : mixc(M, L, (s - 0.5) * 2));
    if (moss && n.y > 0.2 - moss) _d.lerp(MO, Math.min(1, (n.y - 0.2 + moss) * 2) * 0.85);
    return _d;
  });
};

// ---------------- trees ----------------
/** broad storybook oak: bent trunk with root flares, 4-6 limbs, 14-22 clumps */
export const oak = (b: Batch, x: number, y: number, z: number, s: number, seed: number, pal: Leaf = LEAF.oak, o: { trunkH?: number; spread?: number; lean?: number } = {}) => {
  const r = rng(seed * 7 + 3), H = (o.trunkH ?? 3.2) * s, sp = o.spread ?? 1, base = V(x, y - 0.2, z);
  const lean = V(U(r, -0.15, 0.15) + (o.lean ?? 0), 1, U(r, -0.15, 0.15));
  const trunkPts = bend(base, lean, H, 0.12, r, 4);
  b.add(barkPaint(tube(trunkPts, 0.42 * s, 0.24 * s, 14, 18, 0.12, seed), 0.1, seed), barkMat());
  for (let i = 0; i < 5; i++) { // root flares
    const a = (i / 5) * Math.PI * 2 + r(), d = V(Math.cos(a), -0.55, Math.sin(a));
    b.add(barkPaint(tube([base.clone().add(V(0, 0.55 * s, 0)), base.clone().add(V(Math.cos(a) * 0.45 * s, 0.12 * s, Math.sin(a) * 0.45 * s)), base.clone().addScaledVector(d, 0.95 * s)], 0.2 * s, 0.05 * s, 8, 8), 0.3, seed + i), barkMat());
  }
  const top = trunkPts[trunkPts.length - 1], tips: THREE.Vector3[] = [top.clone().add(V(0, 0.6 * s, 0))];
  const nb = 4 + Math.floor(r() * 3);
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + U(r, -0.4, 0.4), h0 = U(r, 0.72, 1);
    const p0 = trunkPts[Math.min(trunkPts.length - 1, Math.round(h0 * (trunkPts.length - 1)))].clone();
    const dir = V(Math.cos(a) * sp, U(r, 0.55, 0.95), Math.sin(a) * sp), L = U(r, 1.8, 2.8) * s * sp;
    const pts = bend(p0, dir, L, 0.25, r, 3);
    b.add(barkPaint(tube(pts, 0.16 * s, 0.06 * s, 8, 10), 0.15, seed + i), barkMat());
    tips.push(pts[pts.length - 1]); tips.push(pts[1].clone().lerp(pts[2], 0.5).add(V(0, 0.35 * s, 0)));
    if (r() < 0.6) tips.push(pts[2].clone().add(V(U(r, -0.4, 0.4) * s, 0.5 * s, U(r, -0.4, 0.4) * s)));
  }
  const yBot = top.y - 1.4 * s, yTop = top.y + 3.6 * s;
  let k = 0;
  for (const tp of tips) {
    const n = 2 + Math.floor(r() * 2);
    for (let j = 0; j < n; j++) {
      const c = tp.clone().add(V(U(r, -0.8, 0.8) * s, U(r, -0.1, 0.9) * s, U(r, -0.8, 0.8) * s));
      clump(b, c, U(r, 1.0, 1.55) * s, pal, seed * 13 + k++, yTop, yBot);
    }
  }
  clump(b, top.clone().add(V(0, 2.2 * s, 0)), 1.7 * s, pal, seed * 13 + 99, yTop, yBot);
};
/** slim birch: white trunk with dark marks, airy light clumps */
export const birch = (b: Batch, x: number, y: number, z: number, s: number, seed: number) => {
  const r = rng(seed * 5 + 11), H = 5.2 * s, pts = bend(V(x, y - 0.2, z), V(U(r, -0.12, 0.12), 1, U(r, -0.12, 0.12)), H, 0.08, r, 5);
  b.add(barkPaint(tube(pts, 0.17 * s, 0.07 * s, 10, 20), 0, seed, true), barkMat());
  const yBot = y + 2.2 * s, yTop = y + 7 * s;
  for (let i = 0; i < 9; i++) {
    const t = U(r, 0.45, 1), p = pts[Math.round(t * (pts.length - 1))];
    clump(b, p.clone().add(V(U(r, -0.9, 0.9) * s, U(r, 0, 1) * s, U(r, -0.9, 0.9) * s)), U(r, 0.65, 1.0) * s, LEAF.birch, seed * 31 + i, yTop, yBot, 0.9);
  }
};
/** fir: straight trunk, 6-8 drooping jagged skirts */
export const fir = (b: Batch, x: number, y: number, z: number, s: number, seed: number, pal: Leaf = LEAF.fir) => {
  const r = rng(seed * 3 + 1), H = U(r, 7.5, 9.5) * s;
  b.add(barkPaint(tube([V(x, y - 0.2, z), V(x, y + H * 0.5, z), V(x, y + H, z)], 0.3 * s, 0.08 * s, 8, 6), 0, seed), barkMat());
  const tiers = 7, D = col(pal.dark), M = col(pal.mid), L = col(pal.light), T = col(pal.tip ?? pal.light);
  for (let i = 0; i < tiers; i++) {
    const u = i / (tiers - 1), y0 = y + (1.4 + u * (H - 2.4)) , rad = (2.5 - 2.0 * u) * s * U(r, 0.92, 1.08), h = (2.3 - 0.9 * u) * s;
    let g: THREE.BufferGeometry = new THREE.ConeGeometry(rad, h, 22, 3, true);
    g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g);
    const P = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < P.count; k++) {
      const px = P.getX(k), py = P.getY(k), pz = P.getZ(k), a = Math.atan2(pz, px), rr = Math.hypot(px, pz);
      const edge = py < -h / 2 + 0.01 ? 1 : 0;
      const jag = edge ? (k % 2 ? -0.35 : 0.05) * s + 0.12 * s * noise3(a * 3 + seed, i, 0) : 0;
      const droop = (rr / rad) ** 2 * 0.25 * s;
      P.setXYZ(k, px * (1 + 0.08 * noise3(a * 4, py, seed)), py - droop + jag, pz * (1 + 0.08 * noise3(a * 4 + 3, py, seed)));
    }
    g.computeVertexNormals();
    paint(g, (p, n) => {
      const k2 = 0.55 * ((p.y + h / 2) / h) + 0.45 * (n.y * 0.5 + 0.5) + 0.15 * noise3(p.x * 2, p.y * 2, p.z * 2) - 0.12 * (1 - u);
      _d.copy(k2 < 0.5 ? mixc(D, M, k2 * 2) : mixc(M, L, (k2 - 0.5) * 2)); if (k2 > 0.95 && u > 0.3) _d.lerp(T, 0.5); return _d;
    });
    b.add(g, vcol("vc2side", { side: THREE.DoubleSide }), at(x, y0 + h / 2, z, U(r, 0, 6)));
  }
};
/** round bush: 3-5 flattened clumps */
export const bush = (b: Batch, x: number, y: number, z: number, s: number, seed: number, pal: Leaf = LEAF.oak2, berries = false) => {
  const r = rng(seed * 11 + 5), n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const c = V(x + U(r, -0.7, 0.7) * s, y + U(r, 0.3, 0.7) * s, z + U(r, -0.5, 0.5) * s);
    clump(b, c, U(r, 0.55, 0.85) * s, pal, seed * 7 + i, y + 1.4 * s, y, 0.75);
    if (berries) for (let k = 0; k < 6; k++) {
      const a = r() * 6.28, e = U(r, 0.1, 1.2), rr = 0.7 * s;
      b.add(flat(new THREE.IcosahedronGeometry(0.07 * s, 1), "#d8323a"), vcol(), at(c.x + Math.cos(a) * Math.cos(e) * rr, c.y + Math.sin(e) * rr * 0.75, c.z + Math.sin(a) * Math.cos(e) * rr));
    }
  }
};
/** grey rock with moss on top */
export const rock = (b: Batch, x: number, y: number, z: number, s: number, seed: number, moss = 0.5, sq = 0.6) => {
  const g = lumpy(s, seed + 40, 0.3, 2, 1.2, sq);
  const A = col("#7d7c80"), B2 = col("#a9a6a2"), D = col("#55545c"), MO = col("#6f9a3a"), MD = col("#3f6a2a");
  paint(g, (p, n) => {
    const k = 0.5 + 0.5 * fbm(p.x * 2 + seed, p.y * 2, p.z * 2);
    _d.copy(k < 0.5 ? mixc(D, A, k * 2) : mixc(A, B2, (k - 0.5) * 2));
    const m = n.y + 0.35 * noise3(p.x * 3, p.y * 3, p.z * 3 + seed);
    if (moss && m > 1 - moss) _d.copy(mixc(MD, MO, (m - 1 + moss) * 2.5));
    return _d;
  });
  b.add(g, vcol(), at(x, y + s * sq * 0.25, z, seed));
};
/** fallen mossy log with a cut end */
export const log = (b: Batch, a: THREE.Vector3, c: THREE.Vector3, rad: number, seed: number) => {
  const mid = a.clone().lerp(c, 0.5).add(V(0, 0.08, 0));
  b.add(barkPaint(tube([a, mid, c], rad, rad * 0.85, 14, 10, 0.1, seed), 0.55, seed), barkMat());
  const d = c.clone().sub(a).normalize(), ring = new THREE.CircleGeometry(rad * 0.86, 20);
  paint(ring, (p) => { const rr = Math.hypot(p.x, p.y) / rad; _d.set(Math.sin(rr * 28) > 0.3 ? "#c99a62" : "#e4c08a"); if (rr > 0.8) _d.set("#5a3a22"); return _d; });
  const m = new THREE.Matrix4().lookAt(V(0, 0, 0), d, V(0, 1, 0)).setPosition(a.clone().addScaledVector(d, -0.01));
  b.add(ring, vcol(), m);
};
/** mushroom: lathe cap with white spots, pale stem */
export const mushroom = (b: Batch, x: number, y: number, z: number, s: number, seed: number, red = true) => {
  const r = rng(seed + 77);
  const stem = new THREE.CylinderGeometry(0.06 * s, 0.09 * s, 0.32 * s, 10).translate(0, 0.16 * s, 0);
  b.add(flat(stem, "#efe4cc"), vcol(), at(x, y, z));
  const pts = [V(0.001, 0.14, 0), V(0.18, 0.12, 0), V(0.26, 0.06, 0), V(0.27, 0.0, 0), V(0.2, -0.02, 0), V(0.001, 0.0, 0)].map((p) => new THREE.Vector2(p.x * s, p.y * s));
  const cap = new THREE.LatheGeometry(pts, 20);
  const C = col(red ? "#d0302c" : "#b8743e"), W = col("#fbf3e2"), G = col("#e8d8b8");
  paint(cap, (p, n) => {
    if (n.y < -0.2) return _d.copy(G);
    const spot = noise3(p.x * 30 / s + seed, p.y * 30 / s, p.z * 30 / s);
    return _d.copy(red && spot > 0.55 ? W : C);
  });
  b.add(cap, vcol(), new THREE.Matrix4().compose(V(x, y + 0.3 * s, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(U(r, -0.2, 0.2), 0, U(r, -0.2, 0.2))), V(1, 1, 1)));
};
/** fern: 7-11 arching fronds of serrated leaflets (unlit-outline layer) */
export const fern = (b: Batch, x: number, y: number, z: number, s: number, seed: number) => {
  const r = rng(seed * 19 + 2), n = 7 + Math.floor(r() * 5), D = col("#1e4a24"), L = col("#79b84a"), pos: number[] = [], cs: number[] = [];
  for (let f = 0; f < n; f++) {
    const a = (f / n) * Math.PI * 2 + U(r, -0.2, 0.2), len = U(r, 0.8, 1.25) * s, up = U(r, 0.7, 1.1);
    const dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a));
    const spine = (t: number) => V(x, y, z).addScaledVector(dir, t * len).add(V(0, (up * t - 1.15 * t * t) * len, 0));
    const seg = 14;
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg, p0 = spine(t0), p1 = spine(t1), w = 0.22 * s * Math.sin(Math.PI * Math.min(1, t0 * 1.1 + 0.05)) ;
      for (const sd of [-1, 1]) {
        const tip = p0.clone().lerp(p1, 0.5).addScaledVector(side, sd * w).add(V(0, -0.04 * s, 0));
        pos.push(p0.x, p0.y, p0.z, tip.x, tip.y, tip.z, p1.x, p1.y, p1.z);
        const c0 = mixc(D, L, 0.3 + t0 * 0.6).clone(), c1 = mixc(D, L, 0.5 + t0 * 0.5).clone();
        cs.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c0.r, c0.g, c0.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cs, 3));
  g.computeVertexNormals();
  // ferns are lit from above regardless of triangle winding
  const N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
  b.add(g, vcol("fern", { side: THREE.DoubleSide }));
};

// ---------------- instanced ground cover ----------------
/** one grass tuft: 9 curved blades, dark base -> light tip */
export const tuftGeo = (pal: [string, string, string] = ["#2f5f22", "#5f9a38", "#b4dc6a"]) => {
  const r = rng(91), pos: number[] = [], cs: number[] = [], [A, B2, C] = pal.map(col);
  for (let k = 0; k < 9; k++) {
    const a = r() * 6.28, lean = U(r, 0.15, 0.5), h = U(r, 0.25, 0.5), w = U(r, 0.025, 0.04), ox = U(r, -0.08, 0.08), oz = U(r, -0.08, 0.08);
    const d = V(Math.cos(a), 0, Math.sin(a)), sd = V(-Math.sin(a), 0, Math.cos(a)), seg = 4;
    const at2 = (t: number) => V(ox, 0, oz).addScaledVector(d, lean * h * t * t).add(V(0, h * t, 0));
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg, t1 = (i + 1) / seg, w0 = w * (1 - t0), w1 = w * (1 - t1);
      const p0 = at2(t0), p1 = at2(t1), a0 = p0.clone().addScaledVector(sd, -w0), b0 = p0.clone().addScaledVector(sd, w0), a1 = p1.clone().addScaledVector(sd, -w1), b1 = p1.clone().addScaledVector(sd, w1);
      for (const p of [a0, b0, b1, a0, b1, a1]) pos.push(p.x, p.y, p.z);
      const c0 = (t0 < 0.5 ? mixc(A, B2, t0 * 2) : mixc(B2, C, t0 * 2 - 1)).clone(), c1 = (t1 < 0.5 ? mixc(A, B2, t1 * 2) : mixc(B2, C, t1 * 2 - 1)).clone();
      for (const c of [c0, c0, c1, c0, c1, c1]) cs.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cs, 3));
  const n = new Float32Array(pos.length); for (let i = 0; i < n.length; i += 3) n[i + 1] = 1;
  g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
  return g;
};
/** small flower: stem + 5 petals + centre */
export const flowerGeo = (petal: string, centre = "#f4c430") => {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(flat(new THREE.CylinderGeometry(0.008, 0.01, 0.3, 4).translate(0, 0.15, 0), "#3f7a2a"));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, g = new THREE.SphereGeometry(0.045, 6, 4).scale(1, 0.35, 0.6).translate(0.05, 0.3, 0).rotateY(a);
    parts.push(flat(g, petal));
  }
  parts.push(flat(new THREE.SphereGeometry(0.028, 6, 4).translate(0, 0.31, 0), centre));
  const g = mergeGeometries(parts.map((p) => { const q = p.index ? p.toNonIndexed() : p; q.deleteAttribute("uv"); return q; }));
  const N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
  return g;
};
/** scatter instances over a ground function: (x,z) -> y, keep(x,z) -> density 0..1 */
export const scatter = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, count: number, area: [number, number, number, number],
  ground: (x: number, z: number) => number, keep: (x: number, z: number) => number, seed: number, scale: [number, number] = [0.8, 1.4], layer?: number) => {
  const r = rng(seed), m = new THREE.Matrix4(), list: THREE.Matrix4[] = [];
  for (let i = 0; i < count * 3 && list.length < count; i++) {
    const x = U(r, area[0], area[1]), z = U(r, area[2], area[3]);
    if (r() > keep(x, z)) continue;
    const s = U(r, scale[0], scale[1]);
    list.push(m.clone().compose(V(x, ground(x, z) - 0.02, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(U(r, -0.08, 0.08), r() * 6.28, U(r, -0.08, 0.08))), V(s, s * U(r, 0.8, 1.25), s)));
  }
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((x, i) => im.setMatrixAt(i, x));
  im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false;
  if (layer !== undefined) im.layers.set(layer);
  parent.add(im);
  return im;
};
