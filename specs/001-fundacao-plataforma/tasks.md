---
description: "Tasks — 001 Fundação de plataforma"
---

# Tasks: Fundação de plataforma

**Input**: `specs/001-fundacao-plataforma/` (plan.md, spec.md, research.md, data-model.md, contracts/)

**Tests**: obrigatórios para `src/domain/**` (constituição, Princípio IV) — escrever antes e ver falhar.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência)
- **[Story]**: US1…US5 da spec

## Phase 1: Setup

- [x] T001 Inicializar projeto Vite + TypeScript 7 (strict) em `package.json`, `tsconfig.json`, `vite.config.ts` (base `/str/`), `index.html` (FR-001)
- [x] T002 Adicionar dependência `phaser@^4.2` e bootstrap mínimo em `src/main.ts` (FR-001)
- [x] T003 [P] Configurar ESLint + Prettier com regra `no-restricted-imports` de `phaser` em `src/domain/**` (FR-014)
- [x] T004 [P] Configurar Vitest com cobertura em `vitest.config.ts` e script `npm test`
- [x] T005 [P] Configurar Playwright em `playwright.config.ts` (usar o Chromium pré-instalado; `--trace off`) e script `npm run e2e`
- [x] T006 [P] Criar `ASSETS.md` e placeholders (ajuste: pixel art de 16 bits gerada por código em `src/game/arte/`, MIT, em vez de Kenney; fonte Pixelify Sans, OFL) (Princípio III)
- [x] T007 Workflow `.github/workflows/ci.yml`: typecheck, lint, test, build, checagem de orçamento ≤ 3 MB gzip (FR-015, SC-001)
- [x] T008 Workflow `.github/workflows/deploy.yml`: build + `actions/deploy-pages` na `main` (FR-015)

## Phase 2: Foundational (bloqueia todas as histórias)

- [x] T009 [P] Teste + implementação de PRNG com semente em `tests/unit/domain/rng.test.ts`, `src/domain/rng.ts`
- [x] T010 [P] Testes do perfil (z(x), greide, lacunas, maxZ em intervalo) em `tests/unit/domain/terreno/perfil.test.ts` (FR-005)
- [x] T011 Implementar `src/domain/terreno/perfil.ts` até T010 passar (FR-005)
- [x] T012 [P] Tipos e validação de `ParametrosFisica` em `src/domain/fisica/parametros.ts` + `public/data/fisica.json` com valores do data-model (FR-003)
- [x] T013 [P] Validação de fase contra `contracts/fase.schema.json` em `src/domain/fase/carregarFase.ts` + testes (FR-016)
- [x] T014 Laço de passo fixo (acumulador 60 Hz, máx. 5 sub-passos) em `src/game/loop/passoFixo.ts` + teste com relógio falso (FR-002)
- [x] T015 [P] Camada de ações de entrada em `src/game/input/acoes.ts` (FR-009)
- [x] T016 [P] Persistência de configurações versionada em `src/persistencia/config.ts` + testes (FR-010)
- [x] T017 [P] Módulo i18n e catálogos `src/i18n/i18n.ts`, `pt-BR.json`, `en.json` + teste de chaves iguais em `tests/unit/i18n.test.ts` (FR-011, SC-005)

**Checkpoint**: fundação pronta.

## Phase 3: User Story 1 — Correr e pular (P1) 🎯 MVP

- [x] T018 [P] [US1] Testes do controlador: aceleração até andar/correr/disparada, derrapagem, pulo variável, pulo maior com velocidade, coyote, buffer, queda máx. em `tests/unit/domain/fisica/controlador.test.ts` (FR-004)
- [x] T019 [P] [US1] Testes de colisão: rampa ≤ 30 % sem quicar, junção de greides, snap na descida, plataforma sólida/atravessável, teto, entrada em lacuna em `tests/unit/domain/terreno/colisao.test.ts` (FR-005, FR-006)
- [x] T020 [US1] Implementar `src/domain/fisica/controlador.ts` até T018 passar
- [x] T021 [US1] Implementar `src/domain/terreno/colisao.ts` até T019 passar
- [x] T022 [US1] Fase técnica `public/data/fases/teste-001.json` (plano, rampas 5–30 %, plataformas, buraco) e conversor `scripts/tiled-para-fase.ts`
- [x] T023 [US1] Renderizador do perfil em `src/game/render/terrenoRenderer.ts` e cena `src/game/scenes/FaseTeste.ts` (escala 1 m = 16 px, 384×216, pixelArt) (FR-007)
- [x] T024 [US1] Evento `caiuNaLacuna` → reaparecer no início na cena de teste
- [x] T025 [US1] Fumaça e2e: página carrega e fase de teste inicia em `tests/e2e/fumaca.spec.ts` (SC-001)

## Phase 4: User Story 2 — Teclado, gamepad, toque (P1)

- [x] T026 [P] [US2] Teclado com mapeamento padrão (sem Ctrl/Meta/Alt) em `src/game/input/teclado.ts` (FR-009)
- [x] T027 [P] [US2] Gamepad (standard mapping, autoativação, pausa ao desconectar) em `src/game/input/gamepad.ts` (FR-009, FR-013)
- [x] T028 [P] [US2] Botões virtuais de toque (paisagem; aviso em retrato) em `src/game/input/toque.ts`
- [x] T029 [US2] Tela de opções com remapeamento e prevenção de conflitos em `src/game/scenes/Opcoes.ts` (FR-009, FR-010)

## Phase 5: User Story 3 — Idioma (P2)

- [x] T030 [US3] Detecção do idioma do navegador + troca a quente em Opções (FR-011)

## Phase 6: User Story 4 — Câmera, HUD base, pausa (P2)

- [x] T031 [P] [US4] Câmera com zona morta e "olhar à frente" em `src/game/camera/cameraClassica.ts` (FR-008)
- [x] T032 [P] [US4] Cena `src/game/scenes/Hud.ts` com áreas reservadas (sup. esquerdo: levantamento; sup. direito: tempo/vidas) (FR-012)
- [x] T033 [US4] Pausa por tecla, perda de foco e desconexão de gamepad em `src/game/scenes/Pausa.ts` (FR-013)

## Phase 7: User Story 5 — Deploy (P3)

- [ ] T034 [US5] Ativar Pages (fonte: GitHub Actions) e validar publicação a partir da `main` (FR-001, FR-015) — workflow `deploy.yml` pronto; falta o autor confirmar a fonte "GitHub Actions" e o primeiro deploy após o merge

## Phase 8: Polish

- [ ] T035 [P] Medir fps (p95) e tamanho do download; registrar em `docs/desempenho.md` (SC-001, SC-002) — parcial: tamanho e carga medidos; fps medido só em navegador headless, falta hardware de laboratório
- [ ] T036 Playtest de "feel" com ≥ 8 estudantes; registrar em `docs/playtests/` e ajustar `fisica.json` (SC-003) — modelo em `docs/playtests/README.md`
- [ ] T037 [P] Checklist por dispositivo (teclado/gamepad/toque) em `docs/playtests/dispositivos.md` (SC-004) — checklist criado; preencher com aparelhos reais

## Dependencies & Execution Order

- Setup (T001–T008) → Foundational (T009–T017) → histórias.
- US1 é o MVP; US2–US4 dependem só da fundação e podem seguir em paralelo após T020–T023.
- Dentro de cada história: testes antes da implementação (domínio).
