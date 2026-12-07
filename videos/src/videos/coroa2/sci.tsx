// The science scene of Coroa de Ferro Parte 2 (29.5-51.15 s): the teal-grid "explainer" board with gold-trimmed black
// cards, a gold progress line with medallions, counters and a gauge. f is the frame inside the scene (30 fps); every
// beat is keyed to the narration (absolute seconds - 29.5).
import React from "react";
import { AbsoluteFill } from "remotion";

const GOLD = "#e8b547", GOLD_D = "#9a7428", CY = "#6fe3ff", PINK = "#ff8fb3", RED = "#ff5a4f", BG = "#0d3440", CARD = "#15120f";
const cl = (x: number) => Math.max(0, Math.min(1, x));
const sm = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
const pop = (t: number, a: number) => { const u = cl((t - a) / 0.25); return u <= 0 ? 0 : 0.6 + 0.4 * (1 - (1 - u) ** 3) + 0.08 * Math.sin(u * Math.PI); };
const win = (t: number, a: number, b: number, k = 0.3) => sm((t - a) / k) * sm((b - t) / k);
const A0 = 29.5;
const r = (abs: number) => abs - A0;

const Board: React.FC<{ f: number }> = ({ f }) => (
  <>
    <defs>
      <pattern id="g3" width="72" height="72" patternUnits="userSpaceOnUse"><path d="M72 0H0V72" fill="none" stroke="#1a5563" strokeWidth="2" opacity=".55" /></pattern>
      <radialGradient id="vg3" cx="50%" cy="45%" r="70%"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
      <radialGradient id="bk3"><stop offset="0" stopColor="#7fd8e8" stopOpacity=".22" /><stop offset="1" stopColor="#7fd8e8" stopOpacity="0" /></radialGradient>
      <filter id="gl3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
    <rect width="1080" height="1920" fill={BG} />
    <rect width="1080" height="1920" fill="url(#g3)" transform={`translate(0 ${(f * 0.5) % 72})`} />
    {Array.from({ length: 14 }, (_, i) => {
      const x = (i * 263 + f * (0.3 + (i % 3) * 0.15)) % 1180 - 50, y = (i * 517) % 1920 - ((f * (0.4 + (i % 4) * 0.1)) % 1920);
      return <circle key={i} cx={x} cy={(y + 1920) % 1920} r={50 + (i % 4) * 40} fill="url(#bk3)" />;
    })}
    {Array.from({ length: 24 }, (_, i) => <circle key={"d" + i} cx={(i * 337) % 1080} cy={((i * 731) % 1920 + f * 0.6 * (1 + i % 3)) % 1920} r={2.5} fill="#9fe6f2" opacity=".35" />)}
    <rect width="1080" height="1920" fill="url(#vg3)" />
  </>
);
/** black card with a thin gold double frame and diamond corners (the reference's ability cards) */
const Card: React.FC<{ x: number; y: number; w: number; h: number; s?: number; o?: number; children?: React.ReactNode }> = ({ x, y, w, h, s = 1, o = 1, children }) => (
  <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="18" fill={CARD} stroke={GOLD_D} strokeWidth="6" />
    <rect x={-w / 2 + 14} y={-h / 2 + 14} width={w - 28} height={h - 28} rx="10" fill="none" stroke={GOLD} strokeWidth="3" opacity=".8" />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <rect key={i} x={a * w / 2 - 9} y={b * h / 2 - 9} width="18" height="18" fill={GOLD} transform={`rotate(45 ${a * w / 2} ${b * h / 2})`} />)}
    {children}
  </g>
);
const Label: React.FC<{ x: number; y: number; o: number; s?: number; c?: string; size?: number; children: string }> = ({ x, y, o, s = 1, c = GOLD, size = 50, children }) => {
  const w = children.length * size * 0.56 + 50;
  return (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-w / 2} y={-size * 0.95} width={w} height={size * 1.45} rx="14" fill={CARD} stroke={c} strokeWidth="5" />
      <text x="0" y={size * 0.25} textAnchor="middle" fontFamily="Oswald" fontWeight="700" fontSize={size} fill={c} letterSpacing="2">{children}</text>
    </g>
  );
};

