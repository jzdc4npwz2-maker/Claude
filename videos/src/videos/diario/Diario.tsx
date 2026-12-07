// "Diário do Fim — Dia 1". One three.js world (world.ts) posed per frame from story.ts, plus the 2D layers:
// narration captions (Bebas Neue, yellow keywords), the game's logo, the character creator, the prize pop-up,
// the survival HUD, the power cut and the end card. The 3D is rendered live (stills) or from a pre-rendered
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
import { TOTAL, SHOTS, FPS, S, T, shotAt, is3D, dofAt, camAt, CAPTIONS, clamp01, smooth, V3 } from "./story";
import { Pen, bodyFront, Outfit, Expr } from "./toon";

export const DIARIO_FRAMES = TOTAL;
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
/** 3D only (black where the shot is 2D): rendered once to public/diario_bg.mp4 for the final pass */
export const DiarioBG: React.FC = () => {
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
  if (!c || t >= T.endCard) return null;
  const k = clamp01((t - c.a) * FPS / 4), sc = 0.82 + 0.18 * (1 - (1 - k) ** 3) + 0.04 * Math.sin(k * Math.PI);
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1290, display: "flex", justifyContent: "center" }}>
      <div style={{ ...capStyle, transform: `scale(${sc})` }}><Words text={c.text} /></div>
    </div>
  );
};

