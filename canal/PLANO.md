# Canal dark: plano de monetização

## Conceito
**Histórias reais absurdas, contadas em desenho animado.** Fatos históricos e científicos curtos, com causa e efeito
visíveis, contados por bonecos 2D num mundo 3D colorido. O formato é próprio (cena, câmera, trilha e efeitos feitos para
cada vídeo), e isso protege o canal da regra do YouTube contra conteúdo "repetitivo / produzido em massa".

Sugestões de nome (confira se o @ está livre):
- **Fato Torto**
- **História em 40 Segundos**
- **Deu Ruim na História**
- **Curioso Animado**

## Como funciona a produção (o que eu faço / o que você faz)
| Etapa | Quem |
|---|---|
| Escolher tema, checar fatos, roteiro | Claude |
| Narração (ElevenLabs, voz "Marcio") | Claude (gasta crédito da sua conta ElevenLabs) |
| Animação 3D, trilha e efeitos, render | Claude |
| Título, descrição, tags, ideia de capa | Claude |
| Subir no YouTube / agendar | Você (ou Claude via Metricool, se conectar o YouTube lá) |

Custo por vídeo: ~950 créditos ElevenLabs por ~45 s de narração (plano Starter = ~40 mil/mês, dá ~35 vídeos).

## Caminho até a monetização (YPP)
- **Fase 1, Shorts (meses 1 a 3):** 1 Short por dia. A meta é 10 milhões de views válidas em 90 dias **ou** 1.000 inscritos.
- **Fase 2, vídeos longos (a partir do mês 2):** juntar 8 a 12 Shorts do mesmo tema num vídeo de 8 a 10 min
  ("10 desastres que foram culpa de uma decisão boba"). Vídeo longo dá horas de exibição (4.000 h/12 meses) e paga um
  RPM bem maior que Shorts.
- **Depois de aprovado:** canal em inglês com os mesmos vídeos (só trocar a narração), porque o RPM é de 3 a 5 vezes maior.

Regras para não perder a monetização:
1. Nunca subir dois vídeos com o mesmo roteiro ou a mesma estrutura de cena.
2. Fatos sempre verificados, com fonte na descrição.
3. Marcar "conteúdo alterado ou sintético" no upload (narração com IA), como o YouTube exige.
4. Nada de música ou imagem de terceiros. A trilha é gerada por código, então é 100 % nossa.

## Vídeo 1: Vasa (pronto)
Arquivo: `canal/videos/01_vasa.mp4` (47,5 s, 1080x1920). Link público para o Metricool:
https://raw.githubusercontent.com/jzdc4npwz2-maker/Claude/claude/exciting-feynman-yieuqe/canal/videos/01_vasa.mp4
Agendar no YouTube como **short**, categoria EDUCATION, madeForKids false, isAiGeneratedContent true, público,
no melhor horário que o Metricool indicar. Só no canal do e-mail "histórias", nunca na marca "Diário do Fim".

**Título:** O navio mais poderoso da Suécia afundou em 20 minutos 🚢

**Descrição:**
> Em 1628, a Suécia lançou o Vasa: 64 canhões, dourado da proa à popa, a cidade inteira no cais. Vinte minutos
> depois, ele estava no fundo do porto. E o motivo é mais simples do que parece.
>
> Fontes: Museu Vasa (vasamuseet.se), Wikipedia "Vasa (ship)", Naval History Magazine (USNI, 2010).
> Narração gerada com IA. Animação, trilha e efeitos originais.
>
> #historia #curiosidades #shorts #navio #vasa

**Tags:** vasa, navio vasa, naufrágio, história, curiosidades, suécia, estocolmo, desenho animado, história animada, fatos históricos

**Capa (se for usar):** o navio deitado de lado com a água entrando, e o texto "20 MINUTOS" em amarelo.

