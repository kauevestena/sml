---
description: "Tasks — 002 Nivelamento geométrico"
---

# Tasks: Nivelamento geométrico pelo método das visadas iguais

**Input**: `specs/002-nivelamento-geometrico/` (plan.md, spec.md, research.md, data-model.md, contracts/)

**Prerequisites**: feature 001 concluída (perfil, controlador, HUD base, i18n, RNG).

**Tests**: obrigatórios para `src/domain/nivelamento/**` (Princípio IV).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [x] T001 Criar `public/data/regras.json` com valores e fontes do data-model e validação contra `contracts/regras.schema.json` em `src/domain/nivelamento/regras.ts`, incluindo sobrescritas por fase (visadaMaxM ≤ 80 m; sem sobrescrever n nem hs) + teste (FR-014, FR-016, FR-018)
- [x] T002 [P] Criar fase `public/data/fases/teste-002.json` (plano, ondulações até 10 %, poças de 1,5 m e 3 m, crista que obstrui, RN final)
- [x] T003 [P] Adicionar chaves i18n de nivelamento (mensagens de regra, HUD, caderneta) em `src/i18n/pt-BR.json` e `src/i18n/en.json`

## Phase 2: Foundational (domínio)

- [x] T004 [P] Testes de `leituras.ts`: C×S (exemplo p. 207 → 5 m), verificação dos fios ≤ 0,002 m, arredondamento ao mm em `tests/unit/domain/nivelamento/leituras.test.ts` (FR-007, SC-001)
- [x] T005 [P] Testes de `modeloErro.ts`: cada componente isolado; colimação e curvatura cancelam com visadas iguais; índice cancela com nº par; inclinação zero parado em `tests/unit/domain/nivelamento/modeloErro.test.ts` (FR-010)
- [x] T006 [P] Testes de `faixaValida.ts`: plano → limite 80 m; rampa s → d ≤ (hi − 0,50)/s; poça 1,5 m → x_n deslocado ≤ 1 m; poça 3 m → inválido; crista → obstrução; motivos corretos em `tests/unit/domain/nivelamento/faixaValida.test.ts` (FR-004, FR-006)
- [x] T007 [P] Testes de `fechamento.ts`: exemplo p. 215–216 (t = 9,4 mm); estrelas por fração de t; situações aprovado / fora da tolerância / rejeitado (≥ 1,00 m) em `tests/unit/domain/nivelamento/fechamento.test.ts` (FR-011, FR-015, FR-017, FR-018, SC-001)
- [x] T008 Implementar `src/domain/nivelamento/leituras.ts` até T004 passar
- [x] T009 Implementar `src/domain/nivelamento/modeloErro.ts` até T005 passar
- [x] T010 Implementar `src/domain/nivelamento/faixaValida.ts` até T006 passar (amostragem + bissecção; ≤ 4 ms — SC-005)
- [x] T011 Implementar `src/domain/nivelamento/lance.ts` e `secao.ts` (paridade, extensão, σ propagado) com testes (FR-008, FR-009)
- [x] T012 Implementar `src/domain/nivelamento/fechamento.ts` até T007 passar

**Checkpoint**: domínio completo e testado.

## Phase 3: User Story 1 — Lance completo (P1) 🎯 MVP

