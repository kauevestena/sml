# Feature Specification: Identidade visual, personagens e áudio

**Feature Branch**: `008-identidade-visual-audio`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor + decisões: Romário com **uniforme laranja** de alta visibilidade (em vez de amarelo,
para não lembrar o Wario), capacete de segurança com "S", bigode, tom de pele levemente mais escuro; parceiro
**Lagartonho**, um lagarto teiú (lagarto-do-papo-amarelo); tatu-bola como "casco"; tudo original.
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

### User Story 4 - Áudio original (Priority: P3)

**Independent Test**: escuta de revisão; todas as faixas com origem/licença em `ASSETS.md`.

**Acceptance Scenarios**:

1. **Given** as músicas, **Then** são composições originais (ou CC0/CC-BY registradas) com sonoridade chiptune
   inspirada em ritmos brasileiros (baião, choro, samba), sem melodias de jogos existentes.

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

### Key Entities

- **Folha de sprites**: personagem, animações, quadros, licença.
- **Paleta**: cores por mundo, UI e acessibilidade.
- **Faixa de áudio**: título, uso (mapa/fase/chefe), autor, licença.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % dos assets com licença registrada.
- **SC-002**: Teste às cegas: < 20 % de associação a personagem existente específico (Romário, Lagartonho, Luizão e Teiúzito).
- **SC-003**: Contraste de textos do HUD ≥ 4,5:1.

## Assumptions

- A arte final pode ser produzida por contribuidores (pixel art em Aseprite/LibreSprite); placeholders CC0 até lá.
- Emblema "S" no capacete mantido (pedido do autor), com forma própria.
- Luizão e Teiúzito são introduzidos para a disputa (spec 009); no jogo solo (specs 001–007) o protagonista segue
  sendo Romário com Lagartonho.
