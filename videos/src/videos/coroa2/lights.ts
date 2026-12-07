// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type LightName = "day" | "golden" | "night" | "hall" | "cave" | "torch";
export const LIGHTS: Record<LightName, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  // castle hall: warm torch/overhead key on the floor, cold blue-violet shadows, dark fog swallowing the far end
  hall: {
    az: 70, el: 62,
    lit: [1.3, 1.02, 0.78], shade: [0.16, 0.16, 0.22], lift: [0.035, 0.035, 0.06], lambert: 0.4, sideK: 0.84, term: 0.18,
    charTint: [0.98, 0.88, 0.78], charShade: 0.86, charGrad: 0.09, bodyGrad: 0.22, sideTint: [0.78, 0.78, 0.95],
    blob: [0.55, 0.55, 0.7], actorShadow: false,
    top: "#141826", hor: "#232a40", skyCurve: [0.0, 0.5, 0.6], fog: "#1d2236", fogNear: 14, fogFar: 46, sunDisc: "#000000",
    sunCol: "#ffd9a8", sunI: 2.4, sky: "#5a6488", ground: "#3a3040", hemiI: 0.45,
    bias: -0.0004, normalBias: 0.02,
  },
  // cave before the torch: faint cold light from cracks above, cyan crystals; dark but never black
  cave: {
    az: 40, el: 58,
    lit: [0.6, 0.66, 0.82], shade: [0.12, 0.13, 0.17], lift: [0.03, 0.035, 0.05], lambert: 0.4, sideK: 0.84, term: 0.18,
    charTint: [0.78, 0.82, 0.96], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.75, 0.8, 1.0],
    blob: [0.5, 0.5, 0.66], actorShadow: false,
    top: "#0b0e14", hor: "#141922", skyCurve: [0.0, 0.5, 0.6], fog: "#10141c", fogNear: 9, fogFar: 30, sunDisc: "#000000",
    sunCol: "#c0ccec", sunI: 1.9, sky: "#4e5a74", ground: "#23232a", hemiI: 0.42,
    bias: -0.0004, normalBias: 0.02,
  },
  // cave lit by Léo's torch: warm orange key from low in front, violet shadows
  torch: {
    az: 25, el: 32,
    lit: [1.5, 1.08, 0.72], shade: [0.15, 0.13, 0.15], lift: [0.035, 0.03, 0.04], lambert: 0.42, sideK: 0.84, term: 0.18,
    charTint: [1.0, 0.88, 0.74], charShade: 0.86, charGrad: 0.09, bodyGrad: 0.22, sideTint: [0.85, 0.8, 0.85],
    blob: [0.55, 0.5, 0.66], actorShadow: false,
    top: "#120c12", hor: "#24161a", skyCurve: [0.0, 0.5, 0.6], fog: "#1c1218", fogNear: 10, fogFar: 34, sunDisc: "#000000",
    sunCol: "#ffb066", sunI: 2.6, sky: "#6a6068", ground: "#2a2220", hemiI: 0.45,
    bias: -0.0004, normalBias: 0.02,
  },
  // bedroom at night: cool moonlight through the window + the helmet's cyan glow; readable mid-blue, never black
  night: {
    az: 60, el: 40,
    lit: [0.62, 0.72, 1.05], shade: [0.2, 0.2, 0.36], lift: [0.06, 0.07, 0.16], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.72, 0.78, 1.0], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.8, 0.82, 0.98],
    blob: [0.6, 0.6, 0.75], actorShadow: false,
    top: "#101a3a", hor: "#2c3f78", skyCurve: [0.0, 0.5, 0.6], fog: "#2c3f78", fogNear: 40, fogFar: 300, sunDisc: "#000000",
    sunCol: "#b8c8ff", sunI: 2.0, sky: "#5a6ea8", ground: "#2a2a44", hemiI: 0.5,
    bias: -0.0004, normalBias: 0.02,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  hall: {
    sky: { c: ["#232a40", "#1d2336", "#181d2e", "#141826", "#10131e"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#2a3a6e", crest: "#7ddfe8", trough: "#16294f", glint: "#ffffff", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#8a9ac8", mid: "#6a7aa8", shade: "#4a5888" },
    bounce: [0.03, 0.02, 0.0],
    sat: 0.92,
  },
  cave: {
    sky: { c: ["#141a2c", "#11162a", "#0e1222", "#0b0e18", "#080a12"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#2a3a6e", crest: "#7ddfe8", trough: "#16294f", glint: "#ffffff", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#8a9ac8", mid: "#6a7aa8", shade: "#4a5888" },
    bounce: [0.0, 0.01, 0.02],
    sat: 0.8,
  },
  torch: {
    sky: { c: ["#24161a", "#1e1216", "#180f12", "#120c12", "#0c080c"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#2a3a6e", crest: "#7ddfe8", trough: "#16294f", glint: "#ffffff", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#8a9ac8", mid: "#6a7aa8", shade: "#4a5888" },
    bounce: [0.04, 0.02, 0.0],
    sat: 0.85,
  },
  night: {
    sky: { c: ["#2c3f78", "#24356a", "#1c2a58", "#152048", "#0e1636"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#2a3a6e", crest: "#7ddfe8", trough: "#16294f", glint: "#ffffff", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#8a9ac8", mid: "#6a7aa8", shade: "#4a5888" },
    bounce: [0, 0, 0.02],
    sat: 1.05,
  },
};
