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
| 2 | Dinossauro parceiro lembra o Yoshi | **Lagartoshi**, um teiú (lagarto-do-papo-amarelo), não montável, não come inimigos. Nome é alusão assumida (spec 008 FR-007) |
| 3 | Uniforme contraditório (macacão × camisa + calça) | Camisa ML + calça com faixas refletivas + botina + capacete com jugular |
| 4 | "Romário" é nome de pessoa pública | Trocadilho mantido; sem semelhança física |
| 5 | Nível sempre no meio torna trivial a regra de diferença ré/vante | Nível no meio **salvo obstáculos**; deslocamento ≤ 1 m (diferença ≤ 2 m, Veiga p. 206) |
| 6 | Cálculo exato ⇒ precisão sempre perfeita | **Erros simulados** + fechamento numa RN de cota conhecida, t = n·√k |
| 7 | "Lance" × "visada" ambíguos | Definições da apostila (p. 203); visada máx. 80 m (nível–mira) |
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
| Parceiro | Lagartoshi, teiú |
| Cor do uniforme | Laranja (alta visibilidade) |

## 4. Pendências

Ver a tabela de `[NEEDS CLARIFICATION]` no [README](../README.md#pend%C3%AAncias--open-questions).
