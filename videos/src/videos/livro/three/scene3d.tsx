// The 3D side of "O Livro -1": light presets, one camera per shot, the World (sky, sun, fog, the five places) and
// the ThreeCanvas view with the skill's post chain (ink -> lens blur -> bloom -> Neutral tone map -> grade).
// The 2D layer (puppets, book, panels, captions) is drawn on top in Livro.tsx; puppets are pinned to 3D ground
// points with project(), so they stand in the world while the camera creeps.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { TONE, untone } from "./shade";
import { InkPass, noInkFallback, NOINK } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, gradeFor } from "./grade";
import { ctex, cloudHD, rng } from "./paint";
import { buildPlaces, Place, PlaceName, PLACE_X, BOOK_MEADOW, BOOK_CAMP } from "./places";
import { makeBook, poseBook, makeWolf, poseWolf, BookRig, WolfRig } from "./props";

export const W3 = 1080, H3 = 1920;
export type V3 = [number, number, number];
type C3 = [number, number, number];

// ---------------- light presets (on-screen targets; shade.ts two-tone) ----------------
export type LightName = "dawn" | "day" | "forest" | "dusk" | "night" | "chapel";
type Light = {
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number; bounce: C3; sat: number;
  sky: string[]; skyE: number[]; fog: string; fogNear: number; fogFar: number;
  sunCol: string; sunI: number; disc: boolean; stars: boolean; cloud: { lit: string; mid: string; shade: string }; grade: "day" | "golden";
};
export const LIGHT: Record<LightName, Light> = {
  dawn: {
    lit: [1.62, 1.24, 0.88], shade: [0.48, 0.42, 0.48], lift: [0.04, 0.05, 0.1], lambert: 0.35, sideK: 0.84, term: 0.16, bounce: [0.03, 0.015, 0], sat: 1.08,
    sky: ["#ffe3b4", "#f9d0a2", "#bccfe6", "#7ea8dc", "#4f80c8"], skyE: [0, 4, 12, 24, 50], fog: "#f2dcc2", fogNear: 35, fogFar: 520,
    sunCol: "#ffd8a8", sunI: 3, disc: true, stars: false, cloud: { lit: "#fff0dc", mid: "#f6cdb8", shade: "#b8b4d8" }, grade: "golden",
  },
  day: {
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.38], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2, bounce: [0, 0, 0], sat: 1.06,
    sky: ["#c4daf0", "#a2c6ec", "#6a9fe0", "#4f8cdb", "#3373cc"], skyE: [0, 3, 8, 16, 40], fog: "#c4daf0", fogNear: 40, fogFar: 520,
    sunCol: "#fff3e0", sunI: 2.8, disc: false, stars: false, cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" }, grade: "day",
  },
  forest: {
    lit: [1.5, 1.42, 1.08], shade: [0.15, 0.21, 0.24], lift: [0.02, 0.05, 0.05], lambert: 0.4, sideK: 0.82, term: 0.2, bounce: [0.0, 0.02, 0.0], sat: 1.06,
    sky: ["#d8e6c8", "#b4d0bc", "#88b0c4", "#6a98cc", "#4f80c4"], skyE: [0, 4, 12, 24, 50], fog: "#86a88c", fogNear: 10, fogFar: 120,
    sunCol: "#fff0c8", sunI: 2.6, disc: false, stars: false, cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" }, grade: "day",
  },
  dusk: {
    lit: [1.55, 0.78, 0.36], shade: [0.17, 0.16, 0.34], lift: [0.04, 0.05, 0.15], lambert: 0.35, sideK: 0.82, term: 0.08, bounce: [0.04, 0.02, 0], sat: 1.1,
    sky: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#6a5f8a"], skyE: [0, 4, 10, 20, 40], fog: "#e8a888", fogNear: 40, fogFar: 420,
    sunCol: "#ffab5e", sunI: 5, disc: true, stars: false, cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" }, grade: "golden",
  },
  // the wake: warm window light from high up, candle-warm shade, the room fading into dusk beyond the pews
  chapel: {
    lit: [1.55, 1.36, 1.1], shade: [0.3, 0.25, 0.32], lift: [0.04, 0.03, 0.06], lambert: 0.4, sideK: 0.84, term: 0.18, bounce: [0.03, 0.02, 0.01], sat: 1.04,
    sky: ["#4a3a36", "#3e302e", "#322626", "#281e1e", "#1e1616"], skyE: [0, 4, 12, 24, 50], fog: "#3a2c2a", fogNear: 7, fogFar: 26,
    sunCol: "#ffe8c4", sunI: 2.6, disc: false, stars: false, cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" }, grade: "golden",
  },
  // night by the fire: the "sun" is the firelight (warm, low, from the fire's side), shadow tone = moonlit blue
  night: {
    lit: [1.95, 0.98, 0.42], shade: [0.075, 0.095, 0.21], lift: [0.02, 0.03, 0.09], lambert: 0.55, sideK: 0.85, term: 0.25, bounce: [0.02, 0.01, 0], sat: 1.0,
    sky: ["#34467a", "#26386a", "#1a2a58", "#121e46", "#0a1232"], skyE: [0, 4, 12, 24, 50], fog: "#1e2a4c", fogNear: 20, fogFar: 260,
    sunCol: "#ffb070", sunI: 2.2, disc: false, stars: true, cloud: { lit: "#6a7aa8", mid: "#4a5888", shade: "#2a3668" }, grade: "day",
  },
};