// ---------------- game UI ----------------
const RED = "#e0262e";
const pop = (f: number, a: number, b: number) => {
  const i = clamp01((f - a) / 7), o = clamp01((b - f) / 6);
  return { opacity: Math.min(i, o), transform: `scale(${0.85 + 0.15 * smooth(i)})` };
};
/** shot 7: white screen, the logo slams in with a red slash and a little glitch */
const Logo: React.FC<{ f: number }> = ({ f }) => {
  const a = S(T.logo), k = clamp01((f - a - 6) / 8), g = f - a - 6 >= 0 && f - a - 6 < 5 ? ((f * 37) % 9) - 4 : 0;
  return (
    <AbsoluteFill style={{ background: "#f6f5f1", alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", transform: `scale(${1.25 - 0.25 * (1 - (1 - k) ** 3) + (f - a) * 0.0015}) translateX(${g * 6}px)`, opacity: k }}>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 250, lineHeight: 0.9, color: "#141216", letterSpacing: 10, textShadow: g ? `${g * 4}px 0 0 rgba(224,38,46,.8)` : undefined }}>DIARY</div>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 128, lineHeight: 1, color: "#141216", letterSpacing: 14 }}>OF THE END</div>
        <div style={{ height: 12, background: RED, margin: "18px auto 0", width: `${560 * smooth((f - a - 12) / 10)}px` }} />
        <div style={{ fontFamily: "Oswald", fontWeight: 500, fontSize: 34, color: "#6a6670", letterSpacing: 10, marginTop: 30, opacity: smooth((f - a - 30) / 10) }}>REALIDADE VIRTUAL</div>
      </div>
    </AbsoluteFill>
  );
};

/** the in-game avatar drawn with the same pen as the 3D cards, on a 2D canvas */
const Avatar: React.FC<{ o: Outfit; expr: Expr; blink: number; w: number }> = ({ o, expr, blink, w }) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify([o, expr, blink]);
  React.useLayoutEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(2, 0, 0, 2, 0, 0);
    bodyFront(new Pen(g), o, { mode: "stand", expr, blink, look: 0, seed: 3 });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} width={1200} height={2000} style={{ width: w, height: (w * 2000) / 1200 }} />;
};
const DUMMY: Outfit = { jacket: "#f4f2ee", pants: "#f4f2ee", boots: "#f4f2ee", hat: null, skin: "#ffffff" };
const ANDRE: Outfit = { jacket: "#6d7380", pants: "#2f3a52", boots: "#e9e6df", hat: "hair", hair: "#1e1612", skin: "#c98d64" };
const avatarAt = (t: number): Outfit => {
  let o = DUMMY;
  if (t >= T.hair) o = { ...o, hat: "hair", hair: "#1e1612", skin: "#c98d64" };
  if (t >= T.shirt) o = { ...o, jacket: "#c9463d", pants: "#2f3a52", boots: "#e9e6df" };
  if (t >= T.hoodie) o = ANDRE;
  return o;
};
const Sparkle: React.FC<{ f: number; at: number; x: number; y: number }> = ({ f, at, x, y }) => {
  const n = f - S(at);
  if (n < 0 || n >= 12) return null;
  const u = n / 12;
  return <svg width={400} height={400} viewBox="-200 -200 400 400" style={{ position: "absolute", left: x - 200, top: y - 200, opacity: 1 - u }}>
    {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, r0 = 40 + 120 * u, r1 = r0 + 50 * (1 - u); return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke="#ffd34d" strokeWidth={14} strokeLinecap="round" />; })}
  </svg>;
};
const Slot: React.FC<{ label: string; done: boolean; active: boolean }> = ({ label, done, active }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 22px", borderRadius: 18, background: active ? "#1f2a3a" : "rgba(20,24,34,.85)",
    border: `4px solid ${active ? "#5fe0ff" : done ? "#4ade80" : "#3a4256"}`, fontFamily: "Oswald", fontWeight: 700, fontSize: 36, color: "#e8eef6", width: 250 }}>
    <span style={{ width: 40, height: 40, borderRadius: 10, background: done ? "#4ade80" : "#2a3142", display: "flex", alignItems: "center", justifyContent: "center", color: "#0d1a12", fontSize: 30 }}>{done ? "✓" : ""}</span>{label}
  </div>
);
/** shots 8-9: the character creator (white void with a floor grid), then the prize pop-up */
const Creator: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS, a = S(T.creator), o = avatarAt(t);
  const bump = (at: number) => { const n = f - S(at); return n >= 0 && n < 8 ? 1 + 0.08 * Math.sin((n / 8) * Math.PI) : 1; };
  const sc = bump(T.hair) * bump(T.shirt) * bump(T.hoodie), named = t >= T.name, nm = "ANDRÉ".slice(0, Math.max(0, Math.min(5, Math.floor((t - T.name) * 14))));
  const prize = t >= T.prize, pk = smooth((f - S(T.prize)) / 6), blinkBtn = prize && Math.floor(f / 8) % 2 === 0;
  const zoom = 1 + (f - a) * 0.0004, cur = t < T.hair ? 0 : t < T.shirt ? 1 : t < T.name ? 2 : 3;
  const blink = [...Array(6)].some((_, i) => Math.abs(t - (23.4 + i * 1.9)) < 0.07) ? 1 : 0;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, #ffffff 0%, #e7eaee 55%, #c9ced6 100%)", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <svg width={W} height={H} style={{ position: "absolute" }}>
          {Array.from({ length: 13 }, (_, i) => <line key={"v" + i} x1={540 + (i - 6) * 70} y1={1150} x2={540 + (i - 6) * 260} y2={1920} stroke="#b9c0ca" strokeWidth={3} />)}
          {Array.from({ length: 8 }, (_, i) => { const y = 1150 + 770 * ((i / 7) ** 1.6); return <line key={"h" + i} x1={0} y1={y} x2={W} y2={y} stroke="#b9c0ca" strokeWidth={3} />; })}
          <ellipse cx={540} cy={1170} rx={260} ry={46} fill="rgba(60,70,90,.18)" />
          <ellipse cx={540} cy={1170} rx={300} ry={58} fill="none" stroke="#5fe0ff" strokeWidth={6} opacity={0.7} />
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: "'Bebas Neue'", fontSize: 120, color: "#141216", letterSpacing: 6 }}>CRIE SEU PERSONAGEM</div>
        <div style={{ position: "absolute", left: 540 - 330, top: 1188 - 1083, transform: `scale(${sc})`, transformOrigin: "50% 98%" }}>
          <Avatar o={o} expr="neutral" blink={blink} w={660} />
        </div>
        <Sparkle f={f} at={T.hair} x={540} y={420} />
        <Sparkle f={f} at={T.shirt} x={540} y={760} />
        <Sparkle f={f} at={T.hoodie} x={540} y={760} />
        <div style={{ position: "absolute", left: 40, top: 360, display: "flex", flexDirection: "column", gap: 18 }}>
          <Slot label="CABELO" done={t >= T.hair} active={cur === 0} />
          <Slot label="ROUPA" done={t >= T.hoodie} active={cur === 1 || cur === 2} />
          <Slot label="NOME" done={named && nm.length === 5} active={cur === 3} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1450, display: "flex", justifyContent: "center" }}>
          <div style={{ minWidth: 420, padding: "10px 40px", borderRadius: 16, background: "rgba(20,24,34,.9)", border: "4px solid #5fe0ff", fontFamily: "Oswald", fontWeight: 700, fontSize: 50, color: "#fff", textAlign: "center", letterSpacing: 6 }}>
            {named ? nm : <span style={{ color: "#6a7488" }}>JOGADOR_01</span>}{named && nm.length < 5 && Math.floor(f / 4) % 2 ? "|" : ""}
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1610, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "18px 80px", borderRadius: 22, background: blinkBtn ? "#4ade80" : "#1f8f4e", border: "6px solid #0d3a22", fontFamily: "'Bebas Neue'", fontSize: 96, color: "#fff", letterSpacing: 6,
            boxShadow: blinkBtn ? "0 0 50px rgba(74,222,128,.9)" : "0 8px 0 #0d3a22" }}>CONFIRMAR</div>
        </div>
      </AbsoluteFill>
      {prize && (
        <AbsoluteFill style={{ background: `rgba(0,0,0,${0.62 * pk})` }}>
          <div style={{ position: "absolute", left: 70, right: 70, top: 380, padding: "40px 30px 46px", textAlign: "center", background: "#060506", border: `8px solid ${RED}`, borderRadius: 18,
            boxShadow: "0 0 80px rgba(224,38,46,.6)", transform: `scale(${0.7 + 0.3 * pk}) translateX(${f - S(T.prize) < 6 ? (((f * 53) % 7) - 3) * 8 : 0}px)`, opacity: pk }}>
            <div style={{ fontFamily: "Oswald", fontWeight: 700, fontSize: 40, color: "#ff8a80", letterSpacing: 8 }}>⚠ REGRA DO JOGO</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 150, lineHeight: 0.95, color: RED, marginTop: 14 }}>SOBREVIVA<br />7 DIAS.</div>
            <div style={{ height: 6, background: "#3a0c0e", margin: "24px 40px" }} />
            <div style={{ fontFamily: "Oswald", fontWeight: 700, fontSize: 50, color: "#e9e2e2", letterSpacing: 6 }}>PRÊMIO</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 190, lineHeight: 1, color: "#ffd34d", textShadow: "0 0 40px rgba(255,211,77,.7)",
              transform: `scale(${1 + 0.04 * Math.sin((f - S(T.prize)) * 0.3)})` }}>R$ 50.000</div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ---------------- screen projection ----------------
