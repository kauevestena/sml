---
description: "Tasks — 005 Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups"
---

# Tasks: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Input**: `specs/005-inimigos-epi/` (`plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`)

**Prerequisites**: 001–004 concluídas.

**Tests**: obrigatórios para o domínio (Princípio IV) — escritos antes da implementação.

## Phase 1: Setup & Contratos

- [x] T001 Criar `public/data/inimigos.json` e validar contra `specs/005-inimigos-epi/contracts/inimigos.schema.json` em `scripts/validar-fases.ts` (`data-model.md` §1: `pisaoVyPxQ`, `alcanceEncontroM`, `epi.*`, `criaturas.*`)
- [x] T002 [P] Estender `specs/001-fundacao-plataforma/contracts/fase.schema.json`, `src/domain/fase/carregarFase.ts` e `scripts/tiled-para-fase.ts` para validar `EntidadeFase.tipo`, `EntidadeFase.x`, `EntidadeFase.z` e `EntidadeFase.props` (`data-model.md` §3; FR-001, FR-006, FR-007)
- [x] T003 [P] Estender `specs/004-modos-dificuldade/contracts/save.schema.json` com `Save.bestiario` (`data-model.md` §6; FR-009)
- [x] T004 [P] Adicionar chaves bilíngues em `src/i18n/pt-BR.json` e `src/i18n/en.json`: EPIs básicos e complementares (NR-6), fichas das 8 criaturas, avisos de perturbação/caixa/Saci, derrota por dano e tela EPIs & Bestiário (FR-004, FR-005, FR-006, FR-009)

## Phase 2: Foundational (Domínio Puro — Testes Antes)

- [x] T005 [P] Escrever testes unitários em `tests/unit/domain/inimigos/parametros.test.ts` cobrindo `catalogo.ts` e `parametros.ts` (`FichaCriaturaMeta.*`, validação de `public/data/inimigos.json`)
- [x] T006 [P] Escrever testes unitários em `tests/unit/domain/inimigos/epi.test.ts` cobrindo `EstadoEpi.*`, `CaixaEquipamento.*`, absorção de dano pela perneira com 2 s de invulnerabilidade, duração de 15 s do repelente, luvas e abertura de caixa (`data-model.md` §4; US4, FR-006, FR-007)
- [x] T007 [P] Escrever testes unitários em `tests/unit/domain/inimigos/criaturas.test.ts` cobrindo as 8 criaturas (`Criatura.*` em `data-model.md` §5): pisão/afugentamento sem morte (SC-001), tatu-bola (enrolar 8 s, chutar, quicar em parede, fugir na borda de abismo/colapso, carregar/arremessar com luvas, afugentar outros inimigos, perturbar mira), Saci (avançar até a mira, perturbar PM, dissipar em disparada), pernilongos/marimbondos com e sem repelente, formigueiro, Boitatá e Mula-sem-cabeça (US1–US4, FR-001..FR-004)
- [x] T008 [P] Escrever testes unitários em `tests/unit/domain/nivelamento/levantamento.test.ts` e `tests/unit/domain/progresso/save.test.ts` para `Levantamento.perturbarRe()` (5–30 mm, alerta `perturbado` geométrico e trigonométrico) e `Save.bestiario` / `encontrarCriatura` (`data-model.md` §6–§7; FR-004, FR-009)
- [x] T009 Implementar `src/domain/inimigos/catalogo.ts`, `src/domain/inimigos/parametros.ts`, `src/domain/inimigos/epi.ts` e `src/domain/inimigos/criaturas.ts` até passarem todos os testes de T005–T007
- [x] T010 Implementar `perturbarRe()` em `src/domain/nivelamento/levantamento.ts`, propagação de `perturbacaoMm` e `alertas` em `src/domain/nivelamento/trigonometrico.ts` e `src/domain/nivelamento/caderneta.ts`, e `bestiario` / `encontrarCriatura` em `src/domain/progresso/save.ts` até passarem os testes de T008

## Phase 3: Arte em Pixel Art de 16 Bits (Princípio III & SC-001)

