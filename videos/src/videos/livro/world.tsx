// Richer sets for "O Livro -1": a living countryside (mountains, castle with flags, windmill, trees, dirt road, fence,
// rocks, bushes, flowers, birds, foreground grass), a furry wolf and the funeral (coffin, flowers, candles).
import React from "react";
import { useCurrentFrame } from "remotion";
import { tone } from "../medieval/Puppet";
import { P, Shade, line, W, H } from "../medieval/art";
import { Dagger } from "./art";

const SW = 3.2;
const lerpHex = (a: string, b: string, k: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- fur: a smooth closed outline turned into tufts
type Pt = [number, number];
const catmull = (pts: Pt[], n: number): Pt[] => {
  const out: Pt[] = [], L = pts.length;
  for (let i = 0; i < L; i++) {
    const p0 = pts[(i - 1 + L) % L], p1 = pts[i], p2 = pts[(i + 1) % L], p3 = pts[(i + 2) % L];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)) as Pt);
    }
  }
  return out;
};
// tufts only where `furry(i/len)` > 0 (so the belly line on the ground stays smooth)
export const furPath = (ctrl: Pt[], len = 16, seg = 10, furry: (u: number) => number = () => 1) => {
  const pts = catmull(ctrl, seg), n = pts.length;
  let cx = 0, cy = 0; pts.forEach(([x, y]) => { cx += x; cy += y; }); cx /= n; cy /= n;
  let d = "";
  pts.forEach(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % n], tx = nx - x, ty = ny - y, tl = Math.hypot(tx, ty) || 1;
    let ox = ty / tl, oy = -tx / tl;
    if ((x - cx) * ox + (y - cy) * oy < 0) { ox = -ox; oy = -oy; }
    const f = furry(i / n) * len * (0.7 + 0.6 * rnd(i));
    const mx = (x + nx) / 2 + ox * f + tx * 0.25, my = (y + ny) / 2 + oy * f + ty * 0.25;
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)} `;
  });
  return d + "Z";
};
const Strokes: React.FC<{ pts: Pt[]; c: string; len?: number; ang?: number; w?: number }> = ({ pts, c, len = 26, ang = -0.4, w = 4 }) => (
  <g stroke={c} strokeWidth={w} strokeLinecap="round" fill="none">
    {pts.map(([x, y], i) => <path key={i} d={`M${x} ${y} q${len * 0.5 * Math.cos(ang)} ${len * 0.5 * Math.sin(ang) - 6} ${len * Math.cos(ang)} ${len * Math.sin(ang)}`} />)}
  </g>
);

// ---------------------------------------------------------------- the wolf, furry, lying on its side, knocked out (head left)
export const FurWolf: React.FC<{ x: number; y: number; s?: number; dagger?: boolean; breathe?: number }> = ({ x, y, s = 1, dagger = true, breathe = 0 }) => {
  const g = "#7e808f", dk = "#55576a", lt = "#d8d4da", nose = "#2a2228";
  const body: Pt[] = [[-250, -20], [-230, -140], [-120, -215], [40, -225], [190, -190], [290, -110], [300, -20], [200, 0], [-150, 0]];
  const back: Pt[] = [[-200, -150], [-110, -212], [40, -222], [190, -188], [270, -120], [150, -150], [20, -175], [-120, -160]];
  const belly: Pt[] = [[-200, -24], [-60, -80], [100, -84], [250, -40], [240, -6], [-180, -4]];
  const tail: Pt[] = [[260, -90], [380, -120], [480, -90], [520, -30], [450, -40], [360, -40], [270, -40]];
  const head: Pt[] = [[-230, -170], [-200, -250], [-120, -275], [-50, -240], [-30, -170], [-70, -110], [-160, -96], [-230, -120]];
  const snout: Pt[] = [[-210, -170], [-300, -160], [-370, -140], [-380, -112], [-300, -96], [-200, -104]];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={40} cy={8} rx={420} ry={34} fill="#000" opacity={0.22} />
      {/* far legs */}
      {[-130, 150].map((lx, i) => <P key={i} d={`M${lx} -40 q${-40 + i * 10} 20 ${-70 + i * 10} 44 h70 q16 -20 26 -44z`} c={tone(g, -0.18)} />)}
      <path d={furPath(tail, 22, 8)} fill={g} stroke={line(g)} strokeWidth={SW} strokeLinejoin="round" />
      <path d={furPath([[450, -100], [520, -40], [470, -46], [430, -70]], 12, 6)} fill={lt} />
      <g transform={`scale(1,${1 + 0.015 * breathe})`}>
        <path d={furPath(body, 18, 9, (u) => (u > 0.72 && u < 0.98 ? 0.15 : 1))} fill={g} stroke={line(g)} strokeWidth={SW} strokeLinejoin="round" />
        <path d={furPath(back, 14, 8)} fill={dk} />
        <path d={furPath(belly, 12, 8)} fill={lt} />
        <Strokes pts={[[-90, -150], [-20, -170], [60, -160], [140, -140], [210, -120], [-40, -110], [50, -120], [130, -100], [200, -80]]} c={tone(g, -0.25)} />
        <Strokes pts={[[-60, -40], [20, -50], [100, -50], [170, -30]]} c={tone(lt, -0.2)} ang={0.3} len={20} />
      </g>
      {/* near legs */}
      {[-60, 220].map((lx, i) => (<g key={i}>
        <path d={furPath([[lx - 30, -70], [lx + 30, -70], [lx + 20, 10], [lx - 60, 30], [lx - 70, 6]], 8, 6)} fill={g} stroke={line(g)} strokeWidth={SW} />
        <ellipse cx={lx - 50} cy={22} rx={34} ry={16} fill={tone(g, -0.3)} />
      </g>))}
      {/* head */}
      <g>
        <P d="M-190 -250 l-10 -90 l70 60z" c={g} /><path d="M-188 -262 l-6 -52 l40 36z" fill="#d99a9a" />
        <P d="M-110 -265 l30 -86 l40 76z" c={g} /><path d="M-100 -270 l20 -52 l22 46z" fill="#d99a9a" />
        <path d={furPath(head, 16, 8)} fill={g} stroke={line(g)} strokeWidth={SW} strokeLinejoin="round" />
        <path d={furPath([[-200, -230], [-130, -262], [-60, -236], [-120, -220]], 8, 6)} fill={dk} />
        <path d={furPath(snout, 6, 6)} fill={lt} stroke={line(lt)} strokeWidth={SW} strokeLinejoin="round" />
        <path d={furPath([[-160, -100], [-90, -70], [-40, -110], [-60, -130], [-150, -118]], 14, 7)} fill={lt} />
        <ellipse cx={-374} cy={-134} rx={22} ry={16} fill={nose} />
        <path d="M-300 -100 q20 30 50 6" fill="#d9707a" stroke={line("#d9707a")} strokeWidth={2.5} />
        <path d="M-180 -196 l22 22 M-158 -196 l-22 22 M-120 -206 l22 22 M-98 -206 l-22 22" stroke={nose} strokeWidth={6} strokeLinecap="round" />
        <Strokes pts={[[-150, -150], [-110, -160], [-70, -150]]} c={tone(g, -0.25)} len={18} />
      </g>
      {dagger && <Dagger x={40} y={-170} s={0.75} rot={160} />}
    </g>
  );
};

// ---------------------------------------------------------------- scenery pieces
const Pine: React.FC<{ x: number; y: number; s: number; c: string }> = ({ x, y, s, c }) => {
  const tier = (i: number) => {
    const w0 = 96 - i * 20, yb = -30 - i * 62, yt = yb - 120;
    const n = 7, pts: string[] = [];
    for (let k = 0; k <= n; k++) { const xx = -w0 + (2 * w0 * k) / n; pts.push(`${xx} ${yb + (k % 2 ? 0 : 14)}`); }
    return { d: `M0 ${yt} L${w0} ${yb + 14} L${pts.reverse().join(" L")} L${-w0} ${yb + 14}z`, w0, yb, yt };
  };
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={10} cy={4} rx={90} ry={14} fill="#000" opacity={0.15} />
      <rect x={-12} y={-46} width={24} height={50} fill={tone(c, -0.5)} />
      {[0, 1, 2, 3].map((i) => { const { d, w0, yb, yt } = tier(i); return (
        <g key={i}>
          <path d={d} fill={c} stroke={tone(c, -0.45)} strokeWidth={2.5} strokeLinejoin="round" />
          <path d={`M0 ${yt} L${w0} ${yb + 14} L0 ${yb + 4}z`} fill={tone(c, -0.22)} />
          <path d={`M0 ${yt + 10} L${-w0 * 0.7} ${yb} L${-w0 * 0.3} ${yb - 4}z`} fill={tone(c, 0.18)} />
          <path d={`M${-w0 * 0.5} ${yb - 10} l10 -14 M${w0 * 0.3} ${yb - 8} l-8 -14 M${-w0 * 0.1} ${yb - 30} l6 -12`} stroke={tone(c, -0.35)} strokeWidth={2.5} strokeLinecap="round" />
        </g>); })}
    </g>
  );
};
const Oak: React.FC<{ x: number; y: number; s: number; c: string; fruit?: boolean }> = ({ x, y, s, c, fruit }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <P d="M-14 0 l6 -110 q-30 -20 -40 -40 q30 10 44 26 q10 -30 30 -40 q-14 30 -8 54 l6 110z" c="#7a5232" sw={2.5} />
    {[[-60, -150, 70], [50, -160, 76], [-10, -220, 84], [-80, -210, 56], [70, -230, 58]].map(([a, b, r], i) =>
      <circle key={i} cx={a} cy={b} r={r} fill={i % 2 ? tone(c, -0.08) : c} stroke={line(c)} strokeWidth={2.5} />)}
    <path d="M40 -280 q60 40 40 130 q-20 30 -50 30 q40 -60 10 -160z" fill={tone(c, -0.2)} opacity={0.6} />
    {fruit && [[-40, -170], [30, -200], [70, -150], [-70, -220], [0, -150]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={9} fill="#d9473a" />)}
  </g>
);
const Bush: React.FC<{ x: number; y: number; s: number; c: string; berry?: string }> = ({ x, y, s, c, berry }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <P d="M-90 0 q-20 -60 30 -70 q10 -50 60 -40 q40 -30 70 20 q50 10 30 90z" c={c} sw={2.5} />
    <path d="M40 -80 q50 20 30 80 h-40 q30 -40 10 -80z" fill={tone(c, -0.15)} />
    {berry && [[-40, -40], [-10, -70], [30, -40], [50, -60], [0, -20]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={8} fill={berry} />)}
  </g>
);
const Rock: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <P d="M-80 0 q-10 -50 30 -70 q50 -30 90 0 q40 20 40 70z" c="#9a968e" sw={2.5} />
    <path d="M30 -80 q40 20 50 80 h-40 q10 -40 -10 -80z" fill="#7e7a72" />
    <path d="M-60 -10 q20 -30 60 -40" stroke="#b8b4ac" strokeWidth={6} fill="none" strokeLinecap="round" />
  </g>
);
const Flowers: React.FC<{ x: number; y: number; s: number; c: string; seed: number }> = ({ x, y, s, c, seed }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {Array.from({ length: 6 }, (_, i) => {
      const fx = (rnd(seed + i) - 0.5) * 120, fy = -20 - rnd(seed + i + 9) * 50;
      return <g key={i}><path d={`M${fx} 0 q4 ${fy / 2} 0 ${fy}`} stroke="#3e7a32" strokeWidth={4} fill="none" />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={fx + Math.cos(a * Math.PI / 180) * 9} cy={fy + Math.sin(a * Math.PI / 180) * 9} r={7} fill={c} />)}
        <circle cx={fx} cy={fy} r={5} fill="#f6d34a" /></g>;
    })}
  </g>
);
const Windmill: React.FC<{ x: number; y: number; s: number; t: number; c: string; night: number }> = ({ x, y, s, t, c, night }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <P d="M-50 0 l16 -200 h68 l16 200z" c={c} sw={2.5} />
    <P d="M-44 -200 l44 -50 l44 50z" c={lerpHex("#8a4a36", "#2a1e2a", night)} sw={2.5} />
    <rect x={-12} y={-60} width={24} height={60} fill={tone(c, -0.4)} />
    {night > 0.5 && <rect x={-8} y={-150} width={16} height={22} fill="#ffcc66" />}
    <g transform={`translate(0,-200) rotate(${t * 40})`}>
      {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0 0 v-160" stroke={tone(c, -0.45)} strokeWidth={8} />
        <rect x={2} y={-160} width={36} height={120} fill={lerpHex("#efe6d2", "#3a3448", night)} stroke={tone(c, -0.45)} strokeWidth={3} /></g>)}
      <circle r={12} fill={tone(c, -0.45)} />
    </g>
  </g>
);
const Castle: React.FC<{ x: number; y: number; s: number; t: number; stone: string; roof: string; night: number }> = ({ x, y, s, t, stone, roof, night }) => {
  const flag = (fx: number, fy: number, c: string, ph: number) => {
    const w = Math.sin(t * 5 + ph) * 8;
    return <g><path d={`M${fx} ${fy} v-70`} stroke="#4a3a2a" strokeWidth={4} /><path d={`M${fx} ${fy - 70} q20 ${-6 + w} 44 ${w * 0.5} q-20 ${10 - w} -44 ${22}z`} fill={c} /></g>;
  };
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <P d="M-200 0 v-110 h400 v110z" c={stone} sw={2.5} />
      {Array.from({ length: 10 }, (_, i) => <rect key={i} x={-200 + i * 42} y={-128} width={24} height={20} fill={stone} />)}
      <P d="M-60 0 v-90 q60 -60 120 0 v90z" c={tone(stone, -0.35)} sw={2.5} />
      {[[-230, 220, 70], [170, 250, 76], [-40, 330, 90]].map(([tx, th, tw], i) => (
        <g key={i}><P d={`M${tx} 0 v${-th} h${tw} v${th}z`} c={i === 2 ? tone(stone, 0.06) : stone} sw={2.5} />
          <rect x={tx + tw * 0.65} y={-th} width={tw * 0.35} height={th} fill={tone(stone, -0.14)} />
          <P d={`M${tx - 12} ${-th} L${tx + tw / 2} ${-th - tw * 1.1} L${tx + tw + 12} ${-th}z`} c={roof} sw={2.5} />
          {[0.35, 0.6].map((k, j) => <rect key={j} x={tx + tw / 2 - 8} y={-th * k} width={16} height={26} rx={8} fill={night > 0.5 ? "#ffcc66" : tone(stone, -0.5)} />)}
          {flag(tx + tw / 2, -th - tw * 1.1, ["#c0392b", "#2f5a9a", "#e8c45a"][i], i)}</g>))}
      {night < 0.5 && <ellipse cx={-180} cy={-380} rx={50} ry={14} fill="#fff" opacity={0.4} />}
    </g>
  );
};
const Birds: React.FC<{ t: number; y: number }> = ({ t, y }) => (
  <g stroke="#2a3040" strokeWidth={4} fill="none" strokeLinecap="round">
    {[0, 1, 2, 3].map((i) => {
      const x = ((t * 60 + i * 70) % 1300) - 100, yy = y + i * 26 + Math.sin(t * 2 + i) * 10, w = 10 + 6 * Math.sin(t * 12 + i * 2);
      return <path key={i} d={`M${x - 18} ${yy - w * 0.4} q9 ${-w * 0.2} 18 ${w * 0.4} q9 ${-w * 0.6} 18 ${-w * 0.4}`} />;
    })}
  </g>
);

// an illustrated tree: leafy clusters with serrated edges, each shaded (lit top-left, shadow bottom-right) and textured
// with loose leaves, arranged in back / middle / front layers that sway by different amounts; a tapered trunk with bark,
// a knot, moss, roots and branches that disappear into the clusters.
type Cl = [number, number, number];
const leafEdge = (cx: number, cy: number, r: number, seed: number) => {
  const ctrl: Pt[] = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2, k = 0.9 + 0.18 * rnd(seed + i);
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * 0.86];
  });
  return furPath(ctrl, r * 0.11, 4);
};
const Cluster: React.FC<{ c: Cl; col: string; id: string; seed: number; light: number }> = ({ c: [x, y, r], col, id, seed, light }) => {
  const d = leafEdge(x, y, r, seed);
  return (
    <g>
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <path d={d} fill={col} stroke={tone(col, -0.45)} strokeWidth={3} strokeLinejoin="round" />
      <g clipPath={`url(#${id})`}>
        <ellipse cx={x + r * 0.35} cy={y + r * 0.55} rx={r * 1.05} ry={r * 0.7} fill={tone(col, -0.28)} />
        <ellipse cx={x - r * 0.3} cy={y - r * 0.45} rx={r * 0.75} ry={r * 0.55} fill={tone(col, 0.1 * light)} opacity={0.8} />
        {Array.from({ length: 14 }, (_, i) => {
          const lx = x + (rnd(seed + i * 3) - 0.5) * r * 1.7, ly = y + (rnd(seed + i * 5 + 1) - 0.5) * r * 1.5;
          const up = ly < y - r * 0.1, lc = up ? tone(col, 0.26 * light) : tone(col, -0.18);
          const rot = -40 + rnd(seed + i * 7) * 80, s = r * (0.09 + 0.05 * rnd(seed + i * 11));
          return <g key={i} transform={`translate(${lx},${ly}) rotate(${rot})`}>
            <path d={`M${-s * 1.6} 0 q${s * 1.6} ${-s * 1.3} ${s * 3.2} 0 q${-s * 1.6} ${s * 1.3} ${-s * 3.2} 0z`} fill={lc} />
            <path d={`M${-s * 1.3} 0 h${s * 2.4}`} stroke={tone(lc, -0.2)} strokeWidth={1.5} /></g>;
        })}
      </g>
    </g>
  );
};
const Branch: React.FC<{ x0: number; y0: number; x1: number; y1: number; w0: number; w1: number; c: string; bend?: number }> = ({ x0, y0, x1, y1, w0, w1, c, bend = 0.25 }) => {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const mx = (x0 + x1) / 2 + nx * L * bend, my = (y0 + y1) / 2 + ny * L * bend;
  const d = `M${x0 + nx * w0} ${y0 + ny * w0} Q${mx + nx * (w0 + w1) / 2} ${my + ny * (w0 + w1) / 2} ${x1 + nx * w1} ${y1 + ny * w1} L${x1 - nx * w1} ${y1 - ny * w1} Q${mx - nx * (w0 + w1) / 2} ${my - ny * (w0 + w1) / 2} ${x0 - nx * w0} ${y0 - ny * w0}z`;
  return <path d={d} fill={c} stroke={line(c)} strokeWidth={2.5} strokeLinejoin="round" />;
};
export const LayeredTree: React.FC<{ x: number; y: number; s: number; c: string; t: number; seed?: number; fruit?: string; trunkH?: number; night?: number; girth?: number }> =
  ({ x, y, s, c, t, seed = 1, fruit, trunkH = 260, night = 0, girth = 1 }) => {
    const R = (k: number) => rnd(seed * 17 + k);
    const top = -trunkH, cy = top - 160, light = night > 0.5 ? 0.3 : 1;
    const mk = (n: number, rx: number, ry: number, oy: number, r0: number, k0: number, a0 = 0, a1 = Math.PI * 2): Cl[] =>
      Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (i + 0.5) / n + (R(k0 + i) - 0.5) * 0.3;
        return [Math.cos(a) * rx * (0.85 + 0.25 * R(k0 + i + 9)), cy + oy + Math.sin(a) * ry * (0.85 + 0.25 * R(k0 + i + 19)), r0 * (0.8 + 0.4 * R(k0 + i + 29))]; });
    const back = [...mk(7, 210, 150, -30, 100, 0, Math.PI, Math.PI * 2), ...mk(2, 230, 60, 40, 90, 50, -0.3, 0.3), [-230, cy + 40, 90] as Cl];
    const mid = [...mk(6, 150, 110, -10, 92, 100), [0, cy - 40, 110] as Cl];
    const front = [...mk(4, 160, 50, 70, 84, 200, 0.15, Math.PI - 0.15), [-40, cy + 20, 80] as Cl];
    const sway = (k: number) => Math.sin(t * 1.1 + seed) * k;
    const bark = night > 0.5 ? "#3a2c28" : "#73502f", bl = tone(bark, 0.22), bd = tone(bark, -0.3);
    const tw = 44 * girth, tid = `tr${seed}`;
    const trunk = `M${-tw * 1.9} 0 q${tw * 0.9} -10 ${tw * 0.95} -60 L${-tw * 0.55} ${top} L${tw * 0.55} ${top} L${tw * 0.95} -60 q${tw * 0.05} 50 ${tw * 0.95} 60z`;
    return (
      <g transform={`translate(${x},${y}) scale(${s})`}>
        <ellipse cx={30} cy={8} rx={300} ry={40} fill="#000" opacity={0.16} />
        {[[-120, 10, 50], [60, 14, 40], [160, 6, 30]].map(([a, b, r], i) => <ellipse key={i} cx={a} cy={b} rx={r} ry={r * 0.25} fill="#000" opacity={0.1} />)}
        <g transform={`translate(${sway(3)},0)`}>{back.map((cl, i) => <Cluster key={i} c={cl} col={tone(c, -0.22)} id={`b${seed}_${i}`} seed={seed * 100 + i * 7} light={light * 0.6} />)}</g>
        {/* trunk with bark, knot, moss and roots */}
        <defs><linearGradient id={tid} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={bl} /><stop offset="0.45" stopColor={bark} /><stop offset="1" stopColor={bd} /></linearGradient></defs>
        <path d={trunk} fill={`url(#${tid})`} stroke={line(bark)} strokeWidth={3} strokeLinejoin="round" />
        <g stroke={bd} strokeWidth={3.5} fill="none" strokeLinecap="round" opacity={0.8}>
          {Array.from({ length: 6 }, (_, i) => { const bx = (-0.62 + i * 0.25) * tw * 0.9; return <path key={i} d={`M${bx} -30 Q${bx * 0.9 + (R(i) - 0.5) * 18} ${top * 0.3} ${bx * 0.8} ${top * 0.5} Q${bx * 0.7 + (R(i + 5) - 0.5) * 18} ${top * 0.72} ${bx * 0.62} ${top * 0.92}`} />; })}
        </g>
        <ellipse cx={tw * 0.15} cy={top * 0.45} rx={tw * 0.22} ry={tw * 0.32} fill={bd} stroke={tone(bd, -0.3)} strokeWidth={3} />
        <ellipse cx={tw * 0.15} cy={top * 0.45} rx={tw * 0.1} ry={tw * 0.16} fill={tone(bd, -0.3)} />
        <path d={`M${-tw * 1.5} -4 q${tw * 0.5} -30 ${tw * 0.9} -36 q-${tw * 0.2} 20 -${tw * 0.1} 40z`} fill={night > 0.5 ? "#2a4030" : "#6f9a3e"} opacity={0.9} />
        <path d={`M${-tw * 0.5} -60 q10 -40 -4 -90 q20 30 18 90z`} fill={night > 0.5 ? "#2a4030" : "#7aa648"} opacity={0.8} />
        {/* branches into the canopy */}
        <Branch x0={0} y0={top + 30} x1={-170} y1={cy - 40} w0={tw * 0.32} w1={8} c={bark} bend={-0.15} />
        <Branch x0={0} y0={top + 10} x1={150} y1={cy - 70} w0={tw * 0.3} w1={8} c={bark} bend={0.15} />
        <Branch x0={0} y0={top} x1={10} y1={cy - 150} w0={tw * 0.34} w1={9} c={bark} bend={0.05} />
        <Branch x0={-90} y0={cy + 10} x1={-220} y1={cy + 30} w0={10} w1={4} c={bark} bend={-0.2} />
        <ellipse cx={0} cy={top - 6} rx={tw * 1.2} ry={26} fill="#000" opacity={0.22} />
        <g transform={`translate(${sway(7)},0)`}>{mid.map((cl, i) => <Cluster key={i} c={cl} col={c} id={`m${seed}_${i}`} seed={seed * 200 + i * 7} light={light} />)}</g>
        <g transform={`translate(${sway(12)},6)`}>{front.map((cl, i) => <Cluster key={i} c={cl} col={tone(c, 0.08)} id={`f${seed}_${i}`} seed={seed * 300 + i * 7} light={light} />)}
          {fruit && Array.from({ length: 7 }, (_, i) => { const fx = -170 + R(600 + i) * 340, fy = cy - 60 + R(700 + i) * 170;
            return <g key={i}><path d={`M${fx} ${fy - 12} q2 -10 8 -14`} stroke="#5a3a1a" strokeWidth={3} fill="none" />
              <circle cx={fx} cy={fy} r={13} fill={fruit} stroke={line(fruit)} strokeWidth={2.5} /><circle cx={fx - 4} cy={fy - 4} r={4} fill="#fff" opacity={0.6} /></g>; })}
        </g>
      </g>
    );
  };

