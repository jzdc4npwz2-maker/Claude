// "Coroa de Ferro — Parte 1". One three.js world (world.ts) posed per frame from story.ts, plus the 2D layers:
// narration captions (Bebas Neue, yellow keywords), game HUD (boss bar, stamina, tags, CRÍTICO, level up), the two
// science scenes and the eyes-in-the-dark end card. The 3D is rendered live (stills) or from a pre-rendered
// background video (final: CoroaBG renders the slow software-GL pass once, the 2D pass on top is fast).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame, OffthreadVideo, staticFile } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import "@fontsource/bebas-neue";
import "@fontsource/oswald/500.css";
import "@fontsource/oswald/700.css";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, FPS, S, T, shotAt, is3D, dofAt, camAt, CAPTIONS, clamp01, smooth, V3, C } from "./story";
import { EyeSci } from "./sci";

export const COROA2_FRAMES = TOTAL;
const W = 1080, H = 1920;
const YEL = "#FFC93C";

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};
const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    Promise.all(["400 80px 'Bebas Neue'", "700 40px Oswald", "500 40px Oswald"].map((f) => document.fonts.load(f))).then(() => continueRender(handle));
  }, [handle]);
};

// ---------------- the 3D world ----------------
const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const gl = useThree((st) => st.gl);
  const size = useThree((st) => st.size);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre));
    c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  useEffect(() => () => { composer.removeAllPasses(); }, [composer]);
  useFrame((_, dt) => { composer.render(dt); }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene, f));
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  return <primitive object={world.root} dispose={null} />;
};
const ShotView: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => (
  <AbsoluteFill>
    <ThreeCanvas width={W} height={H} shadows gl={{ alpha: false, antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);
/** 3D only (black where the shot is 2D): rendered once to public/coroa2_bg.mp4 for the final pass */
export const Coroa2BG: React.FC = () => {
  const f = useCurrentFrame(), kit = useKit(), s = shotAt(f);
  if (!kit) return null;
  return <AbsoluteFill style={{ background: "#000" }}>{is3D(s.id) && <ShotView key={s.id} id={s.id} kit={kit} />}</AbsoluteFill>;
};

// ---------------- screen projection (labels follow the 3D cast) ----------------
const pcam = new THREE.PerspectiveCamera(40, W / H, 0.2, 1500);
const project = (id: number, f: number, p: V3): [number, number] => {
  const c = camAt(id, f);
  pcam.position.set(...c.pos); pcam.up.set(0, 1, 0); pcam.lookAt(...c.look); pcam.rotateZ(c.roll);
  pcam.fov = c.fov; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(pcam);
  return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
};

// ---------------- captions ----------------
const Words: React.FC<{ text: string }> = ({ text }) => (
  <>{text.split(/(\*[^*]+\*)/).filter(Boolean).map((p, i) => p.startsWith("*") ? <span key={i} style={{ color: YEL }}>{p.slice(1, -1)}</span> : <span key={i} style={{ color: "#fff" }}>{p}</span>)}</>
);
const capStyle: React.CSSProperties = {
  fontFamily: "'Bebas Neue'", fontSize: 116, lineHeight: 1.0, letterSpacing: 2, textAlign: "center",
  WebkitTextStroke: "14px #000", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.55)",
};
const Captions: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS, c = CAPTIONS.find((l) => t >= l.a && t < l.b);
  if (!c || t >= T.end) return null;
  const k = clamp01((t - c.a) * FPS / 4), sc = 0.82 + 0.18 * (1 - (1 - k) ** 3) + 0.04 * Math.sin(k * Math.PI);
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1290, display: "flex", justifyContent: "center" }}>
      <div style={{ ...capStyle, transform: `scale(${sc})` }}><Words text={c.text} /></div>
    </div>
  );
};

