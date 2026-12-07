// "André na Idade Média — Ep. 1: O réu era um porco" (49.5 s, 1080x1920, 30 fps).
// Motor (canal/estudo/motor.md): a new shot every ~1.8 s on a dry cut, only a 2-5 % push inside a shot, 2D cards,
// word-by-word captions. Every cut sits 0-3 frames before the word it shows (times from audio/medieval/words.json).
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import words from "../../../audio/medieval/words.json";
import { Puppet, Expr, Look } from "./Puppet";
import { buildCards, Captions, useCaptionFont, Word } from "./Legenda";
import {
  CAST, Pig, Rat, Phone, Coin, Glove, Parchment, Scribble, Seal, Cradle, Square, Bedroom, Court, Bench, Dock, Card,
  FrancePath, proj, P, W, H,
} from "./art";

export const FPS = 30;
export const MEDIEVAL_FRAMES = 1485;

type ShotProps = { t: number; f: number; p: number; T: number };
type Shot = { a: number; C: React.FC<ShotProps>; push?: [number, number, number]; flash?: boolean };
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const blinkAt = (f: number, seed: number) => (f + seed * 37) % (52 + (seed % 3) * 17) < 3;
const BIG = (s: string) => ({ fontFamily: "'Bebas Neue'", fontSize: s, letterSpacing: 2 } as React.CSSProperties);

// a puppet that keeps blinking and breathing
const Pup: React.FC<{ k: string; f: number; x: number; y: number; s?: number; e?: Expr; pose?: object; flip?: boolean; seed?: number; prop?: React.ReactNode; look?: Look; closed?: boolean }> =
  ({ k, f, x, y, s = 1, e = "neutro", pose = {}, flip, seed = 1, prop, look, closed }) => (
    <Puppet look={look ?? CAST[k]} expr={e} x={x} y={y} scale={s} flip={flip} blink={closed || blinkAt(f, seed)} prop={prop}
      pose={{ bob: Math.sin(f / 9 + seed) * 3, ...pose }} />
  );
const Crowd: React.FC<{ f: number; y: number; s: number; xs?: number[]; e?: Expr; keys?: string[] }> = ({ f, y, s, xs = [80, 300, 520, 760, 990], e = "neutro", keys = ["camponesB", "camponesA", "camponesE", "camponesD", "camponesC"] }) => (
  <>{xs.map((x, i) => <Pup key={i} k={keys[i % keys.length]} f={f} x={x} y={y + (i % 2) * 30} s={s} e={e} seed={i + 3} flip={x > 540} />)}</>
);
const Dark: React.FC<{ o: number; c?: string }> = ({ o, c = "#1a1030" }) => <rect width={W} height={H} fill={c} opacity={o} style={{ mixBlendMode: "multiply" }} />;

