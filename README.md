# STR — Super Topógrafo Romário

Jogo didático bilíngue (PT-BR/EN) de plataforma, para navegador, para a disciplina de **Topografia II**:
nivelamento geométrico pelo método das visadas iguais e nivelamento trigonométrico.

*Bilingual (PT-BR/EN) educational browser platformer for Surveying II: balanced-sight differential leveling and
trigonometric leveling.* [English below](#english).

> **Status**: specs 001 (fundação de plataforma), 002 (nivelamento geométrico por visadas iguais), 003
> (nivelamento trigonométrico para atravessar abismos), 004 (modos, dificuldades, vidas e checkpoints),
> 005 (bestiário, Boitatá e Mula-sem-cabeça, e EPIs) e 006 (mapa-múndi) implementadas.
> - **Mapa-múndi:**
>   - dois mundos (Campus e Cerrado; Serra e Mata Atlântica, ainda em construção);
>   - Romário anda só pelos caminhos revelados, com escolha nas bifurcações;
>   - concluir uma fase revela novos caminhos com piquetes, e a RN alternativa da 1-4 abre um bônus;
>   - base de campo: opções, EPIs e bestiário, glossário, tutorial, exportar e importar o save.
> - **Fases de teste:** plataforma, nivelamento, abismo, travessia longa (com RN intermediária), bestiário e bônus.
> - **Nivelamento geométrico:** miras que se alternam, Lagartonho montando o nível no ponto médio, leituras
>   simuladas com erros, fechamento na RN final com tolerância n·√k e caderneta em CSV.
> - **Abismos:** fita zebrada; bastão com prisma arremessado para a zona-alvo e estação total sobre o último PM,
>   com Δh = hi − hs + Di·cos Z.
> - **Modos:**
>   - dois saves independentes, Treinamento (sem perigos) e Speedrun;
>   - no Speedrun, o terreno desaba atrás de Romário em Fácil, Médio ou Difícil;
>   - vidas, piquetes, checkpoint nas RNs intermediárias e recordes locais.
> - **Bestiário (Speedrun Difícil):**
>   - tatu-bola, quero-quero, saúvas, pernilongos, marimbondos, o Saci, o Boitatá e a Mula-sem-cabeça;
>   - pisar afugenta, e o tatu-bola enrola e vira bola de chutar;
>   - a bola e o Saci perturbam o PM;
>   - perneira, luvas de raspa e repelente saem de caixas de equipamento;
>   - fichas de EPIs e de criaturas, com ícones e silhuetas das ainda não encontradas.
> - **Arte:** pixel art de 16 bits própria (cerrado, obra e topografia).
>
> - **Campanha:** 12 fases nos dois mundos (cerrado e serra), com bônus, abismos, obstruções de visada e RN alternativa.
>
> - **Trilha sonora:** 6 faixas originais sintetizadas com viola caipira (cururu, toada, baião, choro) e efeitos com pan; volumes nas Opções.
>
> **Disputa em tela dividida (spec 009, em andamento):** título → “Disputa (2 jogadores)”; Velocidade, Precisão ou Pontos, com controle ou teclado. Próxima etapa: itens da disputa; a 008 só aguarda os testes às cegas.
> Desenvolvimento orientado por specs com [GitHub Spec Kit](https://github.github.com/spec-kit/).
>
> **Jogar**: <https://kauevestena.github.io/str/> (publicado pelo GitHub Actions a cada merge na `main`).

## O jogo

Romário é um topógrafo de uniforme laranja de alta visibilidade e capacete de segurança. Ele avança pelo terreno
(vista lateral, plano XZ) fazendo um **nivelamento geométrico**: a mira de ré já está instalada na RN de partida,
ele finca a mira de vante na **faixa válida destacada** e **Lagartonho**, seu parceiro teiú, monta o nível no
ponto médio, lê as miras e calcula o desnível. A mira de ré volta magicamente para a "aljava" de Romário. Em
**abismos** (a partir da fase 3), ele troca a mira por um **bastão com prisma**, arremessa-o para o outro lado e
Lagartonho mede com uma **estação total** (nivelamento trigonométrico). Na bandeira final (uma RN de cota
conhecida), o jogo entrega a **caderneta de campo**, o erro de fechamento e a tolerância.

- **Modos**: Treinamento (sem perigos) e Speedrun (o mundo desaba atrás) em Fácil, Médio e Difícil (com
  inimigos da fauna e do folclore brasileiro: tatu-bola, quero-quero, pernilongos, Boitatá…), com um save para
  cada modo.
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
| [008 — Identidade visual e áudio](specs/008-identidade-visual-audio/spec.md) | Romário, Lagartonho, Luizão, Teiúzito, paleta, trilha com viola caipira sintetizada |
| [009 — Disputa em tela dividida](specs/009-versus-tela-dividida/spec.md) | 2 jogadores (controle ou teclado), pistas paralelas, Velocidade/Precisão/Pontos |
| [Revisão do draft e decisões](docs/decisoes.md) | Inconsistências encontradas e decisões |
| [Draft original](docs/draft-original.md) | Texto que originou o projeto |
| [Glossário PT/EN](docs/glossario.md) | Termos de topografia e do jogo |
| [Referências](docs/referencias.md) | Apostila, normas, engines, assets |

## Rodar localmente

Requer Node.js 22+.

```bash
npm ci
```

```bash
npm run dev
```

Abra <http://localhost:5173/str/>. No título, escolha o save (Treinamento ou Speedrun) e depois a fase.

Para ir direto a uma fase, use `?fase=<id>`:

| Fase | O que tem |
|---|---|
| `teste-001` | Plataforma |
| `teste-002` | Nivelamento geométrico |
| `teste-003` | Abismo (nivelamento trigonométrico) |
| `teste-004` | Travessia longa, com RN intermediária, abismo e piquetes |
| `teste-005` | Bestiário do Mundo 1 e caixas de equipamento (as criaturas só aparecem no Speedrun Difícil) |

- **Modo:** o acesso direto abre no Treinamento; `&modo=speedrun&dificuldade=facil|medio|dificil` joga no
  Speedrun.
- **Semente:** `&semente=42` fixa os erros simulados.

| Comando | O que faz |
|---|---|
| `npm test` | Testes unitários (Vitest) com cobertura do domínio |
| `npm run perf` | Teste de desempenho da faixa válida (sem cobertura) |
| `npm run e2e` | Testes de fumaça no navegador (Playwright) |
| `npm run lint` / `npm run typecheck` / `npm run format:check` | Qualidade de código |
| `npm run validar-fases` | Valida as fases, `regras.json` e `modos.json` contra os esquemas. Confere se as fases de nivelamento podem ser concluídas e calcula a margem do "fantasma" de referência sobre o colapso: Difícil ≥ 20 % (spec 004, SC-002) |
| `npm run tiled-para-fase -- mapa.tmj saida.json` | Converte um mapa do Tiled para o formato de fase |
| `npm run build && npm run orcamento` | Build de produção e checagem do limite de 3 MB |

Controles padrão: setas/WASD movem, Z/Espaço pula, X/Shift corre, C instala/troca, Esc/Enter pausa
(remapeáveis em Opções; nunca com Ctrl/Alt/Cmd). Gamepad: direcional, A pula, B/X corre, Y instala, Start pausa.

Mapa-múndi (spec 006): setas/WASD (ou direcional) andam pelos caminhos revelados; numa bifurcação, aperte a seta
do ramo desejado (as diagonais valem). Z/Espaço/Enter entra na fase do nó (no Speedrun, abre a dificuldade); Esc, X ou o
botão "Base de campo" abrem a base. No toque ou com o mouse, toque no ponto vizinho para ir até ele e no ponto onde
Romário está para entrar. A base reúne opções, EPIs e bestiário, glossário, tutorial, exportar e importar o save
(arquivo JSON, sem servidor), as fases de teste e reiniciar o save. Importar substitui só o save aberto.

Nivelamento: leve a mira até a faixa ciano e aperte C (Y no controle) para fincá-la como vante. Pare antes de
instalar, para a mira não ficar inclinada. A última mira vai sobre a RN final, com a bandeira.

Abismo: perto da fita zebrada, aperte C para trocar a mira pelo bastão com prisma. Segure C para mirar (↑/↓ ajustam
o ângulo; a força vai e volta) e solte para arremessar na zona âmbar do outro lado. Um toque rápido em C volta para
a mira.

Modos (spec 004):
- **Treinamento:** não há colapso nem vidas. Cair no abismo leva ao último PM, e as etiquetas com o motivo dos
  trechos inválidos vêm ligadas; dá para desligar no pause.
- **Speedrun:**
  - depois de uma contagem, o terreno desaba da esquerda para a direita;
  - perde-se uma vida se o desmoronamento alcançar Romário ou a mira de ré antes da leitura, se Romário cair num
    abismo ou se a seção for rejeitada;
  - fechar a seção numa RN intermediária cria um checkpoint;
  - 100 piquetes dão +1 vida.

Bestiário (spec 005, só no Speedrun Difícil):
- **Pisão:** pular sobre o tatu-bola o faz enrolar; encostar na bola a chuta.
- **Quero-quero:** pisado no chão, ele foge voando.
- **Sem pisão:** saúvas, pernilongos, marimbondos, o Boitatá (serpente de fogo ondulante) e a Mula-sem-cabeça (investidas) não podem ser pisados.
- **Saci:** passe por ele em disparada para desfazer o redemoinho antes que ele mexa na mira de ré.
- **Caixas de equipamento:** mostram "X: abrir" quando Romário está perto; abrem com X (botão de ação) e dão perneira, luvas de raspa ou repelente.
- **Fichas:** em "EPIs e bestiário", no título, na pausa ou na base de campo.

## Como contribuir (Spec Kit)

As skills do Spec Kit estão em `.claude/skills/` (Claude Code). Fluxo por feature:
`/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
As specs 001–008 estão implementadas (playtests e testes às cegas ficam para o autor). A 009 (disputa em tela dividida) está em andamento: domínio, dados, entrada de dois jogadores e as duas pistas jogáveis (lobby, contagem, pausa, resultado, revanche) estão prontos; faltam os itens que atrapalham o rival e a medição de desempenho; ver `specs/009-versus-tela-dividida/tasks.md`. Para criar fases, veja o [guia](docs/guia-fases.md).

## Pendências / Open questions

As 7 dúvidas das specs foram respondidas pelo autor em 2026-12-02 (ver [decisões](docs/decisoes.md#4-respostas-às-pendências-2026-12-02)).
Fica em aberto:

- Conferir os valores normativos contra a edição 2021 da NBR 13133 (a apostila cita a de 1994).

## English

**STR — Super Topógrafo Romário** ("Super Surveyor Romário") is an educational 2D platformer for the browser.
You play Romário, a surveyor in high-visibility orange gear, running a **balanced-sight differential leveling**
line: plant the foresight staff inside the highlighted valid zone, and your partner **Lagartonho** (a tegu lizard)
sets up the level at the midpoint, reads both staffs and computes the height difference. From stage 3 on, chasms
require **trigonometric leveling** with a prism pole and a total station. Reaching the final benchmark yields the
field book, the misclosure and the allowable tolerance. Modes: Training, and Speedrun (the world collapses behind
you) in Easy/Medium/Hard; Hard adds Brazilian wildlife and folklore (three-banded armadillo, lapwing,
leaf-cutter ants, mosquitoes, wasps and the Saci whirlwind) and PPE power-ups from equipment boxes. Each mode has its own save, with
lives, checkpoints at intermediate benchmarks and local records. Built with Phaser 4 + TypeScript, hosted on
GitHub Pages. Specs (in Portuguese) live in [`specs/`](specs/); project principles in the
[constitution](.specify/memory/constitution.md).

## Licença / License

Código: [MIT](LICENSE). Assets: licenças individuais registradas em [`ASSETS.md`](ASSETS.md).
