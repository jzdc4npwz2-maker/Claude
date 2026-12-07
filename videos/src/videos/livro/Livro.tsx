// "O Livro -1 — Ep. 1: Bolsa Mágica" (61.8 s, 1080x1920, 30 fps). André dies and wakes up in the age of knights with
// a magic book numbered -1. Same motor as medieval/: a dry cut every ~1.8 s, a 2-5 % push per shot, word captions,
// interface panels. Shot starts sit 0-3 frames before their word (audio/livro/words.json).
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import words from "../../../audio/livro/words.json";
import { Puppet, Expr, Look } from "../medieval/Puppet";
import { buildCards, Captions, useCaptionFont, Word } from "../medieval/Legenda";
import { CAST, Card, Parchment, Scribble, W, H } from "../medieval/art";
import { Book, Bag, Sparkles, Dagger, Fire, MeatStick, Icon, Panel, Bar, KNIGHT, KNIGHT2 } from "./art";
import { FieldRich as Field, FurWolf as Wolf, Funeral } from "./world";

export const FPS = 30;
export const LIVRO_FRAMES = 1854;

type ShotProps = { t: number; f: number; p: number };
type Shot = { a: number; C: React.FC<ShotProps>; push?: [number, number, number]; flash?: boolean };
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pop = (t: number, at = 0) => cl((t - at) * 4);
const blinkAt = (f: number, seed: number) => (f + seed * 37) % (52 + (seed % 3) * 17) < 3;
const BIG = (s: number) => ({ fontFamily: "'Bebas Neue'", fontSize: s, letterSpacing: 2 } as React.CSSProperties);
const T: React.FC<{ x: number; y: number; s: number; c?: string; o?: number; children: React.ReactNode }> = ({ x, y, s, c = "#fff", o = 1, children }) =>
  <text x={x} y={y} textAnchor="middle" fill={c} opacity={o} style={BIG(s)}>{children}</text>;

const Pup: React.FC<{ k?: string; look?: Look; f: number; x: number; y: number; s?: number; e?: Expr; pose?: object; flip?: boolean; seed?: number; prop?: React.ReactNode; closed?: boolean }> =
  ({ k = "andre", look, f, x, y, s = 1, e = "neutro", pose = {}, flip, seed = 1, prop, closed }) => (
    <Puppet look={look ?? CAST[k]} expr={e} x={x} y={y} scale={s} flip={flip} blink={closed || blinkAt(f, seed)} prop={prop}
      pose={{ bob: Math.sin(f / 9 + seed) * 3, ...pose }} />
  );
// André lying on his back (head to the left)
const Lying: React.FC<{ f: number; x: number; y: number; s: number; e?: Expr; closed?: boolean }> = ({ f, x, y, s, e = "neutro", closed }) => (
  <g transform={`translate(${x},${y}) rotate(-90)`}><Pup f={f} x={0} y={0} s={s} e={e} closed={closed} pose={{ bob: 0, armL: [4, 0], armR: [4, 0] }} /></g>
);
const Night: React.FC<{ o?: number; warm?: [number, number, number] }> = ({ o = 0.45, warm }) => (<>
  <rect width={W} height={H} fill="#1a2050" opacity={o} style={{ mixBlendMode: "multiply" }} />
  {warm && <circle cx={warm[0]} cy={warm[1]} r={warm[2]} fill="#ffb05a" opacity={0.16} style={{ mixBlendMode: "screen" }} />}
</>);
const walkPose = (t: number) => { const k = Math.sin(t * 9); return { legL: 14 * k, legR: -14 * k, armL: [-18 * k, 6] as [number, number], armR: [18 * k, 6] as [number, number], bob: -Math.abs(k) * 8 }; };

