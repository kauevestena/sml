# Feature Specification: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Feature Branch**: `005-inimigos-epi`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor: "No modo difícil há inimigos para enfrentar, assim como nos platformers clássicos …
no lugar de criaturas que possam infringir direitos autorais, criaturas folclóricas brasileiras ou outros desafios
originais, em que você possa fazer um pisão e ter algo similar a um casco …" + "o tatu-bola é uma ótima ideia de
substituição" + EPIs como parte didática (capacete, faixas refletivas).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pisão e afugentamento (Priority: P1)

Em Speedrun Difícil, Romário encontra animais e criaturas que atrapalham o levantamento. Pular sobre os
"pisáveis" os **afugenta** (fogem, se enrolam, voam para longe) — **nenhum animal morre**. Encostar de lado causa
dano.

**Why this priority**: interação básica de inimigos do gênero.

**Independent Test**: fase de teste com cada inimigo; verificar pisão, dano lateral e animação de fuga.

**Acceptance Scenarios**:

1. **Given** um quero-quero no chão, **When** Romário pisa nele, **Then** ele foge voando para fora da tela e
   Romário quica.
2. **Given** contato lateral com inimigo ativo sem proteção extra, **Then** Romário perde uma vida (Speedrun).

---

### User Story 2 - Tatu-bola: enrolar, chutar, carregar (Priority: P1)

Pisar no **tatu-bola** faz com que ele se **enrole em bola** (defesa natural da espécie). Encostar na bola a
chuta: ela rola, afugenta outros inimigos no caminho e pode **derrubar miras** (cuidado com o ponto de mudança!).
Com **luvas de raspa**, Romário pode segurar a bola (botão correr) e arremessá-la. Após alguns segundos, o tatu
desenrola e corre para a toca.

**Why this priority**: é o "casco" original pedido pelo autor; também ensina a proteger o PM.

**Independent Test**: enrolar, chutar contra outro inimigo e contra uma mira; conferir efeitos.

**Acceptance Scenarios**:

1. **Given** tatu-bola andando, **When** pisado, **Then** enrola por 8 s (parâmetro) e fica parado.
2. **Given** tatu enrolado, **When** Romário encosta, **Then** a bola rola na direção oposta, afugentando inimigos.
3. **Given** a bola rolando atinge a mira de ré, **Then** o PM fica "perturbado" (erro sorteado somado ao lance,
   sinalizado na caderneta — spec 002).
4. **Given** Romário com luvas de raspa e botão correr segurado, **When** encosta no tatu enrolado, **Then** passa a
   carregá-lo e o arremessa ao soltar.

---

### User Story 3 - Saci, o trapaceiro (Priority: P2)

Um **redemoinho** (o Saci, que nunca aparece como alvo) surge e avança em direção à mira de ré. Se alcançá-la, ele
a gira e desloca: PM perturbado. Romário pode dissipar o redemoinho atravessando-o em disparada. O balão explica:
"o ponto de mudança não pode se mover entre a leitura de vante e a de ré" (Veiga p. 209–210).

**Independent Test**: deixar o redemoinho alcançar a mira (erro sinalizado) e, em outra tentativa, dissipá-lo.

**Acceptance Scenarios**:

1. **Given** redemoinho alcança a mira de ré, **Then** PM perturbado, aviso e erro registrados.
2. **Given** Romário atravessa o redemoinho em disparada, **Then** ele se dissipa (Saci ri e some).

---

### User Story 4 - EPIs: básicos sempre, complementares como power-ups (Priority: P2)

Romário e Lagartonho **sempre** usam EPIs básicos (capacete com jugular, camisa de manga longa e calça com faixas
refletivas, botina). Tooltips explicam cada um. **EPIs complementares** são encontrados em **caixas de
equipamento** (abertas com o botão de ação) e funcionam como power-ups.

**Independent Test**: abrir caixas, verificar efeitos e tooltips em PT-BR/EN.

**Acceptance Scenarios**:

1. **Given** o menu de pausa ou a primeira aparição de cada EPI, **Then** um tooltip explica sua função de
   segurança (ex.: "Romário utiliza capacete visando a segurança do trabalho").
2. **Given** Romário com perneira, **When** sofre dano, **Then** perde a perneira (fica piscando invulnerável 2 s)
   em vez de perder vida.