// ---------------- one camera per shot (index into Livro's SHOTS; local place coordinates) ----------------
export type Cam3 = {
  place: PlaceName; light: LightName; pos: V3; look: V3; fov?: number; roll?: number; rate?: number;
  az?: number; el?: number; focus?: V3; cInf?: number; fire?: boolean; slide?: V3; rel?: boolean;
};
const MEADOW_WIDE: Cam3 = { place: "meadow", light: "dawn", pos: [6.5, 1.5, 9.5], look: [14, 3.5, -40], fov: 48, az: -30, el: 10, cInf: 18, focus: [8, 1, 2] };
const CLEAR_BLUR: Cam3 = { place: "clearing", light: "forest", pos: [0.5, 1.6, 7], look: [0, 1.2, -6], fov: 46, az: 160, el: 38, cInf: 18, focus: [0, 1, 4] };
const CAMP_BLUR: Cam3 = { place: "camp", light: "night", pos: [2.5, 1.3, 4.5], look: [-0.5, 0.6, -1], fov: 46, az: -60, el: 14, cInf: 20, focus: [0, 0.5, 2.5], fire: true };
export const CAM3: Record<number, Cam3> = {
  0: { place: "chapel", light: "chapel", pos: [0, 3.9, 1.9], look: [0, 0.6, -0.15], fov: 44, az: -140, el: 58, cInf: 14, focus: [0, 0.75, 0], rate: 0.004 },
  1: { place: "meadow", light: "dawn", pos: [2.6, 1.25, 9.5], look: [0.4, 3.0, 0], fov: 52, az: -125, el: 18, cInf: 9, focus: [0.15, 0.8, 0.85], rate: 0.004 },
  2: { place: "road", light: "day", pos: [0.6, 1.7, 22], look: [-1, 5, -60], fov: 42, az: 60, el: 38, cInf: 3, focus: [0, 1, 14], rate: 0.002 },
  3: { place: "meadow", rel: true, light: "dawn", pos: [1.7, 0.55, 2.1], look: [1.15, 0.03, 1.2], fov: 38, az: 160, el: 40, cInf: 18, focus: [1.15, 0.05, 1.2], rate: 0.004 },
  4: { place: "meadow", rel: true, light: "dawn", pos: [1.2, 0.72, 1.5], look: [1.15, 0.0, 1.18], fov: 36, az: 160, el: 40, cInf: 14, focus: [1.15, 0.03, 1.2], rate: 0.005 },
  5: { place: "road", light: "day", pos: [3.5, 1.45, 15], look: [8, 2.4, -10], fov: 46, az: 75, el: 40, cInf: 7, focus: [4, 1, 9], rate: 0.002 },
  7: { place: "meadow", light: "dawn", pos: [-1.2, 1.35, 4.6], look: [0.6, 1.2, 0.5], fov: 44, az: -25, el: 12, cInf: 14, focus: [0.35, 1.2, 1.6], rate: 0.003 },
  8: { place: "meadow", rel: true, light: "dawn", pos: [0.85, 0.8, 1.85], look: [1.15, 0.03, 1.2], fov: 38, az: 160, el: 40, cInf: 16, focus: [1.15, 0.05, 1.15], rate: 0.005 },
  9: MEADOW_WIDE, 10: { ...MEADOW_WIDE, look: [16, 3.0, -40] },
  11: { place: "meadow", light: "dawn", pos: [6.8, 1.45, 8.6], look: [9, 2.2, -10], fov: 46, az: -35, el: 10, cInf: 7, focus: [5, 1.2, 4.5], rate: 0.002 },
  12: { place: "meadow", light: "dawn", pos: [6.8, 1.45, 8.6], look: [9, 2.2, -10], fov: 46, az: -35, el: 10, cInf: 7, focus: [5, 1.2, 4.5], rate: 0.002 },
  13: { place: "trail", light: "forest", pos: [0.6, 1.6, 14], look: [0, 2.0, -20], fov: 46, az: 170, el: 40, cInf: 6, focus: [0.3, 1, 6], rate: 0.002 },
  14: { place: "clearing", rel: true, light: "forest", pos: [-1.3, 1.0, 2.6], look: [-0.5, 0.28, 0], fov: 46, az: -120, el: 40, cInf: 8, focus: [0, 0.4, 0], rate: 0.003 },
  15: { place: "clearing", rel: true, light: "forest", pos: [0.28, 0.82, 0.95], look: [-0.08, 0.55, 0.3], fov: 40, az: -120, el: 40, cInf: 16, focus: [-0.08, 0.55, 0.3], rate: 0.005 },
  16: { place: "clearing", light: "forest", pos: [-3.2, 1.4, 4.6], look: [0.3, 1.0, -0.5], fov: 44, az: -120, el: 40, cInf: 10, focus: [-0.4, 1, 1.2], rate: 0.003 },
  17: CLEAR_BLUR, 18: CLEAR_BLUR, 19: { ...CLEAR_BLUR, pos: [-1.5, 1.4, 5], look: [1, 0.8, -4] },
  20: { place: "camp", light: "dusk", pos: [-2.4, 1.7, 6.5], look: [20, 2, -120], fov: 50, az: 15, el: 7, cInf: 12, focus: [0, 1.2, 2.2], rate: 0.003 },
  22: { place: "camp", light: "night", pos: [0.3, 1.0, 3.6], look: [0, 0.5, 0], fov: 42, az: 180, el: 14, cInf: 12, focus: [0, 0.4, 0], fire: true, rate: 0.004 },
  23: { place: "camp", light: "night", pos: [0.7, 1.0, 2.4], look: [0.1, 0.6, 0], fov: 40, az: 180, el: 16, cInf: 18, focus: [0.15, 0.7, 0.2], fire: true, rate: 0.004 },
  24: { place: "camp", light: "night", pos: [0.4, 1.3, 6.6], look: [-1.1, 0.8, 0.8], fov: 46, az: -70, el: 14, cInf: 9, focus: [-1.2, 0.8, 1.6], fire: true, rate: 0.002 },
  25: CAMP_BLUR, 26: CAMP_BLUR, 27: { ...CAMP_BLUR, look: [0, 0.8, -2] }, 28: { ...CAMP_BLUR, look: [0.5, 0.8, -2] },
  29: { place: "camp", rel: true, light: "night", pos: [-0.72, 0.72, 2.5], look: [-1.0, 0.0, 1.9], fov: 40, az: 150, el: 20, cInf: 14, focus: [-1.0, 0.03, 1.9], fire: true, rate: 0.004 },
  30: { place: "camp", light: "night", pos: [2.2, 2.6, 4.6], look: [-0.6, 0.2, 0.6], fov: 44, az: -75, el: 16, cInf: 8, focus: [-0.8, 0.3, 1.2], fire: true, rate: 0.002 },
  31: { place: "camp", light: "night", pos: [-1.6, 1.6, 2.2], look: [50, 4, -190], fov: 50, az: 120, el: 14, cInf: 3, focus: [60, 10, -190], fire: true, rate: 0.0015 },
};