// ---- little animal heads for the medallions (flat, outlined) ----
const Cat: React.FC<{ c?: string }> = ({ c = "#e7a24a" }) => (
  <g stroke="#111" strokeWidth="6" strokeLinejoin="round">
    <path d="M-48 -20 L-44 -70 L-14 -44 Z M48 -20 L44 -70 L14 -44 Z" fill={c} />
    <ellipse cx="0" cy="0" rx="56" ry="48" fill={c} />
    <ellipse cx="-20" cy="-6" rx="9" ry="12" fill="#f4e15a" /><ellipse cx="20" cy="-6" rx="9" ry="12" fill="#f4e15a" />
    <path d="M-20 -14 V2 M20 -14 V2" strokeWidth="5" />
    <path d="M-7 14 H7 L0 22 Z" fill="#e0607a" strokeWidth="4" />
  </g>
);
const Jaguar: React.FC = () => (
  <g><Cat c="#e2b04a" />{[[-34, -24], [30, -28], [-12, 30], [24, 22], [-40, 10]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill="#4a3018" />)}</g>
);
const Dog: React.FC = () => (
  <g stroke="#111" strokeWidth="6" strokeLinejoin="round">
    <path d="M-50 -30 Q-80 10 -56 40 L-38 0 Z M50 -30 Q80 10 56 40 L38 0 Z" fill="#7a4f33" />
    <ellipse cx="0" cy="0" rx="50" ry="52" fill="#c98a52" />
    <ellipse cx="0" cy="26" rx="28" ry="20" fill="#e8c597" />
    <circle cx="-18" cy="-10" r="8" fill="#111" /><circle cx="18" cy="-10" r="8" fill="#111" />
    <ellipse cx="0" cy="16" rx="11" ry="8" fill="#111" strokeWidth="3" />
  </g>
);

// ---- the eye in cross-section (side view, light comes in from the left) ----
const EyeSection: React.FC<{ t: number; draw: number }> = ({ t, draw }) => {
  const d = 2400, off = d * (1 - draw);
  // the ray: in through the lens, through the retina, off the mirror, back through the retina
  const k1 = cl((t - r(33.57)) / 0.9), k2 = cl((t - r(34.9)) / 0.9);
  const x0 = -470, xr = 175, xm = 215;
  const rx1 = x0 + (xm - x0) * k1, rx2 = xm - (xm + 150) * k2;
  const h1 = r(33.57) + 0.9 * ((xr - x0) / (xm - x0)), h2 = r(34.9) + 0.9 * ((xm - xr) / (xm + 150));
  const hits = (t >= h1 ? 1 : 0) + (t >= h2 ? 1 : 0);
  return (
    <g transform="translate(560 960)">
      <g filter="url(#gl3)" strokeDasharray={d} strokeDashoffset={off}>
        <circle cx="0" cy="0" r="230" fill="rgba(111,227,255,.07)" stroke={CY} strokeWidth="10" />
        <ellipse cx="-215" cy="0" rx="34" ry="92" fill="rgba(111,227,255,.18)" stroke={CY} strokeWidth="8" />
        <path d="M 170 -150 A 230 230 0 0 1 170 150" fill="none" stroke={PINK} strokeWidth="16" />
        <path d="M 205 -120 A 250 250 0 0 1 205 120" fill="none" stroke={GOLD} strokeWidth="18" />
        <path d="M 230 0 h 120" stroke={CY} strokeWidth="14" />
      </g>
      {k1 > 0 && <><line x1={x0} y1="0" x2={rx1} y2="0" stroke="#fff3a0" strokeWidth="34" strokeLinecap="round" opacity=".3" /><line x1={x0} y1="0" x2={rx1} y2="0" stroke="#fff3a0" strokeWidth="14" strokeLinecap="round" /></>}
      {k2 > 0 && <><line x1={xm} y1="22" x2={rx2} y2="22" stroke="#ffd060" strokeWidth="34" strokeLinecap="round" opacity=".3" /><line x1={xm} y1="22" x2={rx2} y2="22" stroke="#ffd060" strokeWidth="14" strokeLinecap="round" /></>}
      {hits > 0 && <g transform={`translate(70 -330) scale(${pop(t, hits === 1 ? h1 : h2)})`}>
        <circle r="78" fill={CARD} stroke={GOLD} strokeWidth="6" />
        <text y="30" textAnchor="middle" fontFamily="'Bebas Neue'" fontSize="96" fill={GOLD}>{hits}×</text>
      </g>}
      <g opacity={sm((t - r(35.6)) / 0.3)}><text x="150" y="215" textAnchor="middle" fontFamily="Oswald" fontWeight="700" fontSize="40" fill={PINK}>RETINA</text></g>
    </g>
  );
};

