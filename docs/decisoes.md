# Revisão do draft e registro de decisões

Data: 2026-12-01. Draft: [`draft-original.md`](./draft-original.md).

## 1. Interpretação de trechos ambíguos (texto ditado)

| Trecho | Interpretação |
|---|---|
| "movimento de tombe" | pisão (*stomp*) |
| "arrow quiver" | aljava com **uma** mira |
| "trechos onde há abstificação / absorção" | **bifurcação** de caminhos no mapa |
| "plano ZX" | vista lateral: X = distância ao longo da linha, Z = cota |
| "visada mínima" | altura mínima da visada: 0,50 m acima do solo (NBR 13133 5.17.2) |
| "olhar para trás com Control" | substituído por "trocar equipamento" (sem Ctrl); a estação total vai sozinha ao último PM |
| "nível" (fase) × "nível" (instrumento) | nas specs: **fase** = stage; **nível** = instrumento |

## 2. Inconsistências e riscos encontrados → resolução

| # | Problema | Resolução |
|---|---|---|
| 1 | Amarelo + bigode + letra no boné lembra o Wario | Uniforme **laranja** de alta visibilidade, capacete de segurança (não boné), sem macacão |
| 2 | Dinossauro parceiro lembra o Yoshi | **Lagartonho**, um teiú (lagarto-do-papo-amarelo), não montável, não come inimigos (nomes provisórios: "Lagartoshi", descartado por aludir ao Yoshi; depois "Teiúzinho") |
| 3 | Uniforme contraditório (macacão × camisa + calça) | Camisa ML + calça com faixas refletivas + botina + capacete com jugular |
| 4 | "Romário" é nome de pessoa pública | Trocadilho mantido; sem semelhança física |
| 5 | Nível sempre no meio torna trivial a regra de diferença ré/vante | Nível no meio **salvo obstáculos**; deslocamento ≤ 1 m (diferença ≤ 2 m, Veiga p. 206) |
| 6 | Cálculo exato ⇒ precisão sempre perfeita | **Erros simulados** + fechamento numa RN de cota conhecida, t = n·√k |
| 7 | "Lance" × "visada" ambíguos | Definições da apostila (p. 203); visada máx. 80 m (nível–mira) como teto, fases podem reduzir |
| 8 | Treinamento "sem perigos" × abismos | Queda = reaparecer no último PM sem custo |
| 9 | Ctrl conflita com atalhos do navegador | Teclas remapeáveis sem Ctrl/Meta/Alt |
| 10 | Se o abismo é pulável, por que medir? | **Fita zebrada** bloqueia a borda até a medição |
| 11 | Derrota no Speedrun perderia todo o levantamento | **RNs intermediárias** como checkpoints |
| 12 | Saci como inimigo pisoteável é sensível; Curupira é protetor | Saci = redemoinho trapaceiro (não é alvo); bestiário de fauna/elementais; **nenhum animal morre** |
| 13 | Power-ups/vidas não definidos | **EPIs complementares** como power-ups; EPIs básicos sempre (spec 005) |
| 14 | README dizia "sml" e "Bilíngue" | Projeto STR, interface PT-BR/EN |
| 15 | Repo MIT × engines GPL | Só referência; sem código GPL |
| 16 | Morros íngremes ⇒ lances minúsculos | Greides realistas (≤ 25 %) na linha de nivelamento |
| 17 | Tatu-bola é espécie ameaçada e foi mascote da Copa 2014 | Retratado com respeito, enrola (defesa natural), design diferente do Fuleco |

## 3. Decisões do autor

| Tema | Decisão |
|---|---|
| Engine | Phaser 4 + TypeScript + Vite |
| Instalar a vante | Fincar no chão, dentro da faixa destacada |
| Posição do nível | Ponto médio, salvo obstáculos (±1 m) |
| Precisão | Erros simulados + fechamento em RN |
| Dispositivos | Teclado, gamepad e toque |
| Escopo do MVP | 2 mundos, ~12 fases |
| Trigonométrico | Abismo pulável só após a medição |
| Formato SDD | GitHub Spec Kit |
| "Casco" | Tatu-bola |
| Parceiro | Lagartonho, teiú |
| Cor do uniforme | Laranja (alta visibilidade) |

## 4. Respostas às pendências (2026-12-02)

| Spec / requisito | Pergunta | Decisão do autor | Como ficou nas specs |
|---|---|---|---|
| 002 FR-016 | Visada máxima | Pode ser menor que 80 m; "o jogo não pode ser entediante nem impossível, sempre desafiador" | 80 m é teto; visada por fase (tabela da spec 007); princípio de design + SC de playtest (007 FR-008, SC-004) |
| 002 FR-017 | Fase fora da tolerância | Derrota só se o mundo te engolir ou se muito fora da tolerância (~1 m) | Aprovado (\|Ec\| ≤ t); fora da tolerância (concluída, 0 estrelas); rejeitado se \|Ec\| ≥ 1,00 m (salvaguarda) |
| 004 FR-004 | Queda e dano no Speedrun | Continuam tirando vida | Mantido; soma-se o erro grosseiro |
| 002 FR-018 | Coeficiente da tolerância | 12 mm em todos | n = 12 mm em todos os modos |
| 003 FR-011 | Altura do prisma (hs) | Fixa sempre | `alturaPrismaM` global em `regras` (1,60 m); `hsM` removido do esquema de fase |
| 004 FR-010 | Desbloqueio por modo | Um save para cada modo — 2 saves | Saves Treinamento e Speedrun independentes; dificuldade escolhida por fase no Speedrun |
| 005 FR-006 | EPIs complementares | Perneira, luvas de raspa, repelente; pernilongos no Difícil fogem do repelente | Pernilongos no bestiário; caixas de equipamento só no Difícil |
| 008 FR-007 | Nome do parceiro | "Teiúzinho", depois trocado por "Lagartonho" | Renomeado em todo o repo (constituição 1.0.2) |

## 5. Pendências

- Conferir os valores normativos contra a edição 2021 da NBR 13133 (a apostila cita a de 1994).

## 6. Decisões durante a implementação (2026-12-02)

| Tema | Decisão do autor | Efeito |
|---|---|---|
| Árvores e visada | "As árvores podem ser utilizadas como elemento meramente decorativo, como se estivessem num plano para trás do personagem." | Árvores não bloqueiam a visada. O tipo `arvore` sai de `obstrucoesVisada` (esquema de fase); só rochas e construções obstruem. |
| PRs | "Sempre abra PRs" | Todo trabalho concluído vira PR para a `main` (`CLAUDE.md`). |