// ---------------- HUD ----------------
const glass: React.CSSProperties = {
  background: "linear-gradient(180deg, rgba(20,16,30,.88), rgba(12,10,20,.92))", border: "5px solid #c9a24a", borderRadius: 22,
  boxShadow: "0 0 26px rgba(201,162,74,.45), inset 0 0 18px rgba(201,162,74,.15)", color: "#f4ead2", fontFamily: "Oswald", fontWeight: 500,
};
const pop = (f: number, a: number, b: number) => {
  const i = clamp01((f - a) / 7), o = clamp01((b - f) / 6);
  return { opacity: Math.min(i, o), transform: `scale(${0.85 + 0.15 * smooth(i)})` };
};
const lerpT = (t: number, rows: [number, number][]) => {
  if (t <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) if (t < rows[i][0]) { const [a, va] = rows[i - 1], [b, vb] = rows[i]; return va + (vb - va) * smooth((t - a) / (b - a)); }
  return rows[rows.length - 1][1];
};
const panHp = (t: number) => lerpT(t, [[T.stab, 1], [T.stab + 0.3, 0.35], [T.crit, 0.35], [T.crit + 0.4, 0]]);
const leoHp = (t: number) => lerpT(t, [[T.hit1, 1], [T.hit1 + 0.35, 0.5], [T.pass3, 0.5], [T.pass3 + 0.2, 0.46]]);
const BOSS_SHOTS = new Set([6, 7, 8, 9, 11, 12, 13, 14, 15, 16]);
const Bar: React.FC<{ v: number; col: string; h?: number; back?: string }> = ({ v, col, h = 30, back = "rgba(255,255,255,.12)" }) => (
  <div style={{ height: h, background: back, borderRadius: h / 2, overflow: "hidden" }}><div style={{ width: `${v * 100}%`, height: "100%", background: col }} /></div>
);
const BossBar: React.FC<{ f: number; id: number }> = ({ f, id }) => {
  const t = f / FPS;
  if (!BOSS_SHOTS.has(id)) return null;
  const blind = t >= T.blind && t < T.poof;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 150, padding: "16px 26px 20px", ...glass, border: "5px solid #7a5ad0", boxShadow: "0 0 24px rgba(122,90,208,.5)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 40, fontWeight: 700 }}><span>PANTERA DE SOMBRA</span><span style={{ color: "#c9b8ff" }}>NV.50</span></div>
      <div style={{ marginTop: 10 }}><Bar v={panHp(t)} col="linear-gradient(90deg,#c0262c,#ff5a4f)" /></div>
      {blind && <div style={{ marginTop: 10, fontSize: 30, fontWeight: 700, color: "#ffe28a", letterSpacing: 3 }}>◉ CEGA</div>}
    </div>
  );
};
const LEO_SHOTS = new Set([3, 6, 7, 8, 9, 11, 12, 13, 15, 17]);
const LeoBar: React.FC<{ f: number; id: number }> = ({ f, id }) => {
  const t = f / FPS;
  if (!LEO_SHOTS.has(id)) return null;
  const hp = leoHp(t), low = hp < 0.6, flash = t >= T.hit1 && t < T.hit1 + 0.5 && Math.floor(f / 3) % 2 === 0;
  return (
    <div style={{ position: "absolute", left: 60, width: 520, top: id === 3 ? 150 : 1080, padding: "12px 20px 16px", ...glass, border: `4px solid ${flash ? "#ff5a4f" : "#c9a24a"}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 700 }}><span>LÉO</span><span style={{ color: YEL }}>NV.{t >= T.lvl ? 22 : 15}</span></div>
      <div style={{ marginTop: 8 }}><Bar v={hp} h={24} col={low ? "linear-gradient(90deg,#c0262c,#ff8a4f)" : "linear-gradient(90deg,#2fb86a,#7dffb2)"} /></div>
    </div>
  );
};
const BossCard: React.FC<{ f: number }> = ({ f }) => {
  const a = S(T.bossCard), b = S(17.3);
  if (f < a || f >= b) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 260, padding: "26px 30px", textAlign: "center", ...glass, border: "6px solid #7a5ad0", boxShadow: "0 0 34px rgba(122,90,208,.6)", ...pop(f, a, b) }}>
      <div style={{ fontSize: 34, color: "#c9b8ff", letterSpacing: 4 }}>FERA DA CAVERNA</div>
      <div style={{ fontFamily: "'Bebas Neue'", fontSize: 120, lineHeight: 1, color: "#f4ead2" }}>PANTERA DE SOMBRA</div>
      <div style={{ fontSize: 56, fontWeight: 700, color: "#ff5a4f" }}>NÍVEL 50</div>
    </div>
  );
};
const Tag: React.FC<{ x: number; y: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, style, children }) => (
  <div style={{ position: "absolute", left: Math.max(200, Math.min(W - 200, x)), top: y, transform: "translate(-50%, -100%)", whiteSpace: "nowrap", fontFamily: "Oswald", fontWeight: 700,
    fontSize: 42, color: "#fff", padding: "8px 22px", borderRadius: 14, background: "rgba(14,12,22,.85)", border: "4px solid #c9a24a", ...style }}>{children}</div>
);
const Toast: React.FC<{ f: number; a: number; b: number; top?: number; children: React.ReactNode }> = ({ f, a, b, top = 300, children }) => {
  if (f < a || f >= b) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center" }}>
    <div style={{ ...glass, padding: "18px 36px", fontSize: 46, fontWeight: 700, ...pop(f, a, b) }}>{children}</div></div>;
};
const Big: React.FC<{ f: number; a: number; b: number; top: number; size?: number; color?: string; children: React.ReactNode }> = ({ f, a, b, top, size = 190, color = YEL, children }) => {
  if (f < a || f >= b) return null;
  const k = clamp01((f - a) / 6), o = clamp01((b - f) / 6), sc = 1.5 - 0.5 * (1 - (1 - k) ** 3);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", opacity: Math.min(k * 2, o), transform: `scale(${sc})` }}>
      <div style={{ fontFamily: "'Bebas Neue'", fontSize: size, lineHeight: 1, color, WebkitTextStroke: "14px #2a1600", paintOrder: "stroke fill", textShadow: "0 0 40px rgba(255,201,60,.8), 0 10px 0 rgba(0,0,0,.5)" }}>{children}</div>
    </div>
  );
};
const Floaty: React.FC<{ f: number; id: number; sid: number; at: number; p: V3; color: string; stroke: string; children: string }> = ({ f, id, sid, at, p, color, stroke, children }) => {
  const t = f / FPS;
  if (id !== sid || t < at || t >= at + 1.0) return null;
  const [x, y] = project(sid, f, p), u = (t - at) / 1.0;
  return <div style={{ position: "absolute", left: Math.max(20, Math.min(W - 420, x - 200)), width: 400, top: y - 40 - 90 * u, textAlign: "center", opacity: 1 - u * u,
    fontFamily: "'Bebas Neue'", fontSize: 100, color, WebkitTextStroke: `10px ${stroke}`, paintOrder: "stroke fill" }}>{children}</div>;
};
const Labels: React.FC<{ f: number; id: number }> = ({ f, id }) => (
  <>
    <Floaty f={f} id={id} sid={6} at={T.hit1} p={C(0, 1.9, 7.4)} color="#ff6a5a" stroke="#2a0606">-50%</Floaty>
    <Floaty f={f} id={id} sid={7} at={T.dive + 0.2} p={C(-1.0, 1.4, 7.6)} color="#7dffb2" stroke="#062a16">ERROU!</Floaty>
    <Floaty f={f} id={id} sid={8} at={T.pass3} p={C(-1.2, 1.5, 7.6)} color="#7dffb2" stroke="#062a16">ERROU!</Floaty>
    <Floaty f={f} id={id} sid={15} at={T.stab} p={C(0.3, 2.1, 10.2)} color={YEL} stroke="#2a1600">-65%</Floaty>
  </>
);
/** the reference's "ability card": black, gold double frame, an icon window and the skill name */
const SkillCard: React.FC<{ f: number }> = ({ f }) => {
  const a = S(51.6), b = S(54.8);
  if (f < a || f >= b) return null;
  const fl = 1 + 0.08 * Math.sin(f * 0.6);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 340, display: "flex", justifyContent: "center", ...pop(f, a, b) }}>
      <div style={{ width: 470, padding: 22, background: "#15120f", border: "6px solid #9a7428", borderRadius: 22, boxShadow: "0 0 30px rgba(232,181,71,.45)", textAlign: "center" }}>
        <div style={{ height: 300, borderRadius: 14, border: "4px solid #e8b547", background: "radial-gradient(circle at 50% 45%, #3a2a12, #0d0a08 70%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="200" height="260" viewBox="0 0 200 260" style={{ transform: `scale(${fl})` }}>
            <rect x="88" y="120" width="24" height="130" rx="8" fill="#7a4b2a" stroke="#111" strokeWidth="6" />
            <ellipse cx="100" cy="118" rx="30" ry="22" fill="#4a3426" stroke="#111" strokeWidth="6" />
            <path d="M60 110 Q55 50 100 10 Q145 50 140 110 Z" fill="#ff9a2e" stroke="#111" strokeWidth="6" />
            <path d="M80 108 Q78 70 100 45 Q122 70 120 108 Z" fill="#fff0a0" />
          </svg>
        </div>
        <div style={{ fontFamily: "Oswald", fontWeight: 700, fontSize: 64, color: "#e8b547", marginTop: 12 }}>Ofuscar</div>
        <div style={{ fontFamily: "Oswald", fontWeight: 500, fontSize: 30, color: "#cdbf9c" }}>tocha + olho aberto no escuro</div>
      </div>
    </div>
  );
};
/** the blind timer: a pill clock counting 3 s down + a draining bar (the reference's 0:00:03 timer) */
const BlindTimer: React.FC<{ f: number; id: number }> = ({ f, id }) => {
  const t = f / FPS, a = T.timer, b = a + 3;
  if (t < a || t >= T.crit || id < 14) return null;
  const left = Math.max(0, b - t), k = left / 3;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 470, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, ...pop(f, S(a), S(T.crit)) }}>
      <div style={{ ...glass, borderRadius: 50, padding: "10px 34px", fontFamily: "'Bebas Neue'", fontSize: 86, color: "#f4ead2", border: "5px solid #7dffb2", boxShadow: "0 0 26px rgba(125,255,178,.45)" }}>
        CEGA · 0:0{Math.ceil(left - 1e-6)}
      </div>
      <div style={{ width: 420 }}><Bar v={k} h={22} col="linear-gradient(90deg,#2fb86a,#7dffb2)" back="rgba(0,0,0,.5)" /></div>
    </div>
  );
};
const Victory: React.FC<{ f: number }> = ({ f }) => {
  const a = S(T.poof + 0.1), b = S(68.85);
  if (f < a || f >= b) return null;
  const lv = f >= S(T.lvl), k = smooth((f - S(T.lvl)) / 8);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 230, padding: "26px 30px", textAlign: "center", ...glass, border: `6px solid ${YEL}`, boxShadow: "0 0 40px rgba(255,201,60,.6)", ...pop(f, a, b) }}>
      <div style={{ fontFamily: "'Bebas Neue'", fontSize: 120, lineHeight: 1, color: YEL }}>FERA DERROTADA</div>
      <div style={{ fontSize: 40, color: "#f4ead2", marginTop: 6 }}>ARMA SECRETA: <span style={{ color: "#ffb066", fontWeight: 700 }}>UMA TOCHA</span></div>
      {lv && <div style={{ fontSize: 64, fontWeight: 700, marginTop: 10, transform: `scale(${0.7 + 0.3 * k})`, opacity: k }}>NÍVEL 15 <span style={{ color: YEL }}>→ 22</span></div>}
    </div>
  );
};

// ---------------- the end: the iron door, three knocks, PARTE 3 ----------------
const Door: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS, knocks = [T.knock1, T.knock2, T.knock3];
  let sh = 0, last = -1;
  knocks.forEach((k, i) => { const n = t - k; if (n >= 0 && n < 0.25) sh = (1 - n / 0.25) * (Math.floor(f) % 2 ? -1 : 1) * 10; if (t >= k) last = i; });
  const zoom = 1 + (t - 72.6) * 0.015, glow = 0.55 + 0.1 * Math.sin(t * 9);
  return (
    <AbsoluteFill style={{ background: "#08060a" }}>
      <svg width={W} height={H} viewBox="0 0 1080 1920" style={{ transform: `scale(${zoom})` }}>
        <defs><radialGradient id="tg"><stop offset="0" stopColor="#ffb066" stopOpacity={glow} /><stop offset="1" stopColor="#ff8a3a" stopOpacity="0" /></radialGradient></defs>
        <rect width="1080" height="1920" fill="url(#tg)" transform="translate(-300 700) scale(1.6 1.3)" opacity=".7" />
        <g transform={`translate(${540 + sh} 1000)`}>
          <rect x="-330" y="-560" width="660" height="980" rx="20" fill="#2c2a34" stroke="#0a0a10" strokeWidth="16" />
          <rect x="-270" y="-500" width="540" height="900" fill="#3a3c46" stroke="#111" strokeWidth="12" />
          {[-135, 0, 135].map((x) => <line key={x} x1={x} y1="-500" x2={x} y2="400" stroke="#1a1a20" strokeWidth="8" />)}
          {[-380, -40, 300].map((y) => <g key={y}><rect x="-270" y={y - 24} width="540" height="48" fill="#25262e" />{[-230, -150, -70, 10, 90, 170, 230].map((x) => <circle key={x} cx={x} cy={y} r="10" fill="#8a8c98" />)}</g>)}
          <path d="M-90 -180 L-102 -290 L-50 -240 L0 -330 L50 -240 L102 -290 L90 -180 Z" fill="#b08a3a" stroke="#141218" strokeWidth="10" strokeLinejoin="round" />
          <circle cx="170" cy="100" r="44" fill="none" stroke="#8a8c98" strokeWidth="16" />
          <rect x="-330" y="420" width="660" height="30" fill="#000" opacity=".6" />
          <rect x="-270" y="390" width="540" height="12" fill="#ffd27a" opacity={last >= 0 ? 0.5 + 0.3 * Math.sin(t * 20) : 0.15} />
        </g>
      </svg>
      {knocks.map((k, i) => {
        const n = t - k;
        if (n < 0 || t >= T.end) return null;
        const u = clamp01(n / 0.2), y = 520 + i * 150;
        return <div key={i} style={{ position: "absolute", left: i % 2 ? 560 : 150, top: y, transform: `scale(${1.4 - 0.4 * u}) rotate(${i % 2 ? 8 : -8}deg)`, opacity: u,
          fontFamily: "'Bebas Neue'", fontSize: 170, color: "#fff", WebkitTextStroke: "14px #000", paintOrder: "stroke fill" }}>TOC</div>;
      })}
    </AbsoluteFill>
  );
};
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const a = S(T.end);
  if (f < a) return null;
  const k = smooth((f - a) / 9), hb = 1 + 0.08 * Math.max(0, Math.sin((f - a) * 0.25));
  return (
    <AbsoluteFill style={{ alignItems: "center", background: `rgba(0,0,0,${0.55 * k})` }}>
      <div style={{ position: "absolute", top: 380, transform: `scale(${0.6 + 0.4 * k}) rotate(${-4 + 4 * k}deg)`, opacity: k,
        background: "linear-gradient(180deg,#3a2a12,#1c1408)", border: `10px solid ${YEL}`, borderRadius: 34, padding: "14px 56px", boxShadow: "0 0 50px rgba(255,201,60,.6)" }}>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 190, lineHeight: 1, color: YEL, letterSpacing: 6 }}>PARTE 3</div>
      </div>
      <div style={{ position: "absolute", top: 1330, opacity: smooth((f - a - 12) / 9), textAlign: "center" }}>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 110, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill" }}>CURTE E SEGUE</div>
        <div style={{ fontFamily: "Oswald", fontWeight: 700, fontSize: 44, color: "#f4ead2" }}>pra ver quem bateu na porta</div>
        <svg width="120" height="110" viewBox="0 0 100 92" style={{ marginTop: 20, transform: `scale(${hb})` }}><path d="M50 88 C20 66 4 50 4 30 C4 14 16 4 29 4 C39 4 46 10 50 18 C54 10 61 4 71 4 C84 4 96 14 96 30 C96 50 80 66 50 88 Z" fill="#ff3b4f" stroke="#111" strokeWidth="6" /></svg>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- transitions ----------------
const fadeBlack = (f: number) => {
  const t = f / FPS;
  if (t < 0.3) return 1 - t / 0.3;
  if (t >= 7.65 && t < 7.95) return smooth((t - 7.65) / 0.3);
  if (t >= 7.95 && t < 8.35) return 1 - (t - 7.95) / 0.4;
  if (t >= 72.2 && t < 72.6) return smooth((t - 72.2) / 0.4);
  if (t >= 72.6 && t < 73.0) return 1 - (t - 72.6) / 0.4;
  return 0;
};
const flashWhite = (f: number) => {
  for (const c of [3.75, 29.5, 51.15]) { const n = f - S(c); if (n >= 0 && n < 5) return [0.8, 0.55, 0.3, 0.15, 0.05][n]; }
  { const n = f - S(T.ignite); if (n >= 0 && n < 10) return [1, 0.95, 0.85, 0.7, 0.55, 0.4, 0.28, 0.18, 0.1, 0.04][n]; }
  for (const [c, a] of [[T.hit1, 0.35], [T.stab, 0.6], [T.crit, 0.7], [T.poof + 0.3, 0.5]] as const) {
    const n = f - S(c); if (n >= 0 && n < 5) return a * [1, 0.6, 0.35, 0.15, 0.05][n];
  }
  return 0;
};
/** red damage vignette when Léo is hit */
const Hurt: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS, n = Math.max(t - T.hit1 < 0 ? 0 : 1 - (t - T.hit1) / 0.8, 0);
  if (n <= 0 || n > 1) return null;
  return <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(255,0,0,0) 45%, rgba(220,20,30,.6) 100%)", opacity: n, pointerEvents: "none" }} />;
};
const Vignette: React.FC = () => <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%)", pointerEvents: "none" }} />;

// ---------------- the short ----------------
type Props = { bg?: "live" | "video" };
export const Coroa2Short: React.FC = () => {
  const f = useCurrentFrame();
  useFonts();
  const kit = useKit();
  const mode = (getInputProps() as Props).bg ?? "live";
  if (!kit) return null;
  const s = shotAt(f);
  const bg = mode === "video"
    ? <OffthreadVideo src={staticFile("coroa2_bg.mp4")} muted style={{ width: W, height: H }} />
    : is3D(s.id) ? <ShotView key={s.id} id={s.id} kit={kit} /> : null;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill>{is3D(s.id) && bg}</AbsoluteFill>
      {is3D(s.id) && <Vignette />}
      {s.id === 10 && <EyeSci f={f - s.a} />}
      {s.id === 19 && <Door f={f} />}
      <BossCard f={f} />
      <BossBar f={f} id={s.id} />
      <LeoBar f={f} id={s.id} />
      <Labels f={f} id={s.id} />
      <Toast f={f} a={S(9.0)} b={S(11.9)} top={1060}>ADAGA <span style={{ color: YEL }}>+</span> TOCHA APAGADA</Toast>
      <SkillCard f={f} />
      <BlindTimer f={f} id={s.id} />
      <Big f={f} a={S(T.crit)} b={S(65.65)} top={420} size={230}>CRÍTICO!</Big>
      <Victory f={f} />
      <Hurt f={f} />
      <Captions f={f} />
      <EndCard f={f} />
      <AbsoluteFill style={{ background: "#fff", opacity: flashWhite(f), pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "#000", opacity: fadeBlack(f), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
