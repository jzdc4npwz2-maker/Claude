// "André na Idade Média" — cast, animals, sets, props and 2D cards, all flat vector in the André 2.0 style:
// flat fills, one darker shade band on the right, outline in the fill's own darker tone (never black).
import React from "react";
import { Look, tone } from "./Puppet";

export const line = (c: string) => tone(c, -0.38);
const SW = 3.2;
export const W = 1080, H = 1920;

// ---------------------------------------------------------------- cast (original characters)
const SK = "#f1c29a";
export const CAST: Record<string, Look> = {
  andre: { skin: SK, hair: "#2a201a", hairStyle: "topete", shirt: "#8d9099", pants: "#3b4560", shoes: "#ecebe6", hoodie: true, folds: true, logo: "#d9573a", sneaker: "#d9573a" },
  juiz: { skin: "#eab48c", hair: "#cfc8bc", hairStyle: "careca", shirt: "#e9e2cf", pants: "#6e2020", shoes: "#2a1e1a", coat: "#8e2a2a", robe: "#7e2424", hat: "toque", hatColor: "#2a2226", beard: "barba" },
  carrasco: { skin: "#e2a882", hair: "#2a1e18", hairStyle: "curto", shirt: "#3a3236", pants: "#2e2a2c", shoes: "#241c18", hat: "carrasco", hatColor: "#1f1b1e", belt: "#5a3a26" },
  advogado: { skin: "#f0c4a0", hair: "#6a4a30", hairStyle: "curto", shirt: "#ece6d8", pants: "#2c2a33", shoes: "#221c1c", coat: "#33303c", robe: "#2e2b36", hat: "coifa", hatColor: "#2a2630" },
  camponesA: { skin: "#f3c9a4", hair: "#8a5a3a", hairStyle: "coque", shirt: "#9c5a3c", pants: "#6e4a34", shoes: "#3a2a22", apron: "#e9dfc8", hat: "lenco", hatColor: "#e4dccb", robe: "#8a4e36", folds: true, patch: "#c9a46a" },
  camponesB: { skin: "#d9a07a", hair: "#3a2a1e", hairStyle: "curto", shirt: "#6f7d4e", pants: "#5a4a3a", shoes: "#3a2a22", hat: "chaperon", hatColor: "#7c5a3a", belt: "#4a3020", beard: "barba", folds: true, pouch: "#8a5a32", patch: "#a8844e" },
  camponesC: { skin: "#f4cfa8", hair: "#c4782e", hairStyle: "topete", shirt: "#5c6e8a", pants: "#5d5040", shoes: "#4a3426", belt: "#6b4a2e", folds: true, cape: "#7a3a2e", pouch: "#6b4a2e" },
  camponesD: { skin: "#eab48c", hair: "#5a3a24", hairStyle: "longo", shirt: "#7a5a7e", pants: "#5c4256", shoes: "#3a2a26", robe: "#6e4e72", hat: "lenco", hatColor: "#cfc3a8" },
  camponesE: { skin: "#e8b48e", hair: "#4a3020", hairStyle: "curto", shirt: "#a8844e", pants: "#5a4a3c", shoes: "#3c2c22", hat: "chaperon", hatColor: "#4f6a52", beard: "bigode", belt: "#3c2c22" },
};

// ---------------------------------------------------------------- shared bits
export const Shade: React.FC<{ d: string; c: string }> = ({ d, c }) => <path d={d} fill={tone(c, -0.15)} />;
export const P: React.FC<{ d: string; c: string; sw?: number; o?: number }> = ({ d, c, sw = SW, o }) =>
  <path d={d} fill={c} stroke={line(c)} strokeWidth={sw} strokeLinejoin="round" opacity={o} />;
