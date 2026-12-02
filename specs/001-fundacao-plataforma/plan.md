# Implementation Plan: Fundação de plataforma

**Branch**: `001-fundacao-plataforma` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-fundacao-plataforma/spec.md`

## Summary

Criar o projeto web (Phaser 4 + TypeScript + Vite) publicado no GitHub Pages, com um controlador de personagem
cinemático próprio (passo fixo 60 Hz, subpixels, sensação de platformer clássico de 16 bits), terreno como perfil
longitudinal z(x) com rampas e abismos, plataformas, câmera com "olhar à frente", entrada por teclado/gamepad/toque
remapeável, i18n PT-BR/EN, HUD base, pausa, e CI/CD. Domínio em TS puro testado com Vitest (ver `research.md`).

## Technical Context

**Language/Version**: TypeScript 6.0.x (`strict: true`, `erasableSyntaxOnly`), ES2022 modules — 7.x adiado:
`typescript-eslint` ainda exige TS < 6.1

**Primary Dependencies**: Phaser 4.2.1 (render, cenas), Vite 8.4 (dev server/build); entrada e interface próprias
(HTML sobre o canvas — research §5 e §6.1)

**Storage**: `localStorage` (configurações; progresso nas specs 004/006)

**Testing**: Vitest 5.1 (unitário + cobertura), Playwright 1.63 (fumaça e2e; mesma versão dos navegadores
pré-instalados), Ajv 8 (contrato do esquema de fase)

**Target Platform**: navegadores desktop (Chrome, Edge, Firefox, Safari — 2 últimas versões), Chrome Android,
Safari iOS; GitHub Pages

**Project Type**: jogo web estático (single project)

**Performance Goals**: 60 fps (p95 quadro ≤ 16,7 ms); primeira fase jogável ≤ 5 s a 10 Mbit/s

**Constraints**: download inicial ≤ 3 MB gzip; sem backend; sem cabeçalhos HTTP customizados; sem Ctrl nas teclas

**Scale/Scope**: ~12 fases (specs posteriores); esta feature entrega 1 fase técnica de teste

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | Sem regras topográficas nesta feature; escala 1 m = 16 px documentada | ✅ |
| II. Segurança do Trabalho | Sprite de Romário já com capacete/uniforme laranja e faixas refletivas | ✅ |
| III. Originalidade/IP | Nenhum asset/código de terceiros além de Phaser (MIT) e da fonte Pixelify Sans (OFL); arte própria gerada por código, registrada em `ASSETS.md` | ✅ |
| IV. Domínio puro testado | `src/domain/fisica` e `src/domain/terreno` sem import de Phaser; testes antes | ✅ |
| V. Web estática leve | Vite build estático; orçamento verificado no CI | ✅ |
| VI. Sensação clássica | Parâmetros em `fisica.json`; playtest registrado (SC-003) | ✅ |
| VII. Acessível/inclusivo | Remapeamento, toque, gamepad, PT/EN | ✅ |
| VIII. Simplicidade | Sem PWA/editor embutido nesta fase | ✅ |

## Project Structure

### Documentation (this feature)

```text
specs/001-fundacao-plataforma/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── fase.schema.json
└── tasks.md
```

### Source Code (repository root)

Estrutura implementada:

```text
index.html                     # #jogo (canvas) + #ui (interface HTML)
vite.config.ts                 # base '/str/'
public/data/
├── fisica.json                # ParametrosFisica
└── fases/teste-001.json       # fase técnica de teste
src/
├── main.ts                    # serviços + Phaser.Game + escala
├── estilo.css                 # interface HTML (--u = 1 px do jogo)
├── domain/                    # TS puro — PROIBIDO importar phaser (regra de lint)
│   ├── rng.ts
│   ├── terreno/perfil.ts, mundo.ts, colisao.ts
│   ├── fisica/parametros.ts, controlador.ts
│   └── fase/carregarFase.ts
├── game/
│   ├── contexto.ts            # serviços compartilhados (registry)
│   ├── arte/pixel.ts, romario.ts, terreno.ts, objetos.ts, cenario.ts  # pixel art 16 bits por código (puro)
│   ├── arte/texturas.ts       # registro das imagens no TextureManager (ASSETS.md)
│   ├── loop/passoFixo.ts
│   ├── camera/cameraClassica.ts
│   ├── render/terrenoRenderer.ts, parallax.ts
│   ├── input/acoes.ts, mapeamento.ts, teclado.ts, gamepad.ts, toque.ts
│   ├── ui/overlay.ts, menu.ts
│   └── scenes/Boot.ts, Titulo.ts, FaseTeste.ts (cenas Phaser) + Hud.ts, Pausa.ts, Opcoes.ts (telas HTML)
├── i18n/i18n.ts, pt-BR.json, en.json
└── persistencia/config.ts
scripts/
├── checar-orcamento.mjs       # ≤ 3 MB gzip
├── validar-fases.ts           # Ajv + carregarFase
└── tiled-para-fase.ts         # conversor Tiled → fase.json
tests/
├── unit/…                     # Vitest (domínio, jogo puro, i18n, config, conversor)
└── e2e/fumaca.spec.ts         # Playwright
.github/workflows/ci.yml, deploy.yml
ASSETS.md
```

**Structure Decision**: projeto único; a fronteira `src/domain` (puro) × `src/game` (Phaser) é imposta por regra
de lint (`no-restricted-imports` de `phaser` em `src/domain/**`).

## Key Design Notes

- **Laço**: `passoFixo` acumula `delta`, executa `controlador.passo()` em passos de 1/60 s (máx. 5), interpola a
  renderização pelo resto.
- **Colisão com o perfil**: o personagem é um AABB; no chão, o "pé" (centro inferior) é fixado em z(x) após o
  movimento horizontal; ao descer rampas, *snap* até 4 px para não "decolar"; ao entrar em lacuna, passa ao estado
  "no ar". Plataformas: varredura separada X depois Y.
- **Unidades**: domínio em px e subpixels inteiros (×16) para determinismo; conversão m ↔ px na fronteira
  (1 m = 16 px).
- **Câmera**: zona morta horizontal de 32 px, alvo deslocado 64 px à frente na direção do movimento, interpolação
  0,1/quadro; vertical só acompanha ao aterrissar (estilo clássico).

## Complexity Tracking

Nenhuma violação.
