// 3D story props for "O Livro -1": the -1 book (opens on a hinge, glowing number), the knocked-out wolf (lying on its
// belly, fur in tufts, X eyes, tongue out) and the dagger stuck in its flank. Same vertex-colour two-tone look as the
// world, so they take the place's light, shadows and ink outlines.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V, U, lumpy, tube, paint, flat, col, noise3, fbm, vcol } from "./geo";
import { twoTone } from "./shade";
import { ctex, rng } from "./paint";
import { NOINK } from "./ink";

const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], cast = true) => {
  const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; return x;
};
const glowTex = () => ctex("propGlow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const add = (map: THREE.Texture, color: THREE.ColorRepresentation) =>
  new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });

// ---------------- the book ----------------
/** "-1" drawn as shapes (no font needed) centred at (cx, cy), height h */
const minusOne = (g: CanvasRenderingContext2D, cx: number, cy: number, h: number) => {
  const w = h * 0.1;
  g.fillRect(cx - h * 0.5, cy + h * 0.06 - w * 0.8, h * 0.4, w * 1.6);                                  // the dash
  g.beginPath();                                                                             // the 1
  g.moveTo(cx + h * 0.02, cy - h * 0.3); g.lineTo(cx + h * 0.16, cy - h * 0.5); g.lineTo(cx + h * 0.27, cy - h * 0.5);
  g.lineTo(cx + h * 0.27, cy + h * 0.5); g.lineTo(cx + h * 0.14, cy + h * 0.5); g.lineTo(cx + h * 0.14, cy - h * 0.3);
  g.lineTo(cx + h * 0.06, cy - h * 0.22); g.closePath(); g.fill();
};
const coverTex = () => ctex("bookCover", 512, 672, (g, r) => {
  g.fillStyle = "#6b3a2a"; g.fillRect(0, 0, 512, 672);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(40,16,10,.18)" : "rgba(160,96,70,.15)"; g.fillRect(r() * 512, r() * 672, 2 + r() * 4, 2 + r() * 4); }
  const gr = g.createRadialGradient(256, 336, 60, 256, 336, 420); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(20,6,4,.45)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 672);
  g.strokeStyle = "#d9a441"; g.lineWidth = 14; g.strokeRect(34, 34, 444, 604);
  g.lineWidth = 4; g.strokeRect(54, 54, 404, 564);
  g.fillStyle = "#d9a441"; for (const [x, y] of [[34, 34], [478, 34], [34, 638], [478, 638]]) { g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); }
  g.fillStyle = "#2e1812"; g.beginPath(); g.arc(256, 330, 150, 0, 7); g.fill();
  g.strokeStyle = "#d9a441"; g.lineWidth = 12; g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(256, 330, 128, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillStyle = "#d9a441"; g.beginPath(); g.arc(256 + Math.cos(a) * 172, 330 + Math.sin(a) * 172, 7, 0, 7); g.fill(); }
  g.fillStyle = "#4f8aa0"; minusOne(g, 256, 330, 190);
});
const numberTex = () => ctex("bookNumber", 512, 672, (g) => {
  g.shadowColor = "rgba(160,240,255,1)"; g.shadowBlur = 30;
  g.fillStyle = "#e8fcff"; minusOne(g, 256, 330, 190);
  g.shadowBlur = 0; g.strokeStyle = "rgba(160,240,255,.9)"; g.lineWidth = 6; g.beginPath(); g.arc(256, 330, 140, 0, 7); g.stroke();
});
const pageTex = (key: string, seed: number) => ctex(key, 512, 672, (g) => {
  const r = rng(seed);
  g.fillStyle = "#f2e6c8"; g.fillRect(0, 0, 512, 672);
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "rgba(120,90,50,.35)"); gr.addColorStop(0.12, "rgba(120,90,50,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 672);
  g.strokeStyle = "#5a3a22"; g.lineWidth = 5; g.lineCap = "round";
  for (let y = 90; y < 620; y += 34) {
    if (y > 250 && y < 420) continue;
    let x = 70; while (x < 450) { const w = 20 + r() * 60; g.beginPath(); g.moveTo(x, y); g.lineTo(Math.min(450, x + w), y + (r() - 0.5) * 3); g.stroke(); x += w + 14; }
  }
  g.strokeStyle = "#2f7fa0"; g.lineWidth = 6; g.beginPath(); g.arc(256, 335, 70, 0, 7); g.stroke();
  g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; g[i ? "lineTo" : "moveTo"](256 + Math.cos(a) * 58, 335 + Math.sin(a) * 58); } g.closePath(); g.stroke();
});
const edgeTex = () => ctex("bookEdge", 256, 32, (g) => {
  g.fillStyle = "#efe2c2"; g.fillRect(0, 0, 256, 32);
  g.strokeStyle = "rgba(140,110,70,.45)"; g.lineWidth = 1; for (let y = 2; y < 32; y += 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
});
const lamb = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
export type BookRig = { root: THREE.Group; cover: THREE.Group; number: THREE.Mesh; halo: THREE.Mesh; pageGlow: THREE.Mesh };
export const makeBook = (): BookRig => {
  const W = 0.22, D = 0.29, T = 0.008, P = 0.022, root = new THREE.Group();
  const leather = lamb({ color: "#6b3a2a" }), inside = lamb({ color: "#8a5236" });
  const back = mesh(new THREE.BoxGeometry(W, T, D), leather); back.position.y = T / 2; root.add(back);
  const edge = lamb({ map: edgeTex() }), page = lamb({ map: pageTex("pageR", 3) });
  const block = mesh(new THREE.BoxGeometry(W - 0.012, P, D - 0.014), [edge, edge, page, edge, edge, edge]); block.position.set(0.004, T + P / 2, 0); root.add(block);
  const spine = mesh(new THREE.CylinderGeometry(T + P / 2, T + P / 2, D, 12, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), leather); spine.position.set(-W / 2, T + P / 2, 0); root.add(spine);
  // front cover on a hinge along the spine (z axis at x = -W/2)
  const cover = new THREE.Group(); cover.position.set(-W / 2, T + P + T / 2, 0); root.add(cover);
  const coverTop = lamb({ map: coverTex() }), coverIn = lamb({ map: pageTex("pageL", 9) });
  const cv = mesh(new THREE.BoxGeometry(W, T, D), [leather, leather, coverTop, coverIn, leather, inside]); cv.position.x = W / 2; cv.receiveShadow = false; cover.add(cv);
  const number = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.98, D * 0.98).rotateX(-Math.PI / 2), add(numberTex(), "#bff6ff"));
  number.position.set(W / 2, T / 2 + 0.0015, 0); number.layers.set(NOINK); number.renderOrder = 8; cover.add(number);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), add(glowTex(), "#7fe0ff")); halo.position.set(0, 0.03, 0); (halo.material as THREE.MeshBasicMaterial).depthTest = false; halo.layers.set(NOINK); halo.renderOrder = 7; root.add(halo);
  const pageGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), add(glowTex(), "#dff8ff")); pageGlow.position.set(0, 0.12, 0); (pageGlow.material as THREE.MeshBasicMaterial).depthTest = false; pageGlow.layers.set(NOINK); pageGlow.renderOrder = 7; root.add(pageGlow);
  return { root, cover, number, halo, pageGlow };
};
export const poseBook = (b: BookRig, open: number, glow: number, cam: THREE.Camera) => {
  b.cover.rotation.z = Math.PI * Math.min(1, Math.max(0, open)) * 0.985;
  (b.number.material as THREE.MeshBasicMaterial).opacity = glow;
  b.halo.quaternion.copy(cam.quaternion); b.pageGlow.quaternion.copy(cam.quaternion);
  (b.halo.material as THREE.MeshBasicMaterial).opacity = 0.22 * glow * (1 - open);
  (b.pageGlow.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.min(1, open * 1.5);
};

// ---------------- the dagger ----------------
export type DaggerRig = { root: THREE.Group; glint: THREE.Mesh };
const starTex = () => ctex("glintStar", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 40); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#fff"; for (const [w, h] of [[6, 250], [250, 6]]) { g.beginPath(); g.ellipse(128, 128, w / 2, h / 2, 0, 0, 7); g.fill(); }
});
/** built along +y: blade tip at y = 0, pommel at the top (total 0.36 m) */
export const makeDagger = (): DaggerRig => {
  const root = new THREE.Group(), L = 0.22;
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(0.026, 0.05); shape.lineTo(0.022, L); shape.lineTo(-0.022, L); shape.lineTo(-0.026, 0.05); shape.closePath();
  const blade = new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 1 }).translate(0, 0, -0.002);
  paint(blade, (p, n) => (Math.abs(p.x) < 0.004 ? col("#f4f8ff") : n.z > 0.3 ? col("#c8d0dc") : col("#8f98a8")));
  const metal = twoTone(new THREE.MeshPhongMaterial({ vertexColors: true, specular: "#ffffff", shininess: 80 }));
  root.add(mesh(blade, metal));
  const guard = flat(new THREE.BoxGeometry(0.11, 0.018, 0.026), "#c99a3a"); root.add(mesh(guard, vcol()).translateY(L + 0.009));
  for (const sx of [-1, 1]) root.add(mesh(flat(new THREE.SphereGeometry(0.014, 10, 8), "#d9aa48"), vcol()).translateX(sx * 0.058).translateY(L + 0.009));
  const grip = new THREE.CylinderGeometry(0.014, 0.016, 0.1, 12, 6).translate(0, L + 0.068, 0);
  paint(grip, (p) => (Math.sin(p.y * 260) > 0.2 ? col("#4a2a1a") : col("#7a4a2e")));
  root.add(mesh(grip, vcol()));
  root.add(mesh(flat(new THREE.SphereGeometry(0.024, 14, 10), "#c99a3a"), vcol()).translateY(L + 0.13));
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), add(starTex(), "#ffffff")); glint.position.y = 0.12; glint.layers.set(NOINK); glint.renderOrder = 9; root.add(glint);
  return { root, glint };
};

