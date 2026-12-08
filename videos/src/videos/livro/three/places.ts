// The five places of "O Livro -1", each its own little 3D world (only the shot's place is visible):
//   meadow   - forest edge at sunrise, the big oak André wakes under, flowers, a valley with the castle far away
//   road     - dirt road through wheat fields to the castle on its hill, windmill, cottages, fences, hay
//   trail    - a forest path between firs and oaks, ferns, roots, shafts of light through green haze
//   clearing - a dark clearing: mossy rocks, a fallen log, mushrooms, ferns all round (the wolf)
//   camp     - a clearing on the forest edge above the valley: fire ring, logs, the castle lit at night
//   chapel   - André's wake: an open coffin on a draped bier, candles, lilies and roses, pews, light from a high window
// Coordinates are local to each place (camera mostly looks towards -z); places sit far apart on the x axis.
import * as THREE from "three";
import { barkMat, Batch, V, U, R, at, fbm, noise3, paint, flat, col, vcol, lumpy, tube, oak, birch, fir, bush, rock, log, mushroom, fern,
  tuftGeo, flowerGeo, scatter, LEAF, Leaf } from "./geo";
import { rng, ctex, rep, facadeHD, roofHD, stoneHD } from "./paint";
import { NOINK } from "./ink";

/** where the 3D props lie (local place coordinates) */
export const BOOK_MEADOW: [number, number, number] = [1.15, 1.2, -0.35], BOOK_CAMP: [number, number, number] = [-1.0, 1.9, 0.5];
export type PlaceName = "meadow" | "road" | "trail" | "clearing" | "camp" | "chapel";
export const PLACE_X: Record<PlaceName, number> = { meadow: 0, road: 3000, trail: 6000, clearing: 9000, camp: 12000, chapel: 15000 };
export type Place = { name: PlaceName; group: THREE.Group; ground: (x: number, z: number) => number; anim: ((f: number, cam: THREE.Camera) => void)[] };

// ---------------- shared textures / materials ----------------
const grain = () => ctex("groundGrain", 512, 512, (g, r) => {
  g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 512, y = r() * 512, h = 4 + r() * 10, l = r();
    g.strokeStyle = l < 0.5 ? `rgba(60,70,40,${0.12 + r() * 0.15})` : `rgba(255,255,230,${0.12 + r() * 0.2})`;
    g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - h); g.stroke();
  }
});
const groundMat = () => vcol("ground", { map: rep(grain(), 1, 1) });
const glowTex = () => ctex("glow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const rayTex = () => ctex("ray", 128, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.25, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
  const h = g.createLinearGradient(0, 0, 128, 0); h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(0.5, "rgba(0,0,0,0)"); h.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = h; g.fillRect(0, 0, 128, 512);
});
const mistTex = () => ctex("mist", 512, 256, (g, r) => {
  for (let i = 0; i < 26; i++) {
    const x = 60 + r() * 392, y = 90 + r() * 80, rad = 40 + r() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  }
});
const flameTex = (k: number) => ctex("flame" + k, 128, 256, (g, r) => {
  const tongue = (cx: number, w: number, h: number, c0: string, c1: string) => {
    const gr = g.createLinearGradient(0, 250, 0, 250 - h); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.beginPath(); g.moveTo(cx - w, 250);
    g.bezierCurveTo(cx - w * 1.1, 250 - h * 0.45, cx - w * 0.2 + (r() - 0.5) * 20, 250 - h * 0.7, cx + (r() - 0.5) * 18, 250 - h);
    g.bezierCurveTo(cx + w * 0.3, 250 - h * 0.6, cx + w * 1.1, 250 - h * 0.4, cx + w, 250); g.fill();
  };
  tongue(64, 52, 200 + k * 12, "rgba(255,90,20,.95)", "rgba(255,60,10,0)");
  tongue(58 + k * 4, 36, 160, "rgba(255,170,40,1)", "rgba(255,120,30,0)");
  tongue(66, 22, 110, "rgba(255,240,170,1)", "rgba(255,210,90,0)");
});
const additive = (map: THREE.Texture, color: THREE.ColorRepresentation, opacity = 1) =>
  new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
const softMat = (map: THREE.Texture, color: THREE.ColorRepresentation, opacity = 1) =>
  new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, fog: true, side: THREE.DoubleSide });

// ---------------- ground: one big grid, dense near the middle ----------------
const groundMesh = (h: (x: number, z: number) => number, colour: (x: number, z: number, y: number) => THREE.Color, R0 = 900, n = 280) => {
  const g = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2);
  const P = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  const remap = (u: number) => Math.sign(u) * (0.12 * Math.abs(u) + 0.88 * Math.abs(u) ** 2.6) * R0;
  for (let i = 0; i < P.count; i++) {
    const x = remap(P.getX(i)), z = remap(P.getZ(i));
    P.setXYZ(i, x, h(x, z), z); uv.setXY(i, x / 2.5, z / 2.5);
  }
  g.computeVertexNormals();
  paint(g, (p) => colour(p.x, p.z, p.y));
  const m = new THREE.Mesh(g, groundMat()); m.receiveShadow = true; m.frustumCulled = false;
  return m;
};
const C = (h: string) => new THREE.Color(h);
const lerpC = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
/** distance from (x,z) to a polyline */
const distPath = (pts: [number, number][], x: number, z: number) => {
  let d = 1e9;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return d;
};

