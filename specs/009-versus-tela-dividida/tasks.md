---
description: "Tasks — 009 Disputa em tela dividida"
---

# Tasks: Disputa em tela dividida (Velocidade, Precisão e Pontos)

**Input**: `specs/009-versus-tela-dividida/` (spec.md, plan.md)

## Etapa A — Domínio e dados (FR-004–FR-010, FR-014, FR-016)

- [x] T001 `versus.json` + `contracts/versus.schema.json` + `parametros.ts`, validados no `validar-fases` (FR-016)
- [x] T002 Pontuação e decisão dos três modos, com desempate, "não concluiu" e sem vencedor (FR-005, FR-006, SC-003)
- [x] T003 Sessão: contagem, relógio, penalidades, janela final e limite de segurança (FR-007, FR-008)
- [x] T004 Itens de disputa (um por vez, recarga) e placar da sessão (FR-010, US5.2)
- [x] T005 Sementes por lance e da revanche; `Levantamento.erroPorLance` (FR-009, SC-002)
- [x] T006 `t_ref` por fase e dificuldade, conferido nas 12 fases (FR-006, FR-016)

## Etapa B — Entrada de dois jogadores (FR-011, US3)

- [x] T007 Atribuição de dispositivos por "aperte um botão", trocável antes da largada (domínio)
- [x] T008 Conjuntos de teclas P1/P2, remapeamento por jogador sem conflito entre os conjuntos (tela “Teclas da disputa” nas Opções)
- [x] T009 Gamepads por índice (um `ControladorEntrada` por jogador); desconexão pausa e pede reatribuição
- [x] T010 Preferências da disputa em chave própria de `localStorage` (FR-014); teste de que os saves não mudam (SC-001)

## Etapa C — Duas pistas na tela (FR-001–FR-003, FR-012, FR-013, FR-015)

- [x] T011 Cena de pista parametrizada (contexto de pista, sem vidas, sem save) e tela dividida (empilhada e lado a lado)
- [x] T012 Lobby (fase, modo de disputa, dificuldade, layout, dispositivos) e entrada no título — a opção “Atrapalhar o rival: sim/não” entrou com os itens (T014)
- [x] T013 HUD por pista com rótulo e borda de P1/P2; contagem de largada; pausa conjunta
- [x] T014 Itens: caixas de disputa, tatu-bola e redemoinho na pista do rival; opção “Atrapalhar o rival” no lobby (`caixas.ts`, `lancamento.ts`, `ControleCriaturas`, `CenaFase.receberItemDoRival`)
- [x] T015 Resultado lado a lado, vencedor e motivo, revanche, placar, caderneta por jogador
- [x] T016 Luizão e Teiúzito em cena (arte pronta, spec 008 T012), efeitos com pan por pista (FR-015)
- [x] T017 E2E da disputa (`tests/e2e/disputa.spec.ts`, inclui os itens) e `npm run perf` com duas pistas (`tests/perf/disputa.perf.test.ts`, SC-005)
- [ ] T018 Playtests SC-004, SC-006 e teste às cegas SC-007 — **autor**
