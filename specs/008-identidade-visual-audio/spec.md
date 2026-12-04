# Feature Specification: Identidade visual, personagens e áudio

**Feature Branch**: `008-identidade-visual-audio`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor + decisões: Romário com **uniforme laranja** de alta visibilidade (em vez de amarelo,
para não lembrar o Wario), capacete de segurança com "S", bigode, tom de pele levemente mais escuro; parceiro
**Lagartonho**, um lagarto teiú (lagarto-do-papo-amarelo); tatu-bola como "casco"; tudo original.
Acréscimo (2026-12-04): trilha com viola caipira sintetizada, no astral de uma plataforma clássica (só estilo,
nunca melodia).
Acréscimo (2026-12-03, spec 009): personagens do modo de disputa em tela dividida — **Luizão** (cor de marca-texto,
amarelo quase verde) e **Teiúzito** (trocadilho com "teodolito"), com a mesma função de Romário e Lagartonho.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Romário reconhecível e original (Priority: P1)

**Why this priority**: personagem é a cara do jogo e o maior risco de propriedade intelectual.

**Independent Test**: revisão com o checklist do Princípio III da constituição + teste "às cegas" com 5 pessoas
(perguntar "com qual personagem existente isto se parece?").

**Acceptance Scenarios**:

1. **Given** o sprite de Romário, **Then** ele tem: capacete de segurança branco com jugular e emblema "S" laranja
   dentro de um triângulo (marco de vértice); camisa de manga longa **laranja** de alta visibilidade com faixas
   refletivas cinza-prata; calça de campo azul-marinho com faixas refletivas; botina marrom; bigode; pele morena.
2. **Given** o teste às cegas, **Then** < 20 % dos participantes associam Romário a um personagem existente
   específico.

---

### User Story 2 - Lagartonho, o teiú auxiliar (Priority: P1)

**Independent Test**: mesmo teste às cegas; conferência dos itens do checklist.

**Acceptance Scenarios**:

1. **Given** o sprite de Lagartonho, **Then** é um teiú (*Salvator merianae*): corpo alongado com faixas
   transversais pretas e brancas, papo amarelo, língua bífida, cauda longa; usa colete refletivo laranja e capacete
   pequeno; carrega tripé/nível e estação total.
2. **Given** qualquer cena, **Then** Lagartonho não é montável, não tem sela e não come inimigos com a língua.

---

### User Story 3 - Mundo, inimigos e UI coesos (Priority: P2)

**Independent Test**: captura de tela de cada mundo revisada contra a paleta e o checklist.

**Acceptance Scenarios**:

1. **Given** o Mundo 1, **Then** paleta de cerrado (ocres, verde-oliva, céu claro); Mundo 2, mata atlântica e serra.
2. **Given** a faixa válida de vante, **Then** usa ciano com hachura diagonal (distinguível por daltônicos),
   e trechos inválidos têm hachura cruzada cinza.

---

### User Story 4 - Trilha sonora original com viola caipira (Priority: P3)

A trilha tem o astral de uma plataforma clássica (alegre, saltitante, fácil de assobiar) com sotaque brasileiro: uma
**viola caipira sintetizada** sobre pulsos de 8 bits. A semelhança com jogos existentes vale só como **estilo**
(andamento vivo, modo maior, baixo em contratempo, timbres de chiptune), nunca como melodia, motivo, progressão
reconhecível ou timbre copiado (Princípio III).

**Why this priority**: dá identidade ao jogo, mas não bloqueia nenhuma mecânica; por isso P3.

**Independent Test**: escuta de revisão; teste "às cegas" da música (SC-004); todas as faixas com origem/licença em
`ASSETS.md`.

**Acceptance Scenarios**:

1. **Given** as músicas, **Then** são composições originais do projeto, sintetizadas em código, com sonoridade
   chiptune inspirada em ritmos brasileiros (moda de viola/toada, baião, choro, cururu), sem melodias de jogos
   existentes.
2. **Given** a faixa do mapa e a de uma fase, **Then** a viola soa como viola caipira: cordas duplas (pares em
   uníssono ou oitava, levemente dessintonizados), ponteado e rasqueado, e terças ou sextas paralelas de dupla caipira.