// ---------------- distant scenery ----------------
const mountains = (b: Batch, list: [number, number, number, number][], snow = true) => {
  list.forEach(([x, z, rad, hgt], i) => {
    let g: THREE.BufferGeometry = new THREE.ConeGeometry(rad, hgt, 40, 14);
    g.deleteAttribute("uv"); g.deleteAttribute("normal");
    const P = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < P.count; k++) {
      const px = P.getX(k), py = P.getY(k), pz = P.getZ(k), a = Math.atan2(pz, px), t = (py + hgt / 2) / hgt;
      const ridge = 1 + 0.28 * fbm(Math.cos(a) * 2 + i, t * 3, Math.sin(a) * 2, 4);
      P.setXYZ(k, px * ridge, py + 0.06 * hgt * noise3(px * 0.05, pz * 0.05, i), pz * ridge);
    }
    g.computeVertexNormals();
    const rockC = C("#6d7690"), dark = C("#4b5470"), snowC = C("#f4f6fb"), grass = C("#5a7a5a");
    paint(g, (p, n) => {
      const t = (p.y + hgt / 2) / hgt, sn = t + 0.12 * fbm(p.x * 0.04, p.y * 0.04, p.z * 0.04) + 0.1 * n.y;
      if (snow && sn > 0.68) return snowC;
      if (t < 0.25) return lerpC(grass, rockC, t * 4);
      return lerpC(dark, rockC, 0.5 + 0.5 * n.y);
    });
    b.add(g, vcol(), at(x, hgt / 2 - 6, z));
  });
};
/** far forest: masses of small dark firs along a band */
const treeLine = (parent: THREE.Group, h: (x: number, z: number) => number, area: [number, number, number, number], n: number, seed: number, pal: Leaf = LEAF.fir) => {
  const g = new THREE.ConeGeometry(1, 3, 7, 1).translate(0, 1.5, 0);
  paint(g, (p) => lerpC(C(pal.dark), C(pal.mid), p.y / 3 * 0.8));
  return scatter(parent, g, vcol(), n, area, h, () => 1, seed, [2.2, 4.2]);
};
const castle = (b: Batch, x: number, y: number, z: number, s: number, roof = "#b8423a") => {
  const stone = (g: THREE.BufferGeometry) => paint(g, (p, n) => lerpC(C("#9d978f"), C("#d8d1c4"), 0.55 + 0.3 * n.y + 0.25 * noise3(p.x * 0.6, p.y * 0.6, p.z * 0.6)));
  const roofP = (g: THREE.BufferGeometry, c = roof) => paint(g, (p) => lerpC(C(c), C("#3a1a18"), 0.15 + 0.15 * noise3(p.x, p.y * 3, p.z)));
  const box = (w: number, h: number, d: number, px: number, py: number, pz: number) => b.add(stone(new THREE.BoxGeometry(w, h, d, 2, 2, 2)), vcol(), at(x + px * s, y + (py + h / 2) * s, z + pz * s, 0, s));
  const tower = (px: number, pz: number, r: number, h: number, rc = roof) => {
    b.add(stone(new THREE.CylinderGeometry(r, r * 1.08, h, 20)), vcol(), at(x + px * s, y + h / 2 * s, z + pz * s, 0, s));
    b.add(stone(new THREE.CylinderGeometry(r * 1.18, r * 1.18, 1.2, 20)), vcol(), at(x + px * s, y + (h + 0.6) * s, z + pz * s, 0, s));
    b.add(roofP(new THREE.ConeGeometry(r * 1.35, r * 2.6, 20), rc), vcol(), at(x + px * s, y + (h + 1.2 + r * 1.3) * s, z + pz * s, 0, s));
  };
  // curtain walls with merlons
  const walls: [number, number, number, number][] = [[-12, -10, 12, -10], [12, -10, 12, 10], [12, 10, -12, 10], [-12, 10, -12, -10]];
  for (const [ax, az, bx, bz] of walls) {
    const L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax);
    b.add(stone(new THREE.BoxGeometry(L, 7, 1.6, 6, 2, 1)), vcol(), at(x + (ax + bx) / 2 * s, y + 3.5 * s, z + (az + bz) / 2 * s, ry, s));
    for (let k = 0; k < L / 1.6; k++) {
      const t = (k + 0.5) / (L / 1.6);
      b.add(stone(new THREE.BoxGeometry(0.8, 0.9, 1.6)), vcol(), at(x + (ax + (bx - ax) * t) * s, y + 7.45 * s, z + (az + (bz - az) * t) * s, ry, s));
    }
  }
  b.add(stone(new THREE.BoxGeometry(28, 10, 24, 4, 2, 4)), vcol(), at(x, y - 4.6 * s, z, 0, s));
  box(9, 15, 8, 0, 0, -1);
  for (let k = 0; k < 6; k++) b.add(stone(new THREE.BoxGeometry(1, 1, 8.2)), vcol(), at(x + (-4 + k * 1.6) * s, y + 15.5 * s, z - 1 * s, 0, s));
  tower(-12, -10, 2.4, 11); tower(12, -10, 2.4, 11); tower(-12, 10, 2.4, 10); tower(12, 10, 2.4, 10);
  tower(3, -3, 1.8, 20, "#3e5a9a");
  box(5, 9, 3, 0, 0, 10.6);
  b.add(flat(new THREE.BoxGeometry(2.4, 3.6, 0.3), "#3a2a20"), vcol(), at(x, y + 1.8 * s, z + 12.15 * s, 0, s));
};
const flags = (parent: THREE.Group, list: [number, number, number, string][]) => {
  const meshes: THREE.Mesh[] = [];
  for (const [x, y, z, c] of list) {
    parent.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6).translate(0, 1.5, 0), vcol()).translateX(x).translateY(y).translateZ(z));
    const g = new THREE.PlaneGeometry(2.4, 1.3, 8, 1).translate(1.2, 2.3, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: true }));
    m.position.set(x, y, z); m.layers.set(NOINK); parent.add(m); meshes.push(m);
  }
  return (f: number) => meshes.forEach((m, i) => {
    const P = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < P.count; k++) { const u = P.getX(k); P.setZ(k, Math.sin(u * 2.2 - f * 0.25 + i) * 0.22 * (u / 2.4)); }
    P.needsUpdate = true;
  });
};
const cottage = (b: Batch, x: number, y: number, z: number, ry: number, seed: number) => {
  const r = rng(seed), w = U(r, 5, 7), d = U(r, 4, 5), h = U(r, 3, 3.6);
  const facM = vcol("facade" + seed, { map: facadeHD("cot" + seed, w, h, { wall: ["#efe4cc", "#e8d8b8", "#f2e8d4"][seed % 3], shutter: ["#3e6a9a", "#8a3a2a", "#3f7a4a"][seed % 3], door: true, timber: seed % 2 === 0 }) });
  const walls = new THREE.BoxGeometry(w, h, d); b.add(walls, facM, at(x, y + h / 2, z, ry));
  const roofShape = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.5, 0), new THREE.Vector2(w / 2 + 0.5, 0), new THREE.Vector2(0, 2.6)]);
  const roof = new THREE.ExtrudeGeometry(roofShape, { depth: d + 1, bevelEnabled: false }).translate(0, 0, -(d + 1) / 2);
  paint(roof, (p) => lerpC(C("#b88a4a"), C("#7a5a2a"), 0.3 + 0.4 * noise3(p.x * 2, p.y * 6, p.z * 2)));
  b.add(roof, vcol(), new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + h, z));
  b.add(flat(new THREE.BoxGeometry(0.7, 2.2, 0.7), "#8a7a6a"), vcol(), at(x + Math.cos(ry) * w * 0.3, y + h + 1.6, z - Math.sin(ry) * w * 0.3));
};
const fence = (b: Batch, h: (x: number, z: number) => number, pts: [number, number][]) => {
  const wood = (g: THREE.BufferGeometry) => paint(g, (p) => lerpC(C("#6a4a30"), C("#a07a52"), 0.5 + 0.5 * noise3(p.x * 3, p.y * 3, p.z * 3)));
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2.5), ry = -Math.atan2(bz - az, bx - ax);
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; b.add(wood(new THREE.BoxGeometry(0.16, 1.2, 0.16)), vcol(), at(x, h(x, z) + 0.6, z, ry + k)); }
    for (const yy of [0.45, 0.9]) b.add(wood(new THREE.BoxGeometry(L, 0.1, 0.07)), vcol(), at((ax + bx) / 2, h((ax + bx) / 2, (az + bz) / 2) + yy, (az + bz) / 2, ry));
  }
};
const hay = (b: Batch, x: number, y: number, z: number, ry: number) => {
  const g = new THREE.CylinderGeometry(0.75, 0.75, 1.2, 20, 1).rotateZ(Math.PI / 2);
  paint(g, (p, n) => Math.abs(n.x) > 0.7 ? lerpC(C("#c8a24a"), C("#e8cc78"), 0.5 + 0.5 * Math.sin(Math.hypot(p.y, p.z) * 18)) : lerpC(C("#b8903e"), C("#e4c676"), 0.5 + 0.5 * noise3(p.x * 4, p.y * 9, p.z * 9)));
  b.add(g, vcol(), at(x, y + 0.72, z, ry));
};
const windmill = (b: Batch, parent: THREE.Group, x: number, y: number, z: number) => {
  const body = new THREE.CylinderGeometry(1.5, 2.4, 9, 16);
  paint(body, (p) => lerpC(C("#d8ccb6"), C("#efe6d4"), 0.5 + 0.4 * noise3(p.x, p.y, p.z)));
  b.add(body, vcol(), at(x, y + 4.5, z));
  b.add(flat(new THREE.ConeGeometry(2.1, 2.6, 16), "#8a4a32"), vcol(), at(x, y + 10.3, z));
  const sails = new THREE.Group(); sails.position.set(x, y + 9.4, z + 2.0);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(flat(new THREE.BoxGeometry(0.18, 7, 0.18).translate(0, 3.5, 0), "#5a3a24"), vcol()); arm.add(spar);
    const cloth = new THREE.Mesh(flat(new THREE.BoxGeometry(1.4, 5.2, 0.05).translate(0.8, 4.2, 0), "#f2ead8"), vcol()); arm.add(cloth);
    sails.add(arm);
  }
  sails.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  parent.add(sails);
  return (f: number) => { sails.rotation.z = -f * 0.012; };
};
const rays = (parent: THREE.Group, list: [number, number, number, number, number][], color: string, op: number) => {
  // [x, y, z, width, length]: slanted shafts of light (unlit, additive, no outline)
  const ms: THREE.Mesh[] = [];
  list.forEach(([x, y, z, w, l], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), additive(rayTex(), color, op * (0.7 + 0.3 * (i % 3) / 2)));
    m.position.set(x, y, z); m.rotation.set(0, 0.3 * (i % 2 ? 1 : -1), -0.38); m.layers.set(NOINK); m.renderOrder = 5; parent.add(m); ms.push(m);
  });
  return (f: number, cam: THREE.Camera) => ms.forEach((m, i) => {
    // face the camera around the shaft's own axis, breathe a little
    const yaw = Math.atan2(cam.position.x - m.parent!.position.x - m.position.x, cam.position.z - m.position.z);
    m.rotation.set(0, yaw, -0.38);
    (m.material as THREE.MeshBasicMaterial).opacity = op * (0.75 + 0.25 * Math.sin(f * 0.05 + i * 1.7));
  });
};
const motes = (parent: THREE.Group, c: THREE.Vector3, spread: [number, number, number], n: number, color: string, size: number, seed: number) => {
  const r = rng(seed), ms: { m: THREE.Mesh; p: THREE.Vector3; ph: number }[] = [];
  const mat = additive(glowTex(), color, 0.9);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); m.layers.set(NOINK); m.renderOrder = 6;
    const p = V(c.x + U(r, -1, 1) * spread[0], c.y + U(r, 0, 1) * spread[1], c.z + U(r, -1, 1) * spread[2]);
    parent.add(m); ms.push({ m, p, ph: r() * 100 });
  }
  return (f: number, cam: THREE.Camera) => ms.forEach(({ m, p, ph }) => {
    m.position.set(p.x + Math.sin(f * 0.03 + ph) * 0.4, p.y + Math.sin(f * 0.021 + ph * 2) * 0.3, p.z + Math.cos(f * 0.027 + ph) * 0.4);
    m.quaternion.copy(cam.quaternion);
    const s = 0.6 + 0.4 * Math.sin(f * 0.15 + ph * 3); m.scale.setScalar(Math.max(0.15, s));
  });
};
const mist = (parent: THREE.Group, list: [number, number, number, number][], color: string, op: number) => {
  const ms: THREE.Mesh[] = [];
  list.forEach(([x, y, z, w], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), softMat(mistTex(), color, op)); m.position.set(x, y, z); m.layers.set(NOINK); m.renderOrder = 4; parent.add(m); ms.push(m);
    void i;
  });
  return (f: number, cam: THREE.Camera) => ms.forEach((m, i) => { m.lookAt(cam.position.x, m.position.y, cam.position.z); void f; void i; });
};
const grassMat = () => vcol("grassBlades", { side: THREE.DoubleSide });

