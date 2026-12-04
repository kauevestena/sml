# CLAUDE.md

Guia para agentes trabalhando neste repositório.

- Leia primeiro `.specify/memory/constitution.md` — seus princípios são obrigatórios (correção didática com fonte,
  originalidade/IP, segurança do trabalho, domínio puro testado).
- Specs em `specs/NNN-*/` (Spec Kit; skills `/speckit-*` em `.claude/skills/`). Implemente só o que uma spec
  aprovada pede; referencie FR/SC/T nos commits.
- Documentação em PT-BR; interface do jogo bilíngue PT-BR/EN (nenhum texto fora dos catálogos de i18n).
- Fronteira de código: `src/domain/**` é TypeScript puro (sem `phaser`), determinístico (RNG com semente) e testado
  com Vitest antes da implementação; `src/game/**` usa Phaser.
- Ao concluir um trabalho, abra um PR para a `main` a partir do branch de trabalho (pedido do autor).
- Regras de nivelamento: valores normativos só em `public/data/regras.json`, cada um com fonte
  (Veiga et al. 2012 / NBR 13133). Valores sem fonte são marcados `"tipo": "jogo"`.
- Parâmetros dos modos (spec 004: vidas, piquetes, colapso por dificuldade) em `public/data/modos.json`, todos
  `tipo jogo`; o `validar-fases` confere a margem do "fantasma" de referência (SC-002).
- Parâmetros das criaturas e dos EPIs (spec 005) em `public/data/bestiario.json` (tipo jogo); fichas do bestiário
  e dos EPIs só nos catálogos de i18n. Nenhum animal morre no jogo (SC-001 da 005).
- Parâmetros da disputa (spec 009: pesos, penalidade, janela final, recarga e espaçamento dos itens) em
  `public/data/versus.json`, todos `tipo jogo`; preferências da disputa em chave própria de `localStorage`, nunca nos saves.
- Terminologia: **fase** (stage) ≠ **nível** (instrumento). Ver `docs/glossario.md`.
- Nunca use assets, nomes ou músicas de jogos existentes; registre todo asset em `ASSETS.md`.
- Música e efeitos (spec 008) são sintetizados em código; partituras em `public/data/musica/`. Estilo de plataforma
  clássica só como estilo: nenhuma melodia, motivo ou timbre de jogo existente.
- Atalhos de teclado nunca usam Ctrl/Cmd/Alt.
- Comandos: `npm test` (Vitest + cobertura), `npm run perf` (desempenho, sem cobertura), `npm run e2e`
  (Playwright, `--trace off`), `npm run lint`,
  `npm run typecheck`, `npm run format:check`, `npm run validar-fases`, `npm run build && npm run orcamento`.
- Interface (menus, HUD, toque) é HTML sobre o canvas (`src/game/ui`, `src/estilo.css`); o mundo é Phaser.
- Imports relativos com extensão `.ts` (scripts rodam com `node --experimental-strip-types`).
