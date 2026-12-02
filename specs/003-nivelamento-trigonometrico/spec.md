# Feature Specification: Nivelamento trigonométrico para atravessar abismos

**Feature Branch**: `003-nivelamento-trigonometrico`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor: "Eventualmente haverá precipícios onde não será possível realizar o nivelamento
geométrico; então se deverá utilizar o levantamento trigonométrico: trocar a régua de nivelamento por um bastão
com prisma, que será visado a vante … arremessará o bastão com prisma para o outro lado e, após a medida do
desnível, conseguirá pular o abismo e seguir com o levantamento. Essa mecânica não deverá estar na primeira nem na
segunda fase; a partir da terceira fase." Decisão: o abismo é pulável, mas a borda fica bloqueada por fita zebrada
até a medição.

Fonte: Veiga, Zanetti & Faggion (2012), seção 12.4 (pp. 231–233).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Medir o desnível através do abismo e atravessar (Priority: P1)

Romário chega a um abismo isolado por **fita zebrada** (não dá para pular). A faixa válida geométrica termina
antes do abismo (não há onde montar o nível no meio). Ele aperta "trocar equipamento": a mira vira um **bastão com
prisma**; Lagartonho troca o nível por uma **estação total** e a instala sobre o último ponto de mudança (cota já
conhecida). Romário mira e arremessa o bastão, que crava a prumo na zona-alvo do outro lado. Lagartonho mede
ângulo zenital Z e distância inclinada Di; o HUD mostra Δh = hi − hs + Di·cos Z. A fita zebrada é recolhida e
Romário pode pular. Do outro lado, o bastão volta a ser mira e serve de ré para o próximo lance geométrico.

**Why this priority**: é a segunda competência da disciplina (altimetria trigonométrica) e o desafio a partir da fase 3.

**Independent Test**: fase de teste com um abismo de 6 m; executar a sequência e conferir Δh no HUD contra a
geometria verdadeira e contra cálculo manual.

**Acceptance Scenarios**:

1. **Given** fases 1 e 2, **Then** não existe abismo que exija nivelamento trigonométrico nem o botão de troca de
   equipamento tem efeito.
2. **Given** Romário diante de um abismo com fita zebrada, **When** tenta passar, **Then** é contido pela fita e um
   balão sugere o nivelamento trigonométrico.
3. **Given** a troca de equipamento feita, **When** Romário arremessa e o bastão crava na zona-alvo, **Then**
   Lagartonho (estação total sobre o último PM) mede Z e Di, o HUD mostra Δh e a cota do novo ponto, e a fita é
   recolhida.
4. **Given** a medição concluída, **When** Romário pula e atravessa, **Then** Lagartonho atravessa logo depois (salto
   próprio) e o bastão vira a mira de ré do próximo lance; a aljava recebe a outra mira.

---

### User Story 2 - Mirar e arremessar o bastão (Priority: P2)

Romário segura o botão de arremesso: aparece uma **trajetória prevista** (arco pontilhado) que ele ajusta (ângulo
com cima/baixo, força pelo tempo segurando). Ao soltar, o bastão voa. Se cair fora da zona-alvo (no abismo, em
terreno inclinado demais, atrás de obstáculo que bloqueia a visada), ele volta magicamente à mão após 1 s.

**Independent Test**: arremessar para dentro e para fora da zona-alvo; conferir retorno e mensagens.

**Acceptance Scenarios**:

1. **Given** o modo de arremesso, **Then** a zona-alvo válida do outro lado é destacada (cor + hachura).
2. **Given** um arremesso que cai no abismo, **Then** o bastão retorna e a mensagem explica o motivo.

---

### User Story 3 - Lance trigonométrico na caderneta (Priority: P3)

**Independent Test**: completar fase com abismo; caderneta mostra linha "trigonométrico" com Di, Z (° ′ ″), hi, hs, Δh.

**Acceptance Scenarios**:

1. **Given** fase concluída com lance trigonométrico, **Then** a caderneta o lista com colunas próprias, e o
   relatório explica que curvatura/refração (Dh²/2R·(1 − k)) é desprezível para lances curtos, mostrando o valor.

### Edge Cases

