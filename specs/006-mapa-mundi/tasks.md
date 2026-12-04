---
description: "Tasks — 006 Mapa-múndi"
---

# Tasks: Mapa-múndi com caminhos guiados e bifurcações

**Input**: `specs/006-mapa-mundi/` (plan.md, spec.md, research.md, data-model.md, contracts/)

**Tests**: obrigatórios para o domínio (Princípio IV) — escritos antes.

## Phase 1: Setup

- [x] T001 `public/data/mapa.json` + `contracts/mapa.schema.json`; validação no `validar-fases` (nós com arquivo de fase)
- [x] T002 [P] RN alternativa na `teste-004` e bônus `teste-006` (provisórios até a 007)

## Phase 2: Foundational (domínio)

- [x] T003 [P] Testes e implementação de `mapa/grafo.ts` (FR-001, FR-002, FR-003)
- [x] T004 [P] Testes e implementação de saídas, arestas vistas e posição no save; compatibilidade com saves da 004 (FR-005)
- [x] T005 [P] Testes e implementação de `progresso/exportar.ts` (SC-002)
- [x] T006 [P] Testes e implementação da RN alternativa no levantamento e nas seções; validação em `carregarFase`

## Phase 3: User Story 1 — Navegar (P1) 🎯

- [x] T007 [US1] Arte do mapa (fundo dos dois mundos, nós, Romário visto de cima) — `src/game/arte/mapa.ts`
- [x] T008 [US1] Cena `Mapa`: caminhos revelados, Romário no nó salvo, direcional e toque, entrar na fase (dificuldade no Speedrun), "em construção"

## Phase 4: User Story 2 — Revelar caminhos (P1)

- [x] T009 [US2] Saída da fase gravada na conclusão; revelação animada com piquetes; `arestasVistas`

## Phase 5: User Story 3 — Informações e recordes (P2)

- [x] T010 [US3] Painel do nó: nome, conteúdo, estrelas, tempos (por dificuldade no Speedrun)

## Phase 6: Base de campo (FR-006) e saves (FR-005)

- [x] T011 Base de campo: opções, EPIs e bestiário, glossário, tutorial, exportar/importar save, fases de teste

## Phase 7: Polish

- [x] T012 E2E `tests/e2e/mapa.spec.ts`: save novo só abre a 1-1; andar e entrar; revelação após concluir; exportar → importar (SC-002)
- [x] T013 Docs: README, decisões, glossário, ASSETS
- [ ] T014 Playtest SC-001 (achar a 1-1 em ≤ 15 s) — **autor**

## Notas da implementação (T007–T013)

- O movimento (trajeto, nó de passagem, alvo de toque, arestas novas) ficou em `src/domain/mapa/movimento.ts`, com
  testes antes (Princípio IV); `src/game/scenes/Mapa.ts` só desenha e lê a entrada.
- Caminhos fixos (sem `revela`, como base → 1-1) não animam; só os revelados por uma saída.
- A lista de fases da 004 virou "Fases de teste" na base de campo; `?fase=<id>` continua entrando direto.
- `tests/e2e/mapa.spec.ts` monta o progresso direto no `localStorage` (a conclusão de cada fase já é coberta pelas
  specs de fase; `lance.spec.ts` confere que a saída é gravada).
- **T014 fica para o autor:** cronometrar um jogador novo achando e entrando na 1-1 (meta: ≤ 15 s). O save novo
  deixa só a 1-1 aberta (as demais parecem pedras), e o aviso e o botão "Base de campo" ficam no topo.
