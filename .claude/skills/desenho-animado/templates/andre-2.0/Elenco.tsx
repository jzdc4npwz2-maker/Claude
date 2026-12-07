import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Puppet, Look, Expr } from "./Puppet";

// original cast for the Boston molasses story (1919)
export const CAST: Record<string, Look> = {
  operario: { skin: "#f1c29a", hair: "#4a3020", hairStyle: "curto", shirt: "#7c8fa6", pants: "#5a4a3c", shoes: "#3c2c22", vest: "#6b5440", hat: "bone", hatColor: "#5c5248", beard: "bigode", belt: "#3c2c22" },
  policial: { skin: "#d9a07a", hair: "#2a1e18", hairStyle: "curto", shirt: "#2f3f66", pants: "#283656", shoes: "#1e1e24", coat: "#33467a", hat: "capacete", hatColor: "#2b3a60", belt: "#c9a24a" },
  menino: { skin: "#f4cfa8", hair: "#c4782e", hairStyle: "topete", shirt: "#e8e0cc", pants: "#5d6b4a", shoes: "#4a3426", belt: "#6b4a2e" },
  senhora: { skin: "#f3c9a4", hair: "#8a5a3a", hairStyle: "coque", shirt: "#9c4a52", pants: "#7a3a42", shoes: "#3a2a26", apron: "#efe6d2" },
  engenheiro: { skin: "#eab48c", hair: "#d8d2c6", hairStyle: "careca", shirt: "#f2ede2", pants: "#3e3a36", shoes: "#2a2420", coat: "#4a4440", hat: "coco", hatColor: "#2e2a28", beard: "barba" },
};
const ORDER: [string, Expr][] = [["operario", "neutro"], ["policial", "bravo"], ["menino", "susto"], ["senhora", "feliz"], ["engenheiro", "duvida"]];

export const ElencoSheet: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#3b2a20 0%,#6a4630 55%,#4a3022 100%)" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <rect x={0} y={1500} width={1080} height={420} fill="#3a271c" />
        <rect x={0} y={1500} width={1080} height={10} fill="#2a1c14" />
        {ORDER.slice(0, 3).map(([k, e], i) => (
          <Puppet key={k} look={CAST[k]} expr={e} x={200 + i * 340} y={880} scale={0.72} blink={f % 90 > 86}
            pose={i === 2 ? { armL: [150, 20], armR: [150, 20] } : i === 1 ? { armR: [70, 60] } : {}} />
        ))}
        {ORDER.slice(3).map(([k, e], i) => (
          <Puppet key={k} look={CAST[k]} expr={e} x={330 + i * 420} y={1700} scale={0.72}
            pose={i === 1 ? { armR: [40, 90], head: -6 } : { armR: [20, 10] }} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