3. **Given** repelente ativo, **Then** pernilongos e marimbondos fogem de Romário por 15 s.
4. **Given** uma nuvem de pernilongos e Romário sem repelente, **Then** ela o persegue e causa dano ao contato
   (perneira absorve; sem perneira, perde vida — spec 004).

### Edge Cases

- Inimigos nunca aparecem em Treinamento, Fácil ou Médio (spec 004).
- Inimigo empurrado para o abismo: "foge" (sai voando/escalando), nunca cai morto.
- Tatu-bola rolando atinge Lagartonho: Lagartonho pula por cima (não interrompe a leitura).
- Romário nunca aparece sem EPI básico, nem ao sofrer dano.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Bestiário inicial (originais, sem referência a personagens de terceiros):

  | Criatura | Mundo | Comportamento | Pisável? | Interação |
  |---|---|---|---|---|
  | Tatu-bola | 1–2 | anda e vira na borda | sim → enrola | chutar/carregar; derruba miras |
  | Quero-quero | 1–2 | defende ninho com rasantes | sim → foge voando | dano no rasante |
  | Formigueiro de saúvas | 1–2 | trilha de formigas no chão | não | pular por cima |
  | Pernilongos | 1–2 | nuvem que persegue Romário em voo lento e ondulado | não | dano ao contato; com repelente, fogem |
  | Marimbondos | 1–2 | enxame persegue ao se aproximar da casa | não | evitar; com repelente, fogem |
  | Saci (redemoinho) | 1–2 | avança até a mira de ré | não (não é alvo) | perturba PM; dissipa em disparada |
  | Boitatá | 2 | serpente de fogo em trajetória ondulada na mata | não | evitar; tooltip sobre queimadas |
  | Mula-sem-cabeça | 2 (encontro especial) | investidas horizontais | não | sobreviver até ela fugir |

- **FR-002**: Pisar MUST afugentar (animação de fuga), nunca matar; o tatu-bola enrola.
- **FR-003**: Tatu enrolado MUST poder ser chutado (rola com velocidade fixa, quica em paredes, afugenta inimigos,
  perturba miras) e carregado com luvas de raspa.
- **FR-004**: Perturbação de PM (por tatu rolando ou Saci) MUST somar erro sorteado (parâmetro: 5–30 mm vertical)
  ao lance e marcar a linha na caderneta, com explicação.
- **FR-005**: EPIs básicos MUST ser permanentes e ter tooltips (NR-6) nos dois idiomas.
- **FR-006**: EPIs complementares MUST ser três: **perneira** (absorve 1 dano; proteção real contra picada de
  cobra), **luvas de raspa** (carregar e arremessar o tatu enrolado) e **repelente** (por 15 s, pernilongos e
  marimbondos fogem de Romário). Como só o Speedrun Difícil tem inimigos, as caixas de equipamento só aparecem
  nele; nos demais modos, os EPIs complementares são apresentados no menu de EPIs/Bestiário com tooltip.
- **FR-007**: Power-ups MUST sair de caixas de equipamento abertas com o botão de ação (não de blocos golpeados por
  baixo), para manter a identidade original.
- **FR-008**: Piquetes (estacas) MUST ser coletáveis; 100 = 1 vida (spec 004).
- **FR-009**: Cada criatura MUST ter ficha didática/cultural curta (bioma, curiosidade, conservação) acessível no
  menu "Bestiário" após o primeiro encontro.

### Key Entities

- **Criatura**: tipo, estado (ativa, enrolada, carregada, fugindo), parâmetros de comportamento.
- **EPI**: tipo (básico/complementar), efeito, duração, tooltip PT/EN.
- **Caixa de equipamento**: posição, conteúdo, aberta/fechada.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0 animações de morte de animais (revisão de assets e código).
- **SC-002**: ≥ 80 % dos playtesters descobrem o chute do tatu-bola sem tutorial explícito na primeira fase com ele.
- **SC-003**: ≥ 70 % dos estudantes citam pelo menos 3 EPIs e sua função após jogar o Mundo 1.

## Assumptions

- O tatu-bola (espécie ameaçada, *Tolypeutes tricinctus*) é retratado com respeito e ficha de conservação; seu
  design não se assemelha a mascotes registrados.
- Personagens humanos/humanoides do folclore (Saci) não são alvo de pisão (Princípio VII).
- Mula-sem-cabeça é tratada só como criatura de fogo que investe, sem explorar a lenda original.