const SHOTS: Shot[] = [
  // 1 "André morreu." — the white place between worlds
  { a: 0, push: [540, 1150, 0.05], C: ({ f, t }) => (<><Funeral t={t}>
    <defs><clipPath id="coffinIn"><path d="M-400 -300 L-440 -70 L-370 40 H370 L440 -70 L400 -300z" /></clipPath></defs>
    <g clipPath="url(#coffinIn)">
      <ellipse cx={0} cy={-250} rx={210} ry={70} fill="#ffffff" stroke="#d8c8d8" strokeWidth={4} />
      <Pup f={f} x={0} y={330} s={0.68} e="neutro" closed pose={{ bob: 0, armL: [2, 0], armR: [2, 0] }} />
      <path d="M-360 0 q360 -40 720 0 L700 200 H-700z" fill="#e9dff0" stroke="#cdbfd6" strokeWidth={4} />
      <path d="M-360 0 q360 -40 720 0" stroke="#c9a24a" strokeWidth={8} fill="none" />
      <ellipse cx={-34} cy={-20} rx={30} ry={24} fill={CAST.andre.skin} stroke="#c8936c" strokeWidth={3} />
      <ellipse cx={34} cy={-14} rx={30} ry={24} fill={CAST.andre.skin} stroke="#c8936c" strokeWidth={3} />
      <g transform="translate(0,-10)"><path d="M0 -30 q-14 -24 6 -28 q20 0 6 28 l-2 30" fill="none" stroke="#3e7a32" strokeWidth={4} /><circle cx={0} cy={-46} r={14} fill="#f8f6f0" /></g>
    </g></Funeral></>) },
  // 2 "E acordou num campo..." — eyes open in the grass
  { a: 1.76, flash: true, push: [480, 1200, 0.05], C: ({ f, t }) => (<><Field horizon={1000} blur={5} />
    <Lying f={f} x={1010} y={1380} s={0.95} e={t < 0.25 ? "neutro" : "susto"} closed={t < 0.25} /></>) },
  // 3 "...na época dos cavaleiros." — knights on the hill
  { a: 2.91, push: [540, 1100, 0.03], C: ({ f, t }) => (<><Field horizon={1250} />
    {[[300, 0], [640, 1]].map(([x, i]) => (
      <Pup key={x} look={i ? KNIGHT2 : KNIGHT} f={f} x={x + t * 30} y={1380 + i * 30} s={0.42} e="fechado" seed={i + 4} pose={walkPose(t + i)}
        prop={<g><path d="M0 40 v-420" stroke="#6a4428" strokeWidth={14} /><path d="M0 -380 h120 l-30 40 l30 40 h-120z" fill={i ? "#2f5a9a" : "#9a2f2f"} /></g>} />))}</>) },
  // 4 "Do lado dele, um livro."
  { a: 4.62, push: [540, 1000, 0.05], C: ({ t }) => (<><Field horizon={700} blur={8} castle={false} />
    <Book x={560} y={1050} s={1.25} rot={-8} glow={0.6 + 0.4 * Math.sin(t * 4)} /></>) },
  // 5 "Na capa, um número: menos um."
  { a: 6.31, push: [520, 960, 0.06], C: ({ t }) => (<><Field horizon={500} blur={12} castle={false} />
    <Book x={540} y={1000} s={2.3} glow={0.15 + 0.85 * ease(cl((t - 1.2) * 3))} />
    {t > 1.2 && <Sparkles x={500} y={980} k={cl((t - 1.2) * 1.6)} r={380} c="#bff6ff" />}</>) },
  // 6 "Aqui, todo mundo que desperta a magia ganha um livro." — people with their glowing books
  { a: 8.45, push: [540, 1100, 0.03], C: ({ f }) => (<><Field horizon={1200} blur={4} />
    {[["camponesB", 200, "3"], ["camponesA", 540, "7"], ["camponesC", 880, "1"]].map(([k, x, n], i) => (
      <Pup key={k as string} k={k as string} f={f} x={x as number} y={1880 + (i % 2) * 30} s={0.9} e="feliz" seed={i + 2} flip={i === 2}
        pose={{ armR: [38, 62] }} prop={<g transform="translate(0,-20)"><Book x={0} y={0} s={0.28} num={n as string} glow={0.8 + 0.2 * Math.sin(f / 5 + i)} /></g>} />))}</>) },
  // 7 "Com um número de um a dez."
  { a: 11.38, C: ({ t }) => (<><rect width={W} height={H} fill="#0e252c" /><Card pop={pop(t)}>
    {Array.from({ length: 10 }, (_, i) => {
      const on = cl((t - 0.2 - i * 0.1) * 6), x = 150 + (i % 5) * 150, y = 260 + Math.floor(i / 5) * 300;
      return <g key={i} transform={`translate(${x},${y}) scale(${0.8 + 0.2 * on})`}>
        <circle r={62} fill={on > 0.5 ? "#F5B935" : "#0b2026"} stroke="#d9a441" strokeWidth={6} />
        <T x={0} y={34} s={96} c={on > 0.5 ? "#2a1a08" : "#4a6a70"}>{i + 1}</T></g>;
    })}
    <T x={450} y={760} s={80} c="#d9a441">LIVROS DE MAGIA</T></Card></>) },
  // 8 "O dele... era menos um."
  { a: 13.2, push: [540, 800, 0.05], C: ({ f, t }) => (<><Field horizon={1500} blur={7} />
    <Pup f={f} x={350} y={2400} s={1.9} e={t < 0.8 ? "duvida" : "susto"} pose={{ armR: [20, 110] }}
      prop={<g transform="translate(20,-40)"><Book x={0} y={0} s={0.42} glow={1} /></g>} /></>) },
  // 9 "Ele abriu." — light from the pages
  { a: 14.89, push: [540, 1000, 0.06], C: ({ t }) => (<><Field horizon={600} blur={12} castle={false} />
    <Book x={540} y={1050} s={1.6} open={0.05 + ease(cl(t * 2.2))} />
    {t > 0.35 && <circle cx={540} cy={1000} r={900} fill="#dff8ff" opacity={0.5 * cl(1 - (t - 0.35) * 1.6)} />}</>) },
  // 10 "Habilidade inicial desbloqueada: Bolsa Mágica."
  { a: 16.01, C: ({ t }) => (<><Field horizon={600} blur={14} castle={false} /><Panel title="HABILIDADE INICIAL" pop={pop(t)}>
    <T x={450} y={250} s={70} c="#7fd8ff">DESBLOQUEADA!</T>
    <g opacity={pop(t, 1.9)} transform={`translate(450,${500}) scale(${0.6 + 0.4 * pop(t, 1.9)})`}><Icon k="bolsa" x={0} y={-30} s={1.2} /></g>
    <T x={450} y={720} s={96} o={pop(t, 1.95)}>BOLSA MÁGICA</T></Panel></>) },
  // 11 "Cem quilos de espaço."
  { a: 19.02, C: ({ t }) => (<><Field horizon={600} blur={14} castle={false} /><Panel title="BOLSA MÁGICA" pop={pop(t)}>
    <T x={450} y={300} s={150} c="#fff">0 / {Math.round(100 * ease(cl((t - 0.1) * 2)))} KG</T>
    <Bar x={110} y={400} w={680} v={0} />
    <T x={450} y={560} s={60} c="#7fd8ff">ESPAÇO LIVRE: 100 KG</T>
    <T x={450} y={660} s={48} c="#8fb0d0">APARECE E SOME QUANDO VOCÊ QUISER</T></Panel></>) },
  // 12 "Ela aparece quando ele quer..."
  { a: 20.73, push: [540, 900, 0.03], C: ({ f, t }) => (<><Field horizon={1300} />
    <Pup f={f} x={380} y={2050} s={1.25} e={t < 0.4 ? "neutro" : "feliz"} pose={{ armR: [80, 10] }} />
    {t > 0.3 && <Bag x={810} y={1020} s={1.1 * ease(cl((t - 0.3) * 5))} t={t} />}
    {t > 0.3 && <Sparkles x={810} y={1020} k={cl((t - 0.3) * 2)} />}</>) },
  // 13 "...e some quando ele quer."
  { a: 22.6, push: [540, 900, 0.03], C: ({ f, t }) => (<><Field horizon={1300} />
    <Pup f={f} x={380} y={2050} s={1.25} e="feliz" pose={{ armR: [80, 10], head: 4 }} />
    {t < 0.3 && <Bag x={810} y={1020} s={1.1 * (1 - ease(cl((t - 0.15) * 7)))} t={t + 1.9} />}
    {t > 0.2 && <Sparkles x={810} y={1020} k={cl((t - 0.2) * 1.8)} c="#e4c4ff" />}</>) },
  // 14 "Alguns metros depois..." — walking across the field
  { a: 24.4, push: [540, 1200, 0.02], C: ({ f, t }) => (<><Field horizon={1150} />
    <Pup f={f} x={260 + t * 160} y={1560} s={0.5} e="neutro" pose={walkPose(t)} /></>) },
  // 15 "...um lobo." — knocked out, a dagger in its side
  { a: 25.7, push: [540, 1200, 0.04], C: () => (<><Field horizon={1000} blur={4} /><Wolf x={600} y={1500} s={1.25} /></>) },
  // 16 "Com uma adaga cravada." — the dagger, close
  { a: 26.59, push: [540, 900, 0.06], C: ({ t }) => (<><rect width={W} height={H} fill="#7d7f8c" />
    {Array.from({ length: 40 }, (_, i) => <path key={i} d={`M${(i * 97) % 1100} ${(i * 211) % 1920} q30 -20 70 -10`} stroke="#6a6c78" strokeWidth={8} fill="none" strokeLinecap="round" />)}
    <Dagger x={560} y={1150} s={2.8} rot={170} glint={cl((t - 0.8) * 2)} /></>) },
  // 17 "André puxou a adaga."
  { a: 28.3, push: [540, 900, 0.04], C: ({ f, t }) => (<><Field horizon={1350} blur={5} />
    <Pup f={f} x={480} y={2250} s={1.6} e={t < 0.5 ? "fechado" : "feliz"}
      pose={{ armR: [40 + 110 * ease(cl((t - 0.3) * 4)), 10], lean: -2 }} prop={<Dagger x={0} y={-10} s={0.7} glint={cl((t - 0.7) * 2)} />} /></>) },
  // 18 "Esfolar?" "Sim."
  { a: 30.04, C: ({ t }) => {
    const yes = t > 1.15;
    return (<><Field horizon={1000} blur={14} /><Panel title="LOBO DERROTADO" pop={pop(t)} y={420} h={640}>
      <T x={450} y={300} s={140}>ESFOLAR?</T>
      <g transform={`translate(230,470) scale(${yes ? 1.12 : 1})`}><rect x={-150} y={-60} width={300} height={120} rx={20} fill={yes ? "#3ad07a" : "#123a74"} stroke="#7fd8ff" strokeWidth={5} />
        <T x={0} y={30} s={84}>SIM</T></g>
      <g transform="translate(670,470)"><rect x={-150} y={-60} width={300} height={120} rx={20} fill="#123a74" stroke="#7fd8ff" strokeWidth={5} opacity={yes ? 0.4 : 1} />
        <T x={0} y={30} s={84} o={yes ? 0.4 : 1}>NÃO</T></g>
    </Panel></>);
  } },
  // 19 "Carne de lobo. Couro de lobo."
  { a: 31.95, C: ({ t }) => (<><Field horizon={1000} blur={14} /><Panel title="ITENS OBTIDOS" pop={pop(t)}>
    <g opacity={pop(t, 0.1)} transform={`translate(240,380) scale(${0.5 + 0.5 * pop(t, 0.1)})`}><Icon k="carne" x={0} y={0} s={1.2} /></g>
    <T x={240} y={620} s={64} o={pop(t, 0.1)}>CARNE DE LOBO</T><T x={240} y={690} s={56} c="#7fd8ff" o={pop(t, 0.1)}>X3</T>
    <g opacity={pop(t, 1.0)} transform={`translate(660,380) scale(${0.5 + 0.5 * pop(t, 1.0)})`}><Icon k="couro" x={0} y={0} s={1.3} /></g>
    <T x={660} y={620} s={64} o={pop(t, 1.0)}>COURO DE LOBO</T><T x={660} y={690} s={56} c="#7fd8ff" o={pop(t, 1.0)}>X1</T></Panel></>) },
  // 20 "Direto pra bolsa."
  { a: 33.95, C: ({ t }) => {
    const k = ease(cl((t - 0.2) * 1.8));
    return (<><Field horizon={1400} blur={6} />
      <Bag x={540} y={1200} s={1.5} t={t} open />
      <g transform={`translate(${300 + 240 * k},${600 + 550 * k}) scale(${1 - 0.9 * k})`} opacity={1 - k * 0.8}><Icon k="carne" x={0} y={0} /></g>
      <g transform={`translate(${780 - 240 * k},${560 + 590 * k}) scale(${1 - 0.9 * k})`} opacity={1 - k * 0.8}><Icon k="couro" x={0} y={0} /></g>
      <g transform="translate(140,1580)"><Bar x={0} y={0} w={800} v={0.18 * k} c="#b77cff" h={56} /></g>
      <T x={540} y={1720} s={80}>{Math.round(18 * k)} / 100 KG</T></>);
  } },
  // 21 "E o curso de escoteiro..."
  { a: 35.69, push: [540, 760, 0.05], C: ({ f }) => (<><Field horizon={1500} blur={8} />
    <Pup f={f} x={540} y={2380} s={1.9} e="feliz" pose={{ armR: [150, 30] }} /></>) },
  // 22 "...finalmente serviu pra alguma coisa." — the old scout badge
  { a: 36.95, C: ({ t }) => (<><rect width={W} height={H} fill="#0e252c" /><Card pop={pop(t)}>
    <g transform={`translate(450,380) rotate(${Math.sin(t * 2) * 4})`}>
      <circle r={260} fill="#2f6a3a" stroke="#d9a441" strokeWidth={22} />
      <circle r={220} fill="none" stroke="#e8dcc0" strokeWidth={6} strokeDasharray="14 12" />
      <g transform="translate(0,90) scale(0.55)"><Fire x={0} y={0} t={t} /></g>
    </g>
    <T x={450} y={750} s={96} c="#F5B935">ESCOTEIRO</T></Card></>) },
  // 23 "Fogo."
  { a: 39.36, push: [540, 1100, 0.05], C: ({ t }) => (<><Field horizon={1150} night={1} />
    <Fire x={540} y={1480} s={1.3} t={t} lit={ease(cl(t * 3))} /><Night o={0.2} /></>) },
  // 24 "Carne assada."
  { a: 40.17, push: [540, 1000, 0.05], C: ({ t }) => (<><rect width={W} height={H} fill="#1a1630" />
    <Fire x={540} y={1650} s={1.6} t={t} />
    <MeatStick x={540} y={1000} s={1.7} cook={t > 0.45 ? 1 : 0} rot={Math.sin(t * 2) * 3} /></>) },
  // 25 "De barriga cheia, ele leu mais."
  { a: 41.6, push: [540, 1100, 0.03], C: ({ f, t }) => (<><Field horizon={1250} night={1} />
    <Fire x={820} y={1660} s={0.8} t={t} />
    <Pup f={f} x={380} y={1900} s={1.0} e="feliz" pose={{ armR: [70, 40], armL: [40, 60], head: 6 }}
      prop={<Book x={0} y={-30} s={0.24} open={1} />} />
    <Night o={0.25} warm={[820, 1500, 600]} /></>) },
  // 26 "Uma seção: Manual de Sobrevivência."
  { a: 43.78, push: [540, 860, 0.05], C: ({ t }) => (<><rect width={W} height={H} fill="#1a1630" /><g transform="translate(540,880) rotate(-2)">
    <Parchment w={820} h={1000}>
      <text x={0} y={-330} textAnchor="middle" fill="#5a3a22" style={BIG(92)}>MANUAL DE</text>
      <text x={0} y={-240} textAnchor="middle" fill="#8a2a1a" style={BIG(92)}>SOBREVIVÊNCIA</text>
      <Scribble x={-320} y={-150} w={640} rows={8} gap={52} seed={3} draw={cl(t / 1.5)} />
    </Parchment></g>
    <circle cx={900} cy={1700} r={500} fill="#ffb05a" opacity={0.12} /></>) },
  // 27 "Cada monstro derrotado dá experiência..."
  { a: 46.19, C: ({ t }) => (<><rect width={W} height={H} fill="#141a34" /><Panel title="MONSTRO DERROTADO" pop={pop(t)}>
    <g transform="translate(210,400)"><Icon k="lobo" x={0} y={0} s={1} /></g>
    <path d="M400 400 h120 l-20 -20 M520 400 l-20 20" stroke="#F5B935" strokeWidth={14} fill="none" strokeLinecap="round" opacity={pop(t, 0.4)} />
    <g opacity={pop(t, 1.3)} transform="translate(700,400)"><Icon k="xp" x={0} y={0} s={1.2} /></g>
    <Bar x={110} y={600} w={680} v={0.05 + 0.55 * ease(cl((t - 1.4) * 1.5))} c="#3ad07a" />
    <T x={450} y={720} s={64} c="#3ad07a" o={pop(t, 1.4)}>+ EXPERIÊNCIA</T></Panel></>) },
  // 28 "...e itens do próprio monstro."
  { a: 48.75, C: ({ t }) => (<><rect width={W} height={H} fill="#141a34" /><Panel title="ITENS DO MONSTRO" pop={pop(t)}>
    <g transform="translate(450,330)"><Icon k="lobo" x={0} y={0} s={0.9} /></g>
    {[["couro", 200], ["carne", 450], ["presa", 700]].map(([k, x], i) => (
      <g key={k} opacity={pop(t, 0.3 + i * 0.25)} transform={`translate(${x},${560 - 40 * pop(t, 0.3 + i * 0.25)}) scale(0.8)`}>
        <Icon k={k as "couro"} x={0} y={0} /></g>))}</Panel></>) },
  // 29 "Alguns deixam cair armas. Armaduras. Escudos."
  { a: 50.62, C: ({ t }) => (<><rect width={W} height={H} fill="#141a34" /><Panel title="ITENS RAROS" pop={pop(t)}>
    {[["espada", 180, 1.0], ["armadura", 450, 2.08], ["escudo", 720, 3.1]].map(([k, x, at]) => {
      const o = pop(t, at as number);
      return <g key={k as string} opacity={o}>
        <circle cx={x as number} cy={420} r={130 * o} fill="#F5B935" opacity={0.18} />
        <g transform={`translate(${x},${420 - 60 * (1 - o)}) scale(${0.7 + 0.3 * o})`}><Icon k={k as "espada"} x={0} y={0} /></g>
        <T x={x as number} y={680} s={60} c="#F5B935">{(k as string).toUpperCase()}</T></g>;
    })}</Panel></>) },
  // 30 "André fechou o livro."
  { a: 54.84, push: [540, 1000, 0.05], C: ({ t }) => (<><rect width={W} height={H} fill="#1a1630" />
    {t < 0.6 ? <Book x={540} y={1050} s={1.6} open={1 - ease(cl(t * 2))} /> : <Book x={540} y={1050} s={1.1} glow={0.4} />}
    <circle cx={540} cy={1700} r={600} fill="#ffb05a" opacity={0.1} /></>) },
  // 31 "E dormiu."
  { a: 56.49, push: [540, 1200, 0.04], C: ({ f, t }) => (<><Field horizon={1150} night={1} />
    <Fire x={820} y={1640} s={0.75} t={t} lit={0.7} />
    <Lying f={f} x={720} y={1720} s={0.62} closed />
    <Night o={0.3} warm={[820, 1500, 520]} /></>) },
  // 32 "Amanhã... começa o primeiro dia de verdade." — the night sky over the field, the castle far
  { a: 57.64, push: [540, 800, 0.05], C: ({ t }) => (<><Field horizon={1350} night={1} />
    <Fire x={540} y={1700} s={0.35} t={t} lit={0.6} />
    <rect width={W} height={H} fill="#ff9a5a" opacity={0.12 * ease(cl((t - 1.2) / 1.5))} style={{ mixBlendMode: "screen" }} /></>) },
  // end card
  { a: 60.35, C: ({ t }) => (<><rect width={W} height={H} fill="#0b1430" />
    <Book x={540} y={700} s={0.9} glow={0.7 + 0.3 * Math.sin(t * 4)} />
    <T x={540} y={1250} s={150}>O LIVRO <tspan fill="#9fe8ff">-1</tspan></T>
    <T x={540} y={1360} s={80} c="#cfe3d6" o={cl((t - 0.3) * 3)}>EP. 2 EM BREVE</T></>) },
];

