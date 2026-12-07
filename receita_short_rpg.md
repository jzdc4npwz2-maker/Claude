# Receita: short de RPG com bonecos 2D em mundo 3D

## O que essa receita faz

Esta receita faz um short vertical de 60–80 s, narrado. Nele, bonecos 2D chapados lutam num mundo 3D escuro, com HUD de RPG por cima e cortes para painéis explicativos que trazem um fato de ciência real. Tudo é feito por código:

- a imagem, no Remotion + three.js;
- a voz, sintética;
- a música e os efeitos, sintetizados em Python.

Exemplo pronto: *Coroa de Ferro – Parte 2* (80 s, 1080x1920). O código está em `videos/src/videos/coroa2/`, na branch `claude/beautiful-mccarthy-9o563u`.

O estilo em cinco marcas:

- **Masmorra escura** cinza-azulada, com névoa e cristais ciano que brilham. Uma luz quente (a tocha) muda o clima.
- **Bonecos 2D de cabeça de feijão** dentro do mundo 3D, sempre virados pra câmera, com contorno ameixa.
- **Legendas** em caixa alta, 1–3 palavras por vez, com a palavra-chave em amarelo.
- **HUD de jogo**: barras de vida, nível, cartão de chefe, cartão de habilidade, cronômetro e números flutuando ("-50%", "ERROU!").
- **Painéis de explicação** em fundo azul-petróleo com grade: cartões pretos de borda dourada, medalhões numa linha dourada, contadores e medidores.

## Ingredientes

| O quê | Para quê | Como instalar |
| --- | --- | --- |
| Node 20+ e npm | Remotion, three.js, React | `npm install` na pasta `videos/` |
| ffmpeg | juntar quadros, vídeo e som | gerenciador de pacotes do sistema |
| Chromium ou Chrome | o Remotion desenha os quadros num navegador | já vem no ambiente da nuvem; no Mac use o Chrome do sistema |
| Python 3 + `kokoro-onnx`, `soundfile`, `scipy`, `numpy` | narração e som | `pip install kokoro-onnx soundfile scipy numpy` |
| Modelos Kokoro (`kokoro-v1.0.onnx`, `voices-v1.0.bin`) | voz `pm_alex` em pt-br | baixar uma vez para `~/tts_models` |
| Skill `desenho-animado` | modelos de código, valores do visual, regras | já instalada em `.claude/skills/desenho-animado/` |

Pastas de um episódio novo (troque `coroa2` pelo nome dele):

- `videos/audio/coroa2/`: `SCRIPT.md` (fatos e fontes), `script.txt`, `voice.py`, `voice.wav`, `words.json`, `coroa2_audio.py`, `mix.wav`.
- `videos/src/videos/coroa2/`: `story.ts`, `lights.ts`, `world.ts`, `toon.ts`, `cast.ts`, `panther.ts` (a fera), `sci.tsx` (painéis), `Coroa.tsx` (composição e HUD).
- `videos/scripts/`: `render_coroa2_bg.sh` e `finish_coroa2.sh`.
- `videos/out/coroa2/`: quadros e vídeos renderizados (fora do Git).

## Passo 1 — História e fato real

A luta só é vencida por causa de um fato de ciência verdadeiro que o herói percebe. Na Parte 2, os olhos da pantera brilham (tapetum lucidum) e a pupila do gato abre até 135×. Por isso, uma tocha acesa na cara dela a cega.

1. Escolha uma fraqueza de um animal ou objeto real que vire tática de jogo.
2. Ache a fonte (artigo, revista científica) e confira cada número.
3. Escreva os fatos com a fonte no topo de `audio/<nome>/SCRIPT.md`.
4. Ache uma comparação do dia a dia (sair do cinema pro sol, farol do carro).

Nunca copie roteiro, personagens ou cenas do vídeo de referência, nem cite o canal dele.

## Passo 2 — Roteiro

Conte cerca de 3,7 palavras por segundo: 70 s ≈ 260 palavras. Escreva uma frase por linha em `script.txt`, no formato `pausa|frase`.

1. **Gancho:** o resultado absurdo numa frase ("O Léo venceu uma fera nível cinquenta usando só uma tocha.").
2. **Ponte:** liga com o episódio anterior.
3. **Perigo:** a fera aparece; o herói apanha em 3 batidas, cada uma pior.
4. **O estalo:** ele repara em algo ("Os olhos dela brilhavam.").
5. **Explicação:** começa com "Sabe por quê?" e traz 2–3 fatos e a comparação do dia a dia.
6. **O plano e a virada:** a tática funciona, com número na tela ("Cega. Por três segundos.").
7. **Recompensa:** crítico, fera derrotada, nível sobe.
8. **Gancho da próxima parte:** uma porta, uma batida, um mistério.

