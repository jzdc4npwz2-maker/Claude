// "O Livro -1 — Ep. 1: Bolsa Mágica" (61.8 s, 1080x1920, 30 fps). André dies and wakes up in the age of knights with
// a magic book numbered -1. Same motor as medieval/: a dry cut every ~1.8 s, a 2-5 % push per shot, word captions,
// interface panels. Shot starts sit 0-3 frames before their word (audio/livro/words.json).
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, getInputProps, staticFile, useCurrentFrame } from "remotion";
import words from "../../../audio/livro/words.json";
import { Puppet, Expr, Look } from "../medieval/Puppet";
import { buildCards, Captions, useCaptionFont, Word } from "../medieval/Legenda";
import { CAST, Card, Parchment, Scribble, W, H } from "../medieval/art";
import { Book, Bag, Sparkles, Dagger, Fire, MeatStick, Icon, Panel, Bar, KNIGHT, KNIGHT2 } from "./art";
import { FurWolf as Wolf, Funeral, Lily } from "./world";
import { View3D, has3D, pin, CAM3 } from "./three/scene3d";

export const FPS = 30;
export const LIVRO_FRAMES = 1854;

type ShotProps = { t: number; f: number; p: number; lf: number };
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
/** puppets take the light of the 3D place they stand in */
const TINT: Record<string, string> = {
  dawn: "1.02 0 0 0 0.02  0 0.97 0 0 0.0  0 0 0.9 0 0  0 0 0 1 0",
  day: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0",
  forest: "0.9 0 0 0 0  0 0.95 0 0 0.01  0 0 0.9 0 0.01  0 0 0 1 0",
  dusk: "1.0 0 0 0 0.03  0 0.82 0 0 0  0 0 0.72 0 0.02  0 0 0 1 0",
  night: "0.95 0 0 0 0.02  0 0.6 0 0 0  0 0 0.42 0 0.03  0 0 0 1 0",
};
const Lit: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => <g filter={`url(#tint-${CAM3[i]?.light ?? "day"})`}>{children}</g>;
const ppm = (i: number, lf: number, x: number, z: number, dy = 0) => pin(i, lf, x, z, 1, dy).s * 1000;
const walkPose = (t: number) => { const k = Math.sin(t * 9); return { legL: 14 * k, legR: -14 * k, armL: [-18 * k, 6] as [number, number], armR: [18 * k, 6] as [number, number], bob: -Math.abs(k) * 8 }; };

