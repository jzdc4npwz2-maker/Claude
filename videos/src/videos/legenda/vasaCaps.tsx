import React from "react";
import words from "../../../audio/vasa/words.json";
import { buildCards, CaptionOver, Word } from "./Legenda";

const KEYS = new Set(["VINTE", "MINUTOS", "1628", "ESTOCOLMO", "VASA", "CANHÕES", "TESTE", "TRINTA", "TERCEIRA", "PARAR",
  "BRISA", "JANELAS", "FUNDO", "QUÊ", "CIMA", "EMBAIXO", "GELADEIRA", "AZAR", "SORTE", "BÁLTICO", "SAL", "VERME",
  "INTEIRO", "MUSEU", "ESCANDINÁVIA", "PODEROSO", "SESSENTA", "MIL", "TREZENTOS"]);
// captions go to the top third where the bottom of the frame carries the action (crowd, splashes, museum floor)
export const VASA_CARDS = buildCards((words as { words: Word[] }).words, KEYS, []);
export const VASA_CAP_FRAMES = 1426;
export const VasaCaptioned: React.FC = () => <CaptionOver src="vasa_final.mp4" cards={VASA_CARDS} fps={30} />;