- Romário arremessa com a estação ainda não instalada: Lagartonho instala primeiro (a visada só ocorre depois).
- Abismo com outra margem muito mais alta (paredão): mesma mecânica (Z < 90°); muito mais baixa: Z > 90°.
- Distância Di > 150 m (limite de lances curtos, Veiga p. 231): zona-alvo não inclui esse trecho.
- Linha de visada estação–prisma obstruída: zona-alvo exclui o trecho.
- Romário cai no abismo após a medição: tratado pela spec 004 (respawn/vida); a medição permanece válida.
- Speedrun: o colapso do mundo continua durante a mira/medição.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Abismos que exigem nivelamento trigonométrico MUST existir apenas a partir da 3ª fase da campanha.
- **FR-002**: A borda do abismo MUST ter barreira de segurança (fita zebrada/guarda-corpo) intransponível até a
  medição do desnível; depois é recolhida.
- **FR-003**: A ação "trocar equipamento" MUST alternar mira ↔ bastão com prisma (somente perto de abismo marcado
  na fase) e acionar Lagartonho a trocar nível ↔ estação total, instalada sobre o último PM.
- **FR-004**: O arremesso MUST mostrar trajetória prevista, ser ajustável (ângulo e força) e o bastão MUST cravar a
  prumo apenas na zona-alvo válida; fora dela, retorna à aljava.
- **FR-005**: A zona-alvo MUST exigir: solo firme do outro lado, Dh ≤ 150 m (Veiga p. 231), visada desobstruída.
- **FR-006**: O desnível MUST ser Δh = hi − hs + Di·cos(Z) (Veiga eq. 12.30, p. 232), com hi = altura do
  instrumento e hs = altura do sinal (prisma); a correção (Dh²/2R)(1 − k), R = 6 400 000 m, k = 0,13 (eq. 12.31–12.32,
  p. 233) MUST ser calculada e exibida, ainda que desprezível.
- **FR-007**: As medições MUST ter erro simulado (desvio-padrão angular e de distância da estação; erro de altura
  hi/hs), parametrizado em `regras`, com RNG de semente.
- **FR-008**: O ponto do prisma MUST virar novo PM (cota calculada) e o bastão MUST virar mira de ré do lance seguinte.
- **FR-009**: Lagartonho MUST atravessar o abismo depois de Romário sem exigir ação do jogador.
- **FR-010**: O lance trigonométrico MUST entrar na seção (soma de desníveis, extensão nivelada) e na caderneta.
- **FR-011**: A altura do sinal hs MUST ser fixa e igual em todas as fases (`regras.alturaPrismaM`, parâmetro de
  jogo, padrão 1,60 m); a altura da estação total hi também é fixa (`regras.alturaEstacaoM`, padrão 1,50 m).
  Ambas aparecem no HUD e na caderneta para o estudante acompanhar a fórmula.

### Key Entities

- **Abismo marcado**: intervalo x de lacuna com bordas, barreira, zona-alvo.
- **Estação total**: posição (PM), hi, desvios-padrão angular e de distância.
- **Bastão com prisma**: altura hs, posição, estado (na mão, em voo, cravado).
- **Lance trigonométrico**: Di, Z, hi, hs, Dh, correção de curvatura/refração, Δh, componentes de erro.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O exercício 12.4.3 da apostila (Di = 124,32 m; Z = 81°10′25″; hi = 1,45 m; hs = 1,67 m) é
  reproduzido por teste automatizado com as fórmulas 12.30 e 12.32.
- **SC-002**: ≥ 90 % dos jogadores de playtest completam o primeiro abismo em ≤ 3 tentativas de arremesso.
- **SC-003**: ≥ 80 % dos estudantes identificam corretamente, após a fase 1-3, quais grandezas entram em
  Δh = hi − hs + Di·cos Z.

## Assumptions

- Abismos têm largura pulável (≈ 3–7 m com a física da spec 001); a impossibilidade do geométrico vem da falta de
  solo para o nível a ±1 m do ponto médio e/ou de leituras fora da mira.
- O controle "olhar para trás/Ctrl" do draft foi substituído por "trocar equipamento" (sem Ctrl), pois a estação vai
  automaticamente ao último PM.
- Nivelamento trigonométrico de lances longos (geodésico) fica fora do escopo, apenas citado no relatório.