## Próximos 10 temas (já checados como visuais e pouco batidos)
1. **A Grande Enchente de Melaço** (Boston, 1919): uma onda de 8 m de melaço a 50 km/h.
2. **A Torre Citicorp** (NY, 1978): um estudante achou o erro, e consertaram o prédio escondido, à noite.
3. **O Titanic tinha binóculos**, mas a chave do armário ficou com um oficial que desceu antes da viagem.
4. **A Ponte Tacoma "Galloping Gertie"** (1940): a ponte que dançou com o vento até cair.
5. **O avião que pousou sem combustível** (Gimli Glider, 1983): erro de libras em vez de quilos.
6. **O Mars Climate Orbiter** (1999): US$ 125 milhões perdidos por confundir polegadas com metros.
7. **A Guerra dos Emus** (Austrália, 1932): o exército perdeu para as aves.
8. **O homem que sobreviveu às duas bombas atômicas** (Tsutomu Yamaguchi).
9. **O Hindenburg**: por que o dirigível pegou fogo tão rápido.
10. **A Grande Fedentina de Londres** (1858): o cheiro do rio fez o Parlamento construir o esgoto.

## Série nova: "André na Idade Média"
O André (boneco André 2.0, de moletom, jeans e tênis) cai na Idade Média, e cada episódio conta um fato real e absurdo da
época pelos olhos dele. Feita no motor de `canal/estudo/motor.md`: um corte a cada ~1,6 s, legenda palavra a palavra,
cartões 2D de moldura dourada, narração com pausas e música ~16 dB abaixo da voz. Tudo em 2D vetorial (sem 3D), por
isso cada episódio renderiza em ~2 min.

### Ep. 1: O réu era um porco (pronto)
Arquivo: `canal/videos/02_andre_medieval_ep1.mp4` (49,5 s, 1440x2560). Código: `videos/src/videos/medieval/`
(composição `MedievalEp1`), som: `videos/audio/medieval/` (roteiro e fontes em `SCRIPT.md`).
Voz: Kokoro pm_alex (local), porque a conta ElevenLabs estava sem créditos. Para trocar pela voz Marcio: gerar o mp3,
transcrever com Scribe, rodar o `voice.py` do Vasa com TEMPO 1.1, depois `medieval_audio.py` e o render de novo.

**Título:** Ele acordou em 1386… e o réu do tribunal era um PORCO 🐷

**Descrição:**
> Em 1386, na cidade de Falaise, na França, uma porca foi levada a julgamento, com juiz, sentença e carrasco. O recibo do
> carrasco existe até hoje. E o André viu tudo de perto.
>
> Fontes: recibo do carrasco de Falaise, 9/1/1386 (Archives départementales de l'Orne); E. P. Evans, "The Criminal
> Prosecution and Capital Punishment of Animals" (1906); P. Friedland, "Seeing Justice Done" (2012).
> André é um personagem fictício; os fatos são reais. Narração gerada com IA. Animação, trilha e efeitos originais.
>
> #historia #idademedia #curiosidades #shorts #desenhoanimado

**Tags:** idade média, julgamento de animais, porca de falaise, história, curiosidades, desenho animado, história animada, fatos históricos, andré na idade média

**Próximos episódios (ideias para checar):** os ratos de Autun e o advogado deles; garfo, o talher "escandaloso";
o relógio que só existia no sino da igreja; o dia em que os juízes processaram gafanhotos.

## Série: "O Livro -1" (fantasia)
André morre e acorda na época dos cavaleiros com um livro de magia de número -1, num mundo em que todo mundo que desperta
a magia ganha um livro de 1 a 10. Estilo de RPG: telas de habilidade, itens e experiência. Mesmo motor 2D da série medieval.

### Ep. 1: Bolsa Mágica (pronto)
Arquivo: `canal/videos/03_livro_menos1_ep1.mp4` (61,8 s, 1440x2560). Código: `videos/src/videos/livro/` (composição
`LivroEp1`), som e roteiro: `videos/audio/livro/`. Voz Kokoro (sem créditos na ElevenLabs).

**Título:** Ele morreu e acordou com o livro de magia -1 📕

**Descrição:**
> Todo mundo que desperta a magia ganha um livro, de 1 a 10. O do André veio com -1. Primeira habilidade: uma bolsa mágica
> de 100 kg. E o curso de escoteiro finalmente serviu pra alguma coisa.
>
> História original, animação, trilha e efeitos originais. Narração gerada com IA.
>
> #animação #fantasia #rpg #isekai #shorts