- [x] T011 Criar `src/game/arte/inimigos.ts` com sprites 16 bits originais (sem animação de morte — SC-001): tatu-bola (andar, bola parada/rolando; distinto de mascotes registrados), quero-quero (pousado e voando), formigueiro de saúvas, nuvem de pernilongos, casa e enxame de marimbondos, redemoinho do Saci, Boitatá, Mula-sem-cabeça, caixa de equipamento (fechada/aberta) e ícones dos 7 EPIs; registrar em `src/game/arte/texturas.ts`, testar em `tests/unit/game/arte.test.ts` e documentar em `ASSETS.md`

## Phase 4: User Story 1 & 2 — Pisão, Afugentamento e Tatu-bola em Jogo (P1) 🎯

- [x] T012 [US1] Carregar `inimigos.json` em `src/game/scenes/Boot.ts` (`Contexto.inimigos` em `src/game/contexto.ts`) e implementar `src/game/inimigos/ControleInimigos.ts`: instanciação restrita ao Speedrun Difícil, renderização das criaturas, quique no pisão, dano lateral (`derrota('dano')`) e registro de encontro no save
- [x] T013 [US2] Integrar interações do tatu-bola em `ControleInimigos.ts`, `src/game/scenes/FaseTeste.ts` e `src/game/nivelamento/ControleLevantamento.ts`: enrolar, chutar, carregar junto às mãos de Romário com luvas, arremessar, pular de Lagartonho sobre o tatu rolando (edge case 3) e `perturbarMira()`

## Phase 5: User Story 3 — Saci e Perturbação Didática do PM (P2)

- [x] T014 [US3] Integrar redemoinho do Saci, aviso didático (Veiga et al. 2012, p. 209–210) ao perturbar a mira de ré, dissipação em disparada e nota explicativa de PM perturbado na tela de resultado (`src/game/nivelamento/Resultado.ts`) (FR-004)

## Phase 6: User Story 4 — EPIs, Caixas de Equipamento e Menu Bestiário (P2)

- [x] T015 [US4] Integrar caixas de equipamento (etiqueta de ação, abertura com botão de ação, tooltip de segurança), efeitos visuais de invulnerabilidade piscando (perneira) e repelente em `ControleInimigos.ts` e `FaseTeste.ts`, e indicadores de EPIs complementares ativos em `src/game/scenes/Hud.ts` (FR-005..FR-007)
- [x] T016 [US4] Criar `src/game/scenes/Bestiario.ts` e estilos em `src/estilo.css` com fichas bilíngues dos 7 EPIs (NR-6) e das 8 criaturas (desbloqueadas após o 1º encontro), ligando o menu em `src/game/scenes/Titulo.ts`, `src/game/scenes/Mapa.ts` e `src/game/scenes/Pausa.ts` (FR-005, FR-006, FR-009)
- [x] T017 [US4] Criar a fase `public/data/fases/teste-005.json` (nivelamento, tatu-bola, quero-quero, Saci, pernilongos, formigueiro, marimbondos, caixas dos 3 EPIs e piquetes), adicionar entidades de Difícil em `public/data/fases/teste-004.json` e registrar `teste-005` em `src/game/fases.ts`

## Phase 7: Polish, E2E & Documentação

- [x] T018 Criar `tests/e2e/inimigos.spec.ts` cobrindo: ausência de inimigos/caixas fora do Difícil; caixas de EPI, perneira absorvendo dano e Bestiário desbloqueado; Saci perturbando PM na caderneta
- [x] T019 Atualizar `README.md`, `docs/decisoes.md`, `docs/simplificacoes.md`, `docs/glossario.md` e `.gitignore`; rodar toda a bateria do CI e abrir PR para `main`
- [ ] T020 Playtest em turma (SC-002 descoberta do chute do tatu-bola; SC-003 citação de 3 EPIs) — **autor**

## Dependencies

- T001–T004 → T005–T010 (TDD domínio) → T011 (arte) → T012–T017 (jogo/UI/fase) → T018–T019 (E2E, docs e PR)