3. **Given** o usuário ainda não interagiu com a página, **Then** nenhum som toca; ele começa no primeiro toque ou tecla.
4. **Given** os volumes de música e de efeitos nas Opções, **Then** cada um altera só o seu som e o valor persiste.

---

### User Story 5 - Luizão e Teiúzito, a dupla da disputa (Priority: P3)

No modo de disputa em tela dividida (spec 009), o segundo jogador joga com **Luizão** e **Teiúzito**: contrapontos
de Romário e Lagartonho, com **exatamente as mesmas funções** (só são outros personagens).

**Independent Test**: checklist do Princípio III (constituição 1.0.3) + teste "às cegas" com 5 pessoas; lado a lado
com Romário e Lagartonho para conferir que são distinguíveis sem depender de cor.

**Acceptance Scenarios**:

1. **Given** o sprite de Luizão, **Then** ele tem: capacete de segurança branco com jugular e emblema próprio
   (**não é letra**: um símbolo de nível de bolha dentro de um círculo); camisa de manga longa e calça de campo com
   faixas refletivas no **amarelo-limão fluorescente, tipo marca-texto, quase verde** (cor de alta visibilidade);
   botina preta; barba curta (sem bigode de Romário); pele em outro tom; silhueta ligeiramente maior e mais robusta
   (≈ 30 px, contra ≈ 28 px de Romário). Não usa boné, macacão nem a letra "L".
2. **Given** o sprite de Teiúzito, **Then** é um teiú (*Salvator merianae*) com a **mesma função, animações e
   dimensões** de Lagartonho (FR-003), mas com padrão e acessórios próprios: faixas pretas e brancas com papo
   amarelo-limão, colete refletivo amarelo-limão, capacete pequeno e um **teodolito em miniatura** nas costas
   (o trocadilho do nome: *teiú* + *teodolito*). Também não é montável, não tem sela e não come inimigos.
3. **Given** as duas duplas lado a lado, **Then** Luizão e Teiúzito se distinguem de Romário e Lagartonho por
   silhueta, emblema e acessórios, **não apenas por cor** (Princípio VII).
4. **Given** o teste às cegas, **Then** < 20 % associam Luizão ou Teiúzito a um personagem existente específico
   (inclusive o irmão de um encanador de jogos clássicos).

### User Story 6 - Mapa-múndi com cara de plataforma clássica de 16 bits (Priority: P2)

O autor pediu (2026-12-04) que o mapa-múndi da spec 006 tenha o **estilo e a sensação** de mapa-múndi de plataforma
clássica de 16 bits — como o jogo já tem nas fases —, porque o mapa atual (grama chapada com ruído, trilha pontilhada
fina, marcos ovais lisos) "está muito longe disso". Vale **só como estilo** (Princípio III): relevo em camadas com
paredões e contorno escuro, água animada com espuma na margem, estradas largas contornadas, marcos de fase
"em relevo", herói de cima que anda em quatro direções e cenário animado. Nenhum tile, ícone, castelo, casa,
morro com olhos, nome ou layout de mapa de jogo existente; os temas são os nossos: **chapadas** do cerrado com
paredões de arenito, vereda com buritis, campus, serra e Mata Atlântica com cachoeira.

**Why this priority**: o mapa é a tela que o estudante mais vê entre as fases; hoje destoa da arte das fases.

**Independent Test**: captura de tela do mapa num save novo e num save avançado, revisada contra o checklist do
Princípio III e contra a lista de elementos de estilo abaixo; e2e do mapa (spec 006) continua passando.

**Acceptance Scenarios**:

1. **Given** o Mundo 1, **Then** o terreno tem planície de capim com textura em tiles, **chapada** elevada com
   paredão de arenito em faixas (contorno escuro e sombra no chão), um morro arredondado (sem rosto), vereda com
   buritis e lagoa, campus com prédio e a base de campo; o rio que separa os mundos tem margem de areia, espuma e
   brilho animado, e a ponte faz parte do cenário.
2. **Given** o Mundo 2, **Then** a serra rochosa ocupa o alto, a mata atlântica forma maciços de copas com contorno
   só na borda, e uma **cachoeira** animada desce da serra para um lago.