const Brows: React.FC<{ e: string; dx?: number; y?: number; w?: number }> = ({ e, dx = 30, y = -26, w = 28 }) => {
  const m: Record<string, [number, number]> = { neutro: [0, 0], bravo: [16, 6], susto: [-12, -12], feliz: [-6, -6], triste: [-16, 2], duvida: [10, -14], fechado: [8, 2] };
  const [tilt, lift] = m[e] ?? [0, 0];
  return (<>
    <rect x={-dx - w / 2} y={y - lift} width={w} height={8} rx={4} fill="#3a2618" transform={`rotate(${tilt} ${-dx} ${y - lift + 4})`} />
    <rect x={dx - w / 2} y={y - lift} width={w} height={8} rx={4} fill="#3a2618" transform={`rotate(${-tilt} ${dx} ${y - lift + 4})`} />
  </>);
};
const Eyes: React.FC<{ dx?: number; r?: number; blink?: boolean; susto?: boolean }> = ({ dx = 30, r = 7, blink, susto }) => blink
  ? <><path d={`M${-dx - 9} 0 h18 M${dx - 9} 0 h18`} stroke="#3a2618" strokeWidth={4} strokeLinecap="round" /></>
  : <><ellipse cx={-dx} cy={0} rx={(susto ? 8.5 : r) * 0.85} ry={susto ? 8.5 : r} fill="#3a2618" /><ellipse cx={dx} cy={0} rx={(susto ? 8.5 : r) * 0.85} ry={susto ? 8.5 : r} fill="#3a2618" /></>;

