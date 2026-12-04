---
description: "Tasks — 008 Identidade visual, personagens e áudio"
---

# Tasks: Identidade visual, personagens e áudio

## Phase 1: Trilha e efeitos (US4, FR-011–FR-017)

- [x] T001 Testes e implementação de `escala.ts`, `viola.ts`, `partitura.ts`, `efeitos.ts` e `sequenciador.ts` (FR-012, FR-014)
- [x] T002 Esquemas `musica.schema.json` e `efeitos.schema.json`; validação no `validar-fases` (FR-011)
- [x] T003 Seis partituras originais (título, mapa, Mundo 1, Mundo 2, vitória, derrota) e `efeitos.json` (FR-013, FR-016)
- [x] T004 Sintetizador Web Audio e serviço de áudio: gesto, aba oculta, volumes, pan (FR-015, FR-016)
- [x] T005 Ligação nas cenas (título, mapa, fase, derrota/vitória) e nos eventos de jogo; volumes nas Opções
- [x] T006 Testes: serviço com contexto falso, e2e `audio.spec.ts`; render offline para conferir nível sem clipping
- [x] T007 `ASSETS.md` com faixas e efeitos + checklist do Princípio III (FR-004, FR-005, SC-005)
- [ ] T008 Teste "às cegas" da trilha e da viola (SC-004) — **autor**

## Phase 2: Identidade visual (US1–US3, US5) — próximas etapas

- [x] T009 Animações mínimas de Romário (instalar mira, arremessar bastão, dano) e de Lagartonho (montar nível, montar estação total, saltar, comemorar), ligadas às cenas (FR-002, FR-003)
- [x] T010 Contraste do HUD e dos menus ≥ 4,5:1 conferido em teste (SC-003, `tests/unit/contraste.test.ts`)
- [ ] T011 Teste às cegas de Romário e Lagartonho (SC-002) — **autor**
- [x] T012 Luizão e Teiúzito (US5): arte, texturas, testes de equivalência e distinção, `ASSETS.md` e checklist; entram em cena com a disputa (spec 009) — teste às cegas (SC-002) é do **autor**

## Phase 3: Mapa-múndi de 16 bits (US6, FR-018–FR-020)

- [x] T013 Arte do mapa por código: terreno em camadas (chapada com paredão e escadas, morro, vereda e lagoa, campus, rio com margem, serra, mata atlântica, cachoeira), quadros animados de água, marcos em relevo (variantes saída alternativa e marco geodésico), Romário em 4 direções; testes em `tests/unit/game/arte.test.ts`
- [x] T014 Cena do mapa: estradas largas contornadas, animações (água, cachoeira, fumaça, balanço de Romário), direção do sprite pelo trajeto, sombra, painel em faixa com moldura; e2e da 006 sem mudanças de contrato
- [x] T015 `ASSETS.md` + checklist do Princípio III no PR; `docs/decisoes.md`
- [ ] T016 Teste às cegas do mapa (SC-006) — **autor**

## Phase 4: Tela de abertura (US7, FR-021–FR-024)

- [x] T017 Domínio: `temProgresso` e `ehSaveNovo` em `src/domain/progresso/save.ts`, com testes antes (FR-022)
- [x] T018 Ilustração vetorial de Romário e Lagartonho costas com costas e emblema vetorial em
      `src/game/arte/ilustracao.ts`; testes em `tests/unit/game/ilustracao.test.ts` (FR-021)
- [x] T019 Cena `Abertura` (Boot → Abertura → Título), modal de confirmação reutilizável, CSS, i18n, e2e
      (`tests/e2e/abertura.spec.ts` e ajustes dos que partem do título), `ASSETS.md` e `docs/decisoes.md`
      (FR-022–FR-024)
- [ ] T020 Teste às cegas da abertura (SC-007) — **autor**
