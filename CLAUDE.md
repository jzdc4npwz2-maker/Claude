# Canal de shorts animados

Fale sempre em português (BR). O usuário cria as histórias, e o Claude faz roteiro, voz, imagem, som e render.

## Regras do usuário
- Mostrar imagem ou áudio para o usuário aprovar antes de mexer no vídeo final.
- Nunca publicar nem copiar os vídeos de referência que o usuário mandar, e nunca citar o nome do canal de referência.
- Postar só depois que o usuário confirmar o dia e a hora. Narração feita com IA: marcar "conteúdo sintético" no YouTube
  e "Rótulo de IA" no Instagram.
- O plano do canal, com títulos e descrições de cada vídeo, está em `canal/PLANO.md`.

## Estrutura
- `videos/`: projeto Remotion 4 com three.js (bonecos 2D em SVG dentro de um mundo 3D). Composições em `videos/src/Root.tsx`.
  - `src/videos/livro/`: série "O Livro -1" (`LivroEp1`, capa `LivroEp1Capa`). Lugares 3D em `three/places.ts`,
    câmeras e luzes em `three/scene3d.tsx`.
  - `src/videos/medieval/`: série "André na Idade Média"; `Puppet.tsx` é o boneco usado por todas as séries,
    e `Legenda.tsx` faz as legendas.
  - `audio/<série>/`: roteiro (`SCRIPT.md`, `script.txt`), tempos das palavras (`words.json`), narração (`voice.wav`)
    e scripts Python de trilha e efeitos.
  - `public/`: fontes e a mixagem final de cada vídeo (`livro_mix.wav`), lida pelo Remotion.
- `canal/videos/`: vídeos prontos. `canal/postar/<ep>/`: arquivos e textos de postagem (`POSTAR.md`).
- `.claude/skills/desenho-animado/`: skill com o passo a passo do estilo.

## Rodar no PC (Windows)
```
cd videos
npm install
npm run estudio                                  # abre o Remotion Studio no navegador
npx remotion render src/index.ts LivroEp1 out/livro.mp4 --codec h264 --crf 17
npx remotion still src/index.ts LivroEp1Capa out/capa.png --props="{\"nocap\":true}"
```
`scripts/render_livro_parts.sh` é a versão para Linux na nuvem (usa `--gl=swangle` e o Chromium do contêiner).
No PC não precisa disso: o Remotion baixa o próprio navegador.

## Estado atual
- "O Livro -1", Ep. 1 "Bolsa Mágica": pronto, com a narração do usuário (Voice Studio). Arquivos de postagem em
  `canal/postar/03_livro_menos1_ep1/`. Ainda não foi postado: no Metricool só existe a marca "Diário do Fim"
  (TikTok e YouTube), que não é o canal das histórias, e o Instagram não está ligado.
