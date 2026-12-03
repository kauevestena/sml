# Registro de assets

Todo asset usado no jogo MUST constar aqui (constituição, Princípio III; spec 008 FR-004).

| Asset | Onde | Autor | Licença | Origem | Data |
|---|---|---|---|---|---|
| Romário em pixel art de 16 bits (24×32; parado, andar, disparada, pular, cair, derrapar, comemorar) | `src/game/arte/romario.ts` | Projeto STR | MIT (código) | Pixel art desenhada em matrizes de cores no próprio código, com contorno automático por parte do corpo | 2026-12-02 |
| Terreno do cerrado (grama em festões, latossolo com pedras, paredes de abismo) | `src/game/arte/terreno.ts` | Projeto STR | MIT (código) | Pintado por código a partir do perfil z(x) | 2026-12-02 |
| Concreto aparente, andaime, marco de RN, baliza com bandeira, emblema do capacete, flora do cerrado (tufos, flores, canela-de-ema, arbustos, cupinzeiro, árvores) | `src/game/arte/objetos.ts` | Projeto STR | MIT (código) | Matrizes de cores e geração procedural | 2026-12-02 |
| Fundo em camadas (céu, nuvens, chapadas, morros com buritis, arbustos) | `src/game/arte/cenario.ts` | Projeto STR | MIT (código) | Geração procedural com semente | 2026-12-02 |
| Mira de 4 m, mira recolhida, nível no tripé, Lagartonho (teiú com colete e capacete; correr e ler), bastão com prisma, estação total, fita zebrada | `src/game/arte/topografia.ts` | Projeto STR | MIT (código) | Matrizes de cores com contorno automático | 2026-12-02 |
| Faixa válida (ciano com hachura), zona-alvo do prisma (âmbar com hachura), poças, lama e rocha | `src/game/arte/faixa.ts` | Projeto STR | MIT (código) | Pintura procedural | 2026-12-02 |
| Piquete (estaca de madeira com cabeça laranja, coletável) | `src/game/arte/topografia.ts` (`piquete`) | Projeto STR | MIT (código) | Matriz de cores com contorno automático | 2026-12-02 |
| Tatu-bola (andando e enrolado), quero-quero (no ninho e voando), formigueiro e trilha de saúvas, nuvem de pernilongos, casa e enxame de marimbondos, redemoinho do Saci, caixa de equipamento (fechada e aberta), névoa do repelente | `src/game/arte/criaturas.ts` | Projeto STR | MIT (código) | Matrizes de cores e pintura procedural com contorno automático | 2026-12-03 |
| Mapa-múndi: fundo dos dois mundos (cerrado com campus, rio, mata e serra), marcos dos nós (aberto, concluído, em construção), barraca da base de campo, ponte, piquetes do caminho e Romário visto de cima | `src/game/arte/mapa.ts` | Projeto STR | MIT (código) | Pintura procedural e matrizes de cores com contorno automático | 2026-12-03 |
| Romário com perneira e com luvas de raspa (variações da folha) | `src/game/arte/romario.ts` | Projeto STR | MIT (código) | Troca de cores das partes do corpo | 2026-12-03 |
| Desmoronamento do Speedrun (recorte do terreno, abismo escuro com borda pontilhada, blocos de grama e solo caindo) | `src/game/render/colapso.ts` | Projeto STR | MIT (código) | Efeito procedural com as cores do terreno | 2026-12-02 |
| Fonte Pixelify Sans (400 e 700, subconjuntos latin e latin-ext) | `@fontsource/pixelify-sans` 5.3.0 (importada em `src/main.ts`) | Stefie Justprince | SIL Open Font License 1.1 | Google Fonts, empacotada pelo Fontsource (npm) | 2026-12-02 |

Checklist do Princípio III para esta arte (2026-12-02):

- [x] Nenhum sprite, tile, fonte, som ou música derivado de jogos Nintendo (ou de terceiros sem licença): tudo é
      desenhado por código neste repositório; a única peça de terceiros é a fonte Pixelify Sans (OFL).
- [x] Romário sem boné com letra e sem macacão: capacete de segurança branco com "S" laranja e jugular, camisa
      laranja de alta visibilidade de manga longa com faixas refletivas, calça azul-marinho com faixa refletiva,
      botina, bigode e pele morena; não reproduz pessoas reais.
- [x] Cenário com identidade própria do cerrado e da obra: latossolo vermelho, chapadas, buritis, cupinzeiros,
      canela-de-ema, árvores de tronco retorcido, concreto aparente, andaime, marco de RN e baliza (sem blocos de
      "?", canos, moedas, morros com olhos ou outros elementos característicos de jogos existentes).
- [x] Lagartonho é um teiú (corpo escuro com faixas claras, papo amarelo), com colete laranja e capacete;
      não é montável e não come inimigos. Tatu-bola ainda não desenhado (spec 005).
- [x] Logotipo original (emblema triangular de marco de vértice + texto na fonte Pixelify Sans).
- [x] Spec 004: o piquete é uma estaca de madeira de demarcação com cabeça pintada, e não uma moeda (sem brilho
      giratório nem forma de moeda). A frente de colapso é uma mecânica genérica, desenhada com as cores do
      próprio terreno.
- [x] Spec 006: mapa visto de cima com arte própria (caminhos de terra com piquetes, marcos de vértice, barraca e
      ponte); nada de "mapas de mundo" de jogos existentes.
- [x] Spec 005:
  - criaturas da fauna e do folclore brasileiros, com arte própria;
  - nenhum quadro de morte: quem é afugentado foge e some (SC-001);
  - o Saci aparece só como redemoinho com o gorro vermelho e nunca é alvo de pisão;
  - a caixa de equipamento é uma maleta metálica com pictograma de capacete, e não um bloco de "?" golpeado por
    baixo (FR-007).
