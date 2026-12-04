---
description: "Tasks — 007 Fases"
---

# Tasks: Formato de fases e campanha de 12 fases

**Input**: `specs/007-fases/` (spec.md, plan.md)

## Phase 1: Formato e ferramentas

- [x] T001 Conversor Tiled lê `obstaculos`, `obstrucoes`, `entidades` e regras da fase, com testes (FR-001)
- [x] T002 Validador informa tempo mínimo e margem por dificuldade; avisa tédio e tempo fora da faixa (FR-003, FR-008)

## Phase 2: Campanha

- [x] T003 12 fases em `public/data/fases/` conforme a tabela do FR-004 (FR-002, FR-005–FR-007)
- [x] T004 `tests/unit/domain/fase/campanha.test.ts`: relevo, abismos, visada, extensão, RN alternativa, criaturas (SC-001)
- [x] T005 `mapa.json` e `src/game/fases.ts` apontam para as fases reais; conteúdo didático nos catálogos i18n

## Phase 3: Verificação e docs

- [x] T006 E2E `tests/e2e/campanha.spec.ts`: as 12 fases abrem em Treinamento e no Speedrun Difícil; `mapa.spec.ts` usa ids reais
- [x] T007 Guia do professor `docs/guia-fases.md`, decisões, README (SC-003)
- [ ] T008 Playtest SC-002 (3–8 min por fase em Treinamento) e SC-004 (desafiadora ≥ 80 %) — **autor**
- [ ] T009 Teste do guia com um professor (SC-003: ≤ 30 min) — **autor**