// ---------------- props per shot ----------------
const ez = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
type BookState = { place: PlaceName; at: [number, number, number]; open: number; glow: number };
export const propsAt = (i: number, lf: number) => {
  const t = lf / 30, M = (open: number, glow: number): BookState => ({ place: "meadow", at: BOOK_MEADOW, open, glow });
  const book: BookState | null = i === 1 ? M(0, 0.5) : i === 3 ? M(0, 0.6 + 0.4 * Math.sin(t * 4)) : i === 4 ? M(0, 0.15 + 0.85 * ez((t - 1.2) * 3))
    : i === 8 ? M(0.05 + ez(t * 2.2), 1) : i === 29 ? { place: "camp", at: BOOK_CAMP, open: t < 0.6 ? 1 - ez(t * 2) : 0, glow: t < 0.6 ? 0.3 : 0.4 } : null;
  const wolf = i >= 14 && i <= 16 || (i === 17 && t < 1.15);
  const dagger = i === 14 || i === 15 || (i === 16 && t < 0.45);
  const glint = i === 15 ? Math.min(1, Math.max(0, (t - 0.8) * 2)) : 0;
  return { book, wolf, dagger, glint };
};

let PLACES: Record<PlaceName, Place> | null = null;
function places() { return (PLACES ??= buildPlaces()); }

