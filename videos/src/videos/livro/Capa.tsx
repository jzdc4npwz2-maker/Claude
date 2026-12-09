// Cover (thumbnail) for Livro -1 Ep. 1: André in the coffin, a big -1 book and the title.
import React from "react";
import { AbsoluteFill, Freeze } from "remotion";
import { LivroShort } from "./Livro";
import { Book } from "./art";
import { useCaptionFont } from "../medieval/Legenda";

const T: React.FC<{ y: number; size: number; children: React.ReactNode }> = ({ y, size, children }) => (
  <div style={{ position: "absolute", top: y, width: "100%", textAlign: "center", fontFamily: "'Bebas Neue'", fontSize: size, lineHeight: 1,
    letterSpacing: 3, color: "#fff", WebkitTextStroke: "18px #000", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(0,0,0,.55)" }}>{children}</div>
);

export const LivroCapa: React.FC = () => {
  useCaptionFont();
  return (
    <AbsoluteFill>
      <Freeze frame={20}><LivroShort silent /></Freeze>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs><linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0.75} /><stop offset="0.42" stopColor="#000" stopOpacity={0} /></linearGradient></defs>
        <rect width={1080} height={1920} fill="url(#top)" />
        <Book x={820} y={1390} s={0.78} rot={10} glow={1.6} />
      </svg>
      <T y={330} size={150}>ELE MORREU</T>
      <T y={480} size={110}>E GANHOU O LIVRO <span style={{ color: "#5ad0ff" }}>-1</span></T>
    </AbsoluteFill>
  );
};
