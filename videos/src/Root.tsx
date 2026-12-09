import React from "react";
import { Composition } from "remotion";
import { NoNavio0, NoNavio1, NoNavio2 } from "./videos/boneco/NoNavio";
import { ElencoSheet } from "./videos/boneco/Elenco";
import { VasaCaptioned, VASA_CAP_FRAMES } from "./videos/legenda/vasaCaps";
import { PisaShort, PISA_FRAMES } from "./videos/pisa/Pisa";
import { EscudeiroShort, EscudeiroBG, ESC_FRAMES } from "./videos/escudeiro/Escudeiro";
import { VasaShort, VASA_FRAMES } from "./videos/vasa/Vasa";
import { CoroaShort, CoroaBG, COROA_FRAMES } from "./videos/coroa/Coroa";
import { LivroShort, LIVRO_FRAMES } from "./videos/livro/Livro";
import { LivroCapa } from "./videos/livro/Capa";
import { MedievalShort, MEDIEVAL_FRAMES } from "./videos/medieval/Medieval";
import { DiarioShort, DiarioBG, DIARIO_FRAMES } from "./videos/diario/Diario";
// Cada desenho novo: copie templates/pisa/ para src/videos/<nome>/, renomeie e registre aqui.
export const Root: React.FC = () => (
  <>
    <Composition id="PisaShort" component={PisaShort} durationInFrames={PISA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EscudeiroEp1" component={EscudeiroShort} durationInFrames={ESC_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EscudeiroBG" component={EscudeiroBG} durationInFrames={ESC_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CoroaP1" component={CoroaShort} durationInFrames={COROA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="CoroaBG" component={CoroaBG} durationInFrames={COROA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DiarioD1" component={DiarioShort} durationInFrames={DIARIO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="DiarioBG" component={DiarioBG} durationInFrames={DIARIO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="VasaLegendado" component={VasaCaptioned} durationInFrames={VASA_CAP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Elenco" component={ElencoSheet} durationInFrames={90} fps={30} width={1080} height={1920} />
    <Composition id="NoNavio0" component={NoNavio0} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="NoNavio1" component={NoNavio1} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="NoNavio2" component={NoNavio2} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="VasaShort" component={VasaShort} durationInFrames={VASA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MedievalEp1" component={MedievalShort} durationInFrames={MEDIEVAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LivroEp1" component={LivroShort} durationInFrames={LIVRO_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LivroEp1Capa" component={LivroCapa} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