// ---------------- the wolf (knocked out, lying on its belly, head on its paws) ----------------
export type WolfRig = { root: THREE.Group; dagger: DaggerRig; breathe: THREE.Group };
const FUR = { back: col("#4a4540"), side: col("#8a8276"), light: col("#cfc5b4"), belly: col("#efe8dc") };
const furColour = (p: THREE.Vector3, n: THREE.Vector3) => {
  // back dark, flanks grey, belly / chest / muzzle pale, a little mottling
  const up = p.y + 0.15 * n.y + 0.06 * fbm(p.x * 6, p.y * 6, p.z * 6);
  const pale = p.y < 0.17 || (p.x < -0.9 && p.y < 0.2) || (p.x < -0.45 && p.x > -0.7 && p.y < 0.32 && n.y < 0.2);
  const c = up > 0.5 ? FUR.back.clone().lerp(FUR.side, Math.max(0, 0.62 - up) * 6) : up > 0.3 ? FUR.side.clone().lerp(FUR.back, (up - 0.3) * 2.5) : FUR.side.clone().lerp(FUR.light, (0.3 - up) * 5);
  return pale ? c.lerp(FUR.belly, 0.75) : c;
};
export const makeWolf = (): WolfRig => {
  const root = new THREE.Group(), breathe = new THREE.Group(); root.add(breathe);
  const fur = vcol("wolfFur"), parts: THREE.BufferGeometry[] = [];
  const blob = (rad: number, seed: number, pos: THREE.Vector3, sc: THREE.Vector3, amp = 0.16) => {
    const g = lumpy(rad, seed, amp, 3, 2.2).scale(sc.x, sc.y, sc.z).translate(pos.x, pos.y, pos.z);
    g.computeVertexNormals(); paint(g, furColour); parts.push(g); breathe.add(mesh(g, fur));
  };
  blob(0.5, 401, V(0.05, 0.28, 0), V(1.18, 0.52, 0.62));          // torso
  blob(0.3, 402, V(-0.45, 0.32, 0), V(1, 1.0, 1.02));             // shoulders / chest
  blob(0.28, 403, V(0.5, 0.27, 0), V(1, 0.9, 1.1));               // haunches
  blob(0.17, 404, V(-0.62, 0.3, 0), V(1.2, 1.15, 1.25), 0.25);    // ruff
  // head resting on the ground, turned a little to the camera
  const head = new THREE.Group(); head.position.set(-0.86, 0.19, 0.06); head.rotation.set(0.1, -0.7, 0.1); root.add(head);
  const skull = lumpy(0.17, 405, 0.12, 3, 2).scale(1.15, 0.9, 0.95); skull.computeVertexNormals(); paint(skull, (p, n) => furColour(p.clone().add(V(-0.86, 0.19, 0)), n)); head.add(mesh(skull, fur));
  const snout = tube([V(-0.1, -0.02, 0), V(-0.22, -0.045, 0), V(-0.33, -0.06, 0)], 0.085, 0.04, 14, 8);
  paint(snout, (p, n) => (n.y < -0.2 ? FUR.belly : FUR.light.clone().lerp(FUR.side, 0.3 + 0.3 * n.y))); head.add(mesh(snout, fur));
  head.add(mesh(flat(new THREE.SphereGeometry(0.03, 12, 8).scale(1.1, 0.8, 1), "#1c1820"), vcol()).translateX(-0.34).translateY(-0.05));
  for (const z of [-0.08, 0.08]) {
    const ear = new THREE.ConeGeometry(0.055, 0.14, 10).translate(0, 0.07, 0); paint(ear, (p, n) => (n.x < -0.3 && Math.abs(p.z) < 0.03 ? col("#e8b8c0") : FUR.back));
    const e = mesh(ear, vcol()); e.position.set(0.02, 0.12, z); e.rotation.set(z > 0 ? 0.5 : -0.5, 0, 0.35); head.add(e);
  }
  // X eyes on the camera side (+z), tongue out of the side of the mouth
  for (const ex of [-0.07, 0.03]) for (const a of [0.7, -0.7]) {
    const bar = mesh(flat(new THREE.BoxGeometry(0.05, 0.011, 0.01), "#1c1820"), vcol(), false); bar.position.set(ex, 0.035, 0.135 - Math.abs(ex) * 0.2); bar.rotation.set(0, 0.25, a); head.add(bar);
  }
  const tongue = new THREE.CapsuleGeometry(0.022, 0.07, 6, 10).scale(1, 1, 0.45); paint(tongue, () => col("#e0607a"));
  const tg = mesh(tongue, vcol()); tg.position.set(-0.24, -0.095, 0.055); tg.rotation.set(0.3, 0, 1.2); head.add(tg);
  // legs: front pair stretched forward under the head, rear pair folded out to the camera side
  const leg = (pts: THREE.Vector3[], r0: number, r1: number) => { const g = tube(pts, r0, r1, 10, 10); paint(g, (p, n) => furColour(p, n).lerp(FUR.light, 0.25)); breathe.add(mesh(g, fur)); return pts[pts.length - 1]; };
  const paw = (p: THREE.Vector3) => breathe.add(mesh(paint(lumpy(0.055, 9, 0.1, 2, 2).scale(1.4, 0.6, 1.1), () => FUR.light.clone()), vcol()).translateX(p.x - 0.02).translateY(Math.max(0.03, p.y)).translateZ(p.z));
  paw(leg([V(-0.42, 0.25, 0.16), V(-0.62, 0.1, 0.2), V(-0.95, 0.05, 0.22)], 0.07, 0.045));
  paw(leg([V(-0.42, 0.25, -0.16), V(-0.64, 0.1, -0.12), V(-0.98, 0.05, -0.05)], 0.07, 0.045));
  paw(leg([V(0.48, 0.25, 0.2), V(0.36, 0.1, 0.42), V(0.12, 0.05, 0.5)], 0.09, 0.05));
  paw(leg([V(0.5, 0.22, -0.2), V(0.62, 0.08, -0.38), V(0.85, 0.05, -0.45)], 0.09, 0.05));
  // bushy tail curling round to the camera side
  const tailPts = [V(0.72, 0.3, 0), V(0.98, 0.2, 0.12), V(1.12, 0.1, 0.38), V(1.02, 0.07, 0.62)];
  const curve = new THREE.CatmullRomCurve3(tailPts);
  for (let i = 0; i <= 9; i++) {
    const t = i / 9, p = curve.getPointAt(t), rad = 0.11 * Math.sin(Math.PI * (0.15 + 0.8 * t)) + 0.03;
    const g = lumpy(rad, 420 + i, 0.3, 2, 3).translate(p.x, p.y, p.z); g.computeVertexNormals();
    paint(g, (q, n) => (t > 0.85 ? col("#2e2f3a") : furColour(q, n).lerp(FUR.back, 0.2))); breathe.add(mesh(g, fur));
  }
  // fur: small cones on the body surfaces, along the normal, swept back toward the tail
  const r = rng(77), cone = new THREE.ConeGeometry(0.04, 0.12, 6, 1).translate(0, 0.05, 0), up = V(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  const tufts: { m: THREE.Matrix4; c: THREE.Color }[] = [], pv = V(0, 0, 0), nv = V(0, 0, 0);
  for (const g0 of parts) {
    const g = mergeVertices(g0.clone().deleteAttribute("color").deleteAttribute("uv")); g.computeVertexNormals();
    const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i += 3) {
      if (r() < 0.45) continue;
      pv.fromBufferAttribute(P, i); nv.fromBufferAttribute(N, i);
      if (pv.y < 0.06) continue;
      const dir = nv.clone().add(V(1.4, -0.3, 0)).normalize();
      q.setFromUnitVectors(up, dir);
      const s = U(r, 0.7, 1.35);
      tufts.push({ m: m.clone().compose(pv.clone().addScaledVector(nv, -0.012), q, V(s, s * U(r, 0.8, 1.4), s)), c: furColour(pv, nv).multiplyScalar(U(r, 0.9, 1.05)) });
    }
  }
  const im = new THREE.InstancedMesh(paint(cone, (p) => col("#ffffff").multiplyScalar(0.7 + 4 * p.y)), vcol("wolfTuft"), tufts.length);
  tufts.forEach((t, i) => { im.setMatrixAt(i, t.m); im.setColorAt(i, t.c); });
  im.castShadow = true; im.receiveShadow = true; im.layers.set(NOINK); breathe.add(im);
  // the dagger in the flank (camera side), handle out and up
  const dagger = makeDagger();
  dagger.root.position.set(-0.12, 0.43, 0.2); dagger.root.quaternion.setFromUnitVectors(up, V(0.25, 0.75, 0.62).normalize());
  dagger.root.translateY(-0.07); breathe.add(dagger.root);
  void noise3;
  return { root, dagger, breathe };
};
export const poseWolf = (w: WolfRig, f: number, dagger: boolean, glint: number, cam: THREE.Camera) => {
  w.breathe.scale.set(1, 1, 1);
  w.dagger.root.visible = dagger;
  w.dagger.glint.quaternion.copy(cam.quaternion);
  w.dagger.glint.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), f * 0.05));
  (w.dagger.glint.material as THREE.MeshBasicMaterial).opacity = glint;
  w.dagger.glint.scale.setScalar(0.15 + 0.35 * glint);
  // the glint sits on the dagger's local axis: undo the parent rotation so it faces the lens
  const pq = new THREE.Quaternion(); w.dagger.root.getWorldQuaternion(pq);
  w.dagger.glint.quaternion.premultiply(pq.invert());
};