// ---------------- camera at frame ----------------
const fovDolly = (fov: number, lf: number, rate: number) => (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.exp(-rate * lf));
export const camAt = (i: number, lf: number) => {
  const c = CAM3[i], ox = PLACE_X[c.place], gy = c.rel ? places()[c.place].ground(c.look[0], c.look[2]) : 0;
  const pos: V3 = [c.pos[0] + ox, c.pos[1] + gy, c.pos[2]], look: V3 = [c.look[0] + ox, c.look[1] + gy, c.look[2]];
  return { pos, look, fov: fovDolly(c.fov ?? 44, lf, c.rate ?? 0.0025), roll: c.roll ?? 0 };
};
const pcam = new THREE.PerspectiveCamera(40, W3 / H3, 0.1, 3000), pv = new THREE.Vector3();
const setCam = (cam: THREE.PerspectiveCamera, i: number, lf: number) => {
  const c = camAt(i, lf);
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
  cam.fov = c.fov; cam.aspect = W3 / H3; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
};
/** screen position (1080x1920 px) of a local point of the shot's place */
export const project = (i: number, lf: number, p: V3): [number, number, number] => {
  setCam(pcam, i, lf);
  const c = CAM3[i]; pv.set(p[0] + PLACE_X[c.place], p[1], p[2]);
  const d = pv.distanceTo(pcam.position); pv.project(pcam);
  return [(pv.x * 0.5 + 0.5) * W3, (-pv.y * 0.5 + 0.5) * H3, d];
};
/** puppet pin: feet at ground point p (y taken from the place's ground), height hm metres -> {x, y, s} for <Puppet> */

export const groundY = (i: number, x: number, z: number) => places()[CAM3[i].place].ground(x, z);
export const pin = (i: number, lf: number, x: number, z: number, hm = 1.75, dy = 0) => {
  const y = groundY(i, x, z) + dy, [sx, sy] = project(i, lf, [x, y, z]), [, ty] = project(i, lf, [x, y + hm, z]);
  return { x: sx, y: sy, s: (sy - ty) / 1000 };
};