// ---------------------------------------------------------------- the sow (sitting, facing camera). origin between the hooves, ~620 px tall at scale 1
export const Pig: React.FC<{ x: number; y: number; s?: number; expr?: string; blink?: boolean; flip?: boolean; walk?: number }> = ({ x, y, s = 1, expr = "neutro", blink, flip, walk = 0 }) => {
  const pk = "#eaa3a0", dk = tone(pk, -0.16), hoof = "#5a3a36";
  const sw = Math.sin(walk * Math.PI * 2) * 6;
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={0} cy={6} rx={170} ry={20} fill="#000" opacity={0.18} />
      {/* tail */}
      <path d="M150 -150 q50 -20 40 -60 q-10 -30 -30 -10 q-10 20 20 20" fill="none" stroke={line(pk)} strokeWidth={9} strokeLinecap="round" />
      {/* body */}
      <P d="M-170 -60 q-10 -250 170 -260 q180 10 170 260 q0 50 -50 56 h-240 q-50 -6 -50 -56z" c={pk} />
      <Shade d="M90 -300 q86 40 80 240 q0 46 -40 52 q30 -150 -40 -292z" c={pk} />
      <P d="M-60 -200 q60 -30 120 0 q10 80 -60 100 q-70 -20 -60 -100z" c={tone(pk, 0.1)} sw={0} o={0.6} />
      {/* legs */}
      {[-90, 90].map((lx, i) => (
        <g key={lx} transform={`translate(${lx},${-70 + (i ? sw : -sw)})`}>
          <rect x={-34} y={0} width={68} height={70} rx={16} fill={pk} stroke={line(pk)} strokeWidth={SW} />
          <rect x={-34} y={46} width={68} height={26} rx={10} fill={hoof} stroke={line(hoof)} strokeWidth={SW} />
          <path d="M0 50 v20" stroke={line(hoof)} strokeWidth={3} />
        </g>))}
      {/* head */}
      <g transform="translate(0,-360)">
        <P d="M-150 -120 l-30 -100 q60 10 100 60z" c={pk} />
        <P d="M150 -120 l30 -100 q-60 10 -100 60z" c={pk} />
        <path d="M-150 -130 l-14 -56 q30 10 50 34z M150 -130 l14 -56 q-30 10 -50 34z" fill={tone(pk, -0.25)} />
        <rect x={-150} y={-160} width={300} height={260} rx={120} fill={pk} stroke={line(pk)} strokeWidth={SW} />
        <Shade d="M80 -150 q76 40 68 150 q-6 80 -60 96 q40 -110 -8 -246z" c={pk} />
        <ellipse cx={-80} cy={30} rx={26} ry={14} fill="#e0707a" opacity={0.45} />
        <ellipse cx={80} cy={30} rx={26} ry={14} fill="#e0707a" opacity={0.45} />
        <g transform="translate(0,-40)"><Eyes dx={52} blink={blink} susto={expr === "susto"} /><Brows e={expr} dx={52} y={-34} /></g>
        <ellipse cx={0} cy={36} rx={62} ry={44} fill={tone(pk, -0.06)} stroke={line(pk)} strokeWidth={SW} />
        <ellipse cx={-20} cy={36} rx={9} ry={14} fill="#9c4a50" /><ellipse cx={20} cy={36} rx={9} ry={14} fill="#9c4a50" />
        <path d={expr === "feliz" ? "M-26 92 q26 16 52 0" : expr === "triste" ? "M-26 98 q26 -12 52 0" : "M-22 94 h44"} fill="none" stroke="#5a2a2a" strokeWidth={4} strokeLinecap="round" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- rat (sitting up, facing camera), ~260 px tall at scale 1
export const Rat: React.FC<{ x: number; y: number; s?: number; expr?: string; blink?: boolean; tilt?: number }> = ({ x, y, s = 1, expr = "neutro", blink, tilt = 0 }) => {
  const g = "#8d8792", pk = "#e9a8aa";
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${tilt})`}>
      <ellipse cx={0} cy={4} rx={80} ry={12} fill="#000" opacity={0.18} />
      <path d="M50 -20 q90 10 110 -40 q16 -40 -10 -70" fill="none" stroke={line(pk)} strokeWidth={8} strokeLinecap="round" />
      <path d="M50 -20 q90 10 110 -40 q16 -40 -10 -70" fill="none" stroke={pk} strokeWidth={4} strokeLinecap="round" />
      <P d="M-70 -10 q-10 -150 70 -156 q80 6 70 156 q0 14 -14 14 h-112 q-14 0 -14 -14z" c={g} />
      <Shade d="M30 -160 q46 40 40 150 q0 10 -10 12 q10 -100 -30 -162z" c={g} />
      <P d="M-36 -40 q36 -30 72 0 q0 40 -36 40 q-36 0 -36 -40z" c={tone(g, 0.35)} sw={0} />
      <g transform="translate(0,-200)">
        <circle cx={-56} cy={-36} r={34} fill={g} stroke={line(g)} strokeWidth={SW} /><circle cx={-56} cy={-36} r={20} fill={pk} />
        <circle cx={56} cy={-36} r={34} fill={g} stroke={line(g)} strokeWidth={SW} /><circle cx={56} cy={-36} r={20} fill={pk} />
        <P d="M-66 0 q0 -60 66 -62 q66 2 66 62 q0 30 -40 60 q-26 22 -26 22 q0 0 -26 -22 q-40 -30 -40 -60z" c={g} />
        <g transform="translate(0,-8)"><Eyes dx={26} r={6} blink={blink} susto={expr === "susto"} /><Brows e={expr} dx={26} y={-24} w={20} /></g>
        <circle cx={0} cy={76} r={10} fill="#d66f7a" stroke={line("#d66f7a")} strokeWidth={2} />
        <path d="M-14 74 l-56 -6 M-14 80 l-54 10 M14 74 l56 -6 M14 80 l54 10" stroke={tone(g, -0.45)} strokeWidth={2.5} strokeLinecap="round" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- props
export const Phone: React.FC<{ glow?: number; s?: number; screen?: React.ReactNode }> = ({ glow = 1, s = 1, screen }) => (
  <g transform={`scale(${s}) translate(0,-30)`}>
    <circle cx={0} cy={-40} r={110} fill="#bfe6ff" opacity={0.18 * glow} />
    <rect x={-34} y={-110} width={68} height={130} rx={12} fill="#24262c" stroke="#111216" strokeWidth={3} />
    <rect x={-28} y={-102} width={56} height={112} rx={7} fill="#7fd0ff" opacity={0.65 + 0.35 * glow} />
    {screen}
  </g>
);
export const Coin: React.FC<{ x: number; y: number; r?: number; rot?: number }> = ({ x, y, r = 34, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(1,${0.55 + 0.45 * Math.abs(Math.cos(rot * 0.05))})`}>
    <circle r={r} fill="#d9a83a" stroke={line("#d9a83a")} strokeWidth={SW} />
    <circle r={r * 0.68} fill="none" stroke={tone("#d9a83a", -0.2)} strokeWidth={3} />
    <path d={`M${-r * 0.3} ${-r * 0.4} q${r * 0.2} -${r * 0.15} ${r * 0.5} 0`} stroke="#fff3c4" strokeWidth={4} fill="none" strokeLinecap="round" />
  </g>
);
export const Glove: React.FC<{ x: number; y: number; s?: number; flip?: boolean; c?: string }> = ({ x, y, s = 1, flip, c = "#c79a62" }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
    <P d="M-70 120 l-6 -120 q-4 -30 -34 -60 q-20 -26 6 -34 q20 -6 44 30 l4 -126 q2 -24 22 -24 q20 0 20 24 v100 l6 -130 q2 -24 22 -24 q20 0 20 24 l-2 130 l14 -110 q4 -22 22 -20 q20 2 18 26 l-12 120 l18 -70 q6 -20 24 -16 q16 6 12 26 l-28 140 q-10 60 -20 104z" c={c} />
    <Shade d="M60 60 l18 -70 q6 -20 24 -16 q16 6 12 26 l-28 140 q-10 60 -20 104 h-20 q22 -90 14 -184z" c={c} />
    <P d="M-80 110 h200 v60 q0 14 -14 14 h-172 q-14 0 -14 -14z" c={tone(c, -0.22)} />
    <path d="M-60 140 h160" stroke={tone(c, 0.3)} strokeWidth={4} strokeDasharray="10 10" />
  </g>
);
export const Parchment: React.FC<{ w: number; h: number; children?: React.ReactNode }> = ({ w, h, children }) => {
  const c = "#efdcae";
  return (
    <g>
      <P d={`M${-w / 2} ${-h / 2 + 20} q${w / 4} -24 ${w / 2} -6 q${w / 4} -16 ${w / 2} 6 v${h - 40} q-${w / 4} 22 -${w / 2} 4 q-${w / 4} 18 -${w / 2} -4z`} c={c} />
      <path d={`M${w / 2 - 60} ${-h / 2 + 20} v${h - 40}`} stroke={tone(c, -0.12)} strokeWidth={60} opacity={0.5} />
      {children}
    </g>
  );
};
// scribbled handwriting lines (deterministic)
export const Scribble: React.FC<{ x: number; y: number; w: number; rows: number; gap?: number; c?: string; seed?: number; draw?: number }> = ({ x, y, w, rows, gap = 46, c = "#5a3a22", seed = 1, draw = 1 }) => (
  <g>
    {Array.from({ length: rows }, (_, i) => {
      const ln = w * (0.55 + 0.45 * Math.abs(Math.sin(seed * 9.1 + i * 3.7)));
      let d = `M${x} ${y + i * gap}`;
      for (let k = 0; k < ln / 18; k++) d += ` q4 ${-10 - 6 * Math.sin(k * 1.7 + i)} 9 0 q5 ${8} 9 0`;
      const vis = Math.max(0, Math.min(1, draw * rows - i));
      return <path key={i} d={d} fill="none" stroke={c} strokeWidth={4.5} strokeLinecap="round" pathLength={1} strokeDasharray={`${vis} 1`} />;
    })}
  </g>
);
export const Seal: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-20 30 l-18 90 l24 -20 l18 26 l10 -96z M20 30 l18 90 l-24 -20 l-18 26 l-10 -96z" fill="#b83a3a" stroke={line("#b83a3a")} strokeWidth={SW} />
    <circle r={62} fill="#b8322f" stroke={line("#b8322f")} strokeWidth={SW} />
    <circle r={44} fill="none" stroke={tone("#b8322f", -0.25)} strokeWidth={5} />
    <path d="M-20 -22 l20 -14 l20 14 v30 h-40z" fill={tone("#b8322f", -0.25)} />
  </g>
);
export const Cradle: React.FC<{ x: number; y: number; s?: number; rock?: number }> = ({ x, y, s = 1, rock = 0 }) => {
  const wd = "#9a6a3e";
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${rock})`}>
      <ellipse cx={0} cy={10} rx={300} ry={26} fill="#000" opacity={0.25} />
      <P d="M-300 0 q300 70 600 0 l-20 30 q-280 60 -560 0z" c={tone(wd, -0.15)} />
      <P d="M-250 -10 v-250 q0 -30 30 -30 h440 q30 0 30 30 v250 q-250 40 -500 0z" c={wd} />
      <Shade d="M190 -290 h30 q30 0 30 30 v250 q-30 6 -60 10z" c={wd} />
      <path d="M-200 -250 v220 M-130 -250 v230 M-60 -250 v236 M10 -250 v238 M80 -250 v236 M150 -250 v230" stroke={tone(wd, -0.3)} strokeWidth={5} />
      <P d="M-230 -230 q230 -60 460 0 v40 q-230 -40 -460 0z" c="#e8dcc4" />
    </g>
  );
};

// ---------------------------------------------------------------- sets
export const Sky: React.FC<{ top: string; bot: string; id: string }> = ({ top, bot, id }) => (
  <>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient></defs>
    <rect width={W} height={H} fill={`url(#${id})`} />
  </>
);
const House: React.FC<{ x: number; base: number; w: number; h: number; wall: string; roof: string; beams?: boolean; door?: boolean }> = ({ x, base, w, h, wall, roof, beams = true, door }) => {
  const bm = "#5a3a26";
  return (
    <g transform={`translate(${x},${base})`}>
      <P d={`M0 0 v${-h} h${w} v${h}z`} c={wall} />
      <rect x={w * 0.78} y={-h} width={w * 0.22} height={h} fill={tone(wall, -0.15)} />
      {beams && <g stroke={bm} strokeWidth={14} strokeLinecap="square">
        <path d={`M0 ${-h * 0.5} h${w} M0 ${-h + 8} h${w} M${w * 0.33} ${-h} v${h} M${w * 0.66} ${-h} v${h}`} />
        <path d={`M8 ${-h * 0.5} L${w * 0.33} ${-h + 8} M${w * 0.66} ${-h + 8} L${w - 8} ${-h * 0.5}`} strokeWidth={10} />
      </g>}
      <rect x={w * 0.42} y={-h * 0.82} width={w * 0.16} height={h * 0.2} fill="#3a3040" stroke={line("#3a3040")} strokeWidth={SW} />
      {door && <path d={`M${w * 0.12} 0 v${-h * 0.32} q${w * 0.08} -26 ${w * 0.16} 0 v${h * 0.32}z`} fill="#6b4428" stroke={line("#6b4428")} strokeWidth={SW} />}
      <P d={`M${-22} ${-h} L${w / 2} ${-h - w * 0.62} L${w + 22} ${-h}z`} c={roof} />
      <Shade d={`M${w / 2} ${-h - w * 0.62} L${w + 22} ${-h} h-40z`} c={roof} />
    </g>
  );
};
// the town square of Falaise: winter morning, castle keep on the cliff, timber houses, cobbles
export const Square: React.FC<{ blur?: number; horizon?: number }> = ({ blur = 0, horizon = 1120 }) => (
  <g>
    <Sky top="#7fa9d6" bot="#e4e9ea" id="skySq" />
    <g filter={blur ? `url(#blur${Math.round(blur)})` : undefined}>
      <defs>{blur ? <filter id={`blur${Math.round(blur)}`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={blur} /></filter> : null}</defs>
      <ellipse cx={260} cy={260} rx={150} ry={46} fill="#fff" opacity={0.85} /><ellipse cx={360} cy={240} rx={110} ry={56} fill="#fff" opacity={0.85} />
      <ellipse cx={840} cy={380} rx={130} ry={36} fill="#fff" opacity={0.7} />
      {/* cliff + keep */}
      <path d={`M380 ${horizon - 260} q120 -120 260 -110 q160 10 240 120 l200 40 v300 h-900z`} fill="#9aa3ad" />
      <g transform={`translate(560,${horizon - 330})`} opacity={0.92}>
        <path d="M0 0 v-300 h220 v300z" fill="#b8bcc0" stroke="#7d8288" strokeWidth={3} />
        <path d="M170 0 v-300 h50 v300z" fill="#a0a5aa" />
        {Array.from({ length: 6 }, (_, i) => <rect key={i} x={i * 40 - 4} y={-326} width={26} height={28} fill="#b8bcc0" stroke="#7d8288" strokeWidth={3} />)}
        <path d="M-120 0 v-170 h90 v170z" fill="#aeb3b8" stroke="#7d8288" strokeWidth={3} />
        <rect x={90} y={-230} width={20} height={44} rx={10} fill="#5c6068" />
      </g>
      <House x={-40} base={horizon} w={260} h={360} wall="#e9dcc0" roof="#8a4a36" door />
      <House x={220} base={horizon + 20} w={230} h={300} wall="#d8c7a2" roof="#6e5048" />
      <House x={640} base={horizon + 10} w={240} h={330} wall="#e4d2b0" roof="#93503a" door />
      <House x={870} base={horizon} w={260} h={380} wall="#d9c09a" roof="#7a5040" />
      {/* the gallows platform is never shown; a market stall instead */}
      <g transform={`translate(470,${horizon + 10})`}>
        <P d="M0 0 v-120 h150 v120z" c="#a8784a" />
        <P d="M-20 -120 l95 -60 l95 60z" c="#b84a3a" />
        <path d="M-20 -120 h190" stroke="#efe4cc" strokeWidth={10} strokeDasharray="24 24" />
      </g>
    </g>
    {/* cobbles */}
    <rect x={0} y={horizon} width={W} height={H - horizon} fill="#b8a283" />
    {Array.from({ length: 90 }, (_, i) => {
      const r = (i * 0.618034) % 1, row = Math.floor(i / 10), yy = horizon + 30 + row * row * 9 + row * 30, sz = 14 + row * 5;
      return <ellipse key={i} cx={((i % 10) * 113 + row * 47 + r * 40) % 1120 - 20} cy={yy} rx={sz * 1.4} ry={sz * 0.55} fill="#a48e70" opacity={0.7} />;
    })}
  </g>
);
// the bedroom at night (cold TV light)
export const Bedroom: React.FC = () => (
  <g>
    <rect width={W} height={H} fill="#24304e" />
    <g transform="translate(620,300)">
      <rect width={360} height={460} rx={8} fill="#141c34" stroke="#3a4870" strokeWidth={14} />
      <path d="M180 0 v460 M0 230 h360" stroke="#3a4870" strokeWidth={10} />
      {[[60, 80], [250, 60], [120, 330], [300, 300], [210, 170]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill="#f4e7b0" />)}
      <circle cx={90} cy={150} r={34} fill="#f1e8c8" />
    </g>
    <rect x={0} y={1280} width={W} height={640} fill="#2c3352" />
    <P d="M-40 1180 q0 -60 60 -60 h900 q60 0 60 60 v300 h-1020z" c="#6b4f7a" />
    <P d="M-40 1320 h1120 v240 h-1120z" c="#5e446c" />
    <circle cx={540} cy={1500} r={700} fill="#7fc8ff" opacity={0.08} />
  </g>
);
// the courtroom: stone hall, tall window with a light shaft, red cloth, the judge's bench, the dock
export const Court: React.FC<{ blur?: number }> = ({ blur = 0 }) => (
  <g>
    <defs>{blur ? <filter id={`cblur${Math.round(blur)}`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={blur} /></filter> : null}
      <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2cf" stopOpacity={0.5} /><stop offset="1" stopColor="#fff2cf" stopOpacity={0} /></linearGradient></defs>
    <g filter={blur ? `url(#cblur${Math.round(blur)})` : undefined}>
      <rect width={W} height={H} fill="#8e8172" />
      {Array.from({ length: 22 }, (_, r) => Array.from({ length: 6 }, (_, c) =>
        <rect key={`${r}-${c}`} x={c * 200 - (r % 2) * 100 + 4} y={r * 80 + 4} width={192} height={72} rx={6} fill={r % 3 === c % 2 ? "#958878" : "#88796a"} />))}
      <g transform="translate(140,180)">
        <path d="M0 520 v-400 q90 -120 180 0 v400z" fill="#e8eef0" stroke="#5e5246" strokeWidth={16} />
        <path d="M90 520 v-500 M0 300 h180" stroke="#5e5246" strokeWidth={8} />
      </g>
      <path d="M150 700 L330 700 L760 1900 L380 1900z" fill="url(#beam)" />
      <g transform="translate(700,200)">
        <P d="M0 0 h220 v460 l-110 -60 l-110 60z" c="#9a2f2f" />
        <path d="M110 120 l50 60 l-50 60 l-50 -60z" fill="#d9a441" stroke={line("#d9a441")} strokeWidth={SW} />
      </g>
      <rect x={0} y={1380} width={W} height={540} fill="#6a5a4a" />
      <path d="M0 1380 h1080" stroke="#4e4236" strokeWidth={8} />
    </g>
  </g>
);
export const Bench: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 760, h = 420 }) => {
  const wd = "#7a4e2c";
  return (
    <g transform={`translate(${x},${y})`}>
      <P d={`M${-w / 2} 0 h${w} v${h} h${-w}z`} c={wd} />
      <P d={`M${-w / 2 - 30} -10 h${w + 60} v36 h${-w - 60}z`} c={tone(wd, 0.12)} />
      {Array.from({ length: Math.floor(w / 190) }, (_, i) => <rect key={i} x={-w / 2 + 30 + i * 190} y={60} width={150} height={h - 110} rx={10} fill="none" stroke={tone(wd, -0.25)} strokeWidth={6} />)}
      <rect x={w / 2 - 60} y={0} width={60} height={h} fill={tone(wd, -0.15)} />
    </g>
  );
};
// front rail of the dock (drawn over whoever sits in it)
export const Dock: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 700, h = 300 }) => {
  const wd = "#8a5a32";
  return (
    <g transform={`translate(${x},${y})`}>
      <P d={`M${-w / 2} 0 h${w} v${h} h${-w}z`} c={wd} />
      <P d={`M${-w / 2 - 20} -16 h${w + 40} v32 h${-w - 40}z`} c={tone(wd, 0.15)} />
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${-w / 2 + (i + 0.5) * w / 6} 30 v${h - 40}`} stroke={tone(wd, -0.3)} strokeWidth={6} />)}
      <rect x={w / 2 - 50} y={0} width={50} height={h} fill={tone(wd, -0.15)} />
    </g>
  );
};

// ---------------------------------------------------------------- 2D card with a gold frame (diagram / interface inserts)
export const Card: React.FC<{ children: React.ReactNode; x?: number; y?: number; w?: number; h?: number; bg?: string; pop?: number }> = ({ children, x = 90, y = 330, w = 900, h = 820, bg = "#163a44", pop = 1 }) => {
  const s = 0.86 + 0.14 * (1 - (1 - pop) ** 3);
  return (
    <g transform={`translate(${x + w / 2},${y + h / 2}) scale(${s}) translate(${-w / 2},${-h / 2})`} opacity={Math.min(1, pop * 2)}>
      <rect x={10} y={22} width={w} height={h} rx={34} fill="#000" opacity={0.35} />
      <rect width={w} height={h} rx={34} fill="#d9a441" />
      <rect x={14} y={14} width={w - 28} height={h - 28} rx={24} fill={bg} />
      <rect x={30} y={30} width={w - 60} height={h - 60} rx={16} fill="none" stroke="#d9a441" strokeWidth={3} opacity={0.6} />
      {children}
    </g>
  );
};
// France, rough outline from coastline points (lon, lat)
const FR: [number, number][] = [[2.5, 51.08], [1.6, 50.9], [1.55, 50.2], [0.2, 49.7], [0.1, 49.45], [-1.1, 49.35], [-1.25, 49.7], [-1.9, 49.7], [-1.55, 48.65], [-2.6, 48.55], [-3.6, 48.8], [-4.7, 48.4], [-4.3, 47.8], [-2.5, 47.3], [-2.1, 46.9], [-1.15, 46.15], [-1.25, 45.0], [-1.45, 43.6], [-1.75, 43.35], [-0.6, 42.85], [0.7, 42.8], [1.8, 42.45], [3.1, 42.45], [3.1, 43.1], [4.0, 43.55], [5.4, 43.25], [6.6, 43.15], [7.5, 43.8], [6.9, 44.4], [7.0, 45.9], [6.1, 46.15], [6.0, 46.6], [7.0, 47.5], [7.6, 47.6], [8.2, 48.95], [6.4, 49.45], [5.8, 49.55], [4.8, 50.15], [4.2, 49.95], [2.5, 51.08]];
export const proj = (lon: number, lat: number, k = 68): [number, number] => [(lon + 5.2) * k, (51.4 - lat) * k * 1.42];
export const FrancePath = () => "M" + FR.map(([a, b]) => proj(a, b).map((v) => v.toFixed(1)).join(" ")).join(" L") + "z";
