// The Piazza: lawn, marble paving, cathedral, baptistery, city wall, houses and hills, plus the tower built floor by
// floor as a kinematic chain (each floor sits on the top of the one below, leaning, the upper ones bent back).
// Sky, light rig, clouds and the character cards work exactly like the bridge short.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, quad } from "./build";
import { rep, ctex, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone, twoTone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, WIDE } from "./cast";
import { FPS, D0, SHOTS, camAt, ShotDef, V3, CX, T, ruined } from "./story";
import { CHAIR } from "./cast";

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

const inq = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u = 1, v = 1) => quad(a, b, c, d, u, v);
const glowTex = () => ctex("torchGlow", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,190,110,1)"); gr.addColorStop(0.35, "rgba(255,150,70,.45)"); gr.addColorStop(1, "rgba(255,120,50,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const TXT = "'DejaVu Sans', Arial, sans-serif";
/** storm outside: dark rain sky over a dim skyline; `flash` = the same with a lightning bolt and a lit sky; `ruin` = grey dead sky */
const stormWin = (mode: "storm" | "flash" | "ruin") => ctex("win" + mode, 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  if (mode === "flash") { gr.addColorStop(0, "#c9d6ff"); gr.addColorStop(1, "#6f80b8"); }
  else if (mode === "ruin") { gr.addColorStop(0, "#9da39a"); gr.addColorStop(1, "#c3c6bb"); }
  else { gr.addColorStop(0, "#0a1024"); gr.addColorStop(1, "#28355e"); }
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  // clouds
  for (let i = 0; i < 14; i++) { g.fillStyle = mode === "flash" ? "rgba(255,255,255,.35)" : mode === "ruin" ? "rgba(120,128,120,.35)" : "rgba(60,72,110,.55)"; g.beginPath(); g.ellipse(r() * 512, r() * 200, 60 + r() * 90, 20 + r() * 30, 0, 0, 7); g.fill(); }
  if (mode === "flash") {
    g.strokeStyle = "#ffffff"; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath();
    let x = 300, y = 0; g.moveTo(x, y); while (y < 330) { x += (r() - 0.5) * 70; y += 30 + r() * 30; g.lineTo(x, y); } g.stroke();
    g.lineWidth = 3; g.strokeStyle = "#e8f0ff"; g.stroke();
  }
  // skyline
  for (let x = 0; x < 512; x += 40 + Math.floor(r() * 26)) {
    const h = 110 + r() * 170;
    g.fillStyle = mode === "flash" ? "#2a3258" : mode === "ruin" ? "#5c625c" : "#121830"; g.fillRect(x, 512 - h, 42, h);
    if (mode === "ruin") { g.fillStyle = "#9da39a"; g.beginPath(); g.moveTo(x, 512 - h); g.lineTo(x + 20, 512 - h + 30); g.lineTo(x + 42, 512 - h - 10); g.lineTo(x + 42, 512 - h - 40); g.lineTo(x, 512 - h - 40); g.fill(); }
    else for (let y = 512 - h + 12; y < 500; y += 22) for (let wx = x + 6; wx < x + 38; wx += 12) if (r() < 0.3) { g.fillStyle = "#e8c070"; g.fillRect(wx, y, 6, 9); }
  }
  // rain streaks
  if (mode !== "ruin") { g.strokeStyle = mode === "flash" ? "rgba(255,255,255,.6)" : "rgba(170,190,240,.45)"; g.lineWidth = 2;
    for (let i = 0; i < 140; i++) { const x = r() * 560, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 14, y + 40); g.stroke(); } }
  g.strokeStyle = "#e9e4da"; g.lineWidth = 20; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
});
const wallpaper = () => ctex("wallpaper", 512, 512, (g) => {
  g.fillStyle = "#8fa293"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#86998a"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 24, 512);
  g.fillStyle = "rgba(255,255,255,.08)"; for (let x = 32; x < 512; x += 64) for (let y = 20; y < 512; y += 64) { g.beginPath(); g.arc(x + 12, y, 6, 0, 7); g.fill(); }
});
const tiles = () => ctex("kTiles", 512, 512, (g) => {
  g.fillStyle = "#e8e2d2"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#b3ab98"; g.lineWidth = 5;
  for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
});
const floorTiles = () => ctex("fTiles", 512, 512, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#cfc7b4" : "#6f6a62"; g.fillRect(i * 64, j * 64, 64, 64); }
});
/** a paper notice on the fridge: title, big line, small print, optional red stamp */
const paper = (key: string, title: string, big: string, stamp: string | null, tint: string) => ctex("paper" + key, 512, 680, (g) => {
  g.fillStyle = tint; g.fillRect(0, 0, 512, 680);
  g.strokeStyle = "#6a6458"; g.lineWidth = 6; g.strokeRect(3, 3, 506, 674);
  g.fillStyle = "#1c1c22"; g.textAlign = "center";
  g.font = `bold 58px ${TXT}`; g.fillText(title, 256, 100);
  g.fillRect(40, 130, 432, 6);
  g.fillStyle = "#555"; for (let i = 0; i < 4; i++) g.fillRect(50, 175 + i * 34, 300 + (i * 53) % 110, 12);
  g.fillStyle = "#14141a"; g.font = `bold 92px ${TXT}`; g.fillText(big, 256, 400);
  g.fillStyle = "#555"; for (let i = 0; i < 3; i++) g.fillRect(50, 450 + i * 30, 380 - i * 40, 10);
  if (stamp) {
    g.save(); g.translate(256, 590); g.rotate(-0.12); g.strokeStyle = "#d0202a"; g.lineWidth = 10; g.strokeRect(-215, -52, 430, 96);
    g.fillStyle = "#d0202a"; g.font = `bold 62px ${TXT}`; g.fillText(stamp, 0, 20); g.restore();
  }
});
const magnetTex = () => ctex("magnet", 64, 64, (g) => { g.fillStyle = "#e0402a"; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.strokeStyle = "#241726"; g.lineWidth = 6; g.stroke(); });
/** the game case cover */
export const coverTex = () => ctex("cover", 640, 900, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 900); gr.addColorStop(0, "#1a1516"); gr.addColorStop(0.6, "#3b1a1c"); gr.addColorStop(1, "#0c0a0c");
  g.fillStyle = gr; g.fillRect(0, 0, 640, 900);
  // red sun + ruined skyline
  g.fillStyle = "#c8262c"; g.beginPath(); g.arc(320, 470, 150, 0, 7); g.fill();
  g.fillStyle = "#0c0a0c";
  for (let x = 0; x < 640; x += 50 + Math.floor(r() * 30)) { const h = 140 + r() * 260; g.fillRect(x, 820 - h, 46, h); g.fillStyle = "#3b1a1c"; for (let k = 0; k < 4; k++) g.fillRect(x + 6 + r() * 30, 820 - h + 20 + r() * (h - 40), 8, 12); g.fillStyle = "#0c0a0c"; }
  g.fillRect(0, 820, 640, 80);
  // the white stick figure
  g.strokeStyle = "#f4f1ea"; g.fillStyle = "#f4f1ea"; g.lineWidth = 10; g.lineCap = "round";
  g.beginPath(); g.arc(320, 640, 22, 0, 7); g.fill();
  g.beginPath(); g.moveTo(320, 662); g.lineTo(320, 730); g.moveTo(320, 680); g.lineTo(292, 712); g.moveTo(320, 680); g.lineTo(348, 712); g.moveTo(320, 730); g.lineTo(300, 780); g.moveTo(320, 730); g.lineTo(340, 780); g.stroke();
  g.textAlign = "center"; g.fillStyle = "#f4f1ea"; g.font = `bold 92px ${TXT}`; g.fillText("DIARY", 320, 130); g.font = `bold 60px ${TXT}`; g.fillText("OF THE END", 320, 205);
  g.fillStyle = "#c8262c"; g.fillRect(170, 235, 300, 8);
  g.fillStyle = "#f4f1ea"; g.font = `bold 26px ${TXT}`; g.fillText("SOBREVIVA 7 DIAS", 320, 880);
  g.strokeStyle = "#0a0a0a"; g.lineWidth = 16; g.strokeRect(0, 0, 640, 900);
});
const crackTex = () => ctex("crack", 512, 512, (g, r) => {
  g.strokeStyle = "#1a1418"; g.lineCap = "round";
  for (let k = 0; k < 7; k++) { let x = 256, y = 256, a = (k / 7) * Math.PI * 2 + r(); g.lineWidth = 9 - k % 3 * 2; g.beginPath(); g.moveTo(x, y);
    for (let s2 = 0; s2 < 6; s2++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (24 + 20 * r()); y += Math.sin(a) * (24 + 20 * r()); g.lineTo(x, y); } g.stroke(); }
});
const stainTex = () => ctex("stain", 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(60,58,40,.75)"); gr.addColorStop(1, "rgba(60,58,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const vineTex = () => ctex("vine", 256, 512, (g, r) => {
  g.strokeStyle = "#3b5a2a"; g.lineWidth = 8; g.lineCap = "round";
  for (let k = 0; k < 4; k++) { let x = 40 + k * 60, y = 0; g.beginPath(); g.moveTo(x, y); while (y < 480) { x += (r() - 0.5) * 40; y += 30; g.lineTo(x, y); } g.stroke();
    for (let y2 = 20; y2 < 460; y2 += 40) { g.fillStyle = r() < 0.5 ? "#4f7a35" : "#5f8c3f"; g.beginPath(); g.ellipse(40 + k * 60 + (r() - 0.5) * 40, y2, 16, 9, r() * 3, 0, 7); g.fill(); } }
});
/** street-facing facade of a ruined block: window grid, broken/black panes, cracks and soot */
const facadeTex = (key: string, base: string, cols: number, rows: number) => ctex("fac" + key, 512, 512 * rows / cols > 1024 ? 1024 : Math.max(256, Math.round(512 * rows / cols)), (g, r) => {
  const W = 512, H = g.canvas.height, cw = W / cols, rh = H / rows;
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,40,36,${0.05 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 60, 10 + r() * 50, 0, 0, 7); g.fill(); }
  for (let c = 0; c < cols; c++) for (let w = 0; w < rows; w++) {
    const x = c * cw + cw * 0.2, y = w * rh + rh * 0.22, ww = cw * 0.6, hh2 = rh * 0.55, k = r();
    g.fillStyle = "#3a3e40"; g.fillRect(x - 4, y - 4, ww + 8, hh2 + 8);
    g.fillStyle = k < 0.45 ? "#0c0d0f" : k < 0.8 ? "#56636a" : "#7d8a8c"; g.fillRect(x, y, ww, hh2);
    if (k >= 0.45 && k < 0.8) { g.fillStyle = "#0c0d0f"; g.beginPath(); g.moveTo(x + ww * r(), y); g.lineTo(x + ww, y + hh2 * r()); g.lineTo(x + ww, y); g.fill(); }
    if (r() < 0.25) { g.fillStyle = "rgba(20,18,16,.55)"; g.beginPath(); g.ellipse(x + ww / 2, y - 6, ww * 0.6, rh * 0.25, 0, Math.PI, 0); g.fill(); }
  }
  g.strokeStyle = "#1e1c1c"; g.lineWidth = 4;
  for (let k = 0; k < 6; k++) { let x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); for (let s2 = 0; s2 < 6; s2++) { x += (r() - 0.5) * 50; y += 15 + r() * 25; g.lineTo(x, y); } g.stroke(); }
});
const asphalt = () => ctex("asphalt", 1024, 1024, (g, r) => {
  g.fillStyle = "#57595a"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,30,30,.15)" : "rgba(200,200,190,.08)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 4 + r() * 30, 3 + r() * 14, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = "#c9c09a"; for (let y = 0; y < 1024; y += 256) g.fillRect(500, y + 40, 24, 150);
  g.strokeStyle = "#232323"; g.lineWidth = 5;
  for (let k = 0; k < 8; k++) { let x = r() * 1024, y = r() * 1024; g.beginPath(); g.moveTo(x, y); for (let s2 = 0; s2 < 8; s2++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
});
const signTex = () => ctex("bldSign", 1024, 200, (g) => {
  g.fillStyle = "#2b3a34"; g.fillRect(0, 0, 1024, 200); g.strokeStyle = "#9a9a88"; g.lineWidth = 12; g.strokeRect(6, 6, 1012, 188);
  g.fillStyle = "#d9d2b8"; g.textAlign = "center"; g.font = `bold 96px ${TXT}`; g.fillText("EDIFÍCIO SÃO JORGE", 512, 135);
  g.fillStyle = "#2b3a34"; g.fillRect(610, 40, 90, 120);
});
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
  private cloudMaps: Record<"day" | "golden" | "night" | "hall" | "ruin", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sets: Record<"apt" | "city", THREE.Group> = { apt: new THREE.Group(), city: new THREE.Group() };
  private ruin = new THREE.Group();
  private realOnly = new THREE.Group();
  private win!: THREE.Mesh;
  private winTex!: Record<"storm" | "flash" | "ruin", THREE.Texture>;
  private chairGlow!: THREE.MeshBasicMaterial;
  private lampGlow: THREE.Mesh[] = [];
  private box!: THREE.Mesh;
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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)), hall: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)), ruin: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.ruin.cloud)) };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 140 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 40, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- the apartment: origin, back wall z = 3; living corner left (VR chair, window), kitchen right ----
    {
      const A = this.sets.apt, x0 = -3.6, x1 = 3.6, z0 = -3.4, z1 = 3.0, h = 2.6;
      const M = {
        floor: lam("aptFloor", () => ({ map: rep(wood(), 2, 2) })),
        kfloor: lam("aptKFloor", () => ({ map: rep(floorTiles(), 3, 3) })),
        wall: lam("aptWall", () => ({ map: rep(wallpaper(), 4, 1) })),
        tile: lam("aptTile", () => ({ map: rep(tiles(), 4, 1) })),
        trim: lam("aptTrim", () => ({ color: "#e4ddcc" })),
        cab: lam("aptCab", () => ({ color: "#b48f66" })),
        top: lam("aptTop", () => ({ color: "#d9d3c4" })),
        dark: lam("aptDark", () => ({ color: "#2b2d36" })),
        steel: lam("aptSteel", () => ({ color: "#a9b0b6" })),
        fridge: lam("aptFridge", () => ({ color: "#e9edf0" })),
        table: lam("aptTable", () => ({ color: "#8c6444" })),
        red: lam("aptRed", () => ({ color: "#b8352f" })),
        mug: lam("aptMug", () => ({ color: "#e6e2d6" })),
        chairBody: lam("vrBody", () => ({ color: "#30343f" })),
        chairPad: lam("vrPad", () => ({ color: "#454b5a" })),
        chairShell: lam("vrShell", () => ({ color: "#d8dce2" })),
        lamp: lam("aptLamp", () => ({ color: "#3a3330" })),
        boxC: lam("aptCarton", () => ({ color: "#b98f5c" })),
        rug: lam("aptRug", () => ({ color: "#7a3f3a" })),
        rock: lam("aptRubble", () => ({ color: "#8c8a84" })),
        beam: lam("aptBeam", () => ({ color: "#6e5a48" })),
      };
      const b = new Batch();
      b.add(quadUp(x0, 0.35, z0, z1, 1, 1), M.floor);
      b.add(quadUp(0.35, x1, z0, z1, 2.4, 2.1), M.kfloor);
      b.add(inq(V(x1, 0, z1), V(x0, 0, z1), V(x0, h, z1), V(x1, h, z1), 4, 1), M.wall);   // back wall (faces -z)
      b.add(inq(V(x0, 0, z1), V(x0, 0, z0), V(x0, h, z0), V(x0, h, z1), 4, 1), M.wall);   // left (faces +x)
      b.add(inq(V(x1, 0, z0), V(x1, 0, z1), V(x1, h, z1), V(x1, h, z0), 4, 1), M.wall);   // right (faces -x)
      b.add(inq(V(x0, 0, z0), V(x1, 0, z0), V(x1, h, z0), V(x0, h, z0), 4, 1), M.wall);   // front (faces +z)
      b.add(boxGeo(V(x0, 0, z1 - 0.05), V(x1, 0.1, z1)), M.trim);
      b.add(boxGeo(V(x0, 0, z0), V(x0 + 0.05, 0.1, z1)), M.trim);
      // window frame + sill on the back wall (living side)
      b.add(boxGeo(V(-2.0, 0.86, z1 - 0.16), V(-0.6, 0.92, z1)), M.trim);
      b.add(boxGeo(V(-2.0, 0.92, z1 - 0.06), V(-1.92, 2.2, z1)), M.trim); b.add(boxGeo(V(-0.68, 0.92, z1 - 0.06), V(-0.6, 2.2, z1)), M.trim);
      b.add(boxGeo(V(-2.0, 2.14, z1 - 0.06), V(-0.6, 2.22, z1)), M.trim);
      // the VR chair: a chunky pod in the corner, facing the room
      const cx = CHAIR.x, cz = CHAIR.z;
      b.add(cyl(0.62, 0.62, 0.1, 40), M.chairBody, at(cx, 0, cz));
      b.add(cyl(0.16, 0.13, 0.32, 20), M.chairBody, at(cx, 0.1, cz));
      b.add(boxGeo(V(cx - 0.46, 0.38, cz - 0.6), V(cx + 0.46, 0.52, cz + 0.2)), M.chairPad);
      b.add(boxGeo(V(cx - 0.5, 0.3, cz - 0.62), V(cx + 0.5, 0.4, cz + 0.22)), M.chairShell);
      b.add(boxGeo(V(cx - 0.48, 0.5, cz + 0.16), V(cx + 0.48, 1.62, cz + 0.42)), M.chairPad);
      b.add(boxGeo(V(cx - 0.56, 0.4, cz + 0.36), V(cx + 0.56, 1.72, cz + 0.52)), M.chairShell);
      b.add(boxGeo(V(cx - 0.58, 1.6, cz + 0.0), V(cx + 0.58, 2.06, cz + 0.5)), M.chairShell);         // headrest hood
      b.add(boxGeo(V(cx - 0.5, 1.64, cz - 0.04), V(cx + 0.5, 1.98, cz + 0.02)), M.chairBody);
      for (const sd of [-1, 1]) {
        b.add(boxGeo(V(cx + sd * 0.5 - 0.1, 0.52, cz - 0.55), V(cx + sd * 0.5 + 0.1, 0.76, cz + 0.36)), M.chairShell); // armrests
        b.add(boxGeo(V(cx + sd * 0.5 - 0.07, 0.76, cz - 0.5), V(cx + sd * 0.5 + 0.07, 0.86, cz - 0.36)), M.chairBody);   // stick
        b.add(boxGeo(V(cx + sd * 0.66 - 0.06, 0.4, cz - 0.3), V(cx + sd * 0.66 + 0.06, 1.7, cz + 0.5)), M.chairBody);   // side wings
      }
      b.add(boxGeo(V(cx - 0.36, 0.08, cz - 1.05), V(cx + 0.36, 0.2, cz - 0.62)), M.chairPad);                          // footrest
      // cable to the wall
      b.add(boxGeo(V(cx + 0.2, 0.0, cz + 0.5), V(cx + 0.28, 0.06, z1)), M.chairBody);
      // shipping carton, rug, floor lamp
      b.add(boxGeo(V(-1.15, 0, 2.2), V(-0.55, 0.55, 2.85)), M.boxC);
      b.add(boxGeo(V(-2.4, 0.004, -0.3), V(-0.2, 0.014, 1.2)), M.rug);
      b.add(cyl(0.18, 0.18, 0.04, 20), M.lamp, at(-0.15, 0, 2.6)); b.add(cyl(0.025, 0.025, 1.5, 8), M.lamp, at(-0.15, 0, 2.6));
      // kitchen: base cabinets + counter + sink along the back wall, upper cabinets, backsplash
      b.add(boxGeo(V(0.5, 0, 2.4), V(2.55, 0.86, z1)), M.cab);
      b.add(boxGeo(V(0.46, 0.86, 2.36), V(2.58, 0.92, z1)), M.top);
      b.add(boxGeo(V(1.0, 0.88, 2.5), V(1.55, 0.925, 2.85)), M.steel);
      b.add(boxGeo(V(1.25, 0.92, 2.88), V(1.3, 1.2, 2.93)), M.steel); b.add(boxGeo(V(1.25, 1.16, 2.72), V(1.3, 1.2, 2.93)), M.steel);
      for (const x of [0.52, 1.05, 1.6, 2.1]) b.add(boxGeo(V(x + 0.38, 0.55, 2.38), V(x + 0.42, 0.75, 2.4)), M.dark);
      b.add(boxGeo(V(0.5, 1.62, 2.66), V(2.55, 2.3, z1)), M.cab);
      b.add(inq(V(2.55, 0.92, z1 - 0.01), V(0.5, 0.92, z1 - 0.01), V(0.5, 1.62, z1 - 0.01), V(2.55, 1.62, z1 - 0.01), 2, 0.7), M.tile);
      // fridge in the corner
      b.add(boxGeo(V(2.62, 0.02, 2.28), V(3.48, 1.88, z1)), M.fridge);
      b.add(boxGeo(V(2.62, 1.3, 2.265), V(3.48, 1.31, 2.28)), M.dark);
      b.add(boxGeo(V(2.7, 1.38, 2.22), V(2.74, 1.62, 2.27)), M.steel); b.add(boxGeo(V(2.7, 0.62, 2.22), V(2.74, 1.18, 2.27)), M.steel);
      // table + thermos + mug + chair
      b.add(boxGeo(V(0.95, 0.72, 0.4), V(1.95, 0.77, 1.1)), M.table);
      for (const [x, z] of [[1.0, 0.45], [1.9, 0.45], [1.0, 1.05], [1.9, 1.05]]) b.add(boxGeo(V(x - 0.03, 0, z - 0.03), V(x + 0.03, 0.72, z + 0.03)), M.table);
      b.add(cyl(0.065, 0.065, 0.3, 20), M.red, at(1.2, 0.77, 0.8)); b.add(cyl(0.05, 0.05, 0.06, 16), M.dark, at(1.2, 1.07, 0.8));
      b.add(cyl(0.045, 0.045, 0.1, 16), M.mug, at(1.45, 0.77, 0.7));
      b.add(boxGeo(V(2.05, 0.44, 0.5), V(2.45, 0.48, 0.9)), M.table); b.add(boxGeo(V(2.41, 0.48, 0.5), V(2.45, 0.95, 0.9)), M.table);
      for (const [x, z] of [[2.08, 0.53], [2.42, 0.53], [2.08, 0.87], [2.42, 0.87]]) b.add(boxGeo(V(x - 0.02, 0, z - 0.02), V(x + 0.02, 0.44, z + 0.02)), M.table);
      // pendant cord over the table
      b.add(boxGeo(V(1.44, 1.95, 0.74), V(1.46, h, 0.76)), M.dark);
      b.build(A);
      // window (storm / flash / ruined sky)
      this.winTex = { storm: stormWin("storm"), flash: stormWin("flash"), ruin: stormWin("ruin") };
      this.win = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.22), new THREE.MeshBasicMaterial({ map: this.winTex.storm, fog: false }));
      this.win.position.set(-1.3, 1.53, z1 - 0.012); this.win.rotation.y = Math.PI; this.win.layers.set(NOINK); A.add(this.win);
      // glowing strips on the chair (cyan), lamp shade + pendant bulb (warm)
      this.chairGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.2, 2.8), fog: false });
      const gb = new THREE.Group();
      const strip = (a: THREE.Vector3, bb: THREE.Vector3) => { const m = new THREE.Mesh(boxGeo(a, bb), this.chairGlow); m.layers.set(NOINK); gb.add(m); };
      strip(V(cx - 0.5, 1.98, cz - 0.05), V(cx + 0.5, 2.02, cz + 0.02));
      for (const sd of [-1, 1]) { strip(V(cx + sd * 0.66 - 0.065, 0.45, cz - 0.31), V(cx + sd * 0.66 + 0.065, 1.65, cz - 0.29)); strip(V(cx + sd * 0.5 - 0.11, 0.7, cz - 0.56), V(cx + sd * 0.5 + 0.11, 0.73, cz - 0.54)); }
      strip(V(cx - 0.5, 0.32, cz - 0.64), V(cx + 0.5, 0.36, cz - 0.62));
      A.add(gb);
      const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.9), fog: false });
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 24, 1, true), warm); shade.position.set(-0.15, 1.6, 2.6); shade.layers.set(NOINK);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.16, 24, 1, true), warm); bulb.position.set(1.45, 1.9, 0.75); bulb.layers.set(NOINK);
      this.realOnly.add(shade, bulb); this.lampGlow.push(shade, bulb);
      const gm = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 });
      const g1 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), gm); g1.position.set(-0.15, 1.5, z1 - 0.02); g1.rotation.y = Math.PI; g1.layers.set(NOINK);
      const g2 = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40).rotateX(-Math.PI / 2), gm); g2.position.set(1.45, 0.775, 0.75); g2.layers.set(NOINK);
      this.realOnly.add(g1, g2); this.lampGlow.push(g1, g2);
      A.add(this.realOnly);
      // the bills on the fridge door (+ magnets)
      const pm = (t: THREE.Texture) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.8, 0.8, 0.86) });
      const rent = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), pm(paper("rent", "ALUGUEL", "R$ 850,00", "VENCIDO", "#f3eedf")));
      rent.position.set(2.88, 1.52, 2.262); rent.rotation.set(0, Math.PI, 0.05);
      const luz = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), pm(paper("luz", "CONTA DE LUZ", "R$ 312,40", "AVISO DE CORTE", "#fff6c9")));
      luz.position.set(3.24, 1.0, 2.262); luz.rotation.set(0, Math.PI, -0.06);
      for (const m of [rent, luz]) { m.layers.set(NOINK); A.add(m); }
      const mm = new THREE.MeshBasicMaterial({ map: magnetTex(), transparent: true, alphaTest: 0.5 });
      for (const [x, y] of [[2.88, 1.7], [3.24, 1.18]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), mm); m.position.set(x, y, 2.255); m.rotation.y = Math.PI; m.layers.set(NOINK); A.add(m); }
      // the game case (held in shot 1)
      const cm = new THREE.MeshBasicMaterial({ map: coverTex(), color: new THREE.Color(0.92, 0.9, 0.95) }), sm = new THREE.MeshLambertMaterial({ color: "#121014" });
      this.box = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.27, 0.025), [sm, sm, sm, sm, sm, cm]);
      this.box.layers.set(NOINK); this.box.visible = false; A.add(this.box);
      // ---- the ruined copy: rubble, a fallen beam, cracks, stains, vines ----
      const rb = new Batch();
      for (let i = 0; i < 26; i++) {
        const x = -3.2 + ((i * 2.71) % 6.6), z = -1.0 + ((i * 1.37) % 3.8), s2 = 0.08 + ((i * 7) % 5) * 0.04;
        rb.add(new THREE.DodecahedronGeometry(s2, 0), M.rock, new THREE.Matrix4().compose(V(x, s2 * 0.5, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, 0)), V(1.3, 0.7, 1)));
      }
      rb.add(boxGeo(V(-0.12, -0.1, -1.6), V(0.12, 0.1, 1.6)), M.beam, new THREE.Matrix4().compose(V(0.4, 1.2, 1.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.75, 0.6, 0.2)), V(1, 1, 1)));
      rb.build(this.ruin);
      const cm2 = new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, alphaTest: 0.4, depthWrite: false });
      for (const [x, y, sc] of [[0.2, 2.0, 1.6], [2.0, 1.25, 1.0], [-2.9, 2.2, 1.3], [3.3, 2.3, 0.9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sc, sc), cm2); m.position.set(x, y, z1 - 0.015); m.rotation.y = Math.PI; m.layers.set(NOINK); this.ruin.add(m); }
      const sm2 = new THREE.MeshBasicMaterial({ map: stainTex(), transparent: true, depthWrite: false });
      for (const [x, z, sc] of [[1.0, 1.6, 2.2], [2.4, 0.2, 1.6], [-0.8, 0.6, 2.4]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sc, sc).rotateX(-Math.PI / 2), sm2); m.position.set(x, 0.02, z); m.layers.set(NOINK); this.ruin.add(m); }
      const vm = new THREE.MeshBasicMaterial({ map: vineTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      for (const [x, w] of [[0.65, 0.7], [2.2, 0.6], [-2.95, 0.8]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.6), vm); m.position.set(x, h - 0.8, z1 - 0.02); m.rotation.y = Math.PI; m.layers.set(NOINK); this.ruin.add(m); }
      A.add(this.ruin);
    }

    // ---- the ruined city: street along +z at x = CX, his building closes the view at z = 22 ----
    {
      const Cg = this.sets.city, x = (v: number) => CX + v;
      const road = lam("cityRoad", () => ({ map: rep(asphalt(), 1, 6) }));
      const walk = lam("cityWalk", () => ({ color: "#8e8c84" }));
      const curb = lam("cityCurb", () => ({ color: "#6e6c66" }));
      const conc = lam("cityConc", () => ({ color: "#7a7870" }));
      const rust = lam("cityRust", () => ({ color: "#8a4a32" }));
      const blue = lam("cityCarB", () => ({ color: "#4a6a86" }));
      const glass = lam("cityGlass", () => ({ color: "#2a3034" }));
      const tyre = lam("cityTyre", () => ({ color: "#1e1e22" }));
      const pole = lam("cityPole", () => ({ color: "#3e4246" }));
      const rock = lam("cityRubble", () => ({ color: "#8a8780" }));
      const b = new Batch();
      b.add(quadUp(x(-5), x(5), -30, 22, 1, 1), road);
      for (const sd of [-1, 1]) { b.add(boxGeo(V(x(sd > 0 ? 5 : -7), 0, -30), V(x(sd > 0 ? 7 : -5), 0.15, 22)), walk); b.add(boxGeo(V(x(sd > 0 ? 5 : -5.12), 0, -30), V(x(sd > 0 ? 5.12 : -5), 0.17, 22)), curb); }
      b.add(quadUp(x(-40), x(40), -60, 60, 1, 1, -0.01), conc);
      // blocks on both sides: body box + facade plane on the street side, broken tops
      const blocks: [number, number, number, number, string][] = [];
      let zz = -26;
      for (let i = 0; zz < 20; i++) { const d = 7 + ((i * 3) % 4) * 1.5; blocks.push([zz, zz + d, 9 + ((i * 5) % 4) * 4, i, ["#9a8f80", "#8a8c86", "#a39a86", "#7f8680"][i % 4]]); zz += d + 0.6; }
      for (const sd of [-1, 1]) for (const [za, zb, hh0, i, col] of blocks) {
        const hh = hh0 + (sd > 0 ? 2 : 0), xa = sd > 0 ? 7.2 : -15, xb = sd > 0 ? 15 : -7.2;
        const bm = lam("blk" + col, () => ({ color: col }));
        b.add(boxGeo(V(x(xa), 0, za), V(x(xb), hh, zb)), bm);
        // jagged broken top
        for (let k = 0; k < 3; k++) b.add(boxGeo(V(x(xa + k * 2.2), hh, za + k), V(x(xa + k * 2.2 + 2), hh + 1 + ((i + k) % 3), zb - 2 - k)), bm);
        const ft = facadeTex(`${sd}${i}`, col, 4, Math.max(2, Math.round(hh / 3)));
        const fm = new THREE.Mesh(new THREE.PlaneGeometry(zb - za, hh), twoTone(new THREE.MeshLambertMaterial({ map: ft })));
        fm.position.set(x(sd > 0 ? 7.19 : -7.19), hh / 2, (za + zb) / 2); fm.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; Cg.add(fm);
      }
      // his building across the end of the street
      const home = lam("homeBlk", () => ({ color: "#b0a48c" }));
      b.add(boxGeo(V(x(-9), 0, 22), V(x(9), 15, 30)), home);
      b.add(boxGeo(V(x(-9), 15, 22), V(x(-2), 17, 30)), home); b.add(boxGeo(V(x(3), 15, 22), V(x(9), 16, 30)), home);
      b.add(boxGeo(V(x(-1.6), 0, 21.2), V(x(1.6), 3.0, 22)), conc);                          // entrance porch
      b.add(boxGeo(V(x(-1.8), 3.0, 20.9), V(x(1.8), 3.2, 22)), curb);
      // abandoned cars
      const car = (cx2: number, cz: number, yaw: number, mat: THREE.Material, flip = false) => {
        const m = new THREE.Matrix4().compose(V(x(cx2), flip ? 1.3 : 0, cz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, flip ? Math.PI : 0)), V(1, 1, 1));
        b.add(boxGeo(V(-0.9, 0.35, -2.1), V(0.9, 0.95, 2.1)), mat, m);
        b.add(boxGeo(V(-0.8, 0.95, -1.0), V(0.8, 1.45, 1.1)), glass, m);
        for (const [wx, wz] of [[-0.9, -1.3], [0.9, -1.3], [-0.9, 1.3], [0.9, 1.3]]) b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16).rotateZ(Math.PI / 2), tyre, new THREE.Matrix4().multiplyMatrices(m, at(wx, 0.35, wz)));
      };
      car(-2.8, 9, 0.35, rust); car(3.0, 14, -0.6, blue); car(-3.2, 17, 1.4, rust, true); car(2.4, -6, 0.2, blue);
      // bent lamp posts, rubble, a fallen slab
      for (const [px, pz, tilt] of [[-5.4, 2, 0.25], [5.4, 7, -0.4], [-5.4, 15, 0.1]] as const) {
        const m = new THREE.Matrix4().compose(V(x(px), 0.15, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt)), V(1, 1, 1));
        b.add(cyl(0.08, 0.06, 5, 10), pole, m);
        b.add(boxGeo(V(-0.05, 4.9, -0.05), V(0.9, 5.0, 0.05)), pole, m);
      }
      for (let i = 0; i < 40; i++) {
        const rx = (i % 2 ? 1 : -1) * (3.5 + ((i * 1.7) % 3.2)), rz = -4 + ((i * 3.3) % 25), s2 = 0.15 + ((i * 7) % 5) * 0.08;
        b.add(new THREE.DodecahedronGeometry(s2, 0), rock, new THREE.Matrix4().compose(V(x(rx), s2 * 0.4, rz), new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 1.3, 0)), V(1.4, 0.7, 1)));
      }
      b.add(boxGeo(V(-1.8, -0.2, -1.2), V(1.8, 0.2, 1.2)), conc, new THREE.Matrix4().compose(V(x(4.0), 0.3, 11), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0.4, 0.25)), V(1, 1, 1)));
      b.build(Cg);
      const hf = new THREE.Mesh(new THREE.PlaneGeometry(18, 15), twoTone(new THREE.MeshLambertMaterial({ map: facadeTex("home", "#b0a48c", 6, 5) })));
      hf.position.set(x(0), 7.5, 21.99); hf.rotation.y = Math.PI; Cg.add(hf);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.66), new THREE.MeshLambertMaterial({ map: signTex() }));
      sg.position.set(x(0), 3.6, 21.95); sg.rotation.set(0, Math.PI, -0.06); sg.layers.set(NOINK); Cg.add(sg);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.4), new THREE.MeshBasicMaterial({ color: "#0b0c0e" }));
      door.position.set(x(0), 1.2, 21.18); door.rotation.y = Math.PI; Cg.add(door);
      const cr = new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, alphaTest: 0.4, depthWrite: false });
      for (const [px, pz, sc] of [[0.5, 6, 3], [-2, 12, 2.4], [1.5, 1, 2], [-1, 18, 2.6]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sc, sc).rotateX(-Math.PI / 2), cr); m.position.set(x(px), 0.02, pz); m.layers.set(NOINK); Cg.add(m); }
      const st2 = new THREE.MeshBasicMaterial({ map: stainTex(), transparent: true, depthWrite: false });
      for (const [px, pz, sc] of [[-1.5, 4, 4], [2, 9, 3], [0, 15, 5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sc, sc).rotateX(-Math.PI / 2), st2); m.position.set(x(px), 0.015, pz); m.layers.set(NOINK); Cg.add(m); }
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
    if (s.env === "city") Rr = Math.max(Rr, 40);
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
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    }
    for (const [k, g] of Object.entries(this.sets)) g.visible = k === s.env;
    const rz = ruined(id);
    this.ruin.visible = rz; this.realOnly.visible = !rz;
    const flash = [T.flash1, T.flash2, 13.6, T.flash3].some((ft) => t >= ft && t < ft + 0.22 && !(t >= ft + 0.08 && t < ft + 0.13));
    (this.win.material as THREE.MeshBasicMaterial).map = rz ? this.winTex.ruin : flash ? this.winTex.flash : this.winTex.storm;
    // the chair wakes up when the headset goes on; the power cut kills the lamps (not the chair)
    const on = t >= T.headset ? 1 : 0.18, cut = id === 14 && t >= T.dark;
    this.chairGlow.color.setRGB(0.5 * on, 2.2 * on, 2.8 * on);
    this.lampGlow.forEach((m) => (m.visible = !cut && !rz));
    this.box.visible = id === 1;
    if (id === 1) { this.box.position.set(-0.3, 1.13 + 0.01 * Math.sin(t * 2), -0.05); this.box.rotation.set(-0.08, 0.12 * Math.sin(t * 0.7) + 0.05, 0.03); }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = "#ffffff";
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
