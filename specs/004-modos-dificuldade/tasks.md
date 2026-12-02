---
description: "Tasks — 004 Modos de jogo, dificuldades, vidas e checkpoints"
---

# Tasks: Modos de jogo, dificuldades, vidas e checkpoints

**Input**: `specs/004-modos-dificuldade/` (plan.md, spec.md, research.md, data-model.md, contracts/)

**Prerequisites**: 002 e 003 concluídas.

**Tests**: obrigatórios para o domínio (Princípio IV) — escritos antes.

## Phase 1: Setup

- [x] T001 `public/data/modos.json` + `contracts/modos.schema.json`; validação no `validar-fases` (FR-003, FR-006)
- [x] T002 [P] Esquema de save `contracts/save.schema.json` (FR-009)
- [x] T003 [P] Chaves i18n: saves, resumo, dificuldades, HUD (vidas, piquetes, colapso), derrotas, fim de jogo, checkpoint, recorde, motivos

## Phase 2: Foundational (domínio)

- [x] T004 [P] Testes de `modos/modos.ts`: carregar e validar parâmetros; regras da partida por modo × dificuldade; inimigos só no Difícil (FR-002, FR-003, FR-005)
- [x] T005 [P] Testes de `modos/colapso.ts`: graça, avanço, partida no checkpoint, ponto protegido por estado, ordem das derrotas (FR-003, FR-004, US2)
- [x] T006 [P] Testes de `progresso/save.ts`: save novo por tipo, normalização de JSON corrompido, vidas e fim de jogo, piquetes → vida, recordes por fase × dificuldade, independência dos saves (FR-006, FR-009, FR-010, SC-003, SC-004) — `progresso/save.ts` + `persistencia/saves.ts` (testes com armazenamento em memória)
- [x] T007 [P] Testes de `nivelamento/secoes.ts`: seções pelas RNs, checkpoint, numeração contínua, mira inicial, seção rejeitada recomeça, estrelas = mínimo, caderneta por seção (FR-007, US4.1, US4.4)
- [x] T008 [P] Testes de `fase/piquetes.ts` e `entidadesAtivas` (US4.3, FR-005)
- [x] T009 Implementar `modos.ts`, `colapso.ts`, `tempos.ts`, `save.ts`, `secoes.ts`, `piquetes.ts`; `levantamento.ts` com `lancesAnteriores`, `miraInicial`, `secao`
- [x] T010 Testes + implementação de `modos/referencia.ts` (corrida de referência) e margem no `validar-fases` (SC-002) — a busca da margem máxima por bissecção (`margemMaxima`) achou um beco sem saída da 002 (PM a menos de 4 m da RN final), corrigido em `faixaValida.ts` com teste
- [x] T011 `src/persistencia/saves.ts` (duas chaves, falhas de escrita ignoradas)

## Phase 3: User Story 1 — Treinamento (P1) 🎯

- [x] T012 [US1] Título com os dois saves e resumo; cena `Mapa` provisória com a lista de fases, estrelas e tempos (US5.1)
- [x] T013 [US1] Sessão na `CenaFase`: modo/dificuldade/retomada; Treinamento sem colapso; queda → último PM; seção rejeitada recomeça na sua RN sem custo (FR-002, US1.1, US1.2, US1.4) — reinício pela retomada (cena reinicia com seções fechadas, tempo e piquetes)
- [x] T014 [US1] "Mostrar motivos" por save, ligado no Treinamento, alternável no pause (US1.3)

## Phase 4: User Story 2 — Speedrun Fácil/Médio (P1)

- [x] T015 [US2] Submenu de dificuldade com a última escolha pré-selecionada (FR-001)
- [x] T016 [US2] Frente de colapso no passo fixo; aviso e contagem da graça; derrota por colapso/alcance/queda (FR-003, FR-004, US2.1–2.3)
- [x] T017 [US2] Desmoronamento visual: recorte do terreno, blocos caindo, objetos atrás da frente caem; Lagartonho se salva (edge case) — recorte das texturas + abismo escuro com borda pontilhada + blocos caindo
- [x] T018 [US2] HUD: tempo, vidas, piquetes, distância do colapso ao ponto protegido (FR-008)

## Phase 5: User Story 3 — Difícil (P2)

- [x] T019 [US3] Difícil com velocidade própria e `inimigos: true` (instanciação na 005) — sem inimigos até a 005

## Phase 6: User Story 4 — Vidas, game over e checkpoints (P2)

- [x] T020 [US4] Derrota → −1 vida → retomada no checkpoint (seções fechadas, tempo, piquetes coletados) ou no início (US4.1, US4.4)
- [x] T021 [US4] Fechamento em RN intermediária vira checkpoint; seção seguinte com a mira da RN (FR-007)
- [x] T022 [US4] Fim de jogo → Mapa com vidas restauradas (US4.2)
- [x] T023 [US4] Arte e coleta dos piquetes; +1 vida a cada 100 (US4.3)
- [x] T024 [US4] Fase `teste-004` (longa, RN intermediária, abismo, piquetes) e item no Mapa

## Phase 7: User Story 5 — Saves e recordes (P2)

- [x] T025 [US5] Conclusão grava recorde e `concluidas` só no save ativo; tela de resultado com resumo por seção, tempo e "novo recorde" (US5.2, US5.3, FR-010)

## Phase 8: Polish

- [x] T026 E2E `tests/e2e/modos.spec.ts`: título → save → mapa → dificuldade; colapso derrota e tira vida; recarregar mantém vidas e recordes (SC-003); saves independentes (SC-004) — 3 testes (título/dificuldade/saves; colapso e vida persistida; checkpoint na RN-M); `lance.spec` confere o recorde
- [x] T027 Atualizar e2e existentes (título mudou); README, `docs/simplificacoes.md`, `docs/decisoes.md`, `docs/glossario.md`, `ASSETS.md` — fumaça atualizada ao novo título; menus selecionam com `pointermove`
- [ ] T028 Playtest e calibração (SC-001) — **autor**

## Dependencies

- T001–T003 → T004–T011 → US1 → US2 → US3/US4/US5 → Polish