- [x] T013 [US1] Aljava com Mira 1/Mira 2 e retorno animado em `src/game/nivelamento/Aljava.ts`, `MiraSprite.ts` (FR-001, FR-002) — implementado em `src/game/nivelamento/ControleLevantamento.ts` (aljava, miras, Lagartonho, linha de visada e HUD num controlador só) e arte em `src/game/arte/topografia.ts`
- [x] T014 [US1] Ação "instalar" só no chão e na faixa (checagem exata) na cena de fase (FR-003)
- [x] T015 [US1] Lagartonho (máquina de estados: correr, montar, ler, desmontar) em `src/game/nivelamento/Lagartonho.ts` (FR-006) — máquina de estados `livre → indo → lendoRe → lendoVante → devolvendo | fim` no `ControleLevantamento`
- [x] T016 [P] [US1] Renderizar faixa válida com cor + hachura em `src/game/nivelamento/FaixaRenderer.ts` (FR-005) — `src/game/arte/faixa.ts` (ciano com hachura diagonal; inválidos com hachura cruzada cinza)
- [x] T017 [P] [US1] Linha de visada tracejada durante a leitura em `src/game/nivelamento/LinhaVisada.ts` — no `ControleLevantamento` (linha tracejada a hi = 1,50 m e etiqueta com o fio médio; câmera enquadra o nível)
- [x] T018 [US1] HUD de levantamento (Δh acumulado, cota, nº de lances/paridade, extensão, σ) em `src/game/nivelamento/HudLevantamento.ts` (FR-009) — `Hud.levantamento()` em `src/game/scenes/Hud.ts`

## Phase 4: User Story 2 — Fechamento e caderneta (P1)

- [x] T019 [US2] Encerrar a seção ao instalar a vante na RN final, calcular o resultado e tratar "rejeitado" (recomeçar a seção na RN inicial) (FR-011, FR-017)
- [x] T020 [P] [US2] Gerar caderneta e CSV PT/EN em `src/domain/nivelamento/caderneta.ts` + testes (FR-012, SC-006)
- [x] T021 [US2] Cena de resultado com caderneta, perfil, Ec/t, situação, estrelas, alerta de paridade, CSV e imprimir em `src/game/nivelamento/scenes/Resultado.ts` (FR-011, FR-012, FR-015, FR-017) — tela HTML `src/game/nivelamento/Resultado.ts` (sem cena Phaser própria)
- [x] T022 [US2] E2E: concluir `teste-002` por roteiro de entrada e validar o CSV baixado em `tests/e2e/lance.spec.ts`

## Phase 5: User Story 3 — Motivos da invalidade (P2)

- [x] T023 [US3] Balão com a primeira regra violada e fonte ao tentar instalar fora da faixa (FR-013)
- [x] T024 [US3] Opção "mostrar motivos" (ícones sobre trechos inválidos), ligada no Treinamento — etiqueta com o motivo sobre Romário; sempre ligada até existirem os modos (spec 004)

## Phase 6: User Story 4 — Obstáculo no ponto médio (P2)

- [x] T025 [US4] Renderizar obstáculos (água, rocha, lama) e deslocamento de Lagartonho; registrar visadas diferentes na caderneta (FR-006) — água, lama e rocha pintadas em `src/game/arte/faixa.ts`

## Phase 7: User Story 5 — Mini-perfil e caderneta parcial (P3)

- [x] T026 [P] [US5] Mini-perfil no topo com faixa válida inteira em `src/game/nivelamento/MiniPerfil.ts` — `src/game/nivelamento/MiniPerfil.ts` (canvas 128 × 24 px)
- [x] T027 [US5] Caderneta parcial no menu de pausa

## Phase 8: User Story 6 — Boas práticas e precisão (P3)

- [x] T028 [US6] Inclinação ao fincar em movimento + dica do nível de cantoneira (FR-010)
- [x] T029 [US6] Teste Monte Carlo (1 000 sementes) boas × más práticas em `tests/unit/domain/nivelamento/monteCarlo.test.ts`; calibrar `regras.json` (SC-002, SC-003)

## Phase 9: Polish

- [x] T030 [P] Documentar simplificações didáticas (nível alinhado, mira a prumo quando parado) em `docs/simplificacoes.md` (Princípio I)
- [ ] T031 Avaliação em sala: questão aberta sobre nível no meio e faixa em subida (SC-004)

## Dependencies & Execution Order

- T001 → T004–T012 (domínio) → US1 → US2; US3–US6 após US1.
- Testes de domínio [P] entre si; implementações seguem seus testes.