const KEYS = new Set(["MORREU", "CAVALEIROS", "LIVRO", "MENOS", "MAGIA", "DEZ", "ABRIU", "BOLSA", "MÁGICA", "CEM", "LOBO", "ADAGA", "ESFOLAR",
  "SIM", "CARNE", "COURO", "ESCOTEIRO", "FOGO", "ASSADA", "MANUAL", "SOBREVIVÊNCIA", "EXPERIÊNCIA", "ITENS", "ARMAS", "ARMADURAS", "ESCUDOS", "DORMIU", "VERDADE"]);
const TOP: [number, number][] = [[1.76, 2.9], [2.91, 4.6], [24.4, 25.7], [33.95, 35.69], [56.49, 60.3]];
export const CARDS = buildCards((words as { words: Word[] }).words.map((w) => ({ ...w, w: w.w.replace(/\.\.\.$/, "") })), KEYS, TOP);

export const LivroShort: React.FC<{ silent?: boolean }> = ({ silent }) => {
  useCaptionFont();
  const f = useCurrentFrame(), t = f / FPS;
  let i = SHOTS.length - 1;
  while (i > 0 && SHOTS[i].a > t) i--;
  const s = SHOTS[i], b = SHOTS[i + 1]?.a ?? LIVRO_FRAMES / FPS, lt = t - s.a, p = lt / (b - s.a);
  const [px, py, amt] = s.push ?? [540, 960, 0.025];
  const k = 1 + amt * ease(p) * 0.6 + amt * p * 0.4;
  const flash = s.flash ? cl(1 - lt * 6) : 0;
  const endFade = cl((t - (LIVRO_FRAMES / FPS - 0.35)) / 0.35);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {!silent && <Audio src={staticFile("livro_mix.wav")} />}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${px},${py}) scale(${k}) translate(${-px},${-py})`}><s.C t={lt} f={f} p={p} /></g>
        <defs><radialGradient id="vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.35} /></radialGradient></defs>
        <rect width={W} height={H} fill="url(#vig)" />
        {flash > 0 && <rect width={W} height={H} fill="#fff" opacity={flash} />}
        {endFade > 0 && <rect width={W} height={H} fill="#000" opacity={endFade} />}
      </svg>
      <Captions cards={CARDS} fps={FPS} />
    </AbsoluteFill>
  );
};
export const SHOT_STARTS = SHOTS.map((s) => s.a);