// ================= MEADOW: forest edge at sunrise =================
const meadow = (): Place => {
  const G = new THREE.Group(), b = new Batch(), soft = new Batch(), anim: Place["anim"] = [];
  const h = (x: number, z: number) => {
    const roll = 0.5 * fbm(x * 0.04, 0, z * 0.04), far = Math.max(0, -z - 70) * 0.11 * (0.6 + 0.4 * noise3(x * 0.01, 0, z * 0.01));
    const bowl = x > 20 ? -Math.min(14, (x - 20) * 0.18) * Math.max(0, Math.min(1, (-z - 10) / 40)) : 0; // valley falls away to the right
    return roll + far + bowl - Math.max(0, Math.hypot(x, z) < 3 ? 0 : 0);
  };
  G.add(groundMesh(h, (x, z, y) => {
    const n = fbm(x * 0.08, 0, z * 0.08), base = lerpC(C("#4f8f36"), C("#8cc455"), 0.5 + n);
    const flowersPatch = noise3(x * 0.05 + 9, 0, z * 0.05) > 0.35 ? 0.35 : 0;
    const under = Math.hypot(x, z) < 6 ? (1 - Math.hypot(x, z) / 6) * 0.45 : 0; // shade-rich soil under the oak
    let c = lerpC(base, C("#d8d070"), flowersPatch);
    c = lerpC(c, C("#5a6a2a"), under);
    if (y > 6) c = lerpC(c, C("#5c8a4a"), (y - 6) / 20);
    return c;
  }));
  // the big oak (0,0,0) - André leans on its camera side
  oak(b, 0, h(0, 0), 0, 1.35, 7, LEAF.oak, { trunkH: 3.4, spread: 1.25 });
  // forest edge behind and to the left
  const r = rng(5);
  for (let i = 0; i < 70; i++) {
    const x = U(r, -90, 25), z = U(r, -70, -18) - (x < -20 ? U(r, 0, 1) * (x + 20) * -0.6 : 0);
    if (x < -14 && z > -30 && r() < 0.5) continue;
    const k = r();
    if (k < 0.45) fir(b, x, h(x, z), z, U(r, 1.0, 1.4), 100 + i);
    else if (k < 0.75) oak(b, x, h(x, z), z, U(r, 1.0, 1.4), 200 + i, r() < 0.5 ? LEAF.oak : LEAF.oak2);
    else birch(b, x, h(x, z), z, U(r, 1.0, 1.3), 300 + i);
  }
  for (let i = 0; i < 40; i++) { const x = U(r, -60, -12), z = U(r, -18, 30); if (Math.hypot(x, z) > 14) (r() < 0.5 ? fir : oak)(b, x, h(x, z), z, U(r, 1.0, 1.5), 400 + i); }
  for (let i = 0; i < 14; i++) { const x = U(r, -25, 18), z = U(r, -16, 6); if (Math.hypot(x, z) > 5) bush(b, x, h(x, z), z, U(r, 0.8, 1.4), 500 + i, LEAF.oak2, r() < 0.3); }
  rock(b, 3.2, h(3.2, 1.5), 1.5, 0.55, 3); rock(b, -2.6, h(-2.6, 2.2), 2.2, 0.35, 4); rock(b, 6, h(6, -4), -4, 0.9, 5, 0.6);
  // the valley: far forest, a castle on a hill, mountains
  treeLine(G, h, [-200, 260, -260, -90], 1400, 11);
  castle(b, 120, h(120, -210) - 1, -210, 0.9);
  mountains(b, [[-160, -520, 140, 190], [40, -560, 170, 240], [230, -500, 130, 170], [380, -600, 190, 260], [-360, -600, 160, 200]]);
  anim.push(flags(G, [[120 + 2.7, h(120, -210) + 26, -212.7, "#c23a34"]]));
  // ground cover
  scatter(G, tuftGeo(), grassMat(), 9000, [-14, 18, -14, 16], h, (x, z) => (Math.hypot(x, z) < 1.0 || Math.hypot(x - BOOK_MEADOW[0] - 0.15, z - BOOK_MEADOW[1] - 0.35) < 1.0 ? 0 : 0.9), 21, [0.9, 1.6], NOINK);
  scatter(G, tuftGeo(), grassMat(), 900, [0, 2.4, 0, 2.8], h, (x, z) => { const d = Math.hypot(x - BOOK_MEADOW[0] - 0.15, z - BOOK_MEADOW[1] - 0.35); return d < 1.0 && Math.hypot(x - BOOK_MEADOW[0], z - BOOK_MEADOW[1]) > 0.22 ? 1 : 0; }, 24, [0.3, 0.5], NOINK);
  scatter(G, tuftGeo(["#3a6a28", "#6fa040", "#c8e078"]), grassMat(), 7000, [-40, 60, -60, 30], h, (x, z) => (Math.abs(x) < 14 && z > -14 && z < 16 ? 0 : 0.8), 22, [1.2, 2.0], NOINK);
  for (const [c, n, s] of [["#f8f4ea", 900, 31], ["#f4d24a", 700, 32], ["#e98fb4", 450, 33], ["#8fb4f4", 350, 34]] as const)
    scatter(G, flowerGeo(c), grassMat(), n, [-16, 22, -24, 16], h, (x, z) => (Math.hypot(x - BOOK_MEADOW[0] - 0.15, z - BOOK_MEADOW[1] - 0.35) < 1.1 ? 0 : 0.3 + 0.7 * Math.max(0, noise3(x * 0.15 + s, 0, z * 0.15))), s, [0.9, 1.3], NOINK);
  for (let i = 0; i < 12; i++) { const x = U(r, -10, 6), z = U(r, -8, 4); if (Math.hypot(x, z) > 2.5) fern(soft, x, h(x, z), z, U(r, 0.6, 0.9), 600 + i); }
  anim.push(mist(G, [[60, h(60, -80) + 2, -80, 120], [140, 2, -140, 160], [-20, h(-20, -60) + 1.5, -60, 90], [220, 0, -230, 220]], "#fff1dc", 0.55));
  anim.push(motes(G, V(0, 0.3, 1), [6, 3, 5], 26, "#ffe7a8", 0.07, 3));
  b.build(G); soft.build(G, false, NOINK);
  return { name: "meadow", group: G, ground: h, anim };
};

