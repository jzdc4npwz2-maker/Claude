# Modelo de personagem "André 2.0"

O boneco vetorial chapado aprovado em dezembro de 2026, no estilo dos vídeos de referência (só o estilo: os personagens
são nossos). Ele substitui o boneco antigo de cabeça de feijão (`toon.ts`).

`referencia.jpg` mostra a folha de elenco e os bonecos no cais do Vasa.

## Arquivos
- `Puppet.tsx`: o boneco. `<Puppet look={...} pose={...} expr="bravo" x y scale flip blink />` dentro de um `<svg>` de 1080x1920.
  A origem fica entre os pés. Com `scale` 1, o boneco mede cerca de 1.000 px de altura.
- `Elenco.tsx`: exemplo de elenco (`CAST`: operário, policial, menino, senhora, engenheiro) e a folha de elenco (composição `Elenco`).
- `NoNavio.tsx`: os bonecos sobre um quadro 3D já renderizado (teste de mistura 2D + 3D).
- `Legenda.tsx`: legenda palavra a palavra no estilo das referências (`buildCards(words, KEYS)`, `<Captions>`, `<CaptionOver>`).

## Regras do traço (não mudar sem aprovação)
- **Proporção:** a cabeça tem cerca de 1/5 da altura, retângulo bem arredondado de 164x182 com orelhas.
- **Rosto:**
  - olhos de pontinho escuro (#3a2618);
  - sobrancelhas grossas de 30x8 px, que carregam a expressão;
  - boca de um traço;
  - bochechas rosadas (#f08f86, opacidade 0,42);
  - nariz de um traço só.
- **Corpo de "boneco de papel":**
  - tronco reto;
  - **quadril na cor da calça ligando as pernas ao tronco**;
  - braços em 2 segmentos (ombro e cotovelo) com mão redonda;
  - pernas de 78 px.
- **Pés de frente:** bico redondo, sola mais escura e brilho no bico.
- **Pintura:**
  - cor chapada, com uma faixa de sombra só do lado direito (cada cor escurecida 13 % a 18 %);
  - contorno de 3,2 px na própria cor escurecida 38 %, **nunca preto**.
- **Expressões:** neutro, bravo, susto, feliz, triste, duvida e fechado. `blink` pisca.
- **Peças:**
  - chapéus: bone, coco, capacete, cartola e lenco;
  - cabelo: curto, coque, careca, longo e topete;
  - barba: bigode ou barba;
  - roupa: vest (colete), coat (casaco), apron (avental) e belt (cinto).

## Como usar num vídeo novo
1. Copie `Puppet.tsx` (e `Legenda.tsx`) para `src/videos/<nome>/`.
2. Monte o `CAST` da história com roupa da época, criando personagens novos a cada história.
3. Desenhe os bonecos numa camada `<svg>` por cima do canvas 3D, ou num cenário 2D. Num render de verdade, tire os
   bonecos antigos da cena 3D e aplique a mesma luz e o mesmo desfoque de fundo do plano.
4. Siga o motor em `canal/estudo/motor.md`: um plano a cada cerca de 1,8 s, legenda palavra a palavra, cartões 2D,
   pausas na narração e música 18 dB abaixo da voz.
- `fonts/BebasNeue-Regular.ttf` (licença OFL): copie para `videos/public/fonts/`, porque a legenda carrega a fonte de lá.
