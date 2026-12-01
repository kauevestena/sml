# Quickstart: Fundação de plataforma

**Feature**: `001-fundacao-plataforma`

## Pré-requisitos

- Node.js 22+ e npm.
- (Opcional) Tiled para editar fases.

## Comandos

```bash
npm ci
```

```bash
npm run dev          # servidor local (Vite) em http://localhost:5173/str/
```

```bash
npm test             # Vitest (domínio) + cobertura
```

```bash
npm run e2e          # Playwright (fumaça)
```

```bash
npm run build && npm run preview   # build de produção, como no GitHub Pages
```

## Validação manual por história

| História | Como validar |
|---|---|
| US1 | Abrir `/str/`, entrar na "Fase de teste", conferir andar/correr/disparada, pulo curto × longo, coyote time (pular logo após a borda), rampas, cair no buraco e reaparecer. |
| US2 | Repetir US1 com gamepad e com celular em paisagem; remapear "pular" em Opções, recarregar e conferir. |
| US3 | Trocar idioma em Opções; conferir todos os textos e persistência após recarregar. |
| US4 | Correr para os dois lados observando a câmera; pausar com Esc e trocando de aba. |
| US5 | Merge na `main` → conferir workflow "deploy" verde e versão nova no Pages. |

## Calibração de "feel" (SC-003)

1. Editar `public/data/fisica.json` (recarrega a quente no `npm run dev`).
2. Registrar cada rodada de playtest em `docs/playtests/AAAA-MM-DD.md` (valores usados, notas 1–5, comentários).
