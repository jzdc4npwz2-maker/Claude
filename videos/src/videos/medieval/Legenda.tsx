// Word-by-word narration captions (the "reference engine" style): 1-3 words per card, CAPS, condensed heavy font,
// white with thick black stroke, one keyword per sentence in gold. Reusable: give it words.json + a keyword set.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, OffthreadVideo } from "remotion";

export type Word = { w: string; s: number; e: number };
export type Card = { a: number; b: number; text: string; top: boolean };
export const YEL = "#F5B935";
const SMALL = new Set(["O", "A", "E", "UM", "UMA", "DE", "DA", "DO", "NO", "NA", "PRA", "PRO", "QUE", "OS", "AS", "EM", "DAS", "DOS", "AOS", "COM", "TE", "LÁ", "É"]);
const bare = (s: string) => s.toUpperCase().replace(/[.,:?!;"]/g, "");

export const buildCards = (words: Word[], keys: Set<string>, topRanges: [number, number][] = []): Card[] => {
  const cards: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1], len = cur.map((x) => x.w).join(" ").length;
    const punct = /[.,:?!;]$/.test(w.w), gap = next ? next.s - w.e : 9;
    const nextSmall = next && SMALL.has(bare(next.w));
    if (!next || punct || gap > 0.25 || cur.length >= 3 || (len >= 12 && !SMALL.has(bare(w.w))) || (cur.length === 2 && nextSmall && len >= 8)) { cards.push(cur); cur = []; }
  });
  return cards.map((c, i) => {
    const a = c[0].s - 0.04, nx = cards[i + 1]?.[0].s ?? c[c.length - 1].e + 0.6;
    const b = Math.min(nx - 0.04, c[c.length - 1].e + 0.55);
    const text = c.map((w) => (keys.has(bare(w.w)) ? `*${w.w.toUpperCase()}*` : w.w.toUpperCase())).join(" ");
    return { a, b, text, top: topRanges.some(([x, y]) => a >= x && a < y) };
  });
};

const Words: React.FC<{ text: string }> = ({ text }) => (
  <>{text.split(/(\*[^*]+\*)/).filter(Boolean).map((p, i) => (p.startsWith("*")
    ? <span key={i} style={{ color: YEL }}>{p.slice(1, -1)}</span> : <span key={i} style={{ color: "#fff" }}>{p}</span>))}</>
);

export const useCaptionFont = () => {
  const [h] = useState(() => delayRender("caption-font"));
  useEffect(() => {
    const ff = new FontFace("Bebas Neue", `url(${staticFile("fonts/BebasNeue-Regular.ttf")})`);
    ff.load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
};

export const Captions: React.FC<{ cards: Card[]; fps: number; size?: number }> = ({ cards, fps, size = 118 }) => {
  const f = useCurrentFrame(), t = f / fps, c = cards.find((l) => t >= l.a && t < l.b);
  if (!c) return null;
  const k = Math.min(1, Math.max(0, (t - c.a) * fps / 4));
  const sc = 0.82 + 0.18 * (1 - (1 - k) ** 3) + 0.04 * Math.sin(k * Math.PI);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: c.top ? 300 : 1250, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: "'Bebas Neue'", fontSize: size, lineHeight: 1.0, letterSpacing: 2, textAlign: "center",
        WebkitTextStroke: "14px #000", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,.55)", transform: `scale(${sc})` }}>
        <Words text={c.text} />
      </div>
    </div>
  );
};

// Burn captions over an already-rendered video (no 3D re-render needed).
export const CaptionOver: React.FC<{ src: string; cards: Card[]; fps: number }> = ({ src, cards, fps }) => {
  useCaptionFont();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OffthreadVideo src={staticFile(src)} />
      <Captions cards={cards} fps={fps} />
    </AbsoluteFill>
  );
};
