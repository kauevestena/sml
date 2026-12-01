# STR — Super Topógrafo Romário

Jogo didático bilíngue (PT-BR/EN) de plataforma, para navegador, para a disciplina de **Topografia II**:
nivelamento geométrico pelo método das visadas iguais e nivelamento trigonométrico.

*Bilingual (PT-BR/EN) educational browser platformer for Surveying II: balanced-sight differential leveling and
trigonometric leveling.* [English below](#english).

> **Status**: especificação (spec-driven development com [GitHub Spec Kit](https://github.github.com/spec-kit/)).
> Ainda não há código de jogo.

## O jogo

Romário é um topógrafo de uniforme laranja de alta visibilidade e capacete de segurança. Ele avança pelo terreno
(vista lateral, plano XZ) fazendo um **nivelamento geométrico**: a mira de ré já está instalada na RN de partida,
ele finca a mira de vante na **faixa válida destacada** e **Lagartoshi**, seu parceiro teiú, monta o nível no
ponto médio, lê as miras e calcula o desnível. A mira de ré volta magicamente para a "aljava" de Romário. Em
**abismos** (a partir da fase 3), ele troca a mira por um **bastão com prisma**, arremessa-o para o outro lado e
Lagartoshi mede com uma **estação total** (nivelamento trigonométrico). Na bandeira final (uma RN de cota
conhecida), o jogo entrega a **caderneta de campo**, o erro de fechamento e a tolerância.

- **Modos**: Treinamento (sem perigos) e Speedrun (o mundo desaba atrás) em Fácil, Médio e Difícil (com
  inimigos da fauna e do folclore brasileiro: tatu-bola, quero-quero, Boitatá…).
- **Segurança do trabalho**: EPIs sempre visíveis e explicados; EPIs complementares como power-ups.
- **Regras** conforme Veiga, Zanetti & Faggion (2012), *Fundamentos de Topografia*, e ABNT NBR 13133.
- **Stack**: Phaser 4 + TypeScript + Vite, publicado no GitHub Pages.

## Documentação

| Documento | Conteúdo |
|---|---|
| [Constituição](.specify/memory/constitution.md) | Princípios do projeto (correção didática, IP, segurança do trabalho, testes…) |
| [001 — Fundação de plataforma](specs/001-fundacao-plataforma/spec.md) | Motor, física estilo clássico, controles, i18n, deploy — com [plano](specs/001-fundacao-plataforma/plan.md) e [tarefas](specs/001-fundacao-plataforma/tasks.md) |
| [002 — Nivelamento geométrico](specs/002-nivelamento-geometrico/spec.md) | Visadas iguais, faixa válida, erros, caderneta — com [plano](specs/002-nivelamento-geometrico/plan.md) e [tarefas](specs/002-nivelamento-geometrico/tasks.md) |
| [003 — Nivelamento trigonométrico](specs/003-nivelamento-trigonometrico/spec.md) | Abismos, bastão com prisma, estação total |
| [004 — Modos e dificuldades](specs/004-modos-dificuldade/spec.md) | Treinamento, Speedrun, vidas, checkpoints |
| [005 — Inimigos e EPIs](specs/005-inimigos-epi/spec.md) | Bestiário brasileiro, tatu-bola, power-ups |
| [006 — Mapa-múndi](specs/006-mapa-mundi/spec.md) | Caminhos guiados com bifurcações |
| [007 — Fases](specs/007-fases/spec.md) | Formato de fase e campanha de 12 fases |
| [008 — Identidade visual e áudio](specs/008-identidade-visual-audio/spec.md) | Romário, Lagartoshi, paleta, áudio |
| [Revisão do draft e decisões](docs/decisoes.md) | Inconsistências encontradas e decisões |
| [Draft original](docs/draft-original.md) | Texto que originou o projeto |
| [Glossário PT/EN](docs/glossario.md) | Termos de topografia e do jogo |
| [Referências](docs/referencias.md) | Apostila, normas, engines, assets |

## Como contribuir (Spec Kit)

As skills do Spec Kit estão em `.claude/skills/` (Claude Code). Fluxo por feature:
`/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
Comece pela 001 (as specs 003–008 ainda precisam de plano e tarefas).

## Pendências / Open questions

| Spec | Requisito | Pergunta |
|---|---|---|
| 002 | FR-016 | Visada máxima: sempre 80 m (NBR) ou valor didático menor nas fases iniciais? |
| 002 | FR-017 | Fase fora da tolerância: refazer obrigatoriamente ou concluir "sem homologação"? |
| 002 | FR-018 | Tolerância: n = 12 mm em tudo, ou 20 mm em Treinamento/Fácil e 12 mm em Médio/Difícil? |
| 003 | FR-011 | Altura do prisma (hs): fixa por fase ou escolhida pelo jogador? |
| 004 | FR-010 | Desbloquear o caminho concluindo em qualquer modo ou só no Speedrun? |
| 005 | FR-006 | Confirmar EPIs complementares (perneira, luvas de raspa, repelente)? |
| 008 | FR-007 | Manter o nome "Lagartoshi" ou usar alternativa sem alusão? |
| — | — | Conferir valores contra a edição 2021 da NBR 13133 (a apostila cita a de 1994). |

## English

**STR — Super Topógrafo Romário** ("Super Surveyor Romário") is an educational 2D platformer for the browser.
You play Romário, a surveyor in high-visibility orange gear, running a **balanced-sight differential leveling**
line: plant the foresight staff inside the highlighted valid zone, and your partner **Lagartoshi** (a tegu lizard)
sets up the level at the midpoint, reads both staffs and computes the height difference. From stage 3 on, chasms
require **trigonometric leveling** with a prism pole and a total station. Reaching the final benchmark yields the
field book, the misclosure and the allowable tolerance. Modes: Training, and Speedrun (the world collapses behind
you) in Easy/Medium/Hard (with Brazilian wildlife and folklore enemies). Built with Phaser 4 + TypeScript, hosted on
GitHub Pages. Specs (in Portuguese) live in [`specs/`](specs/); project principles in the
[constitution](.specify/memory/constitution.md).

## Licença / License

Código: [MIT](LICENSE). Assets: licenças individuais registradas em `ASSETS.md` (a criar na implementação).
