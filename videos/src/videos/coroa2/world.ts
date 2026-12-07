// The Piazza: lawn, marble paving, cathedral, baptistery, city wall, houses and hills, plus the tower built floor by
// floor as a kinematic chain (each floor sits on the top of the one below, leaning, the upper ones bent back).
// Sky, light rig, clouds and the character cards work exactly like the bridge short.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, Kit, quad, tri } from "./build";
import { rep, ctex, stoneHD, cobbleHD, grassHD, cloudHD, roofHD, brick } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { FPS, D0, SHOTS, camAt, ShotDef, V3, RX, WALL_Z, COLS, T, poseTime, CZ, DOOR_Z } from "./story";

export const loadKit = async (): Promise<Kit> => ({});

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};

/** horizontal quad facing up at height y covering x0..x1, z0..z1 */
const quadUp = (x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = D0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
};
const cyl = (r0: number, r1: number, h: number, n = 48, open = false) => new THREE.CylinderGeometry(r1, r0, h, n, 1, open).translate(0, h / 2, 0);
const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

const wood = () => ctex("roomFloor", 1024, 1024, (g, r) => {
  g.fillStyle = "#8a6242"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 128) {
    g.fillStyle = ["#8f6646", "#835c3d", "#946a49", "#7d583b"][(y / 128) % 4]; g.fillRect(0, y, 1024, 124);
    g.fillStyle = "rgba(40,24,16,.7)"; g.fillRect(0, y + 124, 1024, 4);
    const o = (y / 128) % 2 ? 300 : 700; g.fillRect(o, y, 4, 128);
  }
});
const wallTex = (key: string, base: string, stripe: string) => ctex(key, 512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  g.fillStyle = stripe; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 22, 512);
});
const nightWindow = () => ctex("nightWin", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#0d1638"); gr.addColorStop(1, "#33467e");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(380, 110, 42, 0, 7); g.fill();
  g.fillStyle = "#33467e"; g.beginPath(); g.arc(398, 98, 38, 0, 7); g.fill();
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(r() * 512, r() * 260, 3, 3); }
  // skyline with lit windows
  for (let x = 0; x < 512; x += 46 + Math.floor(r() * 20)) {
    const h = 120 + r() * 160; g.fillStyle = "#161c36"; g.fillRect(x, 512 - h, 44, h);
    for (let y = 512 - h + 12; y < 500; y += 22) for (let wx = x + 6; wx < x + 40; wx += 12) if (r() < 0.45) { g.fillStyle = r() < 0.5 ? "#ffd27a" : "#9fd0ff"; g.fillRect(wx, y, 6, 9); }
  }
  g.strokeStyle = "#e9e4da"; g.lineWidth = 18; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
});
const posterTex = () => ctex("poster", 256, 384, (g) => {
  g.fillStyle = "#2a3b6e"; g.fillRect(0, 0, 256, 384);
  g.fillStyle = "#ffc93c"; g.beginPath(); g.moveTo(128, 60); g.lineTo(200, 300); g.lineTo(56, 300); g.closePath(); g.fill();
  g.fillStyle = "#e9e4da"; g.fillRect(118, 140, 20, 150); g.fillRect(88, 280, 80, 14);
  g.strokeStyle = "#111"; g.lineWidth = 10; g.strokeRect(0, 0, 256, 384);
});
const screenTex = () => ctex("monitor", 512, 320, (g) => {
  const gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, "#1b5fa8"); gr.addColorStop(1, "#4fd6ff");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "rgba(255,255,255,.85)"; g.font = "bold 64px sans-serif"; g.textAlign = "center"; g.fillText("VRMMO", 256, 150);
  g.fillStyle = "#ffc93c"; g.fillRect(176, 190, 160, 36);
});
const dirt = () => ctex("dirt", 512, 512, (g) => {
  const gr = g.createRadialGradient(256, 256, 60, 256, 256, 256);
  gr.addColorStop(0, "rgba(176,140,98,1)"); gr.addColorStop(0.75, "rgba(170,136,96,.85)"); gr.addColorStop(1, "rgba(170,136,96,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(120,92,62,.5)";
  for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 30 + (i * 37) % 200; g.beginPath(); g.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 10, 5, a, 0, 7); g.fill(); }
});
const banner = (col: string) => ctex("banner" + col, 128, 256, (g) => {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 256); g.lineTo(64, 210); g.lineTo(0, 256); g.closePath(); g.fill();
  g.fillStyle = "#ffc93c"; g.beginPath(); g.arc(64, 90, 30, 0, 7); g.fill();
});
const hallFloor = () => ctex("hallFloor", 1024, 1024, (g, r) => {
  // two 2 m flagstones per tile side, warm grey-brown, with engraved concentric rings on alternate stones
  const cols = ["#7d7468", "#746b60", "#857b6e", "#6f675d"];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * 512, y = j * 512;
    g.fillStyle = cols[(i + 2 * j) % 4]; g.fillRect(x, y, 512, 512);
    for (let k = 0; k < 40; k++) { g.fillStyle = r() < 0.5 ? "rgba(40,30,25,.08)" : "rgba(255,240,220,.06)"; g.beginPath(); g.ellipse(x + r() * 512, y + r() * 512, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, 7); g.fill(); }
    if ((i + j) % 2 === 0) {
      g.strokeStyle = "rgba(225,215,195,.55)"; g.lineWidth = 6;
      for (const rr of [150, 112, 74, 36]) { g.beginPath(); g.arc(x + 256, y + 256, rr, 0, 7); g.stroke(); }
    }
    g.fillStyle = "#2b2420"; g.fillRect(x, y, 512, 10); g.fillRect(x, y, 10, 512);
  }
});
const crownTex = (col = "#d0a646") => ctex("crown" + col, 512, 512, (g) => {
  g.fillStyle = col; g.strokeStyle = "#1a1418"; g.lineWidth = 18; g.lineJoin = "round";
  g.beginPath(); g.moveTo(70, 400); g.lineTo(50, 150); g.lineTo(160, 280); g.lineTo(256, 90); g.lineTo(352, 280); g.lineTo(462, 150); g.lineTo(442, 400); g.closePath(); g.fill(); g.stroke();
  g.fillRect(70, 400, 372, 50); g.strokeRect(70, 400, 372, 50);
  for (const x of [150, 256, 362]) { g.fillStyle = "#c23a3a"; g.beginPath(); g.arc(x, 345, 22, 0, 7); g.fill(); g.stroke(); }
});
const hallBanner = () => ctex("hallBanner", 256, 640, (g) => {
  g.fillStyle = "#7d1f2b"; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 640); g.lineTo(128, 560); g.lineTo(0, 640); g.closePath(); g.fill();
  g.fillStyle = "#d0a646"; g.fillRect(0, 0, 256, 26); g.fillRect(18, 0, 10, 600); g.fillRect(228, 0, 10, 600);
  g.beginPath(); g.moveTo(58, 330); g.lineTo(50, 220); g.lineTo(96, 270); g.lineTo(128, 190); g.lineTo(160, 270); g.lineTo(206, 220); g.lineTo(198, 330); g.closePath(); g.fill();
});
const holeTex = () => ctex("wallHole", 512, 640, (g, r) => {
  // jagged hole: black core fading to deep blue, ragged rim with stone chips and radiating cracks
  const pts: [number, number][] = [];
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, rr = 0.82 + 0.18 * r(); pts.push([256 + Math.cos(a) * 200 * rr, 330 + Math.sin(a) * 270 * rr]); }
  g.strokeStyle = "#120c14"; g.lineCap = "round";
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + r() * 0.3; let x = 256 + Math.cos(a) * 200, y = 330 + Math.sin(a) * 270;
    g.lineWidth = 9; g.beginPath(); g.moveTo(x, y);
    for (let s2 = 0; s2 < 4; s2++) { x += Math.cos(a + (r() - 0.5)) * 26; y += Math.sin(a + (r() - 0.5)) * 26; g.lineTo(x, y); }
    g.stroke();
  }
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  const gr = g.createRadialGradient(256, 330, 20, 256, 330, 260); gr.addColorStop(0, "#000000"); gr.addColorStop(0.7, "#05060c"); gr.addColorStop(1, "#141a2e");
  g.fillStyle = gr; g.fill(); g.lineWidth = 16; g.strokeStyle = "#120c14"; g.stroke();
});
const glowTex = () => ctex("torchGlow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,190,110,1)"); gr.addColorStop(0.35, "rgba(255,150,70,.45)"); gr.addColorStop(1, "rgba(255,120,50,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const flameTex = () => ctex("flame", 128, 256, (g) => {
  g.fillStyle = "#ffb33a"; g.strokeStyle = "#1a1418"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(24, 230); g.quadraticCurveTo(10, 120, 64, 20); g.quadraticCurveTo(118, 120, 104, 230); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#fff1a8"; g.beginPath(); g.moveTo(44, 228); g.quadraticCurveTo(40, 160, 64, 110); g.quadraticCurveTo(88, 160, 84, 228); g.closePath(); g.fill();
});