// ---- the cat in the headlights ----
const Headlights: React.FC<{ t: number }> = ({ t }) => {
  const on = sm((t - r(37.9)) / 0.25), eyes = sm((t - r(38.2)) / 0.2);
  return (
    <g>
      <Card x={540} y={900} w={980} h={640} />
      <path d={`M120 960 L1010 ${760 - 140 * on} L1010 ${1180 + 40 * on} Z`} fill="#fff3c0" opacity={0.28 * on} />
      <g transform="translate(170 960)">
        <rect x="-120" y="-70" width="160" height="140" rx="30" fill="#2a3a4a" stroke="#111" strokeWidth="8" />
        <circle cx="20" cy="0" r="36" fill={on > 0.5 ? "#fff8d0" : "#5a6470"} stroke="#111" strokeWidth="7" filter="url(#gl3)" />
      </g>
      <g transform="translate(800 1010)">
        <path d="M-90 120 Q-110 0 -60 -40 L-74 -120 L-30 -80 Q0 -92 30 -80 L74 -120 L60 -40 Q110 0 90 120 Z" fill="#0a0a10" stroke="#000" strokeWidth="6" />
        {[-30, 30].map((x) => <g key={x} opacity={eyes}><circle cx={x} cy="-30" r="34" fill="#ffe36a" opacity=".35" filter="url(#gl3)" /><ellipse cx={x} cy="-30" rx="16" ry="12" fill="#ffef8a" /></g>)}
      </g>
      <Label x={540} y={540} o={sm((t - r(38.1)) / 0.25)} s={pop(t, r(38.1))} c={GOLD} size={58}>O OLHO BRILHA</Label>
    </g>
  );
};

// ---- pupils: the cat's slit vs our round pupil ----
const Pupil: React.FC<{ cx: number; cy: number; kind: "cat" | "human"; open: number }> = ({ cx, cy, kind, open }) => {
  const R = 120;
  const pw = kind === "cat" ? 6 + (R * 0.92 - 6) * open : 18 + (R * 0.62 - 18) * open, ph = kind === "cat" ? R * 0.9 : pw;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <ellipse cx="0" cy="0" rx={R * 1.5} ry={R} fill="#f4ead2" stroke="#111" strokeWidth="8" />
      <circle cx="0" cy="0" r={R * 0.95} fill={kind === "cat" ? "#d8a62a" : "#5a8a5a"} stroke="#111" strokeWidth="6" />
      <ellipse cx="0" cy="0" rx={pw} ry={ph} fill="#0b0b10" />
      <circle cx={R * 0.35} cy={-R * 0.4} r="16" fill="#fff" opacity=".9" />
    </g>
  );
};

