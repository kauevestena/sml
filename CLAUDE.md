# CLAUDE.md

Guia para agentes trabalhando neste repositório.

- Leia primeiro `.specify/memory/constitution.md` — seus princípios são obrigatórios (correção didática com fonte,
  originalidade/IP, segurança do trabalho, domínio puro testado).
- Specs em `specs/NNN-*/` (Spec Kit; skills `/speckit-*` em `.claude/skills/`). Implemente só o que uma spec
  aprovada pede; referencie FR/SC/T nos commits.
- Documentação em PT-BR; interface do jogo bilíngue PT-BR/EN (nenhum texto fora dos catálogos de i18n).
- Fronteira de código: `src/domain/**` é TypeScript puro (sem `phaser`), determinístico (RNG com semente) e testado
  com Vitest antes da implementação; `src/game/**` usa Phaser.
- Regras de nivelamento: valores normativos só em `public/data/regras.json`, cada um com fonte
  (Veiga et al. 2012 / NBR 13133). Valores sem fonte são marcados `"tipo": "jogo"`.
- Terminologia: **fase** (stage) ≠ **nível** (instrumento). Ver `docs/glossario.md`.
- Nunca use assets, nomes ou músicas de jogos existentes; registre todo asset em `ASSETS.md`.
- Atalhos de teclado nunca usam Ctrl/Cmd/Alt.