3. **Given** um caminho revelado, **Then** ele aparece como **estrada larga** (≥ 4 px) de terra batida com borda
   escura e realce, que sobe os paredões por **escadas** talhadas; a revelação continua animada com piquetes
   (spec 006 FR-003).
4. **Given** os marcos, **Then** cada um é um disco em relevo (face, espessura e contorno) com sombra: amarelo para
   fase aberta, **vermelho** para fase com saída alternativa, com **bandeirola de baliza** depois de concluída;
   cinza para bloqueado; o fim de cada mundo é um **marco geodésico** (pilar de concreto com chapa), a base de
   campo é uma barraca com fogueira e fumaça. Os estados se distinguem também por forma, não só por cor
   (Princípio VII).
5. **Given** Romário no mapa, **Then** ele é visto de cima com capacete e uniforme, anda em **quatro direções**
   (frente, costas e perfil) com dois quadros cada e sombra no chão, e balança levemente parado sobre um marco.
6. **Given** o painel do nó (spec 006 FR-004), **Then** ele fica numa faixa com moldura no topo ou na base da tela,
   sem esconder o marco em que Romário está.

### User Story 7 - Tela de abertura com ilustração promocional (Priority: P2)

O autor pediu (2026-12-04) uma **tela de abertura** antes da tela de título, com **Continuar** e **Novo jogo** (este
com um "Tem certeza?") e uma ilustração em alta resolução no espírito das **artes promocionais** de plataforma
clássica dos anos 90: Romário animado à esquerda e Lagartonho "durão" à direita (braços cruzados, língua bífida para
fora, ameaçador sem exagero), **costas com costas**, desenhados com mais volume e detalhe que os sprites. Vale só
como estilo (Princípio III): fundo chapado, personagens grandes com contorno grosso e sombreamento de cel, logotipo
com contorno e sombra. O logotipo continua o nosso (FR-006) e o fundo leva curvas de nível, identidade do projeto.

**Why this priority**: é a primeira impressão do jogo e a porta de entrada dos dois saves.

**Independent Test**: captura da abertura com e sem progresso e com o modal aberto, revisada contra o checklist do
Princípio III; e2e da abertura e do título.

**Acceptance Scenarios**:

1. **Given** o jogo aberto pela URL principal, **Then** a abertura aparece antes do título, com a ilustração (vetorial,
   nítida em qualquer resolução), o logotipo e os botões; a música do título já toca a partir do primeiro gesto.
2. **Given** algum save (Treinamento ou Speedrun) com progresso, **Then** "Continuar" vem selecionado, mostra um
   resumo dos dois saves e leva à tela de título com os dois saves intactos.
3. **Given** "Novo jogo" com progresso em algum save, **Then** um modal pergunta se o progresso dos **dois** saves
   pode ser apagado, com "Cancelar" selecionado; Esc/B ou "Cancelar" volta à abertura sem mudar nada; confirmar
   zera os dois saves e leva ao título.
4. **Given** nenhum progresso, **Then** só "Novo jogo" aparece, sem modal, e nada é gravado.
5. **Given** os links diretos (`?fase=`, `?disputa=`) ou "Voltar ao título" de dentro do jogo, **Then** a abertura não
   aparece (vai-se direto à fase, à disputa ou ao título).
6. **Given** a ilustração, **Then** Romário usa capacete branco com o emblema, camisa laranja com faixas refletivas,
   calça azul-marinho (não macacão), botinas e luvas de raspa cor de couro; Lagartonho é um teiú escuro com faixas
   claras, papo amarelo, colete laranja e capacete, **sem sela** e sem nada que lembre montaria.

### Edge Cases

- Placeholders (Kenney CC0) em produção: permitidos até a arte final, listados em `ASSETS.md`.
- Assets gerados por IA: só com registro de ferramenta/licença e revisão do checklist.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Resolução interna 384×216, tiles de 16 px, Romário ≈ 28 px de altura (≈ 1,75 m), Lagartonho ≈ 1,2 m
  de comprimento.
- **FR-002**: Animações mínimas de Romário: parado, andar, correr, disparada, derrapar, pular, cair, instalar mira,
  arremessar bastão, dano, comemorar.