// (pcam / project are declared above)

/** shot 10: 50.000 reflected in the visor, then the click on CONFIRMAR */
const VisorPrize: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  const [x, y] = project(10, f, VISOR);
  const k = smooth((t - 36.1) / 0.5);
  return (
    <>
      <div style={{ position: "absolute", left: x - 300, top: y - 70, width: 600, textAlign: "center", opacity: 0.85 * k, mixBlendMode: "screen",
        fontFamily: "'Bebas Neue'", fontSize: 150, color: "#ffd34d", transform: "scaleX(-1) skewX(-8deg)", textShadow: "0 0 30px #ffd34d", filter: "blur(1px)" }}>50.000</div>
      {t >= T.confirm && <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center", ...pop(f, S(T.confirm), S(38.8)) }}>
        <div style={{ padding: "16px 44px", borderRadius: 20, background: "#1f8f4e", border: "6px solid #4ade80", fontFamily: "'Bebas Neue'", fontSize: 90, color: "#fff", letterSpacing: 6 }}>✓ CONFIRMADO</div>
      </div>}
    </>
  );
};
/** where the headset visor sits in the real apartment (André in the VR chair) */
const VISOR: V3 = [-2.63, 0.92, 1.5];

/** survival HUD inside the game (shots 11-13) */
const Hud: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ position: "absolute", left: 40, top: 110, display: "flex", alignItems: "center", gap: 18, padding: "12px 24px", borderRadius: 16, background: "rgba(10,10,12,.7)", border: `4px solid ${RED}`,
    fontFamily: "Oswald", fontWeight: 700, fontSize: 40, color: "#f2eeee", opacity: smooth((f - S(T.land)) / 8) }}>
    <span style={{ color: RED, fontSize: 46 }}>♥♥♥</span><span>DIA <span style={{ color: "#ffd34d" }}>1</span>/7</span>
  </div>
);
const DayTitle: React.FC<{ f: number }> = ({ f }) => {
  const a = S(T.land + 0.25), b = S(42.0);
  if (f < a || f >= b) return null;
  const k = clamp01((f - a) / 6), o = clamp01((b - f) / 8);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", opacity: Math.min(k * 2, o), transform: `scale(${1.4 - 0.4 * (1 - (1 - k) ** 3)})` }}>
      <div style={{ fontFamily: "'Bebas Neue'", fontSize: 260, lineHeight: 1, color: "#f4f1ea", WebkitTextStroke: "14px #111", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(0,0,0,.5)" }}>DIA 1</div>
      <div style={{ fontFamily: "Oswald", fontWeight: 700, fontSize: 44, color: "#fff", WebkitTextStroke: "8px #111", paintOrder: "stroke fill", letterSpacing: 8 }}>SOBREVIVA</div>
    </div>
  );
};

/** shot 14: the power goes, only the headset stays lit */
const Blackout: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  if (t < T.flicker) return null;
  const fl = t < T.dark ? [0, 0.85, 0.2, 0.9, 0.1, 0.95, 0.3, 0.9][Math.floor((t - T.flicker) * 16) % 8] : 0.94;
  const n = f - S(T.flash3), lift = n >= 0 && n < 8 ? [0.7, 0.3, 0.75, 0.55, 0.4, 0.25, 0.12, 0.05][n] : 0;
  const a = Math.max(0, fl - lift), [x, y] = project(14, f, VISOR);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${x}px ${y}px, rgba(0,0,0,${a * 0.25}) 0px, rgba(0,0,0,${a * 0.85}) 220px, rgba(0,0,0,${a}) 520px)` }} />
      {t >= T.dark && <AbsoluteFill style={{ background: `radial-gradient(ellipse 260px 140px at ${x}px ${y}px, rgba(95,224,255,.55), rgba(95,224,255,0))`, mixBlendMode: "screen" }} />}
    </AbsoluteFill>
  );
};

// ---------------- the end card ----------------
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const a = S(T.endCard), k = smooth((f - a - 4) / 9), hb = 1 + 0.08 * Math.max(0, Math.sin((f - a) * 0.25));
  const pulse = 0.6 + 0.4 * Math.sin((f - a) * 0.18);
  return (
    <AbsoluteFill style={{ background: "#030304", alignItems: "center" }}>
      <svg width={520} height={220} viewBox="0 0 520 220" style={{ position: "absolute", top: 330, opacity: smooth((f - a) / 10) }}>
        <rect x={20} y={40} width={480} height={150} rx={60} fill="#11141c" stroke="#2a3042" strokeWidth={10} />
        <rect x={70} y={80} width={380} height={70} rx={30} fill="#5fe0ff" opacity={pulse} />
        <rect x={70} y={80} width={380} height={70} rx={30} fill="none" stroke="#bff6ff" strokeWidth={4} opacity={pulse} />
      </svg>
      <div style={{ position: "absolute", top: 640, textAlign: "center", opacity: k, transform: `scale(${0.8 + 0.2 * k})` }}>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 130, lineHeight: 1, color: "#f4f1ea", letterSpacing: 8 }}>DIÁRIO DO FIM</div>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 260, lineHeight: 0.95, color: RED, textShadow: "0 0 50px rgba(224,38,46,.7)" }}>DIA 2</div>
      </div>
      <div style={{ position: "absolute", top: 1300, opacity: smooth((f - a - 18) / 9), textAlign: "center" }}>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 110, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill" }}>CURTE E SEGUE</div>
        <div style={{ fontFamily: "Oswald", fontWeight: 700, fontSize: 44, color: "#f4ead2" }}>pra ver o que acontece com o André</div>
        <svg width="120" height="110" viewBox="0 0 100 92" style={{ marginTop: 20, transform: `scale(${hb})` }}><path d="M50 88 C20 66 4 50 4 30 C4 14 16 4 29 4 C39 4 46 10 50 18 C54 10 61 4 71 4 C84 4 96 14 96 30 C96 50 80 66 50 88 Z" fill="#ff3b4f" stroke="#111" strokeWidth="6" /></svg>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- transitions ----------------
const fadeBlack = (f: number) => {
  const t = f / FPS;
  if (t < 0.35) return 1 - t / 0.35;
  if (t >= 53.5 && t < 54.0) return smooth((t - 53.5) / 0.5);
  if (t >= 54.0 && t < 54.3) return 1 - (t - 54.0) / 0.3;
  return 0;
};
const flashWhite = (f: number) => {
  const t = f / FPS;
  if (t >= T.white && t < T.logo) return smooth((t - T.white) / 0.15);
  const lightning = [T.flash1, T.flash2, 13.6].some((ft) => t >= ft && t < ft + 0.22 && !(t >= ft + 0.08 && t < ft + 0.13)) && t < 19 ? 0.16 : 0;
  for (const [c, a] of [[T.logo, 1], [T.city, 0.9], [T.land, 0.3], [T.ruinIn, 0.5], [T.face, 0.5]] as const) {
    const n = f - S(c); if (n >= 0 && n < 6) return Math.max(lightning, a * [1, 0.6, 0.35, 0.18, 0.08, 0.03][n]);
  }
  return lightning;
};
/** cyan streaks while he is pulled into the game */
const Streaks: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  if (t < 38.35 || t >= 39.1) return null;
  const u = (t - 38.35) / 0.75;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {Array.from({ length: 16 }, (_, i) => {
        const y = ((i * 263) % 1920), sp = 1 + (i % 4) * 0.6, x = ((u * 3200 * sp + i * 371) % 2800) - 1400;
        return <div key={i} style={{ position: "absolute", top: y, left: x, width: 900, height: 10 + (i % 3) * 8, borderRadius: 20, opacity: 0.75,
          background: "linear-gradient(90deg, rgba(111,227,255,0), rgba(111,227,255,1), rgba(255,255,255,0))" }} />;
      })}
    </AbsoluteFill>
  );
};
/** a quick RGB glitch on the cut back to the real world */
const Glitch: React.FC<{ f: number }> = ({ f }) => {
  const n = f - S(T.real);
  if (n < 0 || n >= 6) return null;
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{[0, 1, 2, 3].map((i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: ((n * 7 + i * 5) % 19) * 100, height: 40 + i * 20,
    background: i % 2 ? "rgba(224,38,46,.45)" : "rgba(95,224,255,.45)", transform: `translateX(${((n + i) % 3 - 1) * 60}px)` }} />)}</AbsoluteFill>;
};
const Vignette: React.FC = () => <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.45) 100%)", pointerEvents: "none" }} />;

// ---------------- the short ----------------
type Props = { bg?: "live" | "video" };
export const DiarioShort: React.FC = () => {
  const f = useCurrentFrame();
  useFonts();
  const kit = useKit();
  const mode = (getInputProps() as Props).bg ?? "live";
  if (!kit) return null;
  const s = shotAt(f);
  const bg = mode === "video"
    ? <OffthreadVideo src={staticFile("diario_bg.mp4")} muted style={{ width: W, height: H }} />
    : is3D(s.id) ? <ShotView key={s.id} id={s.id} kit={kit} /> : null;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill>{is3D(s.id) && bg}</AbsoluteFill>
      {is3D(s.id) && <Vignette />}
      {s.id === 7 && <Logo f={f} />}
      {(s.id === 8 || s.id === 9) && <Creator f={f} />}
      {s.id === 10 && <VisorPrize f={f} />}
      {(s.id === 11 || s.id === 12 || s.id === 13) && <Hud f={f} />}
      <DayTitle f={f} />
      {s.id === 14 && <Blackout f={f} />}
      <Streaks f={f} />
      <Glitch f={f} />
      {s.id !== 7 && <Captions f={f} />}
      {s.id === 15 && <EndCard f={f} />}
      <AbsoluteFill style={{ background: "#fff", opacity: flashWhite(f), pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "#000", opacity: fadeBlack(f), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
