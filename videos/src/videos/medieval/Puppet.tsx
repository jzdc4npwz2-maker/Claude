// Flat vector "paper doll" puppet: big head (~1/5 of height), dot eyes, thick short brows that carry the expression,
// one-line mouth, rosy cheeks, straight rounded-rect body and limbs. Flat fills, a single darker shade band on one side,
// thin outline in a darker tone of each fill (never black). Origin = between the feet; units = px at 1080x1920.
import React from "react";

export type Expr = "neutro" | "bravo" | "susto" | "feliz" | "triste" | "duvida" | "fechado";
export type Hat = "none" | "bone" | "coco" | "capacete" | "cartola" | "lenco" | "chaperon" | "carrasco" | "coifa" | "toque";
export type Hair = "curto" | "coque" | "careca" | "longo" | "topete";
export type Look = {
  skin: string; hair: string; hairStyle: Hair; shirt: string; pants: string; shoes: string;
  coat?: string; vest?: string; apron?: string; hat?: Hat; hatColor?: string; beard?: "none" | "bigode" | "barba"; belt?: string; hoodie?: boolean; robe?: string;
  folds?: boolean; logo?: string; pouch?: string; cape?: string; mail?: boolean; plume?: string; tabard?: string; sneaker?: string; patch?: string;
};
export type Pose = {
  armL?: [number, number]; armR?: [number, number]; // [shoulder deg, elbow deg] (0 = hanging; + = forward/up toward screen side)
  legL?: number; legR?: number; head?: number; lean?: number; bob?: number; sit?: boolean;
};