const caveFloor = () => ctex("caveFloor", 1024, 1024, (g, r) => {
  // dark slate slabs with faint ember-red veins (the reference's red floor cracks)
  const cols = ["#403f45", "#39383e", "#45444a", "#36353b"];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = i * 256 + (j % 2) * 128, y = j * 256;
    for (const dx of [0, -1024]) { g.fillStyle = cols[(i * 3 + j) % 4]; g.fillRect(x + dx, y, 256, 256); }
    for (let k = 0; k < 12; k++) { g.fillStyle = r() < 0.5 ? "rgba(10,8,14,.12)" : "rgba(200,190,230,.05)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 50, 10 + r() * 30, r() * 3, 0, 7); g.fill(); }
  }
  g.strokeStyle = "#17141c"; g.lineWidth = 8;
  for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * 256); g.lineTo(1024, j * 256); g.stroke(); }
  for (let j = 0; j < 4; j++) for (let i = 0; i <= 4; i++) { const x = i * 256 + (j % 2) * 128; g.beginPath(); g.moveTo(x % 1024, j * 256); g.lineTo(x % 1024, j * 256 + 256); g.stroke(); }
  g.strokeStyle = "rgba(150,40,40,.75)"; g.lineWidth = 4; g.lineJoin = "round";
  for (let k = 0; k < 5; k++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (r() - 0.5) * 140; y += (r() - 0.3) * 90; g.lineTo(x, y); } g.stroke(); }
});
const doorTex = () => ctex("ironDoor", 512, 720, (g) => {
  g.fillStyle = "#3a3c46"; g.fillRect(0, 0, 512, 720);
  for (let x = 0; x < 512; x += 128) { g.fillStyle = x % 256 ? "#40424d" : "#363841"; g.fillRect(x, 0, 124, 720); g.fillStyle = "#1a1a20"; g.fillRect(x + 124, 0, 4, 720); }
  g.fillStyle = "#25262e"; for (const y of [90, 360, 630]) g.fillRect(0, y - 22, 512, 44);
  g.fillStyle = "#8a8c98"; for (const y of [90, 360, 630]) for (let x = 30; x < 512; x += 64) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  // the iron crown, and a ring handle
  g.fillStyle = "#b08a3a"; g.strokeStyle = "#141218"; g.lineWidth = 8; g.lineJoin = "round";
  g.beginPath(); g.moveTo(186, 290); g.lineTo(176, 200); g.lineTo(220, 240); g.lineTo(256, 170); g.lineTo(292, 240); g.lineTo(336, 200); g.lineTo(326, 290); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#8a8c98"; g.lineWidth = 12; g.beginPath(); g.arc(400, 470, 34, 0, 7); g.stroke();
  g.strokeStyle = "#111"; g.lineWidth = 14; g.strokeRect(0, 0, 512, 720);
});
/** inward-facing quad (a b c d counter-clockwise seen from inside) */
const inq = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u = 1, v = 1) => quad(a, b, c, d, u, v);

