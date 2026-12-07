// "O Livro -1" — fantasy sets, props and the game-interface panels, flat vector in the André 2.0 style.
import React from "react";
import { Look, tone } from "../medieval/Puppet";
import { P, Shade, line, W, H } from "../medieval/art";

const SW = 3.2;
export const KNIGHT: Look = { skin: "#eab48c", hair: "#3a2a1e", hairStyle: "curto", shirt: "#a8b0b8", pants: "#7c848c", shoes: "#4a4e54", hat: "capacete", hatColor: "#9aa2aa", belt: "#5a3a26", mail: true, tabard: "#9a2f2f", plume: "#c0392b", cape: "#5a2030" };
export const KNIGHT2: Look = { ...KNIGHT, tabard: "#2f5a9a", plume: "#e8c45a", cape: "#22385e", beard: "barba", hair: "#7a5a3a" };

// ---------------------------------------------------------------- the field: rolling hills, a castle far away, day or night
export const Field: React.FC<{ night?: number; horizon?: number; blur?: number; castle?: boolean }> = ({ night = 0, horizon = 1150, blur = 0, castle = true }) => {
  const mix = (a: string, b: string) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - night) + ((pb >> s) & 255) * night));
    return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  };
  const id = `fs${Math.round(night * 10)}`;
  return (
    <g>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix("#4f8fd8", "#0d1430")} /><stop offset="1" stopColor={mix("#cfe4f2", "#34305a")} /></linearGradient>
        {blur ? <filter id={`fb${blur}`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={blur} /></filter> : null}</defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
      {night > 0.5 && Array.from({ length: 70 }, (_, i) => {
        const x = (i * 137.5) % W, y = (i * 89.3) % (horizon - 200);
        return <circle key={i} cx={x} cy={y} r={i % 7 === 0 ? 4 : 2.2} fill="#fff6d8" opacity={(night - 0.5) * 2 * (0.5 + 0.5 * ((i * 31) % 10) / 10)} />;
      })}
      {night > 0.5 && <circle cx={820} cy={300} r={70} fill="#f4ecc8" opacity={(night - 0.5) * 2} />}
      <g filter={blur ? `url(#fb${blur})` : undefined}>
        {night < 0.5 && <><ellipse cx={240} cy={300} rx={160} ry={50} fill="#fff" opacity={0.9} /><ellipse cx={330} cy={270} rx={110} ry={60} fill="#fff" opacity={0.9} />
          <ellipse cx={860} cy={460} rx={140} ry={40} fill="#fff" opacity={0.75} /></>}
        <path d={`M0 ${horizon - 180} q200 -160 420 -60 q180 -140 380 -40 q160 -80 280 0 v400 h-1080z`} fill={mix("#7f9fb8", "#252a48")} />
        {castle && <g transform={`translate(640,${horizon - 230})`} fill={mix("#9aa6b4", "#1c2038")}>
          <rect x={0} y={-120} width={180} height={120} /><rect x={-40} y={-200} width={60} height={200} /><rect x={160} y={-220} width={60} height={220} />
          <path d="M-50 -200 l40 -60 l40 60z M150 -220 l40 -60 l40 60z" />
          {night > 0.5 && <rect x={70} y={-90} width={18} height={26} fill="#ffcc66" />}
        </g>}
        <path d={`M0 ${horizon - 40} q300 -120 600 -30 q260 -90 480 -10 v400 h-1080z`} fill={mix("#7fae5a", "#1f3a30")} />
      </g>
      <rect x={0} y={horizon} width={W} height={H - horizon} fill={mix("#6ea24c", "#1c3428")} />
      {Array.from({ length: 70 }, (_, i) => {
        const row = Math.floor(i / 10), x = ((i % 10) * 113 + row * 61) % 1100, y = horizon + 40 + row * row * 14 + row * 40, s = 0.6 + row * 0.25;
        return <path key={i} d={`M${x} ${y} l${-6 * s} ${-26 * s} M${x} ${y} l${2 * s} ${-34 * s} M${x} ${y} l${10 * s} ${-24 * s}`} stroke={mix("#4f8a36", "#14281e")} strokeWidth={4} strokeLinecap="round" />;
      })}
      {night < 0.5 && [140, 420, 900, 760].map((x, i) => <circle key={i} cx={x} cy={horizon + 120 + i * 90} r={9} fill={["#f6e27a", "#fff", "#e88aa8", "#fff"][i]} />)}
    </g>
  );
};
// the white place between worlds
export const Void: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs><radialGradient id="voidg" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c9d8ee" /></radialGradient></defs>
    <rect width={W} height={H} fill="url(#voidg)" />
    {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M540 700 L${540 + Math.cos(i / 14 * Math.PI * 2 + t * 0.2) * 1400} ${700 + Math.sin(i / 14 * Math.PI * 2 + t * 0.2) * 1400} L${540 + Math.cos((i + 0.4) / 14 * Math.PI * 2 + t * 0.2) * 1400} ${700 + Math.sin((i + 0.4) / 14 * Math.PI * 2 + t * 0.2) * 1400}z`} fill="#fff" opacity={0.5} />)}
  </g>
);

// ---------------------------------------------------------------- props
// the book: closed (cover with the number) or open; origin = centre
export const Book: React.FC<{ x: number; y: number; s?: number; num?: string; glow?: number; open?: number; rot?: number }> = ({ x, y, s = 1, num = "-1", glow = 1, open = 0, rot = 0 }) => {
  const lc = "#6b3a2a";
  if (open > 0) {
    const k = Math.min(1, open);
    return (
      <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
        <circle r={340 * k} fill="#9fe8ff" opacity={0.25 * glow} />
        <P d="M-300 -200 h600 v420 h-600z" c={lc} />
        <P d="M0 -190 q-140 -30 -280 0 v400 q140 -30 280 0z" c="#f2e6c8" />
        <g transform={`scale(${k},1)`}><P d="M0 -190 q140 -30 280 0 v400 q-140 -30 -280 0z" c="#efe1bd" /></g>
        <path d="M0 -190 v400" stroke={tone("#f2e6c8", -0.3)} strokeWidth={4} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
      <circle r={300} fill="#9fe8ff" opacity={0.18 * glow} />
      <rect x={-200} y={-250} width={420} height={520} rx={20} fill="#e9dcc0" stroke={line("#e9dcc0")} strokeWidth={SW} />
      <P d="M-220 -270 h400 q20 0 20 20 v480 q0 20 -20 20 h-400z" c={lc} />
      <Shade d="M130 -270 h50 q20 0 20 20 v480 q0 20 -20 20 h-50z" c={lc} />
      <rect x={-190} y={-240} width={340} height={460} rx={10} fill="none" stroke="#d9a441" strokeWidth={8} />
      {[[-190, -240], [150, -240], [-190, 220], [150, 220]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={16} fill="#d9a441" />)}
      <circle cx={-20} cy={-10} r={130} fill="#3a1f18" stroke="#d9a441" strokeWidth={8} />
      <text x={-20} y={50} textAnchor="middle" fill="#9fe8ff" opacity={glow} style={{ fontFamily: "'Bebas Neue'", fontSize: 190 }}>{num}</text>
      <text x={-20} y={50} textAnchor="middle" fill="none" stroke="#e8fbff" strokeWidth={3} opacity={glow * 0.6} style={{ fontFamily: "'Bebas Neue'", fontSize: 190 }}>{num}</text>
    </g>
  );
};
// the magic bag: purple leather, gold rune, floating with sparkles
export const Bag: React.FC<{ x: number; y: number; s?: number; t?: number; open?: boolean }> = ({ x, y, s = 1, t = 0, open }) => {
  const c = "#6a3f8e";
  return (
    <g transform={`translate(${x},${y + Math.sin(t * 3) * 10}) scale(${s})`}>
      <circle r={220} fill="#d9a7ff" opacity={0.18} />
      <ellipse cx={0} cy={210} rx={110} ry={18} fill="#000" opacity={0.12} />
      <P d="M-150 -40 q-40 120 10 170 q140 50 280 0 q50 -50 10 -170z" c={c} />
      <Shade d="M80 -40 h70 q40 120 -10 170 q-30 12 -70 20 q50 -80 10 -190z" c={c} />
      {open ? <ellipse cx={0} cy={-50} rx={150} ry={36} fill="#1c0e2a" stroke={line(c)} strokeWidth={SW} />
        : <P d="M-150 -40 q20 -60 60 -70 q30 30 90 30 q60 0 90 -30 q40 10 60 70 q-150 30 -300 0z" c={tone(c, 0.12)} />}
      <path d="M-120 -40 q120 30 240 0" stroke="#d9a441" strokeWidth={10} fill="none" />
      <path d="M0 20 l30 50 l-30 50 l-30 -50z" fill="#d9a441" stroke={line("#d9a441")} strokeWidth={SW} />
      {Array.from({ length: 6 }, (_, i) => {
        const a = i / 6 * Math.PI * 2 + t * 1.5, r = 190 + 20 * Math.sin(t * 4 + i);
        return <path key={i} transform={`translate(${Math.cos(a) * r},${Math.sin(a) * r * 0.8}) scale(${0.6 + 0.4 * Math.sin(t * 6 + i)})`} d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6z" fill="#fff2a8" />;
      })}
    </g>
  );
};
export const Sparkles: React.FC<{ x: number; y: number; k: number; r?: number; c?: string }> = ({ x, y, k, r = 260, c = "#fff2a8" }) => (
  <g transform={`translate(${x},${y})`} opacity={1 - k}>
    <circle r={r * k} fill="none" stroke={c} strokeWidth={14 * (1 - k)} />
    {Array.from({ length: 10 }, (_, i) => {
      const a = i / 10 * Math.PI * 2;
      return <path key={i} transform={`translate(${Math.cos(a) * r * k * 1.1},${Math.sin(a) * r * k * 1.1}) scale(${1.4 - k})`} d="M0 -22 L6 -6 L22 0 L6 6 L0 22 L-6 6 L-22 0 L-6 -6z" fill={c} />;
    })}
  </g>
);
export const Dagger: React.FC<{ x?: number; y?: number; s?: number; rot?: number; glint?: number }> = ({ x = 0, y = 0, s = 1, rot = 0, glint = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
    <P d="M-16 0 l16 -260 l16 260z" c="#cfd6dc" />
    <path d="M0 -250 v240" stroke="#a8b0b8" strokeWidth={4} />
    <P d="M-70 0 h140 q10 0 10 12 q0 12 -10 12 h-140 q-10 0 -10 -12 q0 -12 10 -12z" c="#8a6a3a" />
    <P d="M-14 24 h28 v90 h-28z" c="#4a3020" />
    <circle cx={0} cy={128} r={18} fill="#c03a4a" stroke={line("#c03a4a")} strokeWidth={SW} />
    <circle cx={0} cy={12} r={10} fill="#5ad0ff" />
    {glint > 0 && <path transform={`translate(0,${-200 + 160 * glint})`} d="M0 -30 L8 -8 L30 0 L8 8 L0 30 L-8 8 L-30 0 L-8 -8z" fill="#fff" opacity={1 - Math.abs(glint - 0.5) * 2} />}
  </g>
);
// a wolf lying on its side, knocked out (X eyes, no blood); origin = belly on the ground
export const Wolf: React.FC<{ x: number; y: number; s?: number; dagger?: boolean }> = ({ x, y, s = 1, dagger = true }) => {
  const g = "#7d7f8c", lt = "#c9c6cc";
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={0} cy={10} rx={360} ry={30} fill="#000" opacity={0.2} />
      <P d="M260 -60 q140 -10 160 60 q-90 -10 -170 20z" c={g} />
      {[-150, -60, 90, 180].map((lx, i) => <P key={i} d={`M${lx} -20 l${-50 + i * 10} 30 h50 l20 -30z`} c={tone(g, -0.08)} />)}
      <P d="M-260 -40 q-10 -160 200 -170 q260 -10 330 90 q30 60 -30 110 h-460 q-50 -10 -40 -30z" c={g} />
      <Shade d="M150 -200 q120 30 140 120 q20 60 -40 100 q40 -110 -100 -220z" c={g} />
      <P d="M-200 -10 q160 -50 380 0 q-180 30 -380 0z" c={lt} sw={0} />
      <g transform="translate(-300,-120)">
        <P d="M-40 -70 l10 -120 l70 90z M50 -90 l50 -110 l30 110z" c={g} />
        <P d="M-80 -40 q0 -80 110 -90 q110 0 130 80 q10 60 -40 90 h-150 q-60 -20 -50 -80z" c={g} />
        <P d="M-70 -20 q-130 -10 -190 34 q40 40 190 26z" c={lt} />
        <ellipse cx={-256} cy={14} rx={14} ry={10} fill="#2a2228" />
        <path d="M-10 -40 l24 24 M14 -40 l-24 24 M56 -40 l24 24 M80 -40 l-24 24" stroke="#2a2228" strokeWidth={6} strokeLinecap="round" />
      </g>
      {dagger && <Dagger x={30} y={-150} s={0.75} rot={160} />}
    </g>
  );
};
export const Fire: React.FC<{ x: number; y: number; s?: number; t: number; lit?: number }> = ({ x, y, s = 1, t, lit = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <circle cx={0} cy={-120} r={520} fill="#ffb05a" opacity={0.14 * lit} />
    <circle cx={0} cy={-120} r={260} fill="#ffcf7a" opacity={0.2 * lit} />
    {[0, 1, 2, 3, 4].map((i) => <P key={i} d={`M${-130 + i * 60} 20 l${100 - i * 40} -40 l12 18 l${-100 + i * 40} 40z`} c="#6a4428" />)}
    {[-120, -60, 0, 60, 120].map((sx, i) => <ellipse key={i} cx={sx} cy={30} rx={40} ry={22} fill="#8a8a8a" stroke="#5a5a5a" strokeWidth={3} />)}
    <g transform={`scale(${lit},${lit})`}>
      {[["#e8502e", 1.0], ["#ff9a2e", 0.72], ["#ffe07a", 0.42]].map(([c, k], i) => {
        const w = Math.sin(t * 9 + i) * 10, h = 260 * (k as number) * (1 + 0.08 * Math.sin(t * 13 + i * 2));
        return <path key={i} d={`M${-90 * (k as number)} 0 q${-20} ${-h * 0.5} ${30 + w} ${-h * 0.7} q${10} ${-h * 0.2} ${30} ${-h * 0.3} q${30} ${h * 0.4} ${60 * (k as number)} ${h * 0.55} q${40} ${h * 0.25} ${60 * (k as number) - w} ${h * 0.45}z`} fill={c as string} />;
      })}
    </g>
    {Array.from({ length: 5 }, (_, i) => {
      const ph = (t * 0.7 + i * 0.21) % 1;
      return <circle key={i} cx={Math.sin(i * 3 + t * 2) * 60} cy={-200 - ph * 360} r={6 * (1 - ph)} fill="#ffd27a" opacity={lit * (1 - ph)} />;
    })}
  </g>
);
export const MeatStick: React.FC<{ x: number; y: number; s?: number; cook?: number; rot?: number }> = ({ x, y, s = 1, cook = 0, rot = 0 }) => {
  const raw = "#c9545a", done = "#8a4a26", c = cook > 0.5 ? done : raw;
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
      <path d="M-420 0 h840" stroke="#7a5030" strokeWidth={18} strokeLinecap="round" />
      <P d="M-140 -10 q-20 -90 70 -110 q120 -20 180 40 q50 70 -20 120 q-120 40 -200 0 q-30 -20 -30 -50z" c={c} />
      <path d="M-80 -70 q40 -20 90 -10 M-60 -20 q60 -16 140 0" stroke={tone(c, 0.25)} strokeWidth={10} fill="none" strokeLinecap="round" />
      {cook > 0.5 && [0, 1, 2].map((i) => <path key={i} d={`M${-40 + i * 50} -140 q-20 -40 0 -80 q20 -40 0 -80`} stroke="#ffffff" strokeWidth={8} fill="none" opacity={0.35} strokeLinecap="round" />)}
    </g>
  );
};

// ---------------------------------------------------------------- item icons (centred, ~200 px)
export const Icon: React.FC<{ k: "carne" | "couro" | "espada" | "armadura" | "escudo" | "presa" | "xp" | "lobo" | "bolsa"; x: number; y: number; s?: number }> = ({ k, x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {k === "carne" && <><P d="M-80 20 q-30 -90 50 -110 q100 -20 120 50 q20 70 -60 100 q-80 20 -110 -40z" c="#c9545a" />
      <path d="M-50 -40 q40 -20 80 0" stroke="#f0a0a0" strokeWidth={10} fill="none" strokeLinecap="round" />
      <P d="M40 40 l60 50 q20 -10 30 10 q10 20 -10 26 q0 24 -24 18 q-16 -10 -4 -26 l-60 -50z" c="#efe6d6" /></>}
    {k === "couro" && <><P d="M-90 -80 q30 20 60 -10 q30 30 60 0 q30 30 60 10 q-10 60 10 90 q-20 40 0 80 q-60 -10 -90 20 q-30 -30 -90 -10 q20 -50 -10 -90 q30 -40 0 -90z" c="#9a6a42" />
      <path d="M-40 -20 q40 20 80 0 M-30 40 q30 14 60 0" stroke={tone("#9a6a42", -0.3)} strokeWidth={5} fill="none" strokeDasharray="10 8" /></>}
    {k === "espada" && <><P d="M-14 60 l14 -200 l14 200z" c="#d6dde2" /><P d="M-70 60 h140 v20 h-140z" c="#d9a441" /><P d="M-12 80 h24 v60 h-24z" c="#4a3020" /><circle cx={0} cy={150} r={14} fill="#d9a441" /></>}
    {k === "armadura" && <><P d="M-110 -90 q40 -30 70 -10 q40 20 80 0 q30 -20 70 10 l20 60 l-40 10 v140 q-90 30 -180 0 v-140 l-40 -10z" c="#a8b0b8" />
      <Shade d="M40 -100 q30 -20 70 10 l20 60 l-40 10 v140 q-25 8 -50 10z" c="#a8b0b8" /><path d="M-60 0 q60 30 120 0 M-60 60 q60 30 120 0" stroke={tone("#a8b0b8", -0.3)} strokeWidth={6} fill="none" /></>}
    {k === "escudo" && <><P d="M-110 -120 h220 v80 q0 130 -110 180 q-110 -50 -110 -180z" c="#2f5a9a" /><Shade d="M40 -120 h70 v80 q0 130 -110 180 q80 -80 40 -260z" c="#2f5a9a" />
      <path d="M0 -110 v240 M-100 -30 h200" stroke="#d9a441" strokeWidth={18} /></>}
    {k === "presa" && <P d="M-40 -100 q50 -10 70 20 q20 60 -10 120 q-20 40 -40 60 q10 -60 -10 -110 q-10 -50 -10 -90z" c="#f2ead6" />}
    {k === "xp" && <><circle r={100} fill="#3ad07a" stroke={line("#3ad07a")} strokeWidth={SW} /><text x={0} y={36} textAnchor="middle" fill="#fff" style={{ fontFamily: "'Bebas Neue'", fontSize: 100 }}>XP</text></>}
    {k === "lobo" && <g transform="scale(0.55) translate(160,60)"><Wolf x={0} y={0} dagger={false} /></g>}
    {k === "bolsa" && <Bag x={0} y={0} s={0.6} />}
  </g>
);

// ---------------------------------------------------------------- game interface window (cyan on deep blue)
export const Panel: React.FC<{ x?: number; y?: number; w?: number; h?: number; title?: string; pop?: number; children?: React.ReactNode }> = ({ x = 90, y = 360, w = 900, h = 760, title, pop = 1, children }) => {
  const s = 0.8 + 0.2 * (1 - (1 - Math.min(1, pop)) ** 3);
  return (
    <g transform={`translate(${x + w / 2},${y + h / 2}) scale(${s},${s * (0.3 + 0.7 * Math.min(1, pop * 1.4))}) translate(${-w / 2},${-h / 2})`} opacity={Math.min(1, pop * 2)}>
      <rect x={-12} y={-12} width={w + 24} height={h + 24} rx={30} fill="#7fd8ff" opacity={0.25} />
      <rect width={w} height={h} rx={22} fill="#0b2148" opacity={0.94} stroke="#7fd8ff" strokeWidth={6} />
      {title && <><rect x={0} y={0} width={w} height={110} rx={22} fill="#123a74" /><rect x={0} y={80} width={w} height={30} fill="#123a74" />
        <text x={w / 2} y={78} textAnchor="middle" fill="#bff0ff" style={{ fontFamily: "'Bebas Neue'", fontSize: 64, letterSpacing: 3 }}>{title}</text></>}
      {[[0, 0], [w, 0], [0, h], [w, h]].map(([a, b], i) => <path key={i} transform={`translate(${a},${b}) scale(${a ? -1 : 1},${b ? -1 : 1})`} d="M-4 60 v-64 h64" stroke="#e8fbff" strokeWidth={10} fill="none" />)}
      {children}
    </g>
  );
};
export const Bar: React.FC<{ x: number; y: number; w: number; v: number; c?: string; h?: number }> = ({ x, y, w, v, c = "#5ad0ff", h = 44 }) => (
  <g><rect x={x} y={y} width={w} height={h} rx={h / 2} fill="#061430" stroke="#7fd8ff" strokeWidth={3} />
    <rect x={x + 4} y={y + 4} width={Math.max(0, (w - 8) * v)} height={h - 8} rx={(h - 8) / 2} fill={c} /></g>
);