- **FR-003**: Animações mínimas de Lagartonho: correr, montar nível, ler mira, montar estação total, saltar, comemorar.
- **FR-004**: Todos os assets MUST constar em `ASSETS.md` (autor, licença, origem, data).
- **FR-005**: O checklist do Princípio III MUST ser anexado a cada PR de arte/áudio.
- **FR-006**: Tela de título MUST exibir "STR — Super Topógrafo Romário" com logotipo original (sem tipografia
  que imite logotipos existentes).
- **FR-007**: O nome do parceiro MUST ser **Lagartonho** (decisão do autor, 2026-12-02), em PT-BR e EN, sem
  tradução; em EN, o glossário explica a origem (apelido derivado de *lagarto*, "lizard").
- **FR-008**: O segundo jogador da disputa (spec 009) MUST ser **Luizão** (humano, ≈ 30 px, EPIs básicos nas cores
  amarelo-limão fluorescente de alta visibilidade — ver US5 e o checklist do Princípio III), com as mesmas
  animações mínimas de Romário (FR-002) e mesmos parâmetros de jogo.
- **FR-009**: Luizão MUST ter **Teiúzito** como auxiliar, com as mesmas animações (FR-003), dimensões e função de
  Lagartonho. O nome **Teiúzito** MUST ser mantido sem tradução em PT-BR e EN (decisão do autor, 2026-12-03); em EN,
  o glossário explica a origem (*teiú* + *teodolito*, "theodolite"). Não confundir com o nome antigo "Teiúzinho",
  descartado em favor de Lagartonho.
- **FR-010**: A identificação dos jogadores na tela dividida (spec 009 FR-003) MUST usar emblema, silhueta e
  rótulo "P1"/"P2", nunca só a cor.
- **FR-011**: A trilha MUST ser **sintetizada em código** (Web Audio), sem arquivos de áudio gravados nem *samples*;
  as **partituras** são dados em `public/data/musica/*.json` (esquema próprio, validado no `validar-fases`), todos
  `tipo jogo`.
- **FR-012**: A **viola caipira** MUST ser um instrumento sintetizado com cordas duplas dessintonizadas e ataque
  de corda dedilhada (ponteado) ou raspada (rasqueado), em afinação do tipo cebolão; os demais timbres são pulsos,
  triângulo e ruído de 8 bits.
- **FR-013**: Faixas MUST existir ao menos para título, mapa, fase do Mundo 1, fase do Mundo 2 e vitória/derrota
  (e para o chefe, se a campanha tiver um). Cada faixa MUST ter laço sem emenda audível, quando for de fundo.
- **FR-014**: O **sequenciador** (compasso, andamento, laço, transposição, variação por semente) MUST ficar em
  `src/domain/audio/` (TypeScript puro, determinístico, sem `phaser` nem Web Audio) e ser testado antes da
  implementação (Princípio IV); só o sintetizador toca o resultado.
- **FR-015**: Os volumes `musica` e `efeitos` (já persistidos em `config`) MUST valer. O áudio MUST começar só após
  o primeiro gesto do usuário e pausar quando a aba ficar oculta.
- **FR-016**: Efeitos curtos sintetizados MUST cobrir ao menos: instalar mira, instalação recusada, pisão, piquete,
  fita zebrada, fechamento da seção e conclusão. Efeitos MUST aceitar **pan** (a spec 009 FR-015 reutiliza para
  as duas pistas). Avisos importantes que dependem de som MUST ter também indicação visual.
- **FR-017**: O custo do áudio MUST manter ≥ 60 fps; partituras são texto e não contam no orçamento de 3 MB além
  de poucos KB.
- **Fora de escopo (áudio)**: gravações, *sampling*, melodias de domínio público que soem como tema de outro jogo,
  música adaptativa complexa e áudio espacial além do pan.

- **FR-018**: O mapa-múndi (spec 006) MUST seguir a US6: arte **gerada por código** (`src/game/arte/mapa.ts`),
  determinística, com terreno em camadas (planície, chapada com paredão, morro, serra), água com ao menos 3 quadros de
  animação, estradas largas contornadas desenhadas só nos caminhos revelados, marcos em relevo com sombra e Romário
  em 4 direções. Os nomes dos quadros de estado dos marcos (`aberto`, `concluido`, `bloqueado`, `construcao`,
  `base`, `ponte`) MUST continuar os mesmos (contrato com os testes da 006); variantes (saída alternativa, fim de
  mundo) são texturas à parte.