// ================= ROAD: wheat fields, castle hill, windmill, cottages =================
const ROAD: [number, number][] = [[2, 40], [1, 14], [-1, 0], [0.5, -14], [4, -30], [3, -48], [-2, -66], [-1, -86]];
const road = (): Place => {
  const G = new THREE.Group(), b = new Batch(), anim: Place["anim"] = [];
  const h = (x: number, z: number) => {
    const roll = 0.7 * fbm(x * 0.03, 1, z * 0.03), hill = 26 * Math.exp(-(((x + 2) / 42) ** 2 + ((z + 110) / 36) ** 2));
    const far = Math.max(0, -z - 160) * 0.12;
    const dr = distPath(ROAD, x, z);
    return roll + hill + far - (dr < 2.2 ? 0.08 * (1 - dr / 2.2) : 0);
  };
  const field = (x: number, z: number) => { // checkerboard of wheat / green / ploughed strips
    const k = Math.floor((x + z * 0.35) / 24) + Math.floor((z - x * 0.2) / 30) * 3;
    return ((k % 4) + 4) % 4;
  };
  const FR: [number, number][] = [[4.5, 30], [4, 14], [3.6, 2], [5, -10], [8, -22]], FL: [number, number][] = [[-3.8, 26], [-3.6, 10], [-4.2, -4], [-5, -14]];
  // x of a fence line at depth z (clamped to its ends)
  const fx = (pts: [number, number][], z: number) => {
    if (z >= pts[0][1]) return pts[0][0];
    for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; if (z >= bz) return ax + (bx - ax) * (az - z) / (az - bz); }
    return pts[pts.length - 1][0];
  };
  // wheat only grows inside the fenced fields, never between the fences and the road
  const fenced = (x: number, z: number) => distPath(ROAD, x, z) > 2.8 && (x > 0 ? x > fx(FR, z) + 0.7 : x < fx(FL, z) - 0.7);
  G.add(groundMesh(h, (x, z, y) => {
    const dr = distPath(ROAD, x, z), n = fbm(x * 0.1, 3, z * 0.1);
    if (dr < 1.9) return lerpC(C("#b08a5c"), C("#d6b484"), 0.5 + n + (dr < 0.5 ? -0.2 : 0));
    if (dr < 2.6) return lerpC(C("#8c9a4a"), C("#b8a46a"), 0.5 + n);
    if (!fenced(x, z)) return lerpC(C("#5f9a3c"), C("#8cc45a"), 0.5 + n);
    const fk = field(x, z);
    const base = fk === 0 || fk === 2 ? lerpC(C("#c8a24a"), C("#ecd07a"), 0.5 + n) : fk === 1 ? lerpC(C("#5f9a3c"), C("#8cc45a"), 0.5 + n) : lerpC(C("#7a6040"), C("#9a7c52"), 0.5 + n);
    return y > 18 ? lerpC(base, C("#6f9a4a"), 0.5) : base;
  }));
  castle(b, -2, h(-2, -110) - 0.5, -110, 1.25);
  anim.push(flags(G, [[-2 + 3 * 1.25, h(-2, -110) + 33, -113.7, "#c23a34"], [-2 - 15, h(-2, -110) + 16, -122.5, "#2f5aa8"], [-2 + 15, h(-2, -110) + 16, -122.5, "#2f5aa8"]]));
  anim.push(windmill(b, G, 34, h(34, -60), -60));
  cottage(b, 12, h(12, -8), -8, -0.4, 1); cottage(b, -12, h(-12, -18), -18, 0.5, 2); cottage(b, 16, h(16, -26), -26, -0.2, 3);
  fence(b, h, FR); fence(b, h, FL);
  for (const [x, z, ry] of [[9, 12, 0.3], [11, 15, 1.2], [-9, 4, 0.8], [22, -6, 0.1]] as const) hay(b, x, h(x, z), z, ry);
  const r = rng(8);
  for (let i = 0; i < 26; i++) { const x = U(r, -70, 70), z = U(r, -80, 30); if (distPath(ROAD, x, z) > 8 && Math.hypot(x - 12, z + 8) > 8 && Math.hypot(x + 12, z + 18) > 8) oak(b, x, h(x, z), z, U(r, 0.9, 1.3), 700 + i, r() < 0.3 ? LEAF.autumn : LEAF.oak); }
  for (let i = 0; i < 16; i++) { const x = U(r, -20, 20), z = U(r, -40, 30); if (distPath(ROAD, x, z) > 4.5) bush(b, x, h(x, z), z, U(r, 0.8, 1.3), 800 + i, LEAF.oak2, r() < 0.4); }
  treeLine(G, h, [-260, 260, -330, -150], 1300, 12, LEAF.forest);
  mountains(b, [[-200, -520, 150, 210], [60, -600, 190, 280], [260, -540, 150, 200]]);
  // wheat and grass cover
  scatter(G, tuftGeo(["#8a6a2a", "#d4ac4a", "#f4dc8a"]), grassMat(), 14000, [-40, 40, -60, 40], h, (x, z) => (!fenced(x, z) ? 0 : field(x, z) % 2 === 0 ? 1 : 0.05), 41, [1.6, 2.4], NOINK);
  scatter(G, tuftGeo(), grassMat(), 6000, [-30, 30, -50, 40], h, (x, z) => { const d = distPath(ROAD, x, z); return d < 1.6 ? 0.05 : !fenced(x, z) ? 0.7 : field(x, z) === 1 ? 0.8 : 0; }, 42, [0.9, 1.5], NOINK);
  for (const [c, n, s] of [["#e84a3a", 600, 51], ["#f8f4ea", 300, 52], ["#8fb4f4", 200, 53]] as const)
    scatter(G, flowerGeo(c, "#2a2a2a"), grassMat(), n, [-20, 20, -40, 30], h, (x, z) => (distPath(ROAD, x, z) > 2.4 ? 0.6 : 0), s, [1, 1.3], NOINK);
  b.build(G);
  return { name: "road", group: G, ground: h, anim };
};