// ---------------------------------------------------------------- shots
const SHOTS: Shot[] = [
  // 1 "André piscou..." — asleep on the couch, TV light
  { a: 0, push: [540, 760, 0.04], C: ({ f, t }) => (<><Bedroom />
    <Pup k="andre" f={f} x={540} y={2380} s={1.9} e="neutro" closed={t < 0.62 || (t > 0.62 && t < 0.72)} pose={{ head: -8 }} />
    <rect width={W} height={H} fill="#7fc8ff" opacity={0.08} /></>) },
  // 2 "...e acordou" — the square, André scared (white flash on the cut)
  { a: 1.22, flash: true, push: [540, 700, 0.05], C: ({ f }) => (<><Square blur={6} horizon={1500} />
    <Pup k="andre" f={f} x={540} y={2420} s={1.95} e="susto" pose={{ armL: [40, 60], armR: [40, 60] }} /></>) },
  // 3 "em 1386" — year counter rolling back
  { a: 1.86, C: ({ t }) => {
    const y = Math.round(2026 - 640 * ease(cl((t - 0.1) / 1.0)));
    return (<><rect width={W} height={H} fill="#0e252c" /><Card pop={cl(t * 4)}>
      <text x={450} y={250} textAnchor="middle" fill="#d9a441" style={BIG("70px")}>ANO</text>
      <text x={450} y={560} textAnchor="middle" fill="#fff" style={BIG("300px")}>{y}</text>
      <rect x={150} y={640} width={600} height={24} rx={12} fill="#0b2026" />
      <rect x={150} y={640} width={600 * (1 - ease(cl((t - 0.1) / 1.0)))} height={24} rx={12} fill="#F5B935" />
    </Card></>);
  } },
  // 4 "França. Uma cidade chamada Falaise." — map card
  { a: 3.9, C: ({ t, f }) => {
    const [fx, fy] = proj(-0.2, 48.9), [px, py] = proj(2.35, 48.86), on = cl((t - 1.45) * 4);
    return (<><rect width={W} height={H} fill="#0e252c" /><Card pop={cl(t * 4)}>
      <g transform="translate(70,40) scale(0.86)">
        <path d={FrancePath()} fill="#3e7a6a" stroke="#cfe3d6" strokeWidth={5} strokeLinejoin="round" />
        <circle cx={px} cy={py} r={12} fill="#cfe3d6" />
        <text x={px + 22} y={py + 12} fill="#cfe3d6" style={BIG("44px")}>PARIS</text>
        <circle cx={fx} cy={fy} r={30 + 16 * Math.sin(f / 4) * on} fill="#F5B935" opacity={0.3 * on} />
        <circle cx={fx} cy={fy} r={18 * on} fill="#F5B935" stroke="#7a5a10" strokeWidth={4} />
        <text x={fx - 10} y={fy - 40} textAnchor="middle" fill="#F5B935" opacity={on} style={BIG("64px")}>FALAISE</text>
      </g></Card></>);
  } },
  // 5 "A praça tava lotada." — wide square, crowd
  { a: 6.25, push: [540, 1300, 0.03], C: ({ f }) => (<><Square />
    <Crowd f={f} y={1560} s={0.5} xs={[120, 260, 420, 640, 800, 950]} />
    <Crowd f={f} y={1900} s={0.72} xs={[60, 330, 700, 1010]} keys={["camponesE", "camponesD", "camponesB", "camponesA"]} /></>) },
  // 6 "No banco dos réus..." — André in the crowd, doubtful
  { a: 8.06, push: [540, 760, 0.04], C: ({ f }) => (<><Court blur={7} />
    <Pup k="camponesD" f={f} x={120} y={2300} s={1.5} e="neutro" seed={5} />
    <Pup k="andre" f={f} x={600} y={2400} s={1.85} e="duvida" pose={{ head: -6 }} /></>) },
  // 7 "...uma porca." — the sow in the dock
  { a: 9.4, push: [540, 900, 0.05], C: ({ f }) => (<><Court blur={5} />
    <Pig x={540} y={1500} s={1.25} expr="neutro" blink={blinkAt(f, 2)} />
    <Dock x={540} y={1240} w={900} h={700} /></>) },
  // 8 "Isso aconteceu de verdade." — the record, stamped
  { a: 10.3, C: ({ t }) => {
    const st = cl((t - 1.15) * 6), sc = 1 + 1.4 * (1 - st);
    return (<><rect width={W} height={H} fill="#2a1c14" /><g transform="translate(540,780) rotate(-2)">
      <Parchment w={760} h={860}>
        <text x={0} y={-300} textAnchor="middle" fill="#5a3a22" style={BIG("80px")}>FALAISE · 1386</text>
        <Scribble x={-300} y={-200} w={600} rows={9} gap={52} draw={cl(t / 1.2)} />
      </Parchment>
      {t > 1.1 && <g transform={`translate(120,260) rotate(-12) scale(${sc})`} opacity={st}>
        <rect x={-230} y={-70} width={460} height={140} rx={14} fill="none" stroke="#c0302a" strokeWidth={12} />
        <text x={0} y={42} textAnchor="middle" fill="#c0302a" style={BIG("120px")}>FATO REAL</text></g>}
    </g></>);
  } },
  // 9 "Ela tinha atacado um bebê." — an empty cradle in the dark (nothing graphic)
  { a: 12.4, push: [540, 900, 0.05], C: ({ t }) => (<><rect width={W} height={H} fill="#4a3e50" />
    <rect x={0} y={1150} width={W} height={770} fill="#2c2430" />
    <path d="M760 0 L1080 0 L900 1150 L380 1150z" fill="#e8d8b0" opacity={0.12} />
    <ellipse cx={540} cy={1060} rx={420} ry={90} fill="#e8d8b0" opacity={0.1} />
    <Cradle x={540} y={1120} s={1.3} rock={Math.sin(t * 2.2) * 2.5} /></>) },
  // 10 "E naquela época, bicho que fazia mal..." — a pig loose in the street, people pointing
  { a: 14.32, push: [540, 1300, 0.03], C: ({ f, t }) => (<><Square horizon={1150} />
    <Pig x={380 + t * 40} y={1640} s={0.6} expr="neutro" blink={blinkAt(f, 4)} walk={t * 1.6} />
    <Pup k="camponesB" f={f} x={860} y={1900} s={0.85} e="bravo" flip pose={{ armR: [95, 0] }} seed={6} />
    <Pup k="camponesA" f={f} x={140} y={1960} s={0.8} e="bravo" pose={{ armR: [80, 20] }} seed={7} /></>) },
  // 11 "...ia pro tribunal." — wide courtroom
  { a: 15.4, push: [540, 900, 0.03], C: ({ f }) => (<><Court />
    <Pup k="juiz" f={f} x={540} y={1180} s={0.62} e="fechado" seed={2} />
    <Bench x={540} y={880} w={700} h={320} />
    <Pig x={300} y={1600} s={0.55} blink={blinkAt(f, 3)} />
    <Dock x={300} y={1470} w={420} h={200} />
    <Crowd f={f} y={2080} s={0.75} xs={[640, 860, 1060]} keys={["camponesC", "camponesE", "camponesA"]} /></>) },
  // 12 "Com juiz."
  { a: 17.36, push: [540, 760, 0.05], C: ({ f }) => (<><Court blur={7} />
    <Pup k="juiz" f={f} x={540} y={2380} s={1.9} e="bravo" seed={2} />
    <Bench x={540} y={1560} w={1300} h={500} /></>) },
  // 13 "Com sentença." — the scroll gets sealed
  { a: 18.32, C: ({ t }) => {
    const d = cl((t - 0.3) * 5), sy = -300 * (1 - d) ** 2;
    return (<><rect width={W} height={H} fill="#5a3c26" /><g transform="translate(540,820)">
      <Parchment w={820} h={980}><Scribble x={-320} y={-360} w={640} rows={11} gap={50} seed={4} /></Parchment>
      <g transform={`translate(160,${330 + sy}) scale(${1 + 0.3 * (1 - d)})`}><Seal x={0} y={0} s={1.3} /></g></g></>);
  } },
  // 14 "Com carrasco."
  { a: 19.66, push: [540, 760, 0.05], C: ({ f }) => (<><Court blur={8} /><Dark o={0.35} c="#3a2040" />
    <Pup k="carrasco" f={f} x={540} y={2380} s={1.9} e="fechado" seed={8} pose={{ armL: [10, 70], armR: [10, 70] }} /></>) },
  // 15 "André tirou o celular pra filmar."
  { a: 21.08, push: [600, 800, 0.04], C: ({ f, t }) => (<><Court blur={7} />
    <Pup k="andre" f={f} x={480} y={2300} s={1.7} e="feliz" seed={1}
      pose={{ armR: [70 + 60 * ease(cl(t * 2.5)), 70 - 50 * ease(cl(t * 2.5))] }} prop={<Phone s={1.2} glow={1} />} /></>) },
  // 16 "Sem sinal." — phone screen
  { a: 23.24, C: ({ f }) => (<><rect width={W} height={H} fill="#141820" />
    <g transform="translate(540,920)">
      <rect x={-330} y={-640} width={660} height={1280} rx={80} fill="#24262c" stroke="#0e0f12" strokeWidth={10} />
      <rect x={-300} y={-600} width={600} height={1200} rx={56} fill="#1f5f86" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={-90 + i * 50} y={-470 - i * 30} width={36} height={60 + i * 30} rx={6} fill="#ffffff" opacity={0.22} />)}
      <path d="M-120 -300 l240 240 M120 -300 l-240 240" stroke="#ff5a4e" strokeWidth={26} strokeLinecap="round" opacity={0.5 + 0.5 * Math.round((Math.sin(f / 3) + 1) / 2)} />
      <text x={0} y={180} textAnchor="middle" fill="#fff" style={BIG("110px")}>SEM SERVIÇO</text>
      <text x={0} y={290} textAnchor="middle" fill="#bfe6ff" style={BIG("60px")}>ANO 1386</text>
    </g></>) },
  // 17 "Sabe por que ninguém achava estranho?" — the crowd, calm, one eating bread
  { a: 24.58, push: [540, 900, 0.04], C: ({ f }) => (<><Square blur={5} horizon={1300} />
    <Pup k="camponesE" f={f} x={160} y={2150} s={1.15} e="feliz" seed={3} />
    <Pup k="camponesA" f={f} x={540} y={2250} s={1.25} e="neutro" seed={4} pose={{ armR: [80, 70] }}
      prop={<g transform="translate(10,-10)"><ellipse rx={50} ry={36} fill="#c98a4a" stroke="#7a4e22" strokeWidth={3} /><path d="M-30 -10 q10 -8 20 0 M0 -14 q10 -8 20 0" stroke="#7a4e22" strokeWidth={3} fill="none" /></g>} />
    <Pup k="camponesB" f={f} x={920} y={2150} s={1.15} e="neutro" flip seed={5} /></>) },
  // 18 "A lei tratava animal igual gente." — balance card
  { a: 26.92, C: ({ t, f }) => {
    const ang = 14 * Math.cos(t * 5) * Math.exp(-t * 1.4);
    return (<><rect width={W} height={H} fill="#0e252c" /><Card pop={cl(t * 4)}>
      <g transform="translate(450,250)">
        <path d="M0 0 v460 M-120 470 h240" stroke="#d9a441" strokeWidth={22} strokeLinecap="round" />
        <circle r={26} fill="#d9a441" />
        <g transform={`rotate(${ang})`}>
          <path d="M-330 0 h660" stroke="#d9a441" strokeWidth={16} strokeLinecap="round" />
          {[-330, 330].map((x, i) => (<g key={x} transform={`translate(${x},0) rotate(${-ang})`}>
            <path d="M0 0 l-110 200 M0 0 l110 200" stroke="#cfe3d6" strokeWidth={4} />
            <path d="M-130 200 h260 q-20 50 -130 50 q-110 0 -130 -50z" fill="#d9a441" stroke="#8a6420" strokeWidth={4} />
            {i === 0 ? <Pig x={0} y={196} s={0.26} blink={blinkAt(f, 2)} /> : <Pup k="camponesC" f={f} x={0} y={198} s={0.22} e="neutro" seed={9} />}
          </g>))}
        </g>
      </g></Card></>);
  } },
  // 19 "Fez o dano, responde por ele." — cause → consequence chain
  { a: 29.13, C: ({ t, f }) => {
    const a1 = cl(t * 4), a2 = cl((t - 0.75) * 4), ar = cl((t - 0.45) * 3);
    return (<><rect width={W} height={H} fill="#0e252c" /><Card pop={cl(t * 4)}>
      <g transform="translate(230,400)" opacity={a1}>
        <circle r={170} fill="#0b2026" stroke="#c0302a" strokeWidth={10} />
        <path d="M-60 -90 l40 70 l-50 40 l70 90" fill="none" stroke="#ff7a5e" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        <text x={0} y={250} textAnchor="middle" fill="#ff9a7e" style={BIG("70px")}>DANO</text></g>
      <path d={`M420 400 h${80 * ar}`} stroke="#F5B935" strokeWidth={20} strokeLinecap="round" />
      {ar > 0.9 && <path d="M500 360 l50 40 l-50 40z" fill="#F5B935" />}
      <g transform="translate(680,400)" opacity={a2}>
        <circle r={170} fill="#0b2026" stroke="#F5B935" strokeWidth={10} />
        <g transform="translate(0,150) scale(0.3)"><Puppet look={CAST.juiz} expr="bravo" x={0} y={0} blink={blinkAt(f, 2)} /></g>
        <text x={0} y={250} textAnchor="middle" fill="#F5B935" style={BIG("70px")}>TRIBUNAL</text></g>
    </Card></>);
  } },
  // 20 "O carrasco recebeu pelo serviço..." — coins into the hand
  { a: 31.3, push: [540, 1100, 0.04], C: ({ t }) => (<><Court blur={10} /><Dark o={0.3} c="#3a2040" />
    <g transform="translate(540,1080)">
      <P d="M-560 160 l60 -170 h300 l-20 190z" c="#3a3236" />
      <P d="M-260 -20 q-40 -100 60 -120 h260 q60 0 60 50 q0 50 -60 52 h-60 q20 70 -60 110 q-90 40 -200 -10z" c="#e2a882" />
      {[0, 1, 2, 3].map((i) => <P key={i} d={`M40 ${-96 + i * 38} h${190 - i * 22} q22 0 22 17 q0 17 -22 17 h${-190 + i * 22}z`} c="#e2a882" />)}
      <P d="M-60 -110 q40 -70 110 -50 q30 14 10 40 q-30 20 -70 26z" c="#d9997a" />
    </g>
    {[0, 1, 2, 3, 4].map((i) => {
      const tt = t - 0.25 - i * 0.28, y = tt < 0 ? -200 : Math.min(990 - i * 16, -200 + 1800 * tt * tt * 2.2);
      return <Coin key={i} x={480 + (i % 3) * 50 - 40} y={y} rot={y >= 990 - i * 16 ? 90 : tt * 400} r={44} />;
    })}</>) },
  // 21 "...e ganhou luvas novas." — item card
  { a: 33.3, C: ({ t }) => (<><rect width={W} height={H} fill="#0e252c" /><Card pop={cl(t * 4)} bg="#2a1f3a">
    <text x={450} y={130} textAnchor="middle" fill="#d9a441" style={BIG("64px")}>ITEM NOVO</text>
    <g transform={`translate(450,${420 + Math.sin(t * 4) * 10}) rotate(${Math.sin(t * 2) * 4})`}><circle r={230} fill="#F5B935" opacity={0.12} />
      <Glove x={-80} y={-40} s={0.9} flip /><Glove x={80} y={-20} s={0.9} /></g>
    <text x={450} y={720} textAnchor="middle" fill="#fff" style={BIG("110px")}>LUVAS NOVAS</text></Card></>) },
  // 22 "Tá no recibo." — the receipt
  { a: 34.76, push: [540, 860, 0.05], C: () => (<><rect width={W} height={H} fill="#2a1c14" /><g transform="translate(540,880) rotate(3)">
    <Parchment w={820} h={1000}>
      <text x={0} y={-370} textAnchor="middle" fill="#5a3a22" style={BIG("74px")}>RECIBO · 9 JAN 1386</text>
      <Scribble x={-320} y={-280} w={640} rows={6} gap={52} seed={7} />
      <g opacity={0.85}><Glove x={-150} y={180} s={0.55} c="#a8845a" /></g>
      <Coin x={150} y={160} r={56} />
      <path d="M40 380 q40 -60 80 0 q40 60 80 -10 q30 -40 60 10" stroke="#5a3a22" strokeWidth={6} fill="none" strokeLinecap="round" />
    </Parchment></g></>) },
  // 23 "E não parou aí." — André close
  { a: 36.18, push: [540, 760, 0.05], C: ({ f, t }) => (<><Court blur={8} />
    <Pup k="andre" f={f} x={540} y={2380} s={1.9} e={t < 0.5 ? "duvida" : "susto"} pose={{ head: 4 }} /></>) },
  // 24 "Mais tarde, uns ratos foram processados..."
  { a: 37.38, push: [540, 1250, 0.04], C: ({ f, t }) => (<><Court blur={4} />
    <text x={540} y={760} textAnchor="middle" fill="#fff" stroke="#000" strokeWidth={10} paintOrder="stroke" opacity={cl(t * 3)} style={BIG("120px")}>ANOS 1500</text>
    {[200, 370, 540, 710, 880].map((x, i) => <Rat key={x} x={x} y={1420 + (i % 2) * 20} s={1.3} blink={blinkAt(f, i)} expr={i === 2 ? "susto" : "neutro"} tilt={Math.sin(f / 8 + i) * 3} />)}
    <Dock x={540} y={1300} w={1040} h={700} /></>) },
  // 25 "...e ganharam advogado." — the lawyer for the rats
  { a: 39.66, push: [540, 900, 0.04], C: ({ f, t }) => (<><Court blur={6} />
    <Pup k="advogado" f={f} x={700} y={2100} s={1.4} e="feliz" seed={4} pose={{ armR: [100 + 30 * ease(cl(t * 3)), 20] }} />
    {[140, 330].map((x, i) => <Rat key={x} x={x} y={1700 + i * 30} s={0.9} expr="feliz" blink={blinkAt(f, i + 2)} />)}
    <Dock x={240} y={1600} w={520} h={400} /></>) },
  // 26 "Aí o juiz olhou pro André."
  { a: 41.46, push: [540, 760, 0.05], C: ({ f, t }) => (<><Court blur={7} />
    <Pup k="juiz" f={f} x={540} y={2380} s={1.9} e={t > 0.55 ? "duvida" : "fechado"} seed={2} pose={{ head: -12 * ease(cl((t - 0.4) * 3)) }} />
    <Bench x={540} y={1560} w={1300} h={500} /></>) },
  // 27 "Pra roupa estranha." — André head to toe, the crowd staring
  { a: 43.32, push: [540, 1300, 0.04], C: ({ f }) => (<><Court blur={4} />
    <Crowd f={f} y={1650} s={0.6} xs={[90, 250, 830, 990]} e="duvida" />
    <Pup k="andre" f={f} x={540} y={1860} s={1.0} e="susto" /></>) },
  // 28 "Pra caixinha brilhando na mão dele." — the glowing phone, close
  { a: 44.62, push: [540, 1000, 0.06], C: ({ f, t }) => (<><Court blur={12} /><Dark o={0.45} c="#2a2040" />
    <g transform="translate(540,1080)">
      <circle r={420 + 30 * Math.sin(t * 6)} fill="#bfe6ff" opacity={0.18} />
      <P d="M-330 760 l40 -330 h260 l-20 330z" c="#8d9099" />
      <P d="M-230 460 q-30 -200 20 -330 q60 -60 160 -40 q120 30 120 170 q0 120 -60 200z" c={CAST.andre.skin} />
      <g transform="translate(-10,-120)">
        <rect x={-180} y={-330} width={360} height={660} rx={50} fill="#24262c" stroke="#0e0f12" strokeWidth={8} />
        <rect x={-160} y={-305} width={320} height={610} rx={34} fill="#6aa0c8" opacity={0.75 + 0.25 * Math.sin(f / 4)} />
        <circle cx={-110} cy={-250} r={16} fill="#ff3b30" opacity={Math.round((Math.sin(f / 5) + 1) / 2)} />
        <text x={-80} y={-236} fill="#fff" style={BIG("44px")}>REC</text>
        <circle cx={0} cy={240} r={44} fill="none" stroke="#fff" strokeWidth={8} /><circle cx={0} cy={240} r={30} fill="#ff3b30" />
      </g>
      {[0, 1, 2].map((i) => <P key={i} d={`M-200 ${-40 + i * 90} h70 q30 0 30 34 q0 34 -30 34 h-70z`} c={CAST.andre.skin} />)}
      <P d="M170 120 q60 -10 60 40 q0 40 -60 44 h-20z" c={CAST.andre.skin} />
    </g></>) },
  // 29 "Próximo..." — the judge points, low angle
  { a: 47.12, push: [540, 760, 0.06], C: ({ f }) => (<><Court blur={6} />
    <Pup k="juiz" f={f} x={420} y={2300} s={1.75} e="bravo" seed={2} pose={{ armR: [92, 0], lean: -3 }} /></>) },
  // 30 "...réu." — André, terrified
  { a: 47.62, push: [540, 760, 0.12], C: ({ f }) => (<><Court blur={9} />
    <Pup k="andre" f={f} x={540} y={2420} s={2.0} e="susto" pose={{ armL: [30, 80], armR: [30, 80] }} /></>) },
  // end card
  { a: 48.6, C: ({ t, f }) => (<><rect width={W} height={H} fill="#0e252c" />
    <g transform={`translate(540,880) scale(${0.9 + 0.1 * ease(cl(t * 3))})`}>
      <text x={0} y={-80} textAnchor="middle" fill="#fff" style={BIG("150px")}>ANDRÉ NA</text>
      <text x={0} y={80} textAnchor="middle" fill="#F5B935" style={BIG("150px")}>IDADE MÉDIA</text>
      <text x={0} y={220} textAnchor="middle" fill="#cfe3d6" opacity={cl((t - 0.3) * 3)} style={BIG("80px")}>EP. 2 EM BREVE</text>
    </g>
    <Pig x={180} y={1700} s={0.45} expr="feliz" blink={blinkAt(f, 1)} />
    <Pup k="andre" f={f} x={860} y={1780} s={0.6} e="susto" flip /></>) },
];