- **FR-019**: Nenhum elemento do mapa MUST reproduzir tile, ícone, construção, personagem ou composição de mapa de
  jogo existente; o checklist do Princípio III MUST ser anexado ao PR (FR-005) e os assets registrados em
  `ASSETS.md` (FR-004).
- **FR-020**: O mapa MUST manter ≥ 60 fps e o orçamento de download (a arte é gerada no navegador, sem imagens).
- **FR-021**: A ilustração da abertura (US7) MUST ser **gerada por código** como SVG (`src/game/arte/ilustracao.ts`),
  determinística, sem texto embutido (textos só nos catálogos de i18n, com texto alternativo traduzido) e com as
  paletas dos sprites; o módulo pode ser trocado depois por arte encomendada.
- **FR-022**: A abertura MUST oferecer "Continuar" (só com progresso em algum save; leva ao título com os saves
  intactos) e "Novo jogo" (zera os **dois** saves e leva ao título). Progresso é fase concluída, saída, recorde,
  piquete ou vida perdida; posição no mapa e dificuldade lembrada não contam, e sem progresso "Novo jogo" segue ao
  título sem gravar nada. O bestiário e as preferências (`str.config`, `str.disputa`) MUST NOT ser apagados; saves
  que já estão no estado inicial não são regravados.
- **FR-023**: O "Tem certeza?" MUST ser um modal acessível (`role="dialog"`, `aria-modal`), com a opção segura
  ("Cancelar") primeiro e selecionada, operável por teclado, controle e toque, sem atalhos com Ctrl/Cmd/Alt; só
  aparece quando há progresso a perder.
- **FR-024**: Nenhum elemento da abertura MUST reproduzir personagem, logotipo, tipografia ou composição de arte
  promocional existente; checklist do Princípio III no PR (FR-005) e registro em `ASSETS.md` (FR-004).

### Key Entities

- **Folha de sprites**: personagem, animações, quadros, licença.
- **Paleta**: cores por mundo, UI e acessibilidade.
- **Faixa de áudio**: título, uso (título/mapa/fase/vitória/chefe), autor, licença, partitura (JSON), andamento,
  ritmo e instrumentos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % dos assets com licença registrada.
- **SC-002**: Teste às cegas: < 20 % de associação a personagem existente específico (Romário, Lagartonho, Luizão e Teiúzito).
- **SC-003**: Contraste de textos do HUD ≥ 4,5:1.
- **SC-004**: Teste às cegas da trilha: < 20 % de associação a uma música específica de jogo existente, e a viola
  caipira reconhecida como tal por ≥ 80 % de quem conhece o instrumento.
- **SC-005**: 100 % das faixas e efeitos com autor, licença ("MIT, composição do projeto") e origem em `ASSETS.md`.
- **SC-006**: Teste às cegas do mapa: < 20 % associam o mapa a um mapa específico de jogo existente, e ≥ 80 % o
  descrevem como "mapa de jogo de plataforma clássico" (estilo reconhecido sem cópia).
- **SC-007**: Teste às cegas da abertura: < 20 % associam a ilustração a uma arte promocional específica de jogo
  existente, e ≥ 80 % reconhecem Romário e Lagartonho como os personagens do jogo.

## Assumptions

- A arte final pode ser produzida por contribuidores (pixel art em Aseprite/LibreSprite); placeholders CC0 até lá.
- Emblema "S" no capacete mantido (pedido do autor), com forma própria.
- Luizão e Teiúzito são introduzidos para a disputa (spec 009); no jogo solo (specs 001–007) o protagonista segue
  sendo Romário com Lagartonho.
- **Status (2026-12-04):** áudio (US4), animações mínimas, contraste, Luizão/Teiúzito (US5) e o mapa-múndi de 16 bits
  (US6) estão implementados; a tela de abertura (US7, FR-021–FR-024) entra por último; os testes às cegas são do
  autor — ver `tasks.md`.