// the countryside, day (night=0) or night (night=1); `near` adds big blurred grass and flowers at the bottom edge
export const FieldRich: React.FC<{ night?: number; horizon?: number; blur?: number; castle?: boolean; t?: number; near?: boolean; road?: boolean }> =
  ({ night = 0, horizon = 1150, blur = 0, castle = true, t: tIn, near = true, road = true }) => {
    const fr = useCurrentFrame(), t = tIn ?? fr / 30;
    const n = night, m = (a: string, b: string) => lerpHex(a, b, n), hz = horizon;
    const id = `fr${Math.round(n * 10)}`, bid = `frb${Math.round(blur)}`;
    return (
      <g>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={m("#3f86d6", "#0b1230")} /><stop offset="0.75" stopColor={m("#a9cff0", "#2a2c58")} /><stop offset="1" stopColor={m("#f3e6c8", "#44386a")} /></linearGradient>
          <filter id={bid} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={blur} /></filter>
          <filter id="fgblur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={9} /></filter>
        </defs>
        <rect width={W} height={H} fill={`url(#${id})`} />
        {n > 0.5 && Array.from({ length: 90 }, (_, i) => <circle key={i} cx={rnd(i) * W} cy={rnd(i + 50) * (hz - 250)} r={rnd(i + 99) > 0.9 ? 4 : 2} fill="#fff6d8" opacity={(n - 0.5) * 2 * (0.4 + 0.6 * rnd(i + 7)) * (0.7 + 0.3 * Math.sin(t * 3 + i))} />)}
        {n > 0.5 && <><circle cx={830} cy={330} r={110} fill="#f4ecc8" opacity={0.15} /><circle cx={830} cy={330} r={70} fill="#f4ecc8" /><circle cx={806} cy={316} r={14} fill="#dcd2ae" /></>}
        {n < 0.5 && <><defs><radialGradient id="sunG"><stop offset="0" stopColor="#fffbe8" stopOpacity={1} /><stop offset="0.25" stopColor="#fff3c0" stopOpacity={0.9} /><stop offset="1" stopColor="#fff3c0" stopOpacity={0} /></radialGradient></defs>
          <circle cx={170} cy={hz - 560} r={200} fill="url(#sunG)" /></>}
        <g filter={blur ? `url(#${bid})` : undefined}>
          {n < 0.5 && [[200, 260, 1], [860, 430, 0.8], [520, 180, 0.6]].map(([cx, cy, k], i) => (
            <g key={i} transform={`translate(${cx + t * 8 * (i + 1)},${cy}) scale(${k})`}>
              {[[-90, 0, 60], [-30, -30, 80], [50, -10, 70], [110, 10, 50]].map(([a, b, r], j) => <circle key={j} cx={a} cy={b} r={r} fill="#fff" />)}
              <rect x={-150} y={10} width={310} height={60} fill="#fff" /><path d="M-150 60 h310" stroke="#d6e4f2" strokeWidth={18} /></g>))}
          {/* far mountains with snow */}
          <path d={`M-40 ${hz - 200} L140 ${hz - 470} L260 ${hz - 330} L420 ${hz - 560} L600 ${hz - 300} L760 ${hz - 480} L940 ${hz - 330} L1120 ${hz - 440} V${hz} H-40z`} fill={m("#8ea6c8", "#22284a")} />
          <path d={`M140 ${hz - 470} l-50 70 l30 -10 l20 24 l26 -30 l30 6z M420 ${hz - 560} l-60 90 l34 -14 l26 26 l26 -36 l40 10z M760 ${hz - 480} l-50 74 l30 -10 l22 22 l22 -30 l34 8z`} fill={m("#f2f6fa", "#4a4e72")} />
          {/* hills */}
          <path d={`M-40 ${hz - 160} q240 -160 520 -70 q260 -120 640 -20 V${hz} H-40z`} fill={m("#8fbf6a", "#1e3a34")} />
          {castle && <Castle x={720} y={hz - 175} s={0.55} t={t} stone={m("#c9c2b4", "#2e3050")} roof={m("#3f5f9a", "#1c2040")} night={n} />}
          <Windmill x={170} y={hz - 150} s={0.6} t={t} c={m("#e0d2b4", "#34304a")} night={n} />
          {[60, 300, 420, 960, 1040].map((x, i) => <Pine key={i} x={x} y={hz - 80 - (i % 2) * 20} s={0.45 + 0.1 * (i % 3)} c={m("#3e7a4a", "#16302a")} />)}
          <path d={`M-40 ${hz - 50} q300 -110 620 -30 q260 -80 500 0 V${hz} H-40z`} fill={m("#78b052", "#1c3428")} />
          {[[120, 0.42], [880, 0.5], [1010, 0.38]].map(([x, s], i) => <LayeredTree key={i} x={x} y={hz - 30} s={s} t={t} seed={i + 2} c={m("#5f9a3e", "#183026")} fruit={i === 1 && n < 0.5 ? "#d9473a" : undefined} night={n} />)}
          {n < 0.5 && <Birds t={t} y={hz - 640} />}
        </g>
        {/* ground */}
        <rect x={0} y={hz} width={W} height={H - hz} fill={m("#6ea84a", "#1a3226")} />
        {road && <path d={`M560 ${hz} q-40 ${(H - hz) * 0.3} 40 ${(H - hz) * 0.55} q90 ${(H - hz) * 0.25} 40 ${(H - hz) * 0.5} h-520 q120 -${(H - hz) * 0.35} 260 -${(H - hz) * 0.6} q120 -${(H - hz) * 0.3} 140 -${(H - hz) * 0.45}z`}
          fill={m("#c9a874", "#3a3430")} />}
        {road && Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx={420 + rnd(i) * 220 - i * 18} cy={hz + 40 + i * i * 9} rx={10 + i * 2} ry={4 + i} fill={m("#a88a5a", "#2c2622")} />)}
        {road && Array.from({ length: 5 }, (_, i) => { const yy = hz + 30 + i * i * 22 + i * 30, xx = 700 + i * i * 18; const s = 0.4 + i * 0.25;
          return <g key={i}><rect x={xx} y={yy - 70 * s} width={14 * s} height={80 * s} fill={m("#8a6038", "#2a2020")} />
            {i < 4 && <path d={`M${xx} ${yy - 50 * s} L${700 + (i + 1) * (i + 1) * 18} ${hz + 30 + (i + 1) * (i + 1) * 22 + (i + 1) * 30 - 50 * (0.4 + (i + 1) * 0.25)}`} stroke={m("#8a6038", "#2a2020")} strokeWidth={8 * s} />}</g>; })}
        {Array.from({ length: 90 }, (_, i) => {
          const row = Math.floor(i / 10), x = ((i % 10) * 113 + row * 61 + rnd(i) * 40) % 1100, y = hz + 30 + row * row * 14 + row * 36, s = 0.5 + row * 0.22;
          return <path key={i} d={`M${x} ${y} l${-6 * s} ${-26 * s} M${x} ${y} l${2 * s} ${-36 * s} M${x} ${y} l${10 * s} ${-24 * s}`} stroke={m("#4f8a36", "#122a1e")} strokeWidth={4} strokeLinecap="round" />;
        })}
        <Rock x={140} y={hz + 140} s={0.6} /><Rock x={980} y={hz + 260} s={0.8} />
        <Bush x={60} y={hz + 60} s={0.7} c={m("#4f8a36", "#16301f")} berry={n < 0.5 ? "#c0392b" : undefined} />
        <Bush x={1000} y={hz + 90} s={0.6} c={m("#5a9a3e", "#16301f")} />
        {n < 0.5 && [[260, hz + 120, "#f4f0ff", 0.8], [880, hz + 180, "#e88aa8", 0.9], [200, hz + 330, "#f6e27a", 1.1], [940, hz + 420, "#b9a0ff", 1.2]].map(([a, b, c, s], i) =>
          <Flowers key={i} x={a as number} y={b as number} s={s as number} c={c as string} seed={i * 7} />)}
        {n < 0.5 && [0, 1].map((i) => { const bx = 300 + 400 * i + Math.sin(t * 1.3 + i) * 80, by = hz + 160 + Math.cos(t * 1.7 + i) * 50, w = Math.abs(Math.sin(t * 14 + i));
          return <g key={i} transform={`translate(${bx},${by})`}><ellipse cx={-10} cy={0} rx={12 * w + 2} ry={10} fill={i ? "#f6a33a" : "#ffffff"} /><ellipse cx={10} cy={0} rx={12 * w + 2} ry={10} fill={i ? "#f6a33a" : "#ffffff"} /></g>; })}
        {n > 0.5 && Array.from({ length: 10 }, (_, i) => <circle key={i} cx={rnd(i + 3) * W + Math.sin(t + i) * 30} cy={hz + 50 + rnd(i + 8) * 500 + Math.cos(t * 1.3 + i) * 20} r={5} fill="#e8ff8a" opacity={0.5 + 0.5 * Math.sin(t * 4 + i * 2)} />)}
        {near && <g filter="url(#fgblur)" opacity={0.95}>
          {[[-20, 1], [1100, -1]].map(([bx, dir], j) => Array.from({ length: 7 }, (_, i) =>
            <path key={`${j}-${i}`} d={`M${bx + dir * i * 22} ${H + 20} q${dir * (30 + i * 8)} ${-200 - i * 30} ${dir * (60 + i * 24)} ${-340 - rnd(i + j * 9) * 160}`} stroke={m("#3e7a2c", "#0e2016")} strokeWidth={18} fill="none" strokeLinecap="round" />))}
          {n < 0.5 && <circle cx={110} cy={H - 330} r={26} fill="#f6e27a" />}
        </g>}
      </g>
    );
  };

