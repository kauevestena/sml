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
| Tatu-bola (andando e enrolado), quero-quero (no ninho e voando), formigueiro e trilha de saúvas, nuvem de pernilongos, casa e enxame de marimbondos, redemoinho do Saci, Boitatá e Mula-sem-cabeça (criaturas de fogo, 2 quadros cada, sem quadro de morte), caixa de equipamento (fechada e aberta), caixa de disputa (faixa ciano e anel branco, fechada e aberta; spec 009), névoa do repelente | `src/game/arte/criaturas.ts` | Projeto STR | MIT (código) | Matrizes de cores e pintura procedural com contorno automático | 2026-12-03 |
| Ícones dos 7 EPIs (capacete, camisa, calça, botina, perneira, luvas de raspa, repelente) e retratos das criaturas para as fichas do Bestiário | `src/game/arte/epis.ts` | Projeto STR | MIT (código) | Matrizes de cores com contorno automático; retratos recortados das folhas de criaturas | 2026-12-03 |
| Romário: poses instalar mira, arremessar bastão e dano; Lagartonho: montar nível, montar estação total, saltar e comemorar | `src/game/arte/romario.ts`, `src/game/arte/topografia.ts` | Projeto STR | MIT (código) | Matrizes de cores com contorno automático, reaproveitando as partes dos personagens | 2026-12-04 |
| Romário com perneira e com luvas de raspa (variações da folha) | `src/game/arte/romario.ts` | Projeto STR | MIT (código) | Troca de cores das partes do corpo | 2026-12-03 |
| Luizão (24×32, mesmas poses e EPIs de Romário, com crista no capacete) e Teiúzito (mesmos quadros de Lagartonho, com teodolito em miniatura nas costas): personagens do segundo jogador da disputa | `src/game/arte/romario.ts` (`ESTILO_LUIZAO`), `src/game/arte/topografia.ts` (`ESTILO_TEIUZITO`) | Projeto STR | MIT (código) | Variantes de paleta e de cabeça das mesmas matrizes de partes do corpo, com contorno automático | 2026-12-04 |
| Mapa-múndi no estilo de mapa de plataforma de 16 bits (spec 008 US6): fundo de 768×216 em camadas — Mundo 1 com capim em tiles, chapada de arenito com paredão estratificado, morros arredondados, campus, fogueira da base, vereda com buritis e lagoa, mata de galeria; Mundo 2 com pontões de granito, mata atlântica em maciços contornados, cachoeira, riacho e lago —; 4 quadros de água animada (brilho, espuma, queda); estradas de terra contornadas com escadas no paredão (pintadas só nos caminhos revelados); marcos em relevo (amarelo, vermelho para saída alternativa, marco geodésico no fim de cada mundo; concluído com bandeirola de baliza, bloqueado cinza, em construção com cone), barraca da base, ponte; Romário visto de cima em 3 rumos × 2 quadros, sombra e fumaça | `src/game/arte/mapa.ts` | Projeto STR | MIT (código) | Pintura procedural com semente e matrizes de cores com contorno automático; temas do cerrado e da serra do mar, sem tiles, ícones ou layout de mapas existentes | 2026-12-04 |
| Ilustração da tela de abertura (spec 008 US7): Romário comemorando com o punho erguido e a outra mão na cintura, e Lagartonho de queixo erguido, sobrancelha franzida, olho de pupila em fenda, braços cruzados, cauda erguida em curva e língua bífida para fora, costas com costas, com contorno grosso, sombreamento de cel e brilhos; emblema do capacete em vetor para o logotipo; fundo azul com curvas de nível | `src/game/arte/ilustracao.ts` (SVG); `src/estilo.css` (`.tela-abertura`) | Projeto STR | MIT (código) | Desenho vetorial por código (caminhos, recortes e gradientes), com as paletas dos sprites; sem texto embutido, nenhum traço ou composição copiados de arte existente | 2026-12-04 |
| Desmoronamento do Speedrun (recorte do terreno, abismo escuro com borda pontilhada, blocos de grama e solo caindo) | `src/game/render/colapso.ts` | Projeto STR | MIT (código) | Efeito procedural com as cores do terreno | 2026-12-02 |
| Trilha sonora: 6 faixas originais sintetizadas — título (cururu), mapa (toada), fase do Mundo 1 (baião, Ré maior), fase do Mundo 2 (choro, Mi menor), vitória e derrota — com viola caipira (cordas duplas, afinação tipo cebolão, ponteado e rasqueado, terças paralelas), pulso, triângulo e ruído de 8 bits | `public/data/musica/{titulo,mapa,fase-mundo1,fase-mundo2,vitoria,derrota}.json` (partituras); `src/domain/audio/` (sequenciador); `src/game/audio/` (sintetizador Web Audio) | Projeto STR | MIT, composição do projeto (código e dados) | Compostas e programadas neste repositório; nenhuma gravação, sample ou melodia de terceiros | 2026-12-04 |
| Efeitos sonoros sintetizados: instalar mira, instalação recusada, pisão, piquete, fita zebrada, fechamento da seção, conclusão | `public/data/musica/efeitos.json`; `src/game/audio/sintetizador.ts` | Projeto STR | MIT, composição do projeto | Receitas de varredura de frequência (pulso, triângulo, ruído) sintetizadas em tempo real | 2026-12-04 |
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
- [x] Spec 005:
  - criaturas da fauna e do folclore brasileiros, com arte própria;
  - nenhum quadro de morte: quem é afugentado foge e some (SC-001);
  - o Saci aparece só como redemoinho com o gorro vermelho e nunca é alvo de pisão;
  - a caixa de equipamento é uma maleta metálica com pictograma de capacete, e não um bloco de "?" golpeado por
    baixo (FR-007).

