import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Puppet } from "./Puppet";
import { CAST } from "./Elenco";

// test: the new puppets standing on the quay in front of the 3D Vasa render
export const NoNavio: React.FC<{ bg: string; v: number }> = ({ bg, v }) => (
  <AbsoluteFill>
    <Img src={staticFile(bg)} style={{ width: 1080, height: 1920 }} />
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      {v === 0 && <>
        <Puppet look={CAST.senhora} expr="feliz" x={200} y={1880} scale={0.85} pose={{ armR: [120, 30] }} />
        <Puppet look={CAST.menino} expr="susto" x={560} y={1950} scale={0.95} pose={{ armL: [150, 20], armR: [150, 20] }} />
        <Puppet look={CAST.operario} expr="neutro" x={900} y={1860} scale={0.8} flip />
      </>}
      {v === 1 && <>
        <Puppet look={CAST.engenheiro} expr="duvida" x={300} y={1900} scale={1.1} pose={{ armR: [40, 90], head: -5 }} />
        <Puppet look={CAST.policial} expr="bravo" x={820} y={1820} scale={0.75} flip />
      </>}
      {v === 2 && <>
        <Puppet look={CAST.menino} expr="susto" x={260} y={1900} scale={0.9} pose={{ armL: [60, 70], armR: [60, 70] }} />
        <Puppet look={CAST.operario} expr="susto" x={560} y={1880} scale={0.85} pose={{ armR: [150, 10] }} />
        <Puppet look={CAST.senhora} expr="triste" x={870} y={1900} scale={0.88} flip pose={{ armL: [80, 90], armR: [80, 90] }} />
      </>}
    </svg>
  </AbsoluteFill>
);
export const NoNavio0: React.FC = () => <NoNavio bg="vasa_f60.png" v={0} />;
export const NoNavio1: React.FC = () => <NoNavio bg="vasa_f250.png" v={1} />;
export const NoNavio2: React.FC = () => <NoNavio bg="vasa_f700.png" v={2} />;