// ---------------------------------------------------------------- the funeral: dark chapel, open coffin, lilies and roses, candles
const Candle: React.FC<{ x: number; y: number; s?: number; t: number; h?: number }> = ({ x, y, s = 1, t, h = 160 }) => {
  const fl = 1 + 0.12 * Math.sin(t * 17 + x) + 0.06 * Math.sin(t * 31 + y);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={0} cy={-h - 40} r={150} fill="#ffb85a" opacity={0.14} />
      <circle cx={0} cy={-h - 40} r={60} fill="#ffd27a" opacity={0.22} />
      <P d="M-60 0 h120 l-20 -30 h-80z" c="#b08a3a" sw={2.5} />
      <rect x={-10} y={-60} width={20} height={34} fill="#9a7a32" />
      <P d="M-44 -60 h88 l-10 -16 h-68z" c="#c9a24a" sw={2.5} />
      <P d={`M-22 -76 v${-h + 20} q22 -10 44 0 v${h - 20}z`} c="#f2ead6" sw={2.5} />
      <path d={`M10 ${-h - 50} q10 30 4 60`} stroke="#e4d8bc" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={`M0 ${-h - 66} v12`} stroke="#3a2a1a" strokeWidth={3} />
      <g transform={`translate(0,${-h - 64}) scale(${1 / fl * 0.9 + 0.1},${fl})`}>
        <path d="M0 -56 q22 30 16 46 q-6 14 -16 14 q-10 0 -16 -14 q-6 -16 16 -46z" fill="#ff9a2e" />
        <path d="M0 -36 q12 18 8 30 q-4 8 -8 8 q-4 0 -8 -8 q-4 -12 8 -30z" fill="#ffe8a0" />
      </g>
    </g>
  );
};
export const Lily: React.FC<{ x: number; y: number; s?: number; rot?: number; c?: string }> = ({ x, y, s = 1, rot = 0, c = "#f8f6f0" }) => (
  <g transform={`translate(${x},${y}) scale(${s}) rotate(${rot})`}>
    <path d="M0 0 q-6 -60 0 -110" stroke="#3e7a32" strokeWidth={6} fill="none" />
    <P d="M-20 -60 q-40 -10 -50 30 q30 0 50 -30z" c="#4f8a3a" sw={2} />
    {[-50, -15, 20, 55].map((a, i) => <P key={i} d="M0 -110 q-16 -40 0 -80 q16 40 0 80z" c={c} sw={2} o={1} />).map((el, i) =>
      <g key={i} transform={`rotate(${[-50, -15, 20, 55][i]} 0 -110)`}>{el}</g>)}
    <circle cx={0} cy={-112} r={8} fill="#e8a83a" />
  </g>
);
const Rose: React.FC<{ x: number; y: number; s?: number; c?: string }> = ({ x, y, s = 1, c = "#c0303a" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <P d="M-30 10 q-30 -40 10 -50 q30 -20 50 20 q30 30 -10 50 q-30 10 -50 -20z" c="#4f8a3a" sw={2} />
    <circle r={30} fill={c} stroke={line(c)} strokeWidth={2.5} />
    <path d="M-16 -6 q16 -20 30 0 q-8 16 -22 10 q-10 -6 0 -14" stroke={tone(c, -0.35)} strokeWidth={4} fill="none" />
  </g>
);
// the wake, seen from above: a hexagonal coffin cut to André's size, satin lining, lilies and roses, candles
export const Funeral: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => {
  const wd = "#6a3e26";
  // coffin outline (local units, head at top): head 300 wide, shoulders 520, feet 280, length 1240
  const outer = "M-150 -640 L150 -640 L260 -420 L140 600 L-140 600 L-260 -420z";
  const inner = "M-120 -608 L120 -608 L222 -412 L112 566 L-112 566 L-222 -412z";
  return (
    <g>
      {/* stone floor seen from above */}
      <rect width={W} height={H} fill="#3a3040" />
      {Array.from({ length: 12 }, (_, r) => Array.from({ length: 5 }, (_, c) =>
        <rect key={`${r}-${c}`} x={c * 240 - (r % 2) * 120 + 6} y={r * 170 + 6} width={228} height={158} rx={10} fill={(r + c) % 3 ? "#433849" : "#3e3446"} />))}
      <rect x={0} y={0} width={W} height={H} fill="#7a2a3a" opacity={0.0} />
      {/* a red runner under the coffin */}
      <rect x={300} y={0} width={480} height={H} fill="#6a1f2e" /><path d="M318 0 v1920 M762 0 v1920" stroke="#c9a24a" strokeWidth={8} />
      <g transform="translate(540,960)">
        <path d={outer} transform="translate(18,30)" fill="#000" opacity={0.4} />
        {/* side walls (a thick rim gives the depth) */}
        <path d={outer} fill={tone(wd, -0.2)} stroke={line(wd)} strokeWidth={SW} />
        <path d={outer} transform="scale(0.97)" fill={wd} />
        <path d="M150 -640 L260 -420 L140 600 L110 600 L224 -414 L124 -620z" fill={tone(wd, -0.3)} opacity={0.6} />
        <path d={inner} fill="#efe2ec" stroke={tone(wd, -0.3)} strokeWidth={6} />
        {/* tufted satin */}
        {Array.from({ length: 9 }, (_, r) => Array.from({ length: 4 }, (_, c) => {
          const yy = -560 + r * 130, xx = (c - 1.5) * 90;
          return <g key={`${r}-${c}`}><path d={`M${xx - 40} ${yy} q40 26 80 0`} stroke="#d8c6d6" strokeWidth={4} fill="none" /><circle cx={xx} cy={yy + 10} r={5} fill="#c9b2c6" /></g>;
        }))}
        <path d="M-120 -608 L-222 -412 L-112 566 L-90 566 L-196 -410 L-100 -590z" fill="#d8c8d8" />
        {/* pillow */}
        <path d="M-120 -590 q120 -30 240 0 q10 70 0 120 q-120 20 -240 0 q-10 -60 0 -120z" fill="#fbf6fa" stroke="#d8c6d6" strokeWidth={4} />
        {children}
        {/* gold handles and the rim */}
        {[-300, 0, 300].map((hy) => [-1, 1].map((sd) => <rect key={`${hy}${sd}`} x={sd * (236 - (hy + 420) * 0.09) - 14 + (sd > 0 ? 6 : -6)} y={hy - 34} width={20} height={68} rx={8} fill="#c9a24a" stroke="#8a6a20" strokeWidth={3} />))}
        {/* flowers: a wreath at the feet, lilies and roses along the sides */}
        {Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return i % 2
          ? <Rose key={i} x={Math.cos(a) * 110} y={700 + Math.sin(a) * 60} s={0.8} c={i % 4 === 1 ? "#c0303a" : "#e86a8a"} />
          : <g key={i} transform={`translate(${Math.cos(a) * 110},${700 + Math.sin(a) * 60})`}><circle r={26} fill="#4f8a3a" /><circle r={16} fill="#f8f6f0" /></g>; })}
        {[[-330, -300, 1, -30], [-310, 100, 0.9, -40], [330, -260, 1, 30], [300, 180, 0.9, 40], [-300, 420, 0.8, -30], [290, 460, 0.8, 30]].map(([a, b, s, r], i) =>
          i % 2 ? <Rose key={`s${i}`} x={a} y={b} s={s} /> : <Lily key={`s${i}`} x={a} y={b} s={s} rot={r} />)}
      </g>
      <Candle x={140} y={560} s={1.0} t={t} h={200} />
      <Candle x={940} y={560} s={1.0} t={t + 1} h={200} />
      <Candle x={130} y={1560} s={1.0} t={t + 2} h={200} />
      <Candle x={950} y={1560} s={1.0} t={t + 3} h={200} />
      <rect width={W} height={H} fill="#ffb05a" opacity={0.07} style={{ mixBlendMode: "screen" }} />
    </g>
  );
};
