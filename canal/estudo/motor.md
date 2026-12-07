# Estudo de 4 vídeos de referência: o "motor" de criação

Medido quadro a quadro (corte por diferença de pixel e histograma, folhas de contato a 1 fps e 5 fps, loudness EBU R128).
Só técnica: personagens, roteiros, mundo e nome das referências não são copiados.

## Números
| | ref1 | ref2 | ref3 | ref4 | **Vasa (nosso)** |
|---|---|---|---|---|---|
| duração | 151 s | 195 s | 180 s | 169 s | 47 s |
| cortes | 74 | 109 | 92 | 85 | 10 |
| plano médio | 2,0 s | 1,8 s | 1,9 s | 2,0 s | **4,3 s** |
| plano mediano | 1,6 s | 1,6 s | 1,7 s | 1,9 s | ~4 s |
| 10 % / 90 % | 0,6 / 3,8 s | 1,0 / 2,7 s | 0,8 / 3,0 s | 1,1 / 2,6 s | |
| loudness | -14,0 LUFS | -14,2 | -14,2 | -14,2 | -14 |
| fundo nos respiros (p5 RMS) | -39 dB | -34 dB | -34 dB | -35 dB | **-29 dB** |
| respiros > 0,15 s por minuto | 27 | 15 | 14 | 20 | **1** |
| fala | ~3 palavras/s | | | | 3,7 palavras/s |

## As regras do motor
1. **Um plano novo a cada ~1,8 s**, sempre num corte seco, sem fusão. Quase todo plano muda a cada frase curta ou a cada
   2 ou 3 legendas. A imagem mostra **exatamente** o que a frase diz: "pegar o papel" mostra o papel, "outra mão" mostra
   as duas mãos em close.
2. **A câmera quase não se mexe dentro do plano.** Só um empurrão leve (zoom de 2 a 5 %) ou um pan curto. Quem dá o
   ritmo é o corte, não o movimento.
3. **Variedade de tipo de plano**, alternando sem parar:
   - personagem em plano médio, de frente, falando para a câmera (expressão bem marcada);
   - plano de detalhe (objeto, mão, papel, porta) ocupando a tela;
   - plano geral do lugar, com pouca coisa e luz forte num ponto;
   - **inserção diagramática 2D** num cartão com moldura dourada (mapa, gráfico de pizza, corte lateral, linha do tempo);
   - **cartão de interface** (barra de progresso, valor em dinheiro, ficha de item, lista de nomes, "+XP").
4. **Legenda palavra a palavra**: de 1 a 4 palavras por vez, em CAIXA ALTA, fonte condensada pesada (tipo Oswald ou
   Bebas), branca com contorno ou sombra preta, e **uma palavra-chave por frase em amarelo-ouro** (#F5B935). Ela muda
   junto com a fala, ~0,4 a 0,8 s por legenda. A posição alterna entre o terço de cima e o terço de baixo para não
   cobrir o rosto.
5. **A narração respira.** Há pausas de 0,15 a 0,5 s entre as frases, e a trilha fica ~18 dB abaixo da voz (quase
   inaudível). Os efeitos sonoros são pontuais (whoosh no corte, "ding" na interface, impacto na ação).
6. **Estrutura do roteiro:** gancho com um número ou estranhamento ("12 jogadores", "trinta nomes"), uma frase curta
   por ideia, revelações em escada e uma virada no final. Muitas frases de 2 a 5 palavras.
7. **Visual:** a luz e a cor mudam por cena (porão laranja-vermelho, noite azul-neve, salão sépia, cartão
   azul-petróleo). Brilho médio baixo (luma ~55 de 255) com um ponto de luz quente, contorno fino e sombreado de 2
   tons, e o fundo fica simples.

## O que muda no nosso motor (desenho-animado)
| Hoje (Vasa) | Passa a ser |
|---|---|
| 11 planos longos com zoom lento | 1 plano a cada 1,5 a 2,2 s, cortado na fala (`words.json` → um plano por frase ou meia frase) |
| sem legenda | componente `<Captions>` palavra a palavra, CAIXA ALTA, palavra-chave amarela |
| só cenas 3D | 3D + cartões 2D de diagrama e interface (mapa, contador, barra, ficha) em Remotion puro, que renderizam rápido |
| trilha contínua e alta | trilha a -18 dB da voz e ducking forte; whoosh baixo em cada corte, "ding" nos cartões |
| voz acelerada sem pausas (atempo 1,3) | atempo de no máximo 1,15 e pausas de 0,2 a 0,4 s entre frases (`voice.py`) |
| câmera que viaja | câmera parada e um empurrão de 3 % por plano; muito close e muito detalhe |

Ganho extra: planos curtos e cartões 2D reduzem o tempo de render (menos quadros 3D por cena e cenas reutilizáveis com
ângulos diferentes).