// darken / lighten a #rrggbb colour
export const tone = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const m = c.map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k));
  return `#${m.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
};
const line = (fill: string) => tone(fill, -0.38);
const SW = 3.2;

// a rounded rectangle limb, hanging down from (0,0), with a shade band on the right side
const Limb: React.FC<{ w: number; h: number; fill: string; r?: number }> = ({ w, h, fill, r }) => (
  <g>
    <rect x={-w / 2} y={0} width={w} height={h} rx={r ?? w / 2.4} fill={fill} stroke={line(fill)} strokeWidth={SW} />
    <rect x={w / 2 - w * 0.3} y={3} width={w * 0.3 - 2} height={h - 6} rx={w * 0.14} fill={tone(fill, -0.14)} />
  </g>
);

// One continuous sleeve from shoulder to wrist (outline stroke under a fill stroke, round joins), so the elbow and the
// shoulder bend without a seam. ang = [shoulder, elbow] in degrees, mirrored by side.
const Arm: React.FC<{ ang: [number, number]; sleeve: string; skin: string; side: 1 | -1; prop?: React.ReactNode }> = ({ ang, sleeve, skin, side, prop }) => {
  const r0 = (-ang[0] * side * Math.PI) / 180, r1 = (-(ang[0] + ang[1]) * side * Math.PI) / 180;
  const dir = (r: number, L: number) => [-Math.sin(r) * L, Math.cos(r) * L];
  const [ex, ey] = dir(r0, 138), [fx, fy] = dir(r1, 128), hx = ex + fx * 140 / 128, hy = ey + fy * 140 / 128;
  const d = `M0 0 L${ex} ${ey} L${ex + fx} ${ey + fy}`;
  const [sx, sy] = dir(r0 - Math.PI / 2, 1), [tx, ty] = dir(r1 - Math.PI / 2, 1); // perpendiculars, for the shaded side
  const shade = `M${12 * sx} ${12 * sy + 10} L${ex + 12 * sx} ${ey + 12 * sy} L${ex + fx + 11 * tx} ${ey + fy + 11 * ty}`;
  return (
    <g>
      <path d={d} fill="none" stroke={line(sleeve)} strokeWidth={48 + 2 * SW} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={sleeve} strokeWidth={48} strokeLinecap="round" strokeLinejoin="round" />
      <path d={shade} fill="none" stroke={tone(sleeve, -0.14)} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
      <ellipse cx={hx} cy={hy} rx={25} ry={27} fill={skin} stroke={line(skin)} strokeWidth={SW} />
      {prop && <g transform={`translate(${hx},${hy})`}>{prop}</g>}
    </g>
  );
};

const Leg: React.FC<{ ang: number; pants: string; shoes: string; side: 1 | -1 }> = ({ ang, pants, shoes, side }) => (
  <g transform={`rotate(${ang})`}>
    <Limb w={78} h={340} fill={pants} r={12} />
    {/* shoe seen from the front: toe dome, darker sole, small toe highlight */}
    <g transform={`translate(${side * 4},0)`}>
      <path d="M-43 372 v-20 q0 -38 43 -38 q43 0 43 38 v20z" fill={shoes} stroke={line(shoes)} strokeWidth={SW} />
      <path d="M18 330 q22 8 24 30 v12 h-14 q2 -26 -10 -42z" fill={tone(shoes, -0.18)} />
      <ellipse cx={-14} cy={334} rx={13} ry={6} fill={tone(shoes, 0.22)} opacity={0.8} />
      <rect x={-46} y={366} width={92} height={11} rx={5} fill={tone(shoes, -0.35)} />
    </g>
  </g>
);

const Face: React.FC<{ e: Expr; skin: string; blink: boolean }> = ({ e, skin, blink }) => {
  const ink = "#3a2618";
  const brow: Record<Expr, [number, number]> = { neutro: [0, 0], bravo: [16, 6], susto: [-12, -12], feliz: [-6, -6], triste: [-16, 2], duvida: [10, -14], fechado: [8, 2] };
  const [tilt, lift] = brow[e];
  const eyeR = e === "susto" ? 8.5 : 7;
  const mouth: Record<Expr, string> = {
    neutro: "M-14 0 h28", bravo: "M-15 3 q15 -7 30 0", fechado: "M-12 0 h24", susto: "M-9 -4 a9 11 0 1 0 18 0 a9 11 0 1 0 -18 0",
    feliz: "M-17 -3 q17 15 34 0", triste: "M-15 5 q15 -10 30 0", duvida: "M-14 2 q8 -5 14 -1 t14 -2",
  };
  return (
    <g>
      <ellipse cx={-42} cy={20} rx={17} ry={10} fill="#f08f86" opacity={0.42} />
      <ellipse cx={42} cy={20} rx={17} ry={10} fill="#f08f86" opacity={0.42} />
      {blink
        ? <><path d="M-38 0 h18" stroke={ink} strokeWidth={4} strokeLinecap="round" /><path d="M20 0 h18" stroke={ink} strokeWidth={4} strokeLinecap="round" /></>
        : <><ellipse cx={-29} cy={0} rx={eyeR * 0.85} ry={eyeR} fill={ink} /><ellipse cx={29} cy={0} rx={eyeR * 0.85} ry={eyeR} fill={ink} /></>}
      <rect x={-46} y={-27 - lift} width={30} height={8} rx={4} fill={ink} transform={`rotate(${tilt} -31 ${-23 - lift})`} />
      <rect x={16} y={-27 - lift} width={30} height={8} rx={4} fill={ink} transform={`rotate(${-tilt} 31 ${-23 - lift})`} />
      <path d="M2 4 q6 8 -2 12" fill="none" stroke={tone(skin, -0.22)} strokeWidth={3} strokeLinecap="round" />
      <g transform="translate(0,38)">
        <path d={mouth[e]} fill={e === "susto" ? "#5b2a22" : "none"} stroke={ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
};

const HairBack: React.FC<{ l: Look }> = ({ l }) => l.hairStyle === "longo"
  ? <rect x={-84} y={-60} width={168} height={170} rx={50} fill={l.hair} stroke={line(l.hair)} strokeWidth={SW} /> : null;

const HairFront: React.FC<{ l: Look }> = ({ l }) => {
  const c = l.hair, s = line(c);
  switch (l.hairStyle) {
    case "careca": return null;
    case "coque": return (<g>
      <circle cx={0} cy={-102} r={28} fill={c} stroke={s} strokeWidth={SW} />
      <path d="M-80 -10 q-2 -82 80 -84 q82 2 80 84 q-30 -40 -80 -44 q-50 4 -80 44z" fill={c} stroke={s} strokeWidth={SW} /></g>);
    case "topete": return <path d="M-80 -6 q-6 -86 74 -90 q40 -14 70 10 q22 30 16 80 q-26 -42 -80 -46 q-50 2 -80 46z" fill={c} stroke={s} strokeWidth={SW} />;
    default: return <path d="M-80 -8 q-4 -84 80 -86 q84 2 80 86 q-12 -32 -40 -40 q-40 10 -82 2 q-24 10 -38 38z" fill={c} stroke={s} strokeWidth={SW} />;
  }
};

const HatShape: React.FC<{ l: Look }> = ({ l }) => {
  const c = l.hatColor ?? "#4a4038", s = line(c);
  switch (l.hat) {
    case "bone": return (<g><path d="M-84 -30 q0 -70 84 -72 q84 2 84 72z" fill={c} stroke={s} strokeWidth={SW} />
      <path d="M-20 -32 h130 q8 14 -10 18 h-120z" fill={tone(c, -0.12)} stroke={s} strokeWidth={SW} /></g>);
    case "coco": return (<g><path d="M-66 -40 q-2 -82 66 -84 q68 2 66 84z" fill={c} stroke={s} strokeWidth={SW} />
      <rect x={-98} y={-46} width={196} height={16} rx={8} fill={tone(c, -0.1)} stroke={s} strokeWidth={SW} /></g>);
    case "cartola": return (<g><rect x={-58} y={-170} width={116} height={132} rx={8} fill={c} stroke={s} strokeWidth={SW} />
      <rect x={-58} y={-66} width={116} height={20} fill={tone(c, 0.25)} />
      <rect x={-96} y={-46} width={192} height={16} rx={8} fill={c} stroke={s} strokeWidth={SW} /></g>);
    case "capacete": return (<g><path d="M-92 -20 q0 -96 92 -98 q92 2 92 98z" fill={c} stroke={s} strokeWidth={SW} />
      <rect x={-104} y={-26} width={208} height={18} rx={9} fill={tone(c, -0.12)} stroke={s} strokeWidth={SW} /></g>);
    case "chaperon": return (<g>
      <path d="M-104 70 q-14 -176 104 -178 q118 2 104 178 q-6 -40 -18 -70 q-10 -96 -86 -98 q-76 2 -86 98 q-12 30 -18 70z" fill={c} stroke={s} strokeWidth={SW} />
      <path d="M60 -96 q70 -10 96 40 q10 30 -6 70 q-4 -50 -40 -70 q-30 -14 -50 -40z" fill={tone(c, -0.12)} stroke={s} strokeWidth={SW} /></g>);
    case "coifa": return (<g><path d="M-88 30 q-8 -124 88 -126 q96 2 88 126 q-4 -60 -24 -84 q-64 -26 -128 0 q-20 24 -24 84z" fill="#efeae0" stroke={line("#efeae0")} strokeWidth={SW} />
      <path d="M-62 -66 q0 -44 62 -46 q62 2 62 46 q-62 -16 -124 0z" fill={c} stroke={s} strokeWidth={SW} /></g>);
    case "toque": return (<g><path d="M-80 -46 q-6 -66 80 -68 q86 2 80 68z" fill={c} stroke={s} strokeWidth={SW} />
      <rect x={-90} y={-54} width={180} height={26} rx={12} fill={tone(c, -0.15)} stroke={s} strokeWidth={SW} /></g>);
    case "lenco": return <path d="M-86 -14 q0 -88 86 -90 q86 2 86 90 q-30 -22 -86 -24 q-56 2 -86 24z" fill={c} stroke={s} strokeWidth={SW} />;
    default: return null;
  }
};

export const Puppet: React.FC<{ look: Look; pose?: Pose; expr?: Expr; blink?: boolean; x: number; y: number; scale?: number; flip?: boolean; prop?: React.ReactNode }> = ({
  look: l, pose = {}, expr = "neutro", blink = false, x, y, scale = 1, flip = false, prop,
}) => {
  const { armL = [6, 4], armR = [6, 4], legL = 2, legR = -2, head = 0, lean = 0, bob = 0, sit = false } = pose;
  const UP = sit ? 340 : 0;
  const top = l.coat ?? l.shirt;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -scale : scale},${scale}) rotate(${lean})`}>
      <ellipse cx={0} cy={6} rx={110} ry={16} fill="#000" opacity={0.18} />
      {l.cape && <path d="M-120 -720 q-40 300 -80 690 h400 q-40 -390 -80 -690z" fill={l.cape} stroke={line(l.cape)} strokeWidth={SW} />}
      {l.cape && <path d="M110 -720 q40 300 90 690 h-70 q-20 -390 -60 -690z" fill={tone(l.cape, -0.15)} />}
      {!sit && <>{/* legs */}
      <g transform="translate(-40,-400)"><Leg ang={legL} pants={l.pants} shoes={l.shoes} side={-1} /></g>
      <g transform="translate(40,-400)"><Leg ang={legR} pants={l.pants} shoes={l.shoes} side={1} /></g>
      {l.sneaker && [-40, 40].map((sx) => <g key={sx} transform={`translate(${sx},-400)`}><g transform={`rotate(${sx < 0 ? legL : legR}) translate(${sx < 0 ? -4 : 4},0)`}>
        <path d="M-40 356 q40 -14 80 0" stroke={l.sneaker} strokeWidth={7} fill="none" strokeLinecap="round" />
        <path d="M-14 322 l10 14 M4 320 l10 14" stroke="#9aa0a8" strokeWidth={3} /></g></g>)}
      {/* hips: one pants piece bridging torso and both legs, so the legs never look detached */}
      <path d="M-84 -440 h168 l2 70 q0 24 -24 26 h-124 q-24 -2 -24 -26z" fill={l.pants} stroke={line(l.pants)} strokeWidth={SW} />
      <path d="M0 -400 v52" stroke={line(l.pants)} strokeWidth={SW} strokeLinecap="round" />
      <path d="M56 -440 h28 l2 70 q0 24 -24 26 h-8z" fill={tone(l.pants, -0.14)} /></>}
      <g transform={`translate(0,${UP})`}>
      {sit && <path d="M-84 -440 h168 l2 70 q0 24 -24 26 h-124 q-24 -2 -24 -26z" fill={l.pants} stroke={line(l.pants)} strokeWidth={SW} />}
      {l.robe && <path d="M-110 -600 h220 l26 510 q0 20 -20 20 h-232 q-20 0 -20 -20z" fill={l.robe} stroke={line(l.robe)} strokeWidth={SW} />}
      {l.robe && <path d="M70 -600 h40 l26 510 q0 20 -20 20 h-30z" fill={tone(l.robe, -0.14)} />}
      {/* back arm */}
      <g transform="translate(-104,-690)"><Arm ang={armL} sleeve={top} skin={l.skin} side={-1} /></g>
      {/* torso */}
      <path d="M-104 -712 q0 -18 22 -20 h164 q22 2 22 20 l-12 300 q0 16 -18 16 h-148 q-18 0 -18 -16z" fill={l.shirt} stroke={line(l.shirt)} strokeWidth={SW} />
      {l.vest && <path d="M-96 -700 h60 l20 120 l-10 170 h-58 q-14 0 -14 -14z M96 -700 h-60 l-20 120 l10 170 h58 q14 0 14 -14z" fill={l.vest} stroke={line(l.vest)} strokeWidth={SW} />}
      {l.coat && <path d="M-104 -712 q0 -18 22 -20 h40 l26 330 h-66 q-18 0 -18 -16z M104 -712 q0 -18 -22 -20 h-40 l-26 330 h66 q18 0 18 -16z" fill={l.coat} stroke={line(l.coat)} strokeWidth={SW} />}
      {l.apron && <path d="M-70 -640 h140 l8 300 q0 12 -12 12 h-132 q-12 0 -12 -12z" fill={l.apron} stroke={line(l.apron)} strokeWidth={SW} />}
      <path d="M58 -728 q24 0 24 20 l-12 296 q0 14 -14 14 h-26 l14 -320z" fill={tone(l.coat ?? l.shirt, -0.13)} opacity={0.75} />
      {l.mail && <g opacity={0.55}>{Array.from({ length: 9 }, (_, r) => <path key={r} d={`M-92 ${-700 + r * 34} ` + Array.from({ length: 9 }, () => "q10 14 20 0").join(" ")} fill="none" stroke={tone(l.shirt, -0.3)} strokeWidth={2.5} />)}</g>}
      {l.tabard && <g><path d="M-62 -716 h124 l10 330 l-72 40 l-72 -40z" fill={l.tabard} stroke={line(l.tabard)} strokeWidth={SW} />
        <path d="M0 -660 v170 M-44 -600 h88" stroke="#e8c45a" strokeWidth={16} strokeLinecap="round" /></g>}
      {l.folds && <g stroke={tone(l.coat ?? l.shirt, -0.2)} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7}>
        <path d="M-70 -560 q14 30 4 60 M60 -600 q-12 26 -2 50 M-40 -470 q20 10 34 2" /></g>}
      {l.logo && <g transform="translate(-40,-630)"><circle r={30} fill={l.logo} stroke={line(l.logo)} strokeWidth={2.5} />
        <path d="M0 -16 l5 11 l12 1 l-9 8 l3 12 l-11 -6 l-11 6 l3 -12 l-9 -8 l12 -1z" fill="#fff" opacity={0.9} /></g>}
      {l.patch && <g><rect x={30} y={-540} width={44} height={40} rx={4} fill={l.patch} stroke={line(l.patch)} strokeWidth={2.5} transform="rotate(8 52 -520)" />
        <path d="M36 -534 l6 6 M46 -536 l6 6 M56 -538 l6 6" stroke={line(l.patch)} strokeWidth={2} /></g>}
      {l.hoodie && <g>
        <path d="M-60 -400 h120 l10 -100 h-140z" fill={tone(l.shirt, -0.06)} stroke={line(l.shirt)} strokeWidth={SW} />
        <path d="M-90 -742 q90 50 180 0 q10 22 -6 38 q-84 34 -168 0 q-16 -16 -6 -38z" fill={tone(l.shirt, -0.1)} stroke={line(l.shirt)} strokeWidth={SW} />
        <path d="M-18 -706 v70 M18 -706 v70" stroke="#e8e6e0" strokeWidth={5} strokeLinecap="round" /></g>}
      {l.belt && <rect x={-96} y={-440} width={192} height={22} rx={4} fill={l.belt} stroke={line(l.belt)} strokeWidth={SW} />}
      {l.pouch && <g transform="translate(-74,-418)"><path d="M-26 0 h52 v40 q0 20 -26 22 q-26 -2 -26 -22z" fill={l.pouch} stroke={line(l.pouch)} strokeWidth={SW} />
        <path d="M-26 8 q26 16 52 0" stroke={line(l.pouch)} strokeWidth={2.5} fill="none" /></g>}
      {l.folds && <g stroke={tone(l.pants, -0.22)} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7}>
        <path d="M-56 -250 q14 8 28 0 M30 -230 q14 8 28 0" /></g>}
      {/* neck + head */}
      <g transform={`translate(0,-830) rotate(${head})`}>
        <rect x={-24} y={60} width={48} height={50} fill={tone(l.skin, -0.12)} />
        <HairBack l={l} />
        <ellipse cx={-80} cy={10} rx={14} ry={20} fill={l.skin} stroke={line(l.skin)} strokeWidth={SW} />
        <ellipse cx={80} cy={10} rx={14} ry={20} fill={l.skin} stroke={line(l.skin)} strokeWidth={SW} />
        <rect x={-82} y={-92} width={164} height={182} rx={74} fill={l.skin} stroke={line(l.skin)} strokeWidth={SW} />
        <path d="M44 -84 q38 20 38 80 q0 60 -40 90 q24 -50 2 -170z" fill={tone(l.skin, -0.1)} opacity={0.8} />
        {l.beard === "bigode" && <path d="M-34 36 q17 -16 34 -4 q17 -12 34 4 q-10 14 -34 6 q-24 8 -34 -6z" fill={l.hair} stroke={line(l.hair)} strokeWidth={2.5} />}
        {l.beard === "barba" && <path d="M-80 24 q2 74 80 98 q78 -2 80 -98 q-8 30 -26 36 q-24 -6 -54 -4 q-30 -2 -54 4 q-18 -6 -26 -36z" fill={l.hair} stroke={line(l.hair)} strokeWidth={SW} />}
        <g transform="translate(0,8)"><Face e={expr} skin={l.skin} blink={blink} /></g>
        {(!l.hat || l.hat === "none" || l.hat === "lenco") && <HairFront l={l} />}
        {l.hat !== "carrasco" && <g transform="translate(0,-8)"><HatShape l={l} /></g>}
        {l.plume && <path d="M10 -120 q-10 -80 50 -110 q-10 40 20 60 q-40 0 -50 50z" fill={l.plume} stroke={line(l.plume)} strokeWidth={SW} />}
        {l.hairStyle === "topete" && (!l.hat || l.hat === "none") && <path d="M-40 -70 q20 -12 36 2 M10 -76 q22 -10 40 6" stroke={tone(l.hair, 0.25)} strokeWidth={5} fill="none" strokeLinecap="round" />}
        {l.hat === "carrasco" && <g>
          <path fillRule="evenodd" d="M-96 112 q-14 -200 96 -230 q110 30 96 230 q-96 22 -192 0z M-60 -12 q60 -14 120 0 q4 14 0 30 q-60 10 -120 0 q-4 -16 0 -30z"
            fill={l.hatColor ?? "#1d1a1c"} stroke={line(l.hatColor ?? "#3a3438")} strokeWidth={SW} />
          <path d="M40 -100 q50 50 50 200 l-30 8 q10 -120 -20 -208z" fill="#000" opacity={0.25} /></g>}
      </g>
      </g>
      {/* sitting cross-legged on the ground: thighs out to the sides, shins crossed in front, soles showing */}
      {sit && <g>
        {[-1, 1].map((sd) => <rect key={sd} x={sd > 0 ? 0 : -200} y={-90} width={200} height={86} rx={40} fill={l.pants} stroke={line(l.pants)} strokeWidth={SW} />)}
        {[-1, 1].map((sd) => (<g key={`s${sd}`} transform={`translate(${sd * 150},-30) rotate(${sd * -12})`}>
          <rect x={-150} y={-40} width={300} height={80} rx={38} fill={tone(l.pants, sd > 0 ? -0.08 : 0)} stroke={line(l.pants)} strokeWidth={SW} transform={`translate(${-sd * 70},0)`} />
          <g transform={`translate(${-sd * 210},4) rotate(${sd * 90})`}><path d="M-38 34 v-14 q0 -38 38 -38 q38 0 38 38 v14z" fill={l.shoes} stroke={line(l.shoes)} strokeWidth={SW} />
            <rect x={-42} y={28} width={84} height={12} rx={6} fill={tone(l.shoes, -0.35)} />
            {l.sneaker && <path d="M-34 20 q34 -12 68 0" stroke={l.sneaker} strokeWidth={6} fill="none" strokeLinecap="round" />}</g>
        </g>))}
      </g>}
      {/* front arm */}
      <g transform={`translate(104,${-690 + UP})`}><Arm ang={armR} sleeve={top} skin={l.skin} side={1} prop={prop} /></g>
    </g>
  );
};