const tree = (b: Batch, x: number, z: number, s: number, M: Record<string, THREE.Material>, seed: number) => {
  b.add(cyl(0.35 * s, 0.25 * s, 3.2 * s, 8), M.bark, at(x, D0, z));
  b.add(new THREE.IcosahedronGeometry(2.2 * s, 1), seed % 2 ? M.leafA : M.leafB, at(x, D0 + 4.6 * s, z));
  b.add(new THREE.IcosahedronGeometry(1.6 * s, 1), seed % 3 ? M.leafB : M.leafA, at(x + 0.9 * s, D0 + 5.8 * s, z - 0.4 * s));
  if (seed % 2) b.add(new THREE.IcosahedronGeometry(1.4 * s, 1), M.leafC, at(x - 1.0 * s, D0 + 5.2 * s, z + 0.3 * s));
};
const pine = (b: Batch, x: number, z: number, s: number, M: Record<string, THREE.Material>) => {
  b.add(cyl(0.3 * s, 0.22 * s, 2 * s, 8), M.bark, at(x, D0, z));
  for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry((2.4 - i * 0.6) * s, 3 * s, 10).translate(0, 1.5 * s, 0), M.pine, at(x, D0 + (1.6 + i * 1.7) * s, z));
};
const rock = (b: Batch, x: number, z: number, s: number, M: Record<string, THREE.Material>) =>
  b.add(new THREE.DodecahedronGeometry(s, 0), M.rock, new THREE.Matrix4().compose(V(x, D0 + s * 0.35, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, x, 0.2)), V(1.3, 0.75, 1)));

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<string, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sets: Record<"room" | "hall" | "cave", THREE.Group> = { room: new THREE.Group(), hall: new THREE.Group(), cave: new THREE.Group() };
  private crystals: THREE.Mesh[] = [];
  private glow: THREE.Mesh;
  private hole: THREE.Mesh;
  private flames: THREE.Mesh[] = [];
  private wides: Actor[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root, M: Record<string, THREE.Material> = {};
    // ---- sky + light (same as the bridge short) ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)), hall: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)) };
    this.cloudMaps.cave = this.cloudMaps.hall; this.cloudMaps.torch = this.cloudMaps.hall;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.pave = lam("paveHD", () => ({ map: stoneHD("paveHD", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    M.stone = lam("fountainStone", () => ({ map: stoneHD("fstoneHD", ["#cfc6b8", "#c4baab", "#d8d0c3", "#bcb2a3"], "#968b7c") }));
    M.water = lam("fountainWater", () => ({ color: "#4fb8d8" }));
    M.bark = lam("bark", () => ({ color: "#8a5a3c" }));
    M.leafA = lam("leafA", () => ({ color: "#62ae4c" }));
    M.leafB = lam("leafB", () => ({ color: "#4f9a43" }));
    M.leafC = lam("leafC", () => ({ color: "#78b857" }));
    M.pine = lam("pine", () => ({ color: "#3f8a4a" }));
    M.rock = lam("rock", () => ({ color: "#a9a49c" }));
    M.post = lam("post", () => ({ color: "#4a3a32" }));
    M.floor = lam("roomFloor", () => ({ map: rep(wood(), 2, 2) }));
    M.wallA = lam("roomWallA", () => ({ map: rep(wallTex("wallA", "#6f7fb0", "#6879a9"), 3, 1) }));
    M.wallB = lam("roomWallB", () => ({ map: rep(wallTex("wallB", "#7887b6", "#7180ae"), 3, 1) }));
    M.bed = lam("bedFrame", () => ({ color: "#6b4a34" }));
    M.blanket = lam("blanket", () => ({ color: "#c0464a" }));
    M.sheet = lam("sheet", () => ({ color: "#e9e6f0" }));
    M.desk = lam("desk", () => ({ color: "#a37752" }));
    M.dark = lam("darkPlastic", () => ({ color: "#2a2d3a" }));
    M.box = lam("cardboard", () => ({ color: "#c69a62" }));
    M.rug = lam("rug", () => ({ color: "#3f5f8a" }));
    const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" })), lam("hillC", () => ({ color: "#8bbf63" }))];

    // ---- the bedroom (night), 5 x 4.6 m, open ceiling; cameras look toward +z ----
    {
      const b = new Batch(), x0 = RX - 2.5, x1 = RX + 2.5, z0 = -2.6, z1 = 2.5, h = 2.7;
      b.add(quadUp(x0, x1, z0, z1, 1, 1), M.floor);
      b.add(inq(V(x1, 0, z1), V(x0, 0, z1), V(x0, h, z1), V(x1, h, z1), 3, 1), M.wallA);           // back wall (faces -z)
      b.add(inq(V(x0, 0, z1), V(x0, 0, z0), V(x0, h, z0), V(x0, h, z1), 3, 1), M.wallB);           // left wall (faces +x)
      b.add(inq(V(x1, 0, z0), V(x1, 0, z1), V(x1, h, z1), V(x1, h, z0), 3, 1), M.wallB);           // right wall (faces -x)
      b.add(boxGeo(V(x0, 0, z1 - 0.06), V(x1, 0.12, z1)), M.desk);                                     // skirting
      // bed along the back wall, left
      b.add(boxGeo(V(RX - 2.4, 0, 1.2), V(RX - 0.2, 0.32, 2.45)), M.bed);
      b.add(boxGeo(V(RX - 2.35, 0.32, 1.25), V(RX - 0.25, 0.5, 2.4)), M.sheet);
      b.add(boxGeo(V(RX - 1.6, 0.5, 1.22), V(RX - 0.22, 0.56, 2.42)), M.blanket);
      b.add(boxGeo(V(RX - 2.3, 0.5, 1.5), V(RX - 1.75, 0.66, 2.3)), M.sheet);                          // pillow
      b.add(boxGeo(V(RX - 2.45, 0, 1.15), V(RX - 2.35, 0.95, 2.5)), M.bed);                            // headboard
      // desk + monitor on the right, window above the bed's foot
      b.add(boxGeo(V(RX + 1.2, 0.72, 1.6), V(RX + 2.45, 0.78, 2.45)), M.desk);
      for (const [x, z] of [[1.25, 1.65], [2.4, 1.65], [1.25, 2.4], [2.4, 2.4]]) b.add(boxGeo(V(RX + x - 0.03, 0, z - 0.03), V(RX + x + 0.03, 0.72, z + 0.03)), M.desk);
      b.add(boxGeo(V(RX + 1.5, 0.78, 2.2), V(RX + 2.15, 1.2, 2.26)), M.dark);
      b.add(boxGeo(V(RX - 1.1, 0.002, -0.4), V(RX + 0.9, 0.012, 1.1)), M.rug);
      // the open box on the floor
      b.add(boxGeo(V(RX + 0.75, 0, 0.9), V(RX + 1.3, 0.32, 1.4)), M.box);
      b.add(quad(V(RX + 0.75, 0.32, 0.9), V(RX + 1.3, 0.32, 0.9), V(RX + 1.36, 0.6, 0.72), V(RX + 0.7, 0.6, 0.72)), M.box);
      b.build(this.sets.room);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ map: nightWindow(), fog: false }));
      win.position.set(RX + 0.6, 1.65, z1 - 0.01); win.rotation.y = Math.PI; this.sets.room.add(win);
      const post = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.82), new THREE.MeshBasicMaterial({ map: posterTex(), color: new THREE.Color(0.55, 0.6, 0.85), fog: false }));
      post.position.set(x0 + 0.01, 1.55, 0.2); post.rotation.y = Math.PI / 2; this.sets.room.add(post);
      const mon = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), new THREE.MeshBasicMaterial({ map: screenTex(), fog: false }));
      mon.position.set(RX + 1.825, 0.99, 2.19); mon.rotation.y = Math.PI; mon.layers.set(NOINK); this.sets.room.add(mon);
      // the helmet's glow pooled on the floor and walls around André (soft additive disc)
      this.glow = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2fb8ff", transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.glow.position.set(RX + 0.55, 0.02, 0.8); this.glow.layers.set(NOINK); this.sets.room.add(this.glow);
    }

    // ---- the castle hall, origin; back wall at z = WALL_Z (cameras mostly look +z) ----
    {
      const H = this.sets.hall, x0 = -8, x1 = 8, z0 = -10, z1 = WALL_Z, h = 9;
      const stoneM = lam("hallStone", () => ({ map: stoneHD("hallStoneHD", ["#5c5a5a", "#555355", "#636062", "#4e4c50", "#5a5758"], "#29272c") }));
      const trimM = lam("hallTrim", () => ({ color: "#4a4c5c" }));
      const colM = lam("hallCol", () => ({ map: stoneHD("hallColHD", ["#6a6766", "#646162", "#716e6c", "#5f5c5e"], "#363337") }));
      const floorM = lam("hallFloor", () => ({ map: rep(hallFloor(), 8, 13) }));
      const walls = new Batch();
      walls.add(quadUp(x0, x1, z0, z1, 1, 1), floorM);
      walls.add(inq(V(x1, 0, z1), V(x0, 0, z1), V(x0, h, z1), V(x1, h, z1), 4, 2.25), stoneM);   // back wall (faces -z)
      walls.add(inq(V(x0, 0, z0), V(x1, 0, z0), V(x1, h, z0), V(x0, h, z0), 4, 2.25), stoneM);   // front wall (faces +z)
      walls.add(inq(V(x0, 0, z1), V(x0, 0, z0), V(x0, h, z0), V(x0, h, z1), 6.5, 2.25), stoneM); // left (faces +x)
      walls.add(inq(V(x1, 0, z0), V(x1, 0, z1), V(x1, h, z1), V(x1, h, z0), 6.5, 2.25), stoneM); // right (faces -x)
      walls.add(boxGeo(V(x0, 3.0, z0), V(x0 + 0.25, 3.3, z1)), trimM); walls.add(boxGeo(V(x1 - 0.25, 3.0, z0), V(x1, 3.3, z1)), trimM);
      walls.add(boxGeo(V(x0, 3.0, z1 - 0.25), V(x1, 3.3, z1)), trimM);
      walls.add(boxGeo(V(x0, 0, z1 - 0.3), V(x1, 0.35, z1)), trimM);
      walls.build(H, false);
      const ceil = new THREE.Mesh(quadUp(x0, x1, z0, z1, 1, 1, h).rotateX(0), lam("hallCeil", () => ({ color: "#20222c", side: THREE.DoubleSide })));
      ceil.castShadow = false; H.add(ceil);
      const cols = new Batch();
      for (const [cx, cz] of COLS) {
        cols.add(cyl(0.55, 0.5, h, 24), colM, at(cx, D0, cz));
        cols.add(boxGeo(V(cx - 0.75, 0, cz - 0.75), V(cx + 0.75, 0.45, cz + 0.75)), trimM);
        cols.add(boxGeo(V(cx - 0.8, 0.45, cz - 0.8), V(cx + 0.8, 0.6, cz + 0.8)), colM);
        cols.add(boxGeo(V(cx - 0.75, 6.2, cz - 0.75), V(cx + 0.75, 6.55, cz + 0.75)), trimM);
      }
      cols.build(H, true);
      const bmat = twoTone(new THREE.MeshLambertMaterial({ map: hallBanner(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
      for (const bx of [-4.2, 4.2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.0), bmat); m.position.set(bx, 6.2, z1 - 0.05); m.rotation.y = Math.PI; H.add(m); }
      for (const [bx, bz, ry] of [[x0 + 0.05, 5, Math.PI / 2], [x1 - 0.05, 5, -Math.PI / 2], [x0 + 0.05, -1, Math.PI / 2], [x1 - 0.05, -1, -Math.PI / 2]] as const) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.5), bmat); m.position.set(bx, 6.4, bz); m.rotation.y = ry; H.add(m);
      }
      const crown = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), twoTone(new THREE.MeshLambertMaterial({ map: crownTex(), transparent: true, alphaTest: 0.5 })));
      crown.position.set(0, 6.6, z1 - 0.05); crown.rotation.y = Math.PI; H.add(crown);
      // torches on the side walls between the columns + their glow on the stone
      const fm = new THREE.MeshBasicMaterial({ map: flameTex(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: new THREE.Color(1.6, 1.3, 1.0) });
      const gm = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 });
      const brk = new Batch(), brM = lam("bracket", () => ({ color: "#2a2228" }));
      for (const z of [-7, -1, 5, 11]) for (const sd of [-1, 1]) {
        const x = sd * (8 - 0.25);
        brk.add(boxGeo(V(x - 0.12, 2.2, z - 0.08), V(x + 0.12, 2.65, z + 0.08)), brM);
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.6), fm); fl.position.set(x, 2.95, z); fl.layers.set(NOINK); H.add(fl); this.flames.push(fl);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), gm); gl.position.set(sd * (8 - 0.04), 2.9, z); gl.rotation.y = -sd * Math.PI / 2; gl.layers.set(NOINK); H.add(gl);
      }
      for (const x of [-5.5, 5.5]) {
        brk.add(boxGeo(V(x - 0.12, 2.2, z1 - 0.25), V(x + 0.12, 2.65, z1 - 0.01)), brM);
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.6), fm); fl.position.set(x, 2.95, z1 - 0.2); fl.layers.set(NOINK); H.add(fl); this.flames.push(fl);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), gm); gl.position.set(x, 2.9, z1 - 0.04); gl.rotation.y = Math.PI; gl.layers.set(NOINK); H.add(gl);
      }
      brk.build(H, false);
      this.hole = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.75), new THREE.MeshBasicMaterial({ map: holeTex(), transparent: true, alphaTest: 0.5 }));
      this.hole.position.set(0, 1.85, z1 - 0.03); this.hole.rotation.y = Math.PI; this.hole.layers.set(NOINK); H.add(this.hole);
    }

    // ---- the cave behind the hole (local x -8..8, z 0..DOOR_Z, shifted to z + CZ) ----
    {
      const G = this.sets.cave, Z = (z: number) => CZ + z;
      const floorM = lam("caveFloor", () => ({ map: rep(caveFloor(), 5, 10) }));
      const rockA = lam("caveRockA", () => ({ color: "#4b4d56" })), rockB = lam("caveRockB", () => ({ color: "#3e4048" })), rockC = lam("caveRockC", () => ({ color: "#575963" }));
      const backM = lam("caveBack", () => ({ map: rep(stoneHD("caveWallHD", ["#3c3e46", "#373940", "#42444c", "#34363d"], "#15161a"), 4, 2) }));
      const ironM = lam("caveIron", () => ({ map: doorTex() })), frameM = lam("caveFrame", () => ({ color: "#2c2a34" }));
      const b = new Batch(), rocks = [rockA, rockB, rockC];
      b.add(quadUp(-10, 10, Z(-2), Z(DOOR_Z + 1), 1, 1), floorM);
      // side walls: a flat dark backing + rows of boulders, the chamber pinched toward the door
      b.add(inq(V(-8.6, 0, Z(DOOR_Z + 1)), V(-8.6, 0, Z(-2)), V(-8.6, 8, Z(-2)), V(-8.6, 8, Z(DOOR_Z + 1)), 9, 2), backM);
      b.add(inq(V(8.6, 0, Z(-2)), V(8.6, 0, Z(DOOR_Z + 1)), V(8.6, 8, Z(DOOR_Z + 1)), V(8.6, 8, Z(-2)), 9, 2), backM);
      b.add(inq(V(8.6, 0, Z(DOOR_Z)), V(-8.6, 0, Z(DOOR_Z)), V(-8.6, 8, Z(DOOR_Z)), V(8.6, 8, Z(DOOR_Z)), 4, 2), backM);
      let seed = 1;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let z = -2; z < DOOR_Z + 1; z += 1.7) for (const sd of [-1, 1]) {
        const pinch = z > 24 ? (z - 24) * 0.32 : 0;
        for (let k = 0; k < 3; k++) {
          const r = 1.1 + rnd() * 1.3, x = sd * (7.4 - pinch - rnd() * 0.8 + k * 0.4), y = k * 2.3 + rnd() * 0.8;
          b.add(new THREE.DodecahedronGeometry(r, 0), rocks[Math.floor(rnd() * 3)], new THREE.Matrix4().compose(V(x, y, Z(z + rnd())), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)), V(1, 0.8 + rnd() * 0.5, 1)));
        }
      }
      // pinched back wall around the door
      for (let x = -7; x <= 7; x += 1.6) if (Math.abs(x) > 2.0) {
        const r = 1.2 + rnd() * 0.9;
        b.add(new THREE.DodecahedronGeometry(r, 0), rocks[Math.floor(rnd() * 3)], new THREE.Matrix4().compose(V(x, rnd() * 1.5, Z(DOOR_Z - 0.6)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)), V(1, 1.2, 0.8)));
      }
      // ceiling + stalactites, stalagmites along the sides (the middle stays clear for the fight)
      b.add(quadUp(-10, 10, Z(-2), Z(DOOR_Z + 1), 1, 1, 0).rotateX(Math.PI).translate(0, 7.6, CZ * 2 + DOOR_Z - 1), rockB);
      for (let i = 0; i < 46; i++) {
        const x = (rnd() - 0.5) * 15, z = rnd() * DOOR_Z, h = 0.8 + rnd() * 1.8;
        b.add(new THREE.ConeGeometry(0.25 + rnd() * 0.3, h, 6).rotateX(Math.PI).translate(0, -h / 2, 0), rocks[i % 3], at(x, 7.6, Z(z)));
      }
      for (let i = 0; i < 34; i++) {
        const sd = i % 2 ? 1 : -1, x = sd * (3.6 + rnd() * 3.2), z = rnd() * (DOOR_Z - 2), h = 0.5 + rnd() * 1.6;
        if (Math.abs(x) < 3.4) continue;
        b.add(new THREE.ConeGeometry(0.2 + rnd() * 0.35, h, 6).translate(0, h / 2, 0), rocks[i % 3], at(x, 0, Z(z)));
      }
      for (let i = 0; i < 16; i++) { const x = (rnd() - 0.5) * 12, z = rnd() * DOOR_Z; if (Math.abs(x) < 2.6 && z > 2 && z < 18) continue; const r = 0.15 + rnd() * 0.3;
        b.add(new THREE.DodecahedronGeometry(r, 0), rocks[i % 3], new THREE.Matrix4().compose(V(x, r * 0.4, Z(z)), new THREE.Quaternion(), V(1.3, 0.7, 1))); }
      // the iron door in its stone frame
      b.add(boxGeo(V(-1.5, 0, Z(DOOR_Z - 0.35)), V(1.5, 3.9, Z(DOOR_Z - 0.05))), frameM);
      b.add(quad(V(1.25, 0, Z(DOOR_Z - 0.37)), V(-1.25, 0, Z(DOOR_Z - 0.37)), V(-1.25, 3.5, Z(DOOR_Z - 0.37)), V(1.25, 3.5, Z(DOOR_Z - 0.37))), ironM);
      b.build(G, true);
      // a hanging lantern by the iron door so the end of the cave reads
      const dl = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: glowTex(), color: "#ff9a50", transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
      dl.position.set(0, 2.2, Z(DOOR_Z - 0.6)); dl.layers.set(NOINK); G.add(dl);
      for (const x of [-1.9, 1.9]) {
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.6), new THREE.MeshBasicMaterial({ map: flameTex(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: new THREE.Color(1.6, 1.3, 1.0) }));
        fl.position.set(x, 2.9, Z(DOOR_Z - 0.5)); fl.layers.set(NOINK); G.add(fl); this.flames.push(fl);
      }
      // warm torchlight from the hall leaking through the hole behind the entrance
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(5, 6), new THREE.MeshBasicMaterial({ map: glowTex(), color: "#ffb070", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
      hl.position.set(0, 1.9, Z(-1.9)); hl.layers.set(NOINK); G.add(hl);
      // glowing crystal clusters (bloom) along the walls: the only colour in the dark
      const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.5, 1.7) });
      for (let i = 0; i < 14; i++) {
        const sd = i % 2 ? 1 : -1, x = sd * (5.0 + rnd() * 1.4), z = 1 + i * 2.3 + rnd(), y = rnd() * 0.3;
        for (let k = 0; k < 3; k++) {
          const h = 0.35 + rnd() * 0.6, m = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + rnd() * 0.08, 0).scale(1, h / 0.2, 1), cm);
          m.position.set(x + (rnd() - 0.5) * 0.5, y + h * 0.4, Z(z + (rnd() - 0.5) * 0.5)); m.rotation.set((rnd() - 0.5) * 0.8, rnd() * 3, (rnd() - 0.5) * 0.8);
          G.add(m); this.crystals.push(m);
        }
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: "#4fe0ff", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
        gl.position.set(x, 0.03, Z(z)); gl.layers.set(NOINK); G.add(gl);
      }
    }
    for (const g of Object.values(this.sets)) R.add(g);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private wide(i: number) { while (this.wides.length <= i) this.wides.push(new Actor(this.root, WIDE)); return this.wides[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, pf = f) {
    const t = pf / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 14, 110);
    if (s.light === "golden") Rr = Math.max(Rr, 40);
    this.sun.position.copy(focus).addScaledVector(sunDir, 260); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 560; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar * 1.4;
    scene.fog = this.fog; scene.background = null;
    this.sunDisc.visible = false;
    if (this.sunDisc.visible) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z); m.visible = false;
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === s.env;
    (this.glow.material as THREE.MeshBasicMaterial).opacity = 0;
    this.hole.visible = true; void poseTime; void T;
    this.crystals.forEach((m, i) => { m.visible = true; void i; });
    this.flames.forEach((m, i) => { const k = 1 + 0.12 * Math.sin(pf * 0.9 + i * 1.7) + 0.08 * Math.sin(pf * 2.3 + i); m.scale.set(1 / Math.sqrt(k), k, 1); m.lookAt(cam.position.x, m.position.y, cam.position.z); });
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0, wi = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * Math.max(1, sc2)))) continue;
      const a = p.geo === "wide" ? this.wide(wi++) : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(p.pitch ?? 0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = wi; i < this.wides.length; i++) this.wides[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e3 of fused) e3.bind();
    return focus;
  }
}
export type { V3 };