Checklist do Princípio III para Luizão e Teiúzito (2026-12-04, spec 008 US5):

- [x] Tudo desenhado por código neste repositório, a partir das matrizes de Romário e Lagartonho; nenhum asset de
      terceiros.
- [x] Luizão: capacete de segurança branco com jugular e emblema próprio (um nível de bolha dentro de um círculo,
      sem letra), camisa de manga longa no amarelo-limão fluorescente, calça cinza-chumbo com faixa refletiva,
      botina preta, barba curta (sem o bigode de Romário), pele em outro tom e silhueta uma linha mais alta. Sem
      boné, sem macacão e sem a letra "L".
- [x] Teiúzito: teiú de corpo claro com faixas pretas, papo e colete amarelo-limão, capacete pequeno e teodolito em
      miniatura nas costas; mesma função, animações e dimensões de Lagartonho; não é montável, não tem sela e não
      come inimigos.
- [x] Distinção por silhueta, emblema e acessório, não só por cor (testes em
      `tests/unit/game/artePersonagensDisputa.test.ts`; Princípio VII).
- [ ] Teste "às cegas" (SC-002 da 008, SC-007 da 009): < 20 % associam a personagem existente — **autor**.

Checklist do Princípio III para a tela de abertura (2026-12-04, spec 008 US7):

- [x] Da referência (arte promocional de plataforma clássica) veio só o **estilo**: fundo chapado, personagens
      grandes com contorno grosso e sombreamento de cel, logotipo com contorno e sombra. Nada foi traçado ou
      copiado; a ilustração é desenhada por código em `src/game/arte/ilustracao.ts`.
- [x] Composição própria: os dois de pé, **costas com costas**, sem montaria; o fundo leva curvas de nível.
- [x] Romário com capacete branco e emblema, camisa laranja com faixas refletivas, calça azul-marinho (não macacão),
      botinas e luvas de raspa cor de couro (não luvas brancas), pele morena, olhos castanhos e bigode.
- [x] Lagartonho é um teiú escuro com pintas claras, papo amarelo, colete laranja e capacete, de braços cruzados,
      sobrancelha franzida e língua bífida rosada (durão, sem ser feroz); **sem sela**, sem focinho redondo e nada
      verde.
- [x] Logotipo nosso (emblema triangular de marco de vértice + Pixelify Sans, laranja e creme); nenhuma letra
      multicolorida com extrusão.
- [ ] Teste "às cegas" da abertura (SC-007): < 20 % associam a uma arte promocional específica de outro jogo e
      ≥ 80 % reconhecem Romário e Lagartonho — **autor**.

Checklist do Princípio III para o áudio (2026-12-04, spec 008 US4):

- [x] Nenhuma gravação, sample ou arquivo de áudio: tudo é sintetizado em código (Web Audio) a partir de partituras
      em JSON (`tipo jogo`).
- [x] Nenhuma melodia, motivo, progressão característica ou timbre de jogo existente. O "astral de plataforma
      clássica" aparece só como estilo (andamento vivo, modo maior, baixo em contratempo, timbres de 8 bits); as
      melodias são frases novas em ritmos brasileiros (cururu, toada, baião, choro) com viola caipira.
- [x] Registro de autor e licença de todas as faixas e efeitos (acima).
- [ ] Teste "às cegas" da trilha (SC-004): < 20 % associam a uma música específica de jogo existente e ≥ 80 % de quem
      conhece o instrumento reconhece a viola — **autor** (pendente).