Nunca descreva o que a pessoa já está vendo. Escreva os números por extenso, pra voz ler certo.

## Passo 3 — Narração

A voz vem primeiro: todos os tempos do vídeo saem dela.

1. Copie `audio/coroa2/voice.py` para a pasta do episódio novo.
2. Rode `python3 voice.py`.
   - Ele lê `script.txt` e fala cada frase com o Kokoro (voz `pm_alex`, pt-br, velocidade 1,12).
   - Põe a pausa de cada linha e grava `voice.wav`.
3. O mesmo script grava `words.json`: o início e o fim de cada palavra, estimados pela proporção de sílabas dentro da frase.
4. Copie `words.json` para `src/videos/<nome>/`. As legendas e os tempos das cenas leem dele.
5. Ouça o `voice.wav`. Se uma palavra sair mal lida, escreva-a no `script.txt` como se fala e rode de novo.

Os tempos por sílaba são aproximados. Se uma legenda adiantar ou atrasar, ajuste o tempo da palavra à mão no `words.json`.

Quer usar a sua voz? Grave `voice.wav` e gere o `words.json` com qualquer transcrição que dê o tempo de cada palavra.

## Passo 4 — Plano das cenas (`story.ts`)

Copie a pasta `src/videos/coroa2/` com o nome novo e registre a composição em `src/Root.tsx`. Toda a história mora em `story.ts`:

- `TOTAL`: duração em quadros (80 s × 30 fps = 2400).
- `T`: o segundo de cada acontecimento, tirado do `words.json` (`eyes: 13.75`, `ignite: 57.9`…). Toda reação cai 0–3 quadros antes da palavra dela.
- `SHOTS`: os planos, com início, fim e luz (`cave`, `torch`, `hall`, ou `2D` para os painéis). A Parte 2 tem 19.
- `CAMS`: posição, alvo, fov e rolagem de cada plano.
  - Corte seco nos saltos grandes.
  - Nas esperas, a câmera sempre avança devagar (zoom ou `dolly`) e nunca fica parada.
- `KICKS`: tremidas nos impactos (golpe, mergulho, tocha acesa, facada).
- `DOF`: desfoque de fundo por plano (closes 12–16 px, médios 10–12, abertos 0).

## Passo 5 — Mundo 3D

- `lights.ts`: um preset por clima.
  - Caverna: luz [0.6, 0.66, 0.82], névoa #10141c de 9 a 30 m, saturação 0,8.
  - Tocha: luz [1.5, 1.08, 0.72], sol #ffb066.
- `world.ts`: o cenário da caverna.
  - Chão com veios vermelhos, paredes de pedra com pedregulhos, teto virado pra baixo e estalactites.
  - Cristais ciano emissivos com brilho aditivo.
  - Porta de ferro com lampião no fundo.
- O acabamento já vem pronto no modelo: contorno preto → desfoque de lente → bloom → tone map NEUTRAL → cor.

## Passo 6 — Bonecos e a fera

- `toon.ts`: o herói desenhado em Canvas2D (cabeça de feijão, braços de palito, contorno ameixa). Tem 14 expressões e acessórios (adaga, tocha acesa ou apagada).
- `panther.ts`: a fera, como cartão 2D.
  - Poses: parada, andando, espreitando, pulo, garrada, de frente, cega e caída.
  - Olhos vermelhos que brilham.
- `cast.ts`: onde cada um está a cada quadro (`leoAt`, `panAt`), as expressões e os efeitos (rasgos, explosões, estrelas de tontura, fumaça).
- A fera nova pode ser qualquer bicho: troque o desenho em `panther.ts` e as poses em `panAt`.

## Passo 7 — Camadas 2D de RPG

Tudo isso fica em `Coroa.tsx` e `sci.tsx`, como componentes React por cima do 3D, cada um ligado a um tempo de `T`.

**Legendas** (construídas do `words.json`):

- fonte estilo Bebas, caixa alta, 1–3 palavras por cartão;
- branco com contorno preto, palavra-chave em amarelo (lista `KEY` em `story.ts`);
- posição: 1290 px do topo.

**HUD da luta:**

| Elemento | Quando aparece | Detalhe |
| --- | --- | --- |
| Barra do herói | o tempo todo na caverna | nome, nível, vida 100% → 50% |
| Barra da fera | depois da revelação | nome + nível; selo "◉ CEGA" quando cega |
| Cartão de chefe | quando a fera aparece | "PANTERA DE SOMBRA / NÍVEL 50" |
| Números flutuando | nos golpes | "-50%", "ERROU!" |
| Cartão de habilidade | quando o plano começa | preto, borda dourada ("Ofuscar") |
| Cronômetro | depois da tocha | "CEGA · 0:03" contando até zero, com barra |
| Letreiro grande | no golpe final | "CRÍTICO!" com estrelas |
| Cartão de vitória | depois da fera cair | "FERA DERROTADA / NÍVEL 15 → 22" |
| Cartão final | últimos 3 s | "PARTE 3 / CURTE E SEGUE" |