const SHOTS: Shot[] = [
  // 1 "André morreu." — the white place between worlds
  { a: 0, push: [540, 900, 0.05], C: ({ f, t }) => (<><Funeral t={t}>
    {/* André lying in the coffin, seen from above: eyes closed, hands crossed, a lily on his chest */}
    <Pup f={f} x={0} y={520} s={1.08} e="neutro" closed pose={{ bob: 0, armL: [8, -112], armR: [8, -112] }} />
    <g transform="translate(-10,-150)"><path d="M0 40 q-6 -50 4 -90" stroke="#3e7a32" strokeWidth={6} fill="none" />
      <Lily x={4} y={-40} s={0.7} /></g>
  </Funeral></>) },
  // 2 "E acordou num campo..." — sitting against a big tree, he opens his eyes
  { a: 1.76, flash: true, C: ({ f, t, lf }) => { const a = pin(1, lf, 0.15, 0.95); return (<Lit i={1}>
    <Pup f={f} x={a.x} y={a.y} s={a.s} e={t < 0.3 ? "neutro" : "susto"} closed={t < 0.3} seed={1}
      pose={{ sit: true, head: t < 0.3 ? 10 : 0, armL: [18, 30], armR: [18, 30] }} /></Lit>); } },
  // 3 "...na época dos cavaleiros." — knights on the hill
  { a: 2.91, C: ({ f, t, lf }) => (<Lit i={2}>
    {[[-1.1, 0], [1.3, 1]].map(([x, i]) => { const a = pin(2, lf, x, 12.5 - i * 1.6 - t * 1.3); return (
      <Pup key={x} look={i ? KNIGHT2 : KNIGHT} f={f} x={a.x} y={a.y} s={a.s} e="fechado" seed={i + 4} pose={walkPose(t + i)}
        prop={<g><path d="M0 40 v-420" stroke="#6a4428" strokeWidth={14} /><path d="M0 -380 h120 l-30 40 l30 40 h-120z" fill={i ? "#2f5a9a" : "#9a2f2f"} /></g>} />); })}</Lit>) },
  // 4 "Do lado dele, um livro."
  { a: 4.62, C: ({ t, lf }) => { const a = pin(3, lf, 1.15, 1.2, 1, 0.03); return (<Lit i={3}>
    <Book x={a.x} y={a.y - a.s * 130} s={a.s * 1000 / 2000} rot={-8} glow={0.6 + 0.4 * Math.sin(t * 4)} /></Lit>); } },
  // 5 "Na capa, um número: menos um."
  { a: 6.31, C: ({ t, lf }) => (<><Book x={540} y={1000} s={2.3 * (1 + 0.04 * lf / 60)} glow={0.15 + 0.85 * ease(cl((t - 1.2) * 3))} />
    {t > 1.2 && <Sparkles x={500} y={980} k={cl((t - 1.2) * 1.6)} r={380} c="#bff6ff" />}</>) },
  // 6 "Aqui, todo mundo que desperta a magia ganha um livro." — people with their glowing books
  { a: 8.45, C: ({ f, lf }) => (<Lit i={5}>
    {([["camponesB", 2.3, 10.6, "3"], ["camponesA", 4.0, 9.6, "7"], ["camponesC", 5.9, 10.2, "1"]] as const).map(([k, x, z, n], i) => { const a = pin(5, lf, x, z); return (
      <Pup key={k} k={k} f={f} x={a.x} y={a.y} s={a.s} e="feliz" seed={i + 2} flip={i === 2}
        pose={{ armR: [38, 62] }} prop={<g transform="translate(0,-20)"><Book x={0} y={0} s={0.28} num={n} glow={0.8 + 0.2 * Math.sin(f / 5 + i)} /></g>} />); })}</Lit>) },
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
  { a: 13.2, C: ({ f, t, lf }) => { const a = pin(7, lf, 0.35, 1.6); return (<Lit i={7}>
    <Pup f={f} x={a.x} y={a.y} s={a.s} e={t < 0.8 ? "duvida" : "susto"} pose={{ armR: [20, 110] }}
      prop={<g transform="translate(20,-40)"><Book x={0} y={0} s={0.42} glow={1} /></g>} /></Lit>); } },
  // 9 "Ele abriu." — light from the pages
  { a: 14.89, C: ({ t, lf }) => { const a = pin(8, lf, 1.15, 1.15, 1, 0.03); return (<><Book x={a.x} y={a.y - a.s * 120} s={a.s * 1000 / 1500} open={0.05 + ease(cl(t * 2.2))} />
    {t > 0.35 && <circle cx={540} cy={1000} r={900} fill="#dff8ff" opacity={0.5 * cl(1 - (t - 0.35) * 1.6)} />}</>); } },
  // 10 "Habilidade inicial desbloqueada: Bolsa Mágica."
  { a: 16.01, C: ({ t }) => (<><Panel title="HABILIDADE INICIAL" pop={pop(t)}>
    <T x={450} y={250} s={70} c="#7fd8ff">DESBLOQUEADA!</T>
    <g opacity={pop(t, 1.9)} transform={`translate(450,${500}) scale(${0.6 + 0.4 * pop(t, 1.9)})`}><Icon k="bolsa" x={0} y={-30} s={1.2} /></g>
    <T x={450} y={720} s={96} o={pop(t, 1.95)}>BOLSA MÁGICA</T></Panel></>) },
  // 11 "Cem quilos de espaço."
  { a: 19.02, C: ({ t }) => (<><Panel title="BOLSA MÁGICA" pop={pop(t)}>
    <T x={450} y={300} s={150} c="#fff">0 / {Math.round(100 * ease(cl((t - 0.1) * 2)))} KG</T>
    <Bar x={110} y={400} w={680} v={0} />
    <T x={450} y={560} s={60} c="#7fd8ff">ESPAÇO LIVRE: 100 KG</T>
    <T x={450} y={660} s={48} c="#8fb0d0">APARECE E SOME QUANDO VOCÊ QUISER</T></Panel></>) },
  // 12 "Ela aparece quando ele quer..."
  { a: 20.73, C: ({ f, t, lf }) => { const a = pin(11, lf, 5, 4.5), b = pin(11, lf, 6.3, 4.3, 1, 1.1); return (<Lit i={11}>
    <Pup f={f} x={a.x} y={a.y} s={a.s} e={t < 0.4 ? "neutro" : "feliz"} pose={{ armR: [80, 10] }} />
    {t > 0.3 && <Bag x={b.x} y={b.y} s={b.s * 1.2 * ease(cl((t - 0.3) * 5))} t={t} />}
    {t > 0.3 && <Sparkles x={b.x} y={b.y} k={cl((t - 0.3) * 2)} r={b.s * 500} />}</Lit>); } },
  // 13 "...e some quando ele quer."
  { a: 22.6, C: ({ f, t, lf }) => { const a = pin(12, lf, 5, 4.5), b = pin(12, lf, 6.3, 4.3, 1, 1.1); return (<Lit i={12}>
    <Pup f={f} x={a.x} y={a.y} s={a.s} e="feliz" pose={{ armR: [80, 10], head: 4 }} />
    {t < 0.3 && <Bag x={b.x} y={b.y} s={b.s * 1.2 * (1 - ease(cl((t - 0.15) * 7)))} t={t + 1.9} />}
    {t > 0.2 && <Sparkles x={b.x} y={b.y} k={cl((t - 0.2) * 1.8)} c="#e4c4ff" r={b.s * 500} />}</Lit>); } },
  // 14 "Alguns metros depois..." — walking across the field
  { a: 24.4, C: ({ f, t, lf }) => { const a = pin(13, lf, -0.2 + t * 0.15, 7.5 - t * 1.1); return (<Lit i={13}>
    <Pup f={f} x={a.x} y={a.y} s={a.s} e="neutro" pose={walkPose(t)} flip /></Lit>); } },
  // 15 "...um lobo." — knocked out, a dagger in its side
  { a: 25.7, C: ({ lf }) => { const a = pin(14, lf, 0, 0.3, 1); return (<Lit i={14}><Wolf x={a.x} y={a.y} s={a.s * 1000 / 560} /></Lit>); } },
  // 16 "Com uma adaga cravada." — the dagger, close
  { a: 26.59, push: [540, 900, 0.06], C: ({ t }) => (<Lit i={15}>
    <Dagger x={560} y={1150} s={2.8} rot={170} glint={cl((t - 0.8) * 2)} /></Lit>) },
  // 17 "André puxou a adaga."
  { a: 28.3, C: ({ f, t, lf }) => { const a = pin(16, lf, -0.6, 1.4), w = pin(16, lf, 0.6, -0.4, 1); return (<Lit i={16}>
    <Wolf x={w.x} y={w.y} s={w.s * 1000 / 560} dagger={t < 0.45} />
    <Pup f={f} x={a.x} y={a.y} s={a.s} e={t < 0.5 ? "fechado" : "feliz"}
      pose={{ armR: [40 + 110 * ease(cl((t - 0.3) * 4)), 10], lean: -2 }} prop={<Dagger x={0} y={-10} s={0.7} glint={cl((t - 0.7) * 2)} />} /></Lit>); } },
  // 18 "Esfolar?" "Sim."
  { a: 30.04, C: ({ t }) => {
    const yes = t > 1.15;
    return (<><Panel title="LOBO DERROTADO" pop={pop(t)} y={420} h={640}>
      <T x={450} y={300} s={140}>ESFOLAR?</T>
      <g transform={`translate(230,470) scale(${yes ? 1.12 : 1})`}><rect x={-150} y={-60} width={300} height={120} rx={20} fill={yes ? "#3ad07a" : "#123a74"} stroke="#7fd8ff" strokeWidth={5} />
        <T x={0} y={30} s={84}>SIM</T></g>
      <g transform="translate(670,470)"><rect x={-150} y={-60} width={300} height={120} rx={20} fill="#123a74" stroke="#7fd8ff" strokeWidth={5} opacity={yes ? 0.4 : 1} />
        <T x={0} y={30} s={84} o={yes ? 0.4 : 1}>NÃO</T></g>
    </Panel></>);
  } },
  // 19 "Carne de lobo. Couro de lobo."
  { a: 31.95, C: ({ t }) => (<><Panel title="ITENS OBTIDOS" pop={pop(t)}>
    <g opacity={pop(t, 0.1)} transform={`translate(240,380) scale(${0.5 + 0.5 * pop(t, 0.1)})`}><Icon k="carne" x={0} y={0} s={1.2} /></g>
    <T x={240} y={620} s={64} o={pop(t, 0.1)}>CARNE DE LOBO</T><T x={240} y={690} s={56} c="#7fd8ff" o={pop(t, 0.1)}>X3</T>
    <g opacity={pop(t, 1.0)} transform={`translate(660,380) scale(${0.5 + 0.5 * pop(t, 1.0)})`}><Icon k="couro" x={0} y={0} s={1.3} /></g>
    <T x={660} y={620} s={64} o={pop(t, 1.0)}>COURO DE LOBO</T><T x={660} y={690} s={56} c="#7fd8ff" o={pop(t, 1.0)}>X1</T></Panel></>) },
  // 20 "Direto pra bolsa."
  { a: 33.95, C: ({ t }) => {
    const k = ease(cl((t - 0.2) * 1.8));
    return (<>
      <Bag x={540} y={1200} s={1.5} t={t} open />
      <g transform={`translate(${300 + 240 * k},${600 + 550 * k}) scale(${1 - 0.9 * k})`} opacity={1 - k * 0.8}><Icon k="carne" x={0} y={0} /></g>
      <g transform={`translate(${780 - 240 * k},${560 + 590 * k}) scale(${1 - 0.9 * k})`} opacity={1 - k * 0.8}><Icon k="couro" x={0} y={0} /></g>
      <g transform="translate(140,1580)"><Bar x={0} y={0} w={800} v={0.18 * k} c="#b77cff" h={56} /></g>
      <T x={540} y={1720} s={80}>{Math.round(18 * k)} / 100 KG</T></>);
  } },
  // 21 "E o curso de escoteiro..."
  { a: 35.69, C: ({ f, lf }) => { const a = pin(20, lf, -1.6, 2.2); return (<Lit i={20}>
    <Pup f={f} x={a.x} y={a.y} s={a.s} e="feliz" pose={{ armR: [150, 30] }} /></Lit>); } },
  // 22 "...finalmente serviu pra alguma coisa." — the old scout badge
  { a: 36.95, C: ({ t }) => (<><rect width={W} height={H} fill="#0e252c" /><Card pop={pop(t)}>
    <g transform={`translate(450,380) rotate(${Math.sin(t * 2) * 4})`}>
      <circle r={260} fill="#2f6a3a" stroke="#d9a441" strokeWidth={22} />
      <circle r={220} fill="none" stroke="#e8dcc0" strokeWidth={6} strokeDasharray="14 12" />
      <g transform="translate(0,90) scale(0.55)"><Fire x={0} y={0} t={t} /></g>
    </g>
    <T x={450} y={750} s={96} c="#F5B935">ESCOTEIRO</T></Card></>) },
  // 23 "Fogo."
  { a: 39.36, C: ({ t }) => (<rect width={W} height={H} fill="#000" opacity={0.7 * (1 - ease(cl(t * 3)))} />) },
  // 24 "Carne assada."
  { a: 40.17, push: [540, 1000, 0.05], C: ({ t }) => (<>
    <MeatStick x={540} y={1000} s={1.7} cook={t > 0.45 ? 1 : 0} rot={Math.sin(t * 2) * 3} /></>) },
  // 25 "De barriga cheia, ele leu mais."
  { a: 41.6, C: ({ f, lf }) => { const a = pin(24, lf, -1.6, 1.5); return (<Lit i={24}>
    <Pup f={f} x={a.x} y={a.y} s={a.s} e="feliz" pose={{ sit: true, armR: [70, 40], armL: [40, 60], head: 6 }}
      prop={<Book x={0} y={-30} s={0.24} open={1} />} /></Lit>); } },
  // 26 "Uma seção: Manual de Sobrevivência."
  { a: 43.78, push: [540, 860, 0.05], C: ({ t }) => (<><g transform="translate(540,880) rotate(-2)">
    <Parchment w={820} h={1000}>
      <text x={0} y={-330} textAnchor="middle" fill="#5a3a22" style={BIG(92)}>MANUAL DE</text>
      <text x={0} y={-240} textAnchor="middle" fill="#8a2a1a" style={BIG(92)}>SOBREVIVÊNCIA</text>
      <Scribble x={-320} y={-150} w={640} rows={8} gap={52} seed={3} draw={cl(t / 1.5)} />
    </Parchment></g></>) },
  // 27 "Cada monstro derrotado dá experiência..."
  { a: 46.19, C: ({ t }) => (<><Panel title="MONSTRO DERROTADO" pop={pop(t)}>
    <g transform="translate(210,400)"><Icon k="lobo" x={0} y={0} s={1} /></g>
    <path d="M400 400 h120 l-20 -20 M520 400 l-20 20" stroke="#F5B935" strokeWidth={14} fill="none" strokeLinecap="round" opacity={pop(t, 0.4)} />
    <g opacity={pop(t, 1.3)} transform="translate(700,400)"><Icon k="xp" x={0} y={0} s={1.2} /></g>
    <Bar x={110} y={600} w={680} v={0.05 + 0.55 * ease(cl((t - 1.4) * 1.5))} c="#3ad07a" />
    <T x={450} y={720} s={64} c="#3ad07a" o={pop(t, 1.4)}>+ EXPERIÊNCIA</T></Panel></>) },
  // 28 "...e itens do próprio monstro."
  { a: 48.75, C: ({ t }) => (<><Panel title="ITENS DO MONSTRO" pop={pop(t)}>
    <g transform="translate(450,330)"><Icon k="lobo" x={0} y={0} s={0.9} /></g>
    {[["couro", 200], ["carne", 450], ["presa", 700]].map(([k, x], i) => (
      <g key={k} opacity={pop(t, 0.3 + i * 0.25)} transform={`translate(${x},${560 - 40 * pop(t, 0.3 + i * 0.25)}) scale(0.8)`}>
        <Icon k={k as "couro"} x={0} y={0} /></g>))}</Panel></>) },
  // 29 "Alguns deixam cair armas. Armaduras. Escudos."
  { a: 50.62, C: ({ t }) => (<><Panel title="ITENS RAROS" pop={pop(t)}>
    {[["espada", 180, 1.0], ["armadura", 450, 2.08], ["escudo", 720, 3.1]].map(([k, x, at]) => {
      const o = pop(t, at as number);
      return <g key={k as string} opacity={o}>
        <circle cx={x as number} cy={420} r={130 * o} fill="#F5B935" opacity={0.18} />
        <g transform={`translate(${x},${420 - 60 * (1 - o)}) scale(${0.7 + 0.3 * o})`}><Icon k={k as "espada"} x={0} y={0} /></g>
        <T x={x as number} y={680} s={60} c="#F5B935">{(k as string).toUpperCase()}</T></g>;
    })}</Panel></>) },
  // 30 "André fechou o livro."
  { a: 54.84, push: [540, 1000, 0.05], C: ({ t }) => (<>
    {t < 0.6 ? <Book x={540} y={1050} s={1.6} open={1 - ease(cl(t * 2))} /> : <Book x={540} y={1050} s={1.1} glow={0.4} />}
</>) },
  // 31 "E dormiu."
  { a: 56.49, C: ({ f, lf }) => { const a = pin(30, lf, -1.0, 1.3, 1.75, 0.12); return (<Lit i={30}>
    <Lying f={f} x={a.x} y={a.y} s={a.s} closed /></Lit>); } },
  // 32 "Amanhã... começa o primeiro dia de verdade." — the night sky over the field, the castle far
  { a: 57.64, C: ({ t }) => (<>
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
  const bgMode = (getInputProps() as { bg?: string }).bg ?? "live";
  useCaptionFont();
  const f = useCurrentFrame(), t = f / FPS;
  let i = SHOTS.length - 1;
  while (i > 0 && SHOTS[i].a > t) i--;
  const s = SHOTS[i], b = SHOTS[i + 1]?.a ?? LIVRO_FRAMES / FPS, lt = t - s.a, p = lt / (b - s.a);
  const three = has3D(i), lf = Math.round((t - s.a) * FPS);
  const [px, py, amt] = s.push ?? (three ? [540, 960, 0] : [540, 960, 0.025]);
  const k = 1 + amt * ease(p) * 0.6 + amt * p * 0.4;
  const flash = s.flash ? cl(1 - lt * 6) : 0;
  const endFade = cl((t - (LIVRO_FRAMES / FPS - 0.35)) / 0.35);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {!silent && <Audio src={staticFile("livro_mix.wav")} />}
      {three && (bgMode === "video" ? <OffthreadVideo src={staticFile("livro_bg.mp4")} muted style={{ width: W, height: H }} /> : <View3D key={i} i={i} lf={lf} f={f} />)}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${px},${py}) scale(${k}) translate(${-px},${-py})`}><s.C t={lt} f={f} p={p} lf={lf} /></g>
        <defs>{Object.entries(TINT).map(([k, m]) => <filter key={k} id={`tint-${k}`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={m} /></filter>)}</defs>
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
