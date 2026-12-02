# Feature Specification: Formato de fases e campanha de 12 fases

**Feature Branch**: `007-fases`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor: "Em terreno plano a faixa de tolerância será grande; subindo morros, que deverão aparecer
com frequência cada vez maior conforme se avança, a tolerância será menor … o trigonométrico a partir da terceira
fase." Escopo: 2 mundos, ~12 fases.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Autorar uma fase no Tiled e jogá-la (Priority: P1)

Um autor (professor ou contribuidor) desenha o perfil do terreno como polilinha, marca RNs, obstáculos, abismos,
plataformas, caixas, piquetes e inimigos em camadas de objetos do Tiled, exporta JSON, e o jogo valida e carrega a
fase.

**Why this priority**: sem formato de fase não há conteúdo; permite que professores criem fases.

**Independent Test**: criar fase mínima no Tiled, rodar o validador e jogar.

**Acceptance Scenarios**:

1. **Given** um JSON válido, **When** o validador roda (`npm run validar-fases`), **Then** passa e a fase é jogável.
2. **Given** um JSON com erro (ex.: sem RN final, RN fora do terreno, trecho impossível de nivelar sem abismo
   marcado), **Then** o validador aponta o problema com posição.

---

### User Story 2 - Campanha com progressão didática (Priority: P1)

**Independent Test**: jogar as 12 fases em Treinamento e conferir a curva de dificuldade da tabela.

**Acceptance Scenarios**:

1. **Given** as fases 1-1 e 1-2, **Then** só há nivelamento geométrico em relevo suave.
2. **Given** a fase 1-3, **Then** aparece o primeiro abismo com nivelamento trigonométrico, com tutorial.
3. **Given** o Mundo 2, **Then** greides maiores, obstruções de visada e mais abismos.

### Edge Cases

- Fase sem solução geométrica entre dois pontos e sem abismo marcado: o validador MUST rejeitar.
- Fase cujo número mínimo de lances seja ímpar por construção: o validador avisa (paridade — spec 002).
- Fase em que o colapso de Difícil é impossível de vencer: o validador estima tempo mínimo e avisa.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Fases MUST seguir `specs/001-fundacao-plataforma/contracts/fase.schema.json` (estendido aqui com
  inimigos, caixas e saídas alternativas).
- **FR-002**: Cada fase MUST ter RN inicial e RN final com cotas; opcionalmente RNs intermediárias (checkpoints) e
  RN alternativa (saída secreta).
- **FR-003**: Um validador de linha de comando MUST checar esquema, consistência geométrica e
  **nivelabilidade** (existe sequência de lances válidos da RN inicial à final, usando trigonométrico só onde houver
  abismo marcado), e estimar nº mínimo de lances e tempo mínimo.
- **FR-004**: A campanha inicial MUST conter as fases abaixo (nomes provisórios):

  | Fase | Nome | Conteúdo didático | Relevo (greide) | Abismos/trig. | Visada máx. (provisória) |
  |---|---|---|---|---|---|
  | 1-1 | Primeiro lance | tutorial: ré, vante, nível no meio | plano (≤ 2 %) | não | 30 m |
  | 1-2 | Coxilhas | faixa encolhe em ondulações; poças no ponto médio (diferença ≤ 2 m) | ≤ 6 % | não | 30 m |
  | 1-3 | O primeiro abismo | introduz nivelamento trigonométrico | ≤ 6 % | 1 | 35 m |
  | 1-4 | Subida do morro | lances curtos em subida; paridade de lances | 8–12 % | 1 | 40 m |
  | 1-5 | Córrego (bifurcação) | obstáculos + RN alternativa | ≤ 10 % | 2 | 40 m |
  | 1-B | Bônus: Lagoa | desafio de precisão (3 estrelas; visada ideal de 60 m) | ≤ 4 % | 0 | 60 m |
  | 2-1 | Pé da serra | greides fortes | 12–18 % | 1 | 40 m |
  | 2-2 | Ravinas | sequência de abismos | ≤ 15 % | 3 | 40 m |
  | 2-3 | Mata fechada | obstrução da linha de visada (árvores/rochas) | ≤ 15 % | 1 | 50 m |
  | 2-4 | Paredão | desníveis grandes (Z longe de 90°) | 15–25 % | 2 | 50 m |
  | 2-5 | Cânion (bifurcação) | tudo combinado + RN alternativa | ≤ 25 % | 3 | 60 m |
  | 2-B | Bônus: Pico | desafio de velocidade (Difícil) | ≤ 25 % | 2 | 60 m |

  A visada máxima de cada fase (≤ 80 m, teto da NBR — spec 002 FR-016) é ferramenta de ritmo: valores menores
  geram mais decisões e menos caminhada; em morros, o greide já limita a visada.

- **FR-005**: Greides MUST ser realistas (≤ 25 % nas fases), para manter coerência com as regras de leitura
  (Princípio I); rampas íngremes só como elementos decorativos/plataformas fora da linha de nivelamento.
- **FR-006**: Extensão nivelada por fase MUST ficar entre 0,2 e 1,2 km (parâmetro), resultando em ≈ 4–20 lances.
- **FR-007**: Cada fase MUST declarar inimigos (usados só em Difícil), caixas de equipamento (só em Difícil — spec
  005 FR-006) e piquetes.
- **FR-008**: Toda fase MUST ser **desafiadora, nunca entediante nem impossível** (princípio de design do autor).
  Ajustes disponíveis: visada máxima, extensão, greides, obstáculos e velocidade do colapso (spec 004). O validador
  MUST avisar quando um lance válido exigir mais de 15 s de caminhada sem decisão (risco de tédio) ou quando o tempo
  mínimo estimado em Difícil tiver folga < 20 % sobre o colapso (risco de impossível).

### Key Entities

- **Fase**: id, mundo, nome PT/EN, perfil, plataformas, RNs, obstáculos (água, rocha), abismos marcados,
  obstruções de visada, inimigos, caixas, piquetes, saídas, parâmetros por fase (ex.: visada máxima).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % das fases da campanha passam no validador no CI.
- **SC-002**: Tempo médio de conclusão em Treinamento: 3–8 min por fase (playtest).
- **SC-003**: Um professor sem experiência prévia cria e joga uma fase simples em ≤ 30 min seguindo o guia.
- **SC-004**: Em playtest, cada fase é avaliada como "desafiadora" por ≥ 80 % dos estudantes e como
  "entediante" ou "impossível" por ≤ 10 %.

## Assumptions

- Tiled é o editor recomendado (o jogo não depende dele em tempo de execução).
- Nomes de fases são provisórios e originais.