**Painéis de ciência** (`sci.tsx`, plano 2D de ~22 s):

- Fundo azul-petróleo com grade fina e bolhas desfocadas.
- Medalhões redondos numa linha dourada (gato, onça, cachorro).
- Desenho do fato em linhas de neon: o corte do olho com o raio passando duas vezes e um contador "2×".
- Cartões pretos de borda dourada com o exemplo do dia a dia (farol do carro, cinema).
- Barras comparando números (135× contra 15×) e um medidor com ponteiro ("OFUSCADO").
- Nada pode ficar na faixa das legendas (perto de 1290 px).

## Passo 8 — Som

Trave os tempos da imagem antes. Se um tempo mudar depois, refaça o som.

1. Copie `audio/coroa2/coroa2_audio.py`. Ele usa `dsp.py` e `instruments.py` da skill para sintetizar tudo, sem arquivos de fora.
2. Escreva a tabela de eventos com os mesmos segundos de `T`: gotas, estalo da tocha, rugido, garrada, passos, batidas na porta, impactos.
3. A trilha original muda com a história (tensão no escuro, silêncio antes da tocha, vitória no nível) e abaixa sozinha sob a voz.
4. Rode `python3 coroa2_audio.py`. Ele grava `mix.wav` com a duração exata do vídeo, -15 LUFS e pico de -1 dBTP.

Mixagem padrão: música +3 dB, efeitos -6 dB, voz intocada.

## Passo 9 — Conferência antes do render

1. Rode `npx tsc --noEmit` dentro de `videos/`: zero erros.
2. Tire fotos de quadros soltos: `COMP=CoroaP2 node scripts/stills.mjs out/coroa2/x_ 100,400,900 0.4`.
3. Monte uma folha de contato e olhe cada foto. Procure:
   - câmera dentro de parede;
   - boneco cortado na borda ou sumido;
   - cor errada;
   - cartão em cima da legenda.
4. Corrija e repita até todos os planos passarem.

## Passo 10 — Render em duas etapas

O 3D é lento (~15 quadros/min sem GPU), então ele sai separado e as camadas 2D vêm por cima.

1. **Só o fundo 3D:** `bash scripts/render_coroa2_bg.sh` renderiza a composição `Coroa2BG` em `out/coroa2/bgseq/`, só nos trechos com 3D. Na Parte 2, os quadros 0–884 e 1535–2177 levaram ~1h30.
2. **Juntar tudo:** `bash scripts/finish_coroa2.sh`
   - preenche os quadros dos painéis 2D com preto;
   - codifica `public/coroa2_bg.mp4`;
   - renderiza `CoroaP2` com `--props='{"bg":"video"}'`, que põe legendas, HUD e painéis por cima do vídeo de fundo;
   - junta o som: `ffmpeg -i video.mp4 -i mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k out.mp4`.
3. **Conferir o final:** tire 10–15 quadros do mp4 e assista inteiro com som.

Para 2K (1440x2560), acrescente `--scale 1.3333` nos dois renders.

## Armadilhas que já aconteceram

| Problema | Causa | Conserto |
| --- | --- | --- |
| Nuvens dentro da caverna | o céu do modelo continuava ligado | esconder as nuvens e virar o teto pra baixo |
| Cor roxa demais | pedra e chão com tom violeta + saturação alta | cores de pedra neutras, saturação 0,8 na caverna |
| Fera cobrindo a câmera | o pulo passava perto demais da lente | câmera do lado de fora do caminho do pulo |
| Raio de luz invisível no painel | filtro SVG numa linha de altura zero | tirar o filtro, usar traço largo translúcido |
| Cartão em cima da legenda | os dois perto de 1290 px | subir os cartões |
| Explosão virando disco gigante | tamanho alto perto da câmera | reduzir o tamanho do efeito |
| Porta sumindo no escuro | sem luz no fundo | lampião e duas chamas ao lado da porta |
| Vídeo sem som ou com faixa muda | o Remotion grava áudio vazio | juntar com `-map 0:v:0 -map 1:a:0` |
| Disco cheio | cada render copia `public/` para a pasta temporária | apagar `remotion-webpack-bundle-*` antigos |

Regras que não mudam:

- História, personagens e voz são seus; a referência só empresta o estilo.
- Todo fato tem fonte em `SCRIPT.md`.
- Toda espera tem câmera se mexendo; parado parece travado.
- Fera ou objeto a menos de 2 m da lente vira mancha cortada.
