---
description: "Tasks — 005 Bestiário, pisão, tatu-bola e EPIs"
---

# Tasks: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Input**: `specs/005-inimigos-epi/` (plan.md, spec.md, research.md, data-model.md, contracts/)

**Prerequisites**: 004 concluída.

**Tests**: obrigatórios para o domínio (Princípio IV) — escritos antes.

## Phase 1: Setup

- [x] T001 `public/data/bestiario.json` + `contracts/bestiario.schema.json`; validação no `validar-fases`
- [x] T002 [P] Entidades no esquema de fase (tipos conhecidos, `props.conteudo`, `props.ate`) e em `carregarFase`
- [x] T003 [P] Chaves i18n: fichas de criaturas (nome, bioma, curiosidade, conservação), fichas de EPI, avisos

## Phase 2: Foundational (domínio)

- [x] T004 [P] Testes de `inimigos/criaturas.ts`: criação pelas entidades; tatu (andar, virar, enrolar, rolar, quicar no limite, cair na lacuna, fugir); quero-quero (rasante, descanso); pernilongos e marimbondos (perseguir, repelente, voltar); Saci (surgir, ir à mira, perturbar) (FR-001–FR-003, US1–US3)
- [x] T005 [P] Testes de `inimigos/interacoes.ts`: pisão × contato lateral; chute; carregar com luvas; dissipar o Saci; nunca pisáveis (US1, US2, US3)
- [x] T006 [P] Testes de `inimigos/epi.ts`: perneira absorve, invulnerabilidade, repelente, caixas (US4, FR-006, FR-007)
- [x] T007 [P] Testes de `Levantamento.perturbarRe` e da caderneta "PM perturbado" (FR-004)
- [x] T008 [P] Testes de `progresso/bestiario.ts` (FR-009) e de `quicar` (controlador)
- [x] T009 Implementar os módulos de domínio

## Phase 3: User Story 1 — Pisão e afugentamento (P1) 🎯

- [x] T010 [US1] Arte: tatu-bola, quero-quero, saúvas, pernilongos, marimbondos, redemoinho do Saci, caixa; Romário com perneira/luvas
- [x] T011 [US1] `ControleCriaturas`: sprites, estados, fuga sem morte; pisão com quique; dano → perneira ou derrota (004)

## Phase 4: User Story 2 — Tatu-bola (P1)

- [x] T012 [US2] Chute, rolagem, afugentar outros, perturbar a mira, carregar e arremessar com luvas; Lagartonho pula a bola

## Phase 5: User Story 3 — Saci (P2)

- [x] T013 [US3] Redemoinho até a mira de ré; perturbação com aviso; dissipar em disparada (risada)

## Phase 6: User Story 4 — EPIs (P2)

- [x] T014 [US4] Caixas com o botão de ação; HUD dos EPIs; invulnerabilidade piscando; névoa do repelente
- [x] T015 [US4] Tela "EPIs e Bestiário" (pausa e mapa) com fichas; aviso no primeiro encontro e ao pegar EPI (FR-005, FR-009)

## Phase 7: Polish

- [x] T016 Fase `teste-005` (todas as criaturas do Mundo 1 e caixas) e item no mapa
- [x] T017 E2E `tests/e2e/inimigos.spec.ts` (research §7) — 3 testes; `&semColapso` (só no modo e2e) desliga o colapso
- [x] T018 Docs: README, `simplificacoes.md`, `decisoes.md`, `glossario.md`, `ASSETS.md` (checklist do Princípio III)
- [ ] T019 Playtest (SC-002, SC-003) — **autor**

## Phase 8: Aproveitamento do PR #8 (implementação alternativa)

- [x] T021 Robustez do domínio: validação estrita (`> 0`) e teste Ajv do `bestiario.json`; obstáculos sólidos barram o tatu; janela de graça do chute (`epi.gracaChuteS`)
- [x] T022 [P] Boitatá e Mula-sem-cabeça no domínio (`criaturas.ts`, `interacoes.ts`, `bestiario.json`, schemas) com testes escritos antes; fuga genérica também para nuvens
- [x] T023 [P] Arte (`arte/criaturas.ts`), sprites (`ControleCriaturas`), entidades em `teste-005`, fichas e dicas PT-BR/EN
- [x] T024 Bestiário visual: ícones dos 7 EPIs e retratos (`arte/epis.ts`), silhuetas, contador de descobertas, EPIs básicos separados em camisa e calça e entrada "EPIs e bestiário" no título
- [x] T025 Feedback em jogo: etiqueta "X: abrir" sobre a caixa, ícone do EPI subindo ao abrir, aviso ao carregar o tatu e nota "PM perturbado" na tela de resultado
- [x] T026 Testes: arte (SC-001 com Boitatá, Mula, ícones e retratos), e2e (etiqueta da caixa, ficha de EPIs, Bestiário pelo título)