// ================= TRAIL: forest path, shafts of light =================
const TRAIL: [number, number][] = [[0, 30], [0.5, 10], [-1.5, 0], [0, -10], [3, -22], [2, -36], [-2, -52], [-1, -70]];
const trail = (): Place => {
  const G = new THREE.Group(), b = new Batch(), soft = new Batch(), anim: Place["anim"] = [];
  const h = (x: number, z: number) => 0.6 * fbm(x * 0.06, 5, z * 0.06) + Math.abs(x) * 0.02 - (distPath(TRAIL, x, z) < 1.4 ? 0.06 : 0);
  G.add(groundMesh(h, (x, z) => {
    const d = distPath(TRAIL, x, z), n = fbm(x * 0.15, 2, z * 0.15);
    if (d < 1.3) return lerpC(C("#7a5a3a"), C("#a8845a"), 0.5 + n);
    const litter = noise3(x * 0.3, 0, z * 0.3) > 0.2;
    return litter ? lerpC(C("#6a5a2a"), C("#9a7a3a"), 0.5 + n) : lerpC(C("#2f5a26"), C("#5f8a34"), 0.5 + n);
  }));
  const r = rng(13);
  for (let i = 0; i < 150; i++) {
    const x = U(r, -45, 45), z = U(r, -110, 26), d = distPath(TRAIL, x, z);
    if (d < 3.2) continue;
    const k = r();
    if (k < 0.5) fir(b, x, h(x, z), z, U(r, 1.1, 1.6), 900 + i);
    else if (k < 0.85) oak(b, x, h(x, z), z, U(r, 1.1, 1.6), 1000 + i, LEAF.forest, { trunkH: U(r, 4, 5.5) });
    else birch(b, x, h(x, z), z, U(r, 1.1, 1.4), 1100 + i);
  }
  for (let i = 0; i < 40; i++) { const x = U(r, -14, 14), z = U(r, -40, 20), d = distPath(TRAIL, x, z); if (d > 2) (r() < 0.5 ? rock : (bb: Batch, xx: number, yy: number, zz: number, s: number, sd: number) => bush(bb, xx, yy, zz, s, sd, LEAF.forest))(b, x, h(x, z), z, U(r, 0.4, 1.1), 1200 + i); }
  // roots across the path and a few logs
  for (const z of [6, -3, -15]) { const x = 0; b.add(paint(tube([V(x - 3, h(x - 3, z) - 0.02, z + 0.3), V(x, h(x, z) + 0.1, z), V(x + 3, h(x + 3, z) - 0.02, z - 0.4)], 0.12, 0.08, 8, 10, 0.1), (q) => lerpC(C("#5a3c26"), C("#9a7452"), 0.5 + noise3(q.x * 3, q.y * 3, q.z * 3))), barkMat()); }
  log(b, V(-6, h(-6, -6) + 0.35, -6), V(-3.5, h(-3.5, -9) + 0.35, -9), 0.38, 3);
  for (let i = 0; i < 60; i++) { const x = U(r, -12, 12), z = U(r, -40, 20); if (distPath(TRAIL, x, z) > 1.6) fern(soft, x, h(x, z), z, U(r, 0.7, 1.2), 1300 + i); }
  for (let i = 0; i < 14; i++) { const x = U(r, -6, 6), z = U(r, -20, 12); if (distPath(TRAIL, x, z) > 1.7) mushroom(b, x, h(x, z), z, U(r, 0.6, 1.0), 1400 + i, r() < 0.6); }
  scatter(G, tuftGeo(["#1f3f1a", "#3f7a2a", "#8fc054"]), grassMat(), 9000, [-18, 18, -50, 26], h, (x, z) => (distPath(TRAIL, x, z) < 1.2 ? 0.08 : 0.85), 61, [0.9, 1.7], NOINK);
  scatter(G, flowerGeo("#f8f4ea", "#f4c430"), grassMat(), 400, [-10, 10, -30, 20], h, (x, z) => (distPath(TRAIL, x, z) > 1.5 ? 0.5 : 0), 62, [0.8, 1.1], NOINK);
  anim.push(rays(G, [[-3, 7, -8, 2.4, 18], [4, 8, -16, 3.2, 20], [1, 7, -26, 2.6, 18], [-5, 8, -34, 3.0, 20], [6, 6, -2, 1.8, 14]], "#fff0b8", 0.22));
  anim.push(motes(G, V(0, 0.5, 0), [5, 4, 14], 40, "#fff4c4", 0.06, 7));
  b.build(G); soft.build(G, false, NOINK);
  return { name: "trail", group: G, ground: h, anim };
};

