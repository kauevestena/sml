---
description: "Tasks — 003 Nivelamento trigonométrico"
---

# Tasks: Nivelamento trigonométrico para atravessar abismos

**Input**: `specs/003-nivelamento-trigonometrico/` (plan.md, spec.md, research.md, data-model.md)

**Prerequisites**: 002 concluída.

**Tests**: obrigatórios para o domínio (Princípio IV) — escritos antes.

## Phase 1: Setup

- [x] T001 Novas chaves em `public/data/regras.json` e `contracts/regras.schema.json` (002) + `regras.ts` (FR-005, FR-007)
- [x] T002 Esquema de fase: `nivelamento` (booleano) e `arvore` removido de `obstrucoesVisada` (decisão do autor); `teste-001` com `"nivelamento": false`
- [x] T003 [P] Fase `public/data/fases/teste-003.json` (abismo de 6 m, outra margem 1 m mais alta) e item no título
- [x] T004 [P] Chaves i18n (equipamento, motivos da zona-alvo, medição, caderneta trigonométrica)

## Phase 2: Foundational (domínio)

- [x] T005 [P] Testes de `trigonometrico.ts`: exercícios 12.4.3 e 12.4.5 (eq. 12.30/12.32), Z em ° ′ ″, erros com semente (FR-006, FR-007, SC-001)
- [x] T006 [P] Testes de `zonaAlvo.ts`: além do abismo, Dh ≤ 150 m, visada livre, solo firme, greide, RN final (FR-005)
- [x] T007 [P] Testes de `arremesso.ts`: parábola, pouso, queda no abismo, batida na parede (FR-004)
- [x] T008 [P] Testes de barreira: bloqueia andar e pular; desativada não bloqueia (FR-002)
- [x] T009 Implementar `trigonometrico.ts`, `zonaAlvo.ts`, `arremesso.ts` e barreiras em `mundo.ts`/`colisao.ts`/`carregarFase.ts`
- [x] T010 `levantamento.ts`: troca de equipamento perto do abismo, zona-alvo, `medirTrigonometrico`, paridade por trechos, extensão com Dh + testes (FR-003, FR-008, FR-010)
- [x] T011 Caderneta e CSV com colunas trigonométricas + testes (US3)

## Phase 3: User Story 1 — Medir e atravessar (P1) 🎯

- [x] T012 [US1] Arte: bastão com prisma (hs = 1,60 m), estação total no tripé (hi = 1,50 m), fita zebrada — `src/game/arte/topografia.ts` (`bastao`, `estacaoTotal`, `fitaZebrada`)
- [x] T013 [US1] Fita zebrada na fase (barreira ativa) e balão sugerindo o trigonométrico (FR-002)
- [x] T014 [US1] Troca de equipamento contextual e estação levada ao último PM pelo Lagartonho (FR-003) — "instalar" contextual: fora da faixa e até 12 m antes do abismo, troca para o prisma
- [x] T015 [US1] Medição: linha estação–prisma, Z e Di, Δh no HUD/aviso, fita recolhida, prisma vira PM e mira de ré, mira do PM volta à aljava (FR-006, FR-008)
- [x] T016 [US1] Lagartonho salta o abismo depois de Romário (FR-009); queda após a medição → reaparecer no último PM — o salto do Lagartonho fica no `ControleLevantamento`; a queda reaparece sobre a ré atual

## Phase 4: User Story 2 — Mirar e arremessar (P2)

- [x] T017 [US2] Mira (segurar), arco previsto, ângulo com cima/baixo, força oscilante, arremesso ao soltar (FR-004) — segurar ≥ 0,25 s mira; o arco previsto usa `trajetoria()` do domínio (o mesmo cálculo do voo)
- [x] T018 [US2] Zona-alvo destacada (cor + hachura); fora dela o bastão volta em 1 s com o motivo

## Phase 5: User Story 3 — Caderneta (P3)

- [x] T019 [US3] Colunas trigonométricas na tabela e no CSV; nota da correção de curvatura e refração no resultado
- [x] T020 [US3] E2E `tests/e2e/abismo.spec.ts`: fita bloqueia, troca, arremesso fora/dentro, medição, travessia, fechamento

## Phase 6: Polish

- [x] T021 `validar-fases` resolve abismos pelo trigonométrico; docs (`simplificacoes.md`, `decisoes.md`, ASSETS.md, README)
- [ ] T022 Playtest: ≥ 90 % completam o primeiro abismo em ≤ 3 arremessos (SC-002); avaliação em sala (SC-003)