export const EyeSci: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  // phases (relative seconds)
  const P1 = win(t, -1, r(36.4)), P2 = win(t, r(36.4), r(39.2)), P3 = win(t, r(39.2), r(44.55)), P4 = win(t, r(44.55), 99);
  // counters
  const cat = Math.round(1 + 134 * sm((t - r(41.17)) / 1.4)), hum = Math.round(1 + 14 * sm((t - r(43.13)) / 0.75));
  const catOpen = sm((t - r(41.17)) / 1.4), humOpen = sm((t - r(43.13)) / 0.75);
  // drops of light into the wide pupil, then the cinema -> sun gauge
  const dropsOn = win(t, r(46.4), r(47.85)), cine = sm((t - r(47.85)) / 0.3), sun = sm((t - r(50.4)) / 0.35);
  const needle = -90 + 172 * sm((t - r(48.9)) / 0.7) + 3 * Math.sin(t * 40) * sm((t - r(49.6)) / 0.2);
  return (
    <AbsoluteFill>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <Board f={f} />
        {/* 1: medallions on the gold line, then the eye section with the mirror */}
        <g opacity={P1}>
          <g transform="translate(0 420)">
            <line x1="120" y1="120" x2="960" y2="120" stroke="#2a2418" strokeWidth="22" strokeLinecap="round" />
            <line x1="120" y1="120" x2={120 + 840 * sm((t - 0.8) / 1.2)} y2="120" stroke={GOLD} strokeWidth="14" strokeLinecap="round" />
            {([[270, 0.92, <Cat key="c" />, "GATO"], [540, 1.34, <Jaguar key="j" />, "ONÇA"], [810, 1.7, <Dog key="d" />, "CACHORRO"]] as const).map(([x, a, ico, name]) => (
              <g key={name} transform={`translate(${x} 0) scale(${pop(t, a)})`}>
                <circle r="92" fill={CARD} stroke={GOLD} strokeWidth="7" />
                <g transform="scale(1.15)">{ico}</g>
                <circle cx="0" cy="120" r="14" fill={GOLD} stroke="#111" strokeWidth="4" />
                <text y="200" textAnchor="middle" fontFamily="Oswald" fontWeight="700" fontSize="38" fill="#f4ead2">{name}</text>
              </g>
            ))}
          </g>
          <EyeSection t={t} draw={sm((t - 2.0) / 1.0)} />
          <Label x={850} y={1250} o={sm((t - r(31.95)) / 0.3)} s={pop(t, r(31.95))} size={50}>ESPELHO</Label>
        </g>
        {/* 2: the cat in the headlights */}
        <g opacity={P2}><Headlights t={t} /></g>
        {/* 3: pupils, cat vs human, with stat bars */}
        <g opacity={P3}>
          <Card x={540} y={680} w={860} h={560} s={pop(t, r(39.3))}>
            <text x="-380" y="-200" fontFamily="Oswald" fontWeight="700" fontSize="40" fill="#f4ead2">GATO</text>
            <Pupil cx={-190} cy={20} kind="cat" open={catOpen} />
            <text x="-190" y="230" textAnchor="middle" fontFamily="'Bebas Neue'" fontSize="110" fill={GOLD}>{cat}×</text>
            <text x="60" y="-200" fontFamily="Oswald" fontWeight="700" fontSize="40" fill="#f4ead2" opacity={sm((t - r(42.9)) / 0.3)}>NÓS</text>
            <g opacity={sm((t - r(42.9)) / 0.3)}>
              <Pupil cx={230} cy={20} kind="human" open={humOpen} />
              <text x="230" y="230" textAnchor="middle" fontFamily="'Bebas Neue'" fontSize="110" fill={CY}>{hum}×</text>
            </g>
          </Card>
          <Card x={540} y={1100} w={860} h={230} s={pop(t, r(40.0))}>
            <text x="-380" y="-60" fontFamily="Oswald" fontWeight="500" fontSize="34" fill="#cdbf9c">QUANTO A PUPILA ABRE (ÁREA)</text>
            <rect x="-380" y="-20" width="760" height="40" rx="20" fill="#2a2418" />
            <rect x="-380" y="-20" width={760 * catOpen} height="40" rx="20" fill={GOLD} />
            <rect x="-380" y="50" width="760" height="40" rx="20" fill="#2a2418" />
            <rect x="-380" y="50" width={760 * (14 / 134) * humOpen + 20 * humOpen} height="40" rx="20" fill={CY} />
          </Card>
        </g>
        {/* 4: wide open in the dark -> drops of light; then the cinema door and the dazzle gauge */}
        <g opacity={P4 * (1 - cine)}>
          <Pupil cx={540} cy={1000} kind="cat" open={1} />
          {Array.from({ length: 9 }, (_, i) => {
            const u = ((t - r(46.4)) * 0.9 + i / 9) % 1;
            return <circle key={i} cx={420 + (i * 97) % 240} cy={420 + 560 * u} r="16" fill="#fff3a0" opacity={dropsOn * (1 - u * 0.6)} filter="url(#gl3)" />;
          })}
          <Label x={540} y={560} o={sm((t - r(45.6)) / 0.3)} s={pop(t, r(45.6))} size={58}>ABERTA AO MÁXIMO</Label>
        </g>
        <g opacity={P4 * cine}>
          <Card x={540} y={620} w={820} h={600} s={pop(t, r(47.9))}>
            {/* cinema (dark) -> door -> sun */}
            <rect x="-370" y="-260" width="740" height="520" rx="10" fill={sun > 0 ? `rgb(${40 + 215 * sun},${44 + 200 * sun},${60 + 150 * sun})` : "#14161f"} />
            <rect x="-300" y="-220" width="400" height="220" fill="#2b3550" stroke="#111" strokeWidth="6" opacity={1 - sun} />
            <circle cx="250" cy="-150" r={60 + 30 * sun} fill="#ffe36a" opacity={sun} filter="url(#gl3)" />
            {/* the moviegoer, squinting when the light hits */}
            <g transform="translate(40 150)">
              <ellipse cx="0" cy="-90" rx="52" ry="56" fill="#d9a47a" stroke="#111" strokeWidth="7" />
              <rect x="-50" y="-34" width="100" height="120" rx="30" fill="#3f6b55" stroke="#111" strokeWidth="7" />
              {sun > 0.4 ? <><path d="M-30 -98 l18 8 l-18 8 M30 -98 l-18 8 l18 8" stroke="#111" strokeWidth="6" fill="none" /><path d="M-14 -62 q14 -10 28 0" stroke="#111" strokeWidth="6" fill="none" /></>
                : <><circle cx="-18" cy="-92" r="7" fill="#111" /><circle cx="18" cy="-92" r="7" fill="#111" /><path d="M-12 -64 h24" stroke="#111" strokeWidth="6" /></>}
            </g>
            <text x="0" y="-275" textAnchor="middle" fontFamily="Oswald" fontWeight="700" fontSize="40" fill={GOLD}>{sun > 0.5 ? "SOL" : "CINEMA"}</text>
          </Card>
          {/* the dazzle gauge */}
          <g transform="translate(540 1150)" opacity={sm((t - r(48.6)) / 0.3)}>
            <path d="M-230 0 A 230 230 0 0 1 230 0" fill="none" stroke="#2a2418" strokeWidth="44" />
            <path d="M-230 0 A 230 230 0 0 1 230 0" fill="none" stroke={GOLD} strokeWidth="30" strokeDasharray={`${723 * sm((t - r(48.9)) / 0.7)} 800`} />
            <line x1="0" y1="0" x2={200 * Math.cos(((needle - 90) * Math.PI) / 180)} y2={200 * Math.sin(((needle - 90) * Math.PI) / 180)} stroke="#f4ead2" strokeWidth="10" strokeLinecap="round" />
            <circle r="18" fill="#f4ead2" stroke="#111" strokeWidth="5" />
            <rect x="-170" y="30" width="340" height="90" rx="14" fill={CARD} stroke={GOLD} strokeWidth="5" />
            <text y="98" textAnchor="middle" fontFamily="'Bebas Neue'" fontSize="80" fill={RED}>OFUSCADO</text>
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