// ================= CLEARING: where the wolf lies =================
const clearing = (): Place => {
  const G = new THREE.Group(), b = new Batch(), soft = new Batch(), anim: Place["anim"] = [];
  const h = (x: number, z: number) => 0.45 * fbm(x * 0.08, 9, z * 0.08) + Math.max(0, Math.hypot(x, z) - 12) * 0.05;
  G.add(groundMesh(h, (x, z) => {
    const d = Math.hypot(x, z), n = fbm(x * 0.2, 4, z * 0.2);
    const moss = lerpC(C("#355f28"), C("#6f9a3a"), 0.5 + n);
    const litter = lerpC(C("#5a4a2a"), C("#8a6a3a"), 0.5 + n);
    return d < 3.5 ? lerpC(litter, moss, 0.35 + 0.3 * n) : noise3(x * 0.4, 1, z * 0.4) > 0.25 ? litter : moss;
  }));
  const r = rng(21);
  for (let i = 0; i < 120; i++) {
    const a = r() * 6.28, d = U(r, 11, 60), x = Math.cos(a) * d, z = Math.sin(a) * d - 4;
    if (z > 10 && Math.abs(x) < 10) continue; // keep the camera side open
    r() < 0.55 ? fir(b, x, h(x, z), z, U(r, 1.2, 1.8), 1500 + i, LEAF.fir) : oak(b, x, h(x, z), z, U(r, 1.1, 1.6), 1600 + i, LEAF.forest, { trunkH: U(r, 4.5, 6) });
  }
  log(b, V(-5.5, h(-5.5, -3.5) + 0.45, -3.5), V(-0.5, h(-0.5, -5.6) + 0.45, -5.6), 0.5, 9);
  rock(b, 4.2, h(4.2, -2.5), -2.5, 1.1, 21, 0.7, 0.7); rock(b, 5.3, h(5.3, -1.2), -1.2, 0.6, 22, 0.6); rock(b, -6.5, h(-6.5, 1.5), 1.5, 0.8, 23, 0.6);
  rock(b, 1.5, h(1.5, -7), -7, 1.4, 24, 0.7, 0.75); rock(b, -3, h(-3, 4), 4, 0.35, 25, 0.5);
  for (let i = 0; i < 9; i++) { const x = U(r, -7, -1), z = U(r, -5.2, -2.5); mushroom(b, x, h(x, z), z, U(r, 0.6, 1.1), 1700 + i, i % 3 !== 0); }
  for (let i = 0; i < 6; i++) { const x = U(r, 3, 6), z = U(r, -3.5, 0.5); mushroom(b, x, h(x, z), z, U(r, 0.5, 0.9), 1750 + i, false); }
  for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = U(r, 4.5, 14), x = Math.cos(a) * d, z = Math.sin(a) * d - 2; if (!(z > 3 && Math.abs(x) < 4)) fern(soft, x, h(x, z), z, U(r, 0.8, 1.4), 1800 + i); }
  for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = U(r, 7, 12), x = Math.cos(a) * d, z = Math.sin(a) * d - 3; if (!(z > 4 && Math.abs(x) < 5)) bush(b, x, h(x, z), z, U(r, 0.9, 1.4), 1900 + i, LEAF.forest, r() < 0.5); }
  scatter(G, tuftGeo(["#1f3f1a", "#3f7a2a", "#8fc054"]), grassMat(), 7000, [-16, 16, -16, 14], h, (x, z) => (x > -1.8 && x < 1.4 && z > -0.8 && z < 3.2 ? 0 : Math.hypot(x, z) < 2.6 ? 0.15 : 0.8), 71, [0.9, 1.6], NOINK);
  scatter(G, tuftGeo(["#1f3f1a", "#3f7a2a", "#8fc054"]), grassMat(), 700, [-1.8, 1.4, -0.8, 3.2], h, (x, z) => (Math.abs(x + 0.1) < 1.2 && Math.abs(z) < 0.6 ? 0 : 1), 73, [0.3, 0.55], NOINK);
  scatter(G, flowerGeo("#c8b4f4", "#f4e0a0"), grassMat(), 220, [-10, 10, -10, 8], h, (x, z) => (x > -1.8 && x < 1.4 && z > -0.8 && z < 3.2 ? 0 : 0.5), 72, [0.8, 1.1], NOINK);
  anim.push(rays(G, [[1, 8, -2, 4.2, 20], [-2.5, 8, -5, 2.4, 18], [4, 9, -8, 2.8, 20]], "#fff0c0", 0.2));
  anim.push(motes(G, V(0, 0.4, -1), [5, 4, 5], 34, "#fff4c4", 0.06, 9));
  b.build(G); soft.build(G, false, NOINK);
  return { name: "clearing", group: G, ground: h, anim };
};

// ================= CAMP: forest edge above the valley, fire =================
const camp = (): Place => {
  const G = new THREE.Group(), b = new Batch(), soft = new Batch(), anim: Place["anim"] = [];
  const h = (x: number, z: number) => {
    const edge = z < -9 ? -Math.min(30, (-z - 9) * 0.6) : 0; // the ground drops into the valley beyond z = -9
    const hill = 42 * Math.exp(-(((x - 60) / 45) ** 2 + ((z + 190) / 40) ** 2));
    const far = Math.max(0, -z - 160) * 0.15;
    return 0.4 * fbm(x * 0.07, 7, z * 0.07) + edge + far + hill;
  };
  G.add(groundMesh(h, (x, z, y) => {
    const d = Math.hypot(x, z), n = fbm(x * 0.12, 6, z * 0.12);
    if (d < 1.4) return lerpC(C("#3a2a22"), C("#5a4434"), 0.5 + n);
    if (d < 3.2) return lerpC(C("#6a5a34"), C("#8f7a4a"), 0.5 + n);
    return y < -10 ? lerpC(C("#3f6a3a"), C("#6f9a4a"), 0.5 + n) : lerpC(C("#3f7a2e"), C("#79a845"), 0.5 + n);
  }));
  // fire ring and wood
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; rock(b, Math.cos(a) * 0.75, h(0, 0), Math.sin(a) * 0.75, 0.2, 60 + i, 0, 0.7); }
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.3; b.add(paint(tube([V(Math.cos(a) * 0.55, h(0, 0) + 0.06, Math.sin(a) * 0.55), V(Math.cos(a) * 0.08, h(0, 0) + 0.32, Math.sin(a) * 0.08)], 0.07, 0.05, 8, 4), (q) => lerpC(C("#2a1a12"), C("#6a4a30"), 0.5 + 0.5 * noise3(q.x * 9, q.y * 9, q.z * 9))), barkMat()); }
  const charred = new THREE.CircleGeometry(0.62, 24).rotateX(-Math.PI / 2); flat(charred, "#2a1a14"); b.add(charred, vcol(), at(0, h(0, 0) + 0.02, 0));
  log(b, V(-2.4, h(-2.4, 0.6) + 0.3, 0.6), V(-1.6, h(-1.6, 2.2) + 0.3, 2.2), 0.3, 4); // a log to sit on
  log(b, V(1.8, h(1.8, -1.4) + 0.28, -1.4), V(3.0, h(3, 0.2) + 0.28, 0.2), 0.28, 5);
  b.add(flat(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 5).rotateZ(1.25), "#6a4a30"), vcol(), at(0.25, h(0, 0) + 0.75, 0.2)); // spit stick
  const r = rng(33);
  for (let i = 0; i < 80; i++) {
    const x = U(r, -60, 60), z = U(r, -12, 45);
    if (Math.hypot(x, z) < 14 || (z > 4 && Math.abs(x) < 14)) continue;
    r() < 0.5 ? fir(b, x, h(x, z), z, U(r, 1.1, 1.6), 2000 + i) : oak(b, x, h(x, z), z, U(r, 1.1, 1.5), 2100 + i, LEAF.oak2);
  }
  for (let i = 0; i < 10; i++) { const x = U(r, -10, 10), z = U(r, -6, 6); if (Math.hypot(x, z) > 4.5 && x < 0) bush(b, x, h(x, z), z, U(r, 0.8, 1.2), 2200 + i, LEAF.oak2); }
  rock(b, 3.6, h(3.6, -4), -4, 0.9, 81, 0.6); rock(b, -4.5, h(-4.5, -2.5), -2.5, 0.6, 82, 0.6);
  // the valley below and the castle across it
  treeLine(G, h, [-260, 260, -260, -40], 1500, 13, LEAF.forest);
  castle(b, 60, h(60, -190) - 1, -190, 1.0);
  mountains(b, [[-180, -520, 150, 210], [60, -600, 200, 300], [280, -540, 150, 200]]);
  for (let i = 0; i < 8; i++) { const x = U(r, -10, 10), z = U(r, -9, 5); if (Math.hypot(x, z) > 3.5) fern(soft, x, h(x, z), z, U(r, 0.7, 1.0), 2300 + i); }
  scatter(G, tuftGeo(), grassMat(), 7000, [-16, 16, -9, 16], h, (x, z) => (Math.hypot(x, z) < 2.6 || Math.hypot(x - BOOK_CAMP[0], z - BOOK_CAMP[1]) < 0.35 ? 0 : 0.85), 81, [0.9, 1.6], NOINK);
  scatter(G, flowerGeo("#f8f4ea"), grassMat(), 300, [-10, 10, -10, 10], h, (x, z) => (Math.hypot(x, z) > 3 ? 0.5 : 0), 82, [0.9, 1.2], NOINK);
  // fire: three flickering flame cards + a glow, embers (visibility set per shot by the world)
  const fire = new THREE.Group(); fire.name = "fire"; fire.position.set(0, h(0, 0) + 0.1, 0); G.add(fire);
  const flames = [0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.6).translate(0, 0.75, 0), additive(flameTex(k), "#ffffff", 1)); m.layers.set(NOINK); m.renderOrder = 7; fire.add(m); return m; });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), additive(glowTex(), "#ff8a3a", 0.32)); glow.position.y = 0.6; glow.layers.set(NOINK); glow.renderOrder = 6; fire.add(glow);
  const embers = motes(fire, V(0, 0.4, 0), [0.6, 2.4, 0.6], 18, "#ffb050", 0.05, 11);
  anim.push((f, cam) => {
    flames.forEach((m, k) => {
      m.quaternion.copy(cam.quaternion); m.rotateZ(0.06 * Math.sin(f * 0.4 + k * 2));
      const s = 1 + 0.18 * Math.sin(f * 0.9 + k * 1.9) + 0.1 * Math.sin(f * 2.3 + k); m.scale.set((k === 1 ? 0.75 : 1) / Math.sqrt(s), s * (k === 1 ? 0.85 : 1), 1);
      m.position.x = (k - 1) * 0.12;
    });
    glow.quaternion.copy(cam.quaternion); (glow.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.05 * Math.sin(f * 0.7);
    embers(f, cam);
  });
  anim.push(motes(G, V(0, 0.4, -2), [10, 3, 8], 30, "#d8ff7a", 0.08, 13)); // fireflies (night only, see world)
  b.build(G); soft.build(G, false, NOINK);
  return { name: "camp", group: G, ground: h, anim };
};