const KEYS = new Set(["1386", "FALAISE", "LOTADA", "PORCA", "VERDADE", "BEBÊ", "TRIBUNAL", "JUIZ", "SENTENÇA", "CARRASCO", "CELULAR", "SINAL",
  "ESTRANHO", "GENTE", "DANO", "LUVAS", "RECIBO", "RATOS", "ADVOGADO", "ANDRÉ", "ROUPA", "CAIXINHA", "RÉU"]);
// captions go up where the action sits low in frame or on the cards' bottom half
const TOP: [number, number][] = [[6.25, 8.0], [9.4, 10.3], [14.32, 17.3], [37.38, 41.4], [43.32, 44.6]];
export const CARDS = buildCards((words as { words: Word[] }).words.map((w) => ({ ...w, w: w.w.replace(/\.\.\.$/, "") })), KEYS, TOP);

export const MedievalShort: React.FC<{ silent?: boolean }> = ({ silent }) => {
  useCaptionFont();
  const f = useCurrentFrame(), t = f / FPS;
  let i = SHOTS.length - 1;
  while (i > 0 && SHOTS[i].a > t) i--;
  const s = SHOTS[i], b = SHOTS[i + 1]?.a ?? MEDIEVAL_FRAMES / FPS, lt = t - s.a, p = lt / (b - s.a);
  const [px, py, amt] = s.push ?? [540, 960, 0.025];
  const k = 1 + amt * ease(p) * 0.6 + amt * p * 0.4;
  const flash = s.flash ? cl(1 - lt * 6) : 0;
  const endFade = cl((t - (MEDIEVAL_FRAMES / FPS - 0.35)) / 0.35);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {!silent && <Audio src={staticFile("medieval_mix.wav")} />}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${px},${py}) scale(${k}) translate(${-px},${-py})`}>
          <s.C t={lt} f={f} p={p} T={t} />
        </g>
        {/* soft vignette */}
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