// ---------------- the world ----------------
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moonTex = () => ctex("moon", 256, 256, (g, r) => {
  const gr = g.createRadialGradient(128, 128, 40, 128, 128, 128); gr.addColorStop(0, "rgba(255,250,230,.55)"); gr.addColorStop(1, "rgba(255,250,230,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#fff8e4"; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.fill();
  g.fillStyle = "rgba(200,190,170,.5)"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(108 + r() * 40, 108 + r() * 40, 4 + r() * 8, 0, 7); g.fill(); }
});
export class World {
  root = new THREE.Group();
  places = places();
  private sun = new THREE.DirectionalLight("#fff", 2.6);
  private hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.5);
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#fff", 30, 400);
  private disc: THREE.Sprite; private moon: THREE.Sprite; private stars: THREE.Points;
  private clouds: THREE.Mesh[] = [];
  private book: BookRig = makeBook(); private wolf: WolfRig = makeWolf();
  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(5, 3.8, 2.4), fog: false, depthWrite: false }));
    this.disc.layers.set(NOINK); this.disc.frustumCulled = false; R.add(this.disc);
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: new THREE.Color(1.6, 1.6, 1.5), fog: false, depthWrite: false }));
    this.moon.layers.set(NOINK); this.moon.frustumCulled = false; R.add(this.moon);
    const sp: number[] = []; const sr = rng(77); for (let i = 0; i < 1600; i++) { const u = 0, a = sr() * 6.2832, y = 0.06 + 0.94 * sr(); const r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 1800, y * 1800, Math.sin(a) * r * 1800); void u; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.4, 1.4, 1.5), size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false }));
    this.stars.layers.set(NOINK); this.stars.frustumCulled = false; R.add(this.stars);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }));
      const w = 260 + (i % 4) * 60; m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.sun, this.sun.target, this.hemi);
    for (const p of Object.values(this.places)) R.add(p.group);
    const cl = this.places.clearing;
    this.wolf.root.position.set(0, cl.ground(0, 0), 0); cl.group.add(this.wolf.root);
  }
  update(i: number, lf: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene, f: number) {
    const c = CAM3[i], L = LIGHT[c.light], ox = PLACE_X[c.place];
    setCam(cam, i, lf); cam.layers.enable(NOINK);
    for (const p of Object.values(this.places)) p.group.visible = p.name === c.place;
    // sun: camera-relative azimuth (0 = straight ahead = backlight, +90 = screen right), elevation
    const fwd = new THREE.Vector3(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize(), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const az = THREE.MathUtils.degToRad(c.az ?? 60), el = THREE.MathUtils.degToRad(c.el ?? 35);
    const dir = fwd.clone().multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize().multiplyScalar(Math.cos(el)).setY(Math.sin(el));
    const focus = new THREE.Vector3(...(c.focus ?? c.look)).add(new THREE.Vector3(ox, c.rel ? this.places[c.place].ground(c.look[0], c.look[2]) : 0, 0));
    const dist = cam.position.distanceTo(focus), Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 12, 60);
    this.sun.position.copy(focus).addScaledVector(dir, 200); this.sun.target.position.copy(focus); this.sun.target.updateMatrixWorld();
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 500; sc.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02 * (Rr / 12);
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...L.bounce); TONE.uSat.value = L.sat;
    const su = this.skyMat.uniforms; L.sky.forEach((h, k) => untone(h, su["c" + k].value));
    const e = L.skyE.map((d) => THREE.MathUtils.degToRad(d)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    this.disc.visible = L.disc;
    if (L.disc) { const sd = dir.clone(); sd.y = Math.max(0.035, Math.sin(el) * 0.6); sd.normalize(); this.disc.position.copy(cam.position).addScaledVector(sd, 1500); this.disc.scale.setScalar(150); }
    this.stars.visible = L.stars; this.moon.visible = L.stars;
    if (L.stars) { this.moon.position.copy(cam.position).add(new THREE.Vector3(260, 520, -1400)); this.moon.scale.setScalar(150); }
    this.clouds.forEach((m, k) => {
      const a = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (k - 4) * 0.33), d = 1300 + (k % 3) * 150;
      m.position.copy(cam.position).addScaledVector(a, d); m.position.y = cam.position.y + 160 + (k % 4) * 70;
      m.lookAt(cam.position);
      const mat = m.material as THREE.MeshBasicMaterial; mat.map = cloudHD(k % 4, L.cloud); mat.color.setScalar(L.stars ? 0.5 : 1.08); mat.opacity = L.stars ? 0.35 : 1;
      m.visible = c.light !== "forest" && c.light !== "chapel";
    });
    // place animation (flags, windmill, mist, motes, fire)
    const P = this.places[c.place];
    for (const a of P.anim) a(f, cam);
    const fire = P.group.getObjectByName("fire"); if (fire) fire.visible = !!c.fire;
    // story props
    const st = propsAt(i, lf);
    this.book.root.visible = !!st.book;
    if (st.book) {
      const BP = this.places[st.book.place], [bx, bz, br] = st.book.at;
      if (this.book.root.parent !== BP.group) BP.group.add(this.book.root);
      this.book.root.position.set(bx, BP.ground(bx, bz) + 0.005, bz); this.book.root.rotation.set(0, br, 0);
      this.book.root.updateMatrixWorld(true);
      poseBook(this.book, st.book.open, st.book.glow, cam);
    }
    this.wolf.root.visible = st.wolf;
    this.wolf.root.updateMatrixWorld(true);
    poseWolf(this.wolf, f, st.dagger, st.glint, cam);
    return focus;
  }
}

// ---------------- the view ----------------
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 0.95, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.65 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
let WORLD: World | null = null;
const fwdV = new THREE.Vector3(), fpt = new THREE.Vector3();
const Inner: React.FC<{ i: number; lf: number; f: number }> = ({ i, lf, f }) => {
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => (WORLD ??= new World()), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera), lens: new LensBlur({ maxCoC: 26, nearScale: 1.2 }), bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.day, 1),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera)); c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre)); c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => { composer.removeAllPasses(); }, [composer]);
  useFrame((_, dt) => { composer.render(dt); }, 1);
  const cam = camera as THREE.PerspectiveCamera, c = CAM3[i];
  const focus = world.update(i, lf, cam, scene, f);
  noInkFallback(world.root);
  cam.getWorldDirection(fwdV); fpt.copy(focus);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwdV)); fx.lens.cInf = c.cInf ?? 8;
  gradeFor(fx.grade, LIGHT[c.light].grade === "golden" ? "golden" : "day");
  return <primitive object={world.root} dispose={null} />;
};
export const View3D: React.FC<{ i: number; lf: number; f: number }> = ({ i, lf, f }) => (
  <AbsoluteFill>
    <ThreeCanvas width={W3} height={H3} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.1, far: 3000 }}>
      <Inner i={i} lf={lf} f={f} />
    </ThreeCanvas>
  </AbsoluteFill>
);
export const has3D = (i: number) => !!CAM3[i];