// ================= CHAPEL: André's wake (open coffin seen from above) =================
const satinTex = () => ctex("satin", 512, 1024, (g) => {
  g.fillStyle = "#f6eef2"; g.fillRect(0, 0, 512, 1024);
  // tufted satin: diamond quilting with a button at each crossing, soft folds between
  for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) {
    const x = (c + (r % 2) * 0.5) * 96, y = r * 96;
    const gr = g.createRadialGradient(x, y, 4, x, y, 60); gr.addColorStop(0, "rgba(150,110,140,0.35)"); gr.addColorStop(1, "rgba(150,110,140,0)");
    g.fillStyle = gr; g.fillRect(x - 60, y - 60, 120, 120);
    g.strokeStyle = "rgba(190,160,185,0.55)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x - 48, y - 48); g.lineTo(x, y); g.lineTo(x + 48, y - 48); g.stroke();
    g.fillStyle = "#d9bfd3"; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
  }
});
const runnerTex = () => ctex("runner", 256, 1024, (g) => {
  g.fillStyle = "#7a1e2c"; g.fillRect(0, 0, 256, 1024);
  g.fillStyle = "#c9a24a"; g.fillRect(14, 0, 10, 1024); g.fillRect(232, 0, 10, 1024);
  g.strokeStyle = "rgba(201,162,74,0.55)"; g.lineWidth = 3;
  for (let y = 40; y < 1024; y += 128) { g.beginPath(); g.moveTo(128, y); g.lineTo(168, y + 40); g.lineTo(128, y + 80); g.lineTo(88, y + 40); g.closePath(); g.stroke(); }
});
const chapel = (): Place => {
  const G = new THREE.Group(), b = new Batch(), soft = new Batch(), anim: Place["anim"] = [];
  const h = () => 0;
  // stone floor and the red runner along the aisle
  const floorT = rep(stoneHD("chapelFloor", ["#b9aea4", "#aea296", "#c4b9ae", "#a69a8e"], "#7d7268"), 4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32).rotateX(-Math.PI / 2), vcol("chapelFloor", { map: floorT }));
  flat(floor.geometry, "#ffffff"); floor.receiveShadow = true; G.add(floor);
  const run = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 32).rotateX(-Math.PI / 2), vcol("runner", { map: rep(runnerTex(), 1, 10) }));
  flat(run.geometry, "#ffffff"); run.position.y = 0.006; run.receiveShadow = true; G.add(run);
  // bier: a dark wooden stand under a deep purple pall with a gold hem
  b.add(flat(new THREE.BoxGeometry(1.0, 0.5, 2.25), "#3e2618"), vcol(), at(0, 0.25, 0));
  b.add(flat(new THREE.BoxGeometry(1.12, 0.06, 2.36), "#3a1d3e"), vcol(), at(0, 0.53, 0));
  for (const sd of [-1, 1]) b.add(flat(new THREE.BoxGeometry(0.02, 0.32, 2.36), "#3a1d3e"), vcol(), at(sd * 0.57, 0.38, 0));
  for (const sd of [-1, 1]) b.add(flat(new THREE.BoxGeometry(0.03, 0.04, 2.38), "#c9a24a"), vcol(), at(sd * 0.575, 0.22, 0));
  // coffin: tapered six-sided box (head to -z), walls with a hole, satin floor, pillow, gold handles
  const Y0 = 0.56, D = 0.38;
  const out: [number, number][] = [[-0.27, 1.02], [0.27, 1.02], [0.42, 0.62], [0.25, -1.02], [-0.25, -1.02], [-0.42, 0.62]];
  const inn = out.map(([x, y]) => [x * 0.84, y * 0.95] as [number, number]);
  const shape = new THREE.Shape(out.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(inn.map(([x, y]) => new THREE.Vector2(x, y)).reverse()));
  const walls = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 1 }).rotateX(-Math.PI / 2);
  paint(walls, (q, n) => n.y > 0.7 ? lerpC(C("#6a3c22"), C("#84502e"), 0.5 + noise3(q.x * 9, 0, q.z * 3)) : lerpC(C("#4a2816"), C("#643a22"), 0.5 + 0.6 * noise3(q.x * 2, q.y * 30, q.z * 2)));
  b.add(walls, vcol(), at(0, Y0, 0));
  const base = new THREE.ShapeGeometry(new THREE.Shape(out.map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);
  b.add(flat(base, "#4a2a1a"), vcol(), at(0, Y0 + 0.005, 0));
  const satin = new THREE.ShapeGeometry(new THREE.Shape(inn.map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);
  { const uv = satin.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 1.4 + 0.5, uv.getY(k) * 0.55 + 0.5); }
  const satinM = new THREE.Mesh(flat(satin, "#ffffff"), vcol("satin", { map: satinTex() })); satinM.position.y = Y0 + 0.06; satinM.receiveShadow = true; G.add(satinM);
  // the satin lining rises up the inner walls
  for (let k = 0; k < inn.length; k++) {
    const [ax, ay] = inn[k], [bx, by] = inn[(k + 1) % inn.length], L = Math.hypot(bx - ax, by - ay);
    const g = flat(new THREE.PlaneGeometry(L, D - 0.05), "#efe2ea");
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(-(by - ay), bx - ax)).setPosition((ax + bx) / 2, Y0 + 0.06 + (D - 0.05) / 2, -(ay + by) / 2);
    soft.add(g, vcol("lining", { side: THREE.DoubleSide }), m);
  }
  b.add(paint(lumpy(0.2, 31, 0.06, 3, 1.2, 0.35), () => C("#fbf6f8")), vcol(), new THREE.Matrix4().compose(V(0, Y0 + 0.1, -0.8), new THREE.Quaternion(), V(1.15, 1, 0.55)));
  for (const zz of [-0.45, 0.1, 0.65]) for (const sd of [-1, 1]) {
    const fx = (z: number) => { const y = -z; return y > 0.62 ? 0.27 + (0.42 - 0.27) * (1.02 - y) / 0.4 : 0.25 + (0.42 - 0.25) * (y + 1.02) / 1.64; };
    b.add(flat(new THREE.BoxGeometry(0.03, 0.05, 0.16), "#d8b058"), vcol(), at(sd * (fx(zz) + 0.03), Y0 + 0.2, zz));
  }
  // candle stands at the four corners: gold stem, white candle, a living flame and its glow
  const flames: THREE.Mesh[] = [], glows: THREE.Mesh[] = [];
  for (const [x, z] of [[-0.95, -1.05], [0.95, -1.05], [-0.95, 1.05], [0.95, 1.05]]) {
    b.add(flat(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 18), "#a8842e"), vcol(), at(x, 0.03, z));
    b.add(flat(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 10), "#c9a24a"), vcol(), at(x, 0.58, z));
    b.add(flat(new THREE.CylinderGeometry(0.1, 0.05, 0.06, 16), "#d8b058"), vcol(), at(x, 1.12, z));
    b.add(flat(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 14), "#f8f2e2"), vcol(), at(x, 1.3, z));
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.2).translate(0, 0.09, 0), additive(flameTex(flames.length % 3), "#ffffff", 1));
    fl.position.set(x, 1.46, z); fl.layers.set(NOINK); fl.renderOrder = 7; G.add(fl); flames.push(fl);
    const gw = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), additive(glowTex(), "#ffb060", 0.45));
    gw.position.set(x, 1.52, z); gw.layers.set(NOINK); gw.renderOrder = 6; G.add(gw); glows.push(gw);
  }
  anim.push((f, cam) => {
    flames.forEach((m, k) => { m.quaternion.copy(cam.quaternion); const s = 1 + 0.15 * Math.sin(f * 0.8 + k * 2.1); m.scale.set(1 / Math.sqrt(s), s, 1); });
    glows.forEach((m, k) => { m.quaternion.copy(cam.quaternion); (m.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.06 * Math.sin(f * 0.6 + k); });
  });
  // flowers: bouquets of lilies and roses along both sides and a wreath on a stand at the feet
  const r = rng(61);
  const bouquet = (x: number, y: number, z: number, s: number) => {
    b.add(paint(lumpy(0.22 * s, 400 + Math.floor(x * 10 + z * 7), 0.25, 2, 2, 0.7), (q) => lerpC(C("#2f5a26"), C("#5f8a3a"), 0.5 + noise3(q.x * 8, q.y * 8, q.z * 8))), vcol(), at(x, y, z));
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, rr = U(r, 0.04, 0.2) * s, white = r() < 0.55;
      const fg = paint(lumpy((white ? 0.045 : 0.05) * s, 500 + i, 0.3, 1, 3), () => C(white ? "#f6f2e6" : r() < 0.5 ? "#c0303a" : "#e2607e"));
      b.add(fg, vcol("petal", { side: THREE.DoubleSide }), at(x + Math.cos(a) * rr, y + 0.12 * s + U(r, 0, 0.06), z + Math.sin(a) * rr, r() * 6));
    }
  };
  for (const [x, z] of [[-0.82, -0.5], [0.82, -0.3], [-0.82, 0.4], [0.82, 0.55], [-0.6, -1.45], [0.6, -1.45]]) bouquet(x, 0.15, z, 1.1);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; bouquet(Math.cos(a) * 0.32, 0.95 + Math.sin(a) * 0.28, 1.55, 0.55); }
  b.add(flat(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8), "#5a3a22"), vcol(), at(0, 0.5, 1.6));
  // pews and columns either side of the aisle, the far wall with a tall window
  for (let k = -3; k <= 4; k++) for (const sd of [-1, 1]) {
    const z = k * 1.3 + 0.4; if (Math.abs(z) < 1.9) continue;
    b.add(flat(new THREE.BoxGeometry(2.6, 0.08, 0.45), "#6a4228"), vcol(), at(sd * 2.6, 0.45, z));
    b.add(flat(new THREE.BoxGeometry(2.6, 0.5, 0.06), "#5a3620"), vcol(), at(sd * 2.6, 0.75, z + 0.22));
    for (const ex of [-1.25, 1.25]) b.add(flat(new THREE.BoxGeometry(0.08, 0.9, 0.5), "#4e2e1a"), vcol(), at(sd * 2.6 + ex, 0.45, z));
  }
  for (const z of [-4, 0, 4]) for (const sd of [-1, 1]) b.add(paint(new THREE.CylinderGeometry(0.32, 0.36, 7, 16), (q) => lerpC(C("#b4a898"), C("#d4c8b8"), 0.5 + noise3(q.x * 3, q.y * 2, q.z * 3))), vcol(), at(sd * 4.6, 3.5, z));
  anim.push(rays(G, [[-1.8, 3.2, -1.0, 1.4, 7], [-0.6, 3.4, -0.4, 1.0, 7], [0.8, 3.0, 0.4, 1.2, 7]], "#fff0c8", 0.16));
  anim.push(motes(G, V(0, 0.8, 0), [2.4, 2.2, 2.4], 40, "#fff2cc", 0.025, 63));
  void soft; b.build(G); soft.build(G, false);
  return { name: "chapel", group: G, ground: h, anim };
};

export const buildPlaces = (): Record<PlaceName, Place> => {
  const out = { meadow: meadow(), road: road(), trail: trail(), clearing: clearing(), camp: camp(), chapel: chapel() };
  for (const p of Object.values(out)) p.group.position.x = PLACE_X[p.name];
  return out;
};
export { lumpy };
