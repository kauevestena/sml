# Simplificações didáticas (Princípio I)

O jogo simplifica a prática de campo em alguns pontos, para caber num platformer 2D. Cada simplificação está
listada aqui, com a referência do procedimento real, para o professor comentar em aula.

## Nivelamento geométrico (spec 002)

| No jogo | No campo | Referência |
|---|---|---|
| O nível fica sempre **no alinhamento** das miras (vista 2D). | Basta o nível estar a igual distância das miras, mesmo fora do alinhamento. | Veiga et al. 2012, p. 201–202, fig. 12.10 |
| Árvores são só decoração, num plano atrás do personagem, e não bloqueiam a visada (decisão do autor, 2026-12-02). Rochas e construções no caminho bloqueiam por completo, sem dar para contornar de lado. | Muda-se o nível de lugar, fora do alinhamento. | idem |
| Lagartonho monta e cala o nível instantaneamente. | A calagem (bolha centrada) leva tempo e exige cuidado. | Veiga et al. 2012, p. 196 |
| A mira fincada **parada** fica a prumo; fincada **em movimento** fica inclinada (até 3°) e lê a mais. | A verticalidade é garantida com o nível de cantoneira. | Veiga et al. 2012, p. 206 |
| A mira de ré volta "magicamente" para a aljava de Romário. | O auxiliar leva a mira de ré até o próximo ponto. | — |
| A mira fica apoiada no terreno, ao lado do marco da RN. | A mira é apoiada sobre a chapa da RN. | — |
| A última mira "gruda" na RN final se Romário estiver a até 1 m dela. | A mira é posicionada exatamente sobre a RN. | parâmetro de jogo |
| As leituras são simuladas: fio médio = linha de visada − cota da mira + erros (colimação, curvatura e refração, índice, inclinação, aleatório). O aleatório já inclui o arredondamento ao milímetro. | O operador lê a mira e estima o milímetro. | Veiga et al. 2012, p. 198, 203, 212–214, 233 |
| As distâncias vêm da estadimetria (C × (FS − FI)), com o erro de estimativa dos fios; a extensão nivelada k soma essas distâncias. | idem | Veiga et al. 2012, p. 207 |
| Plataformas (blocos e andaimes) não bloqueiam a visada e não servem de apoio para mira ou nível. | — | — |
| Um lance geométrico não atravessa abismo: abismos se atravessam com o nivelamento trigonométrico. | Também não se nivela geometricamente sobre um precipício. | spec 003 |
| O fechamento é feito contra uma RN de cota conhecida (nivelamento amarrado). O contranivelamento fica para um modo futuro. | O controle de qualidade pode ser feito com nivelamento e contranivelamento. | NBR 13133:1994, 5.17.5 (Veiga et al. 2012, p. 214) |
| A opção "mostrar motivos" (etiqueta com a regra violada ao passar por um trecho inválido) está sempre ligada. | — | ligada só no Treinamento quando os modos existirem (spec 004) |

## Nivelamento trigonométrico (spec 003)

| No jogo | No campo | Referência |
|---|---|---|
| A estação total vai sozinha para cima do último PM, e a mira que estava lá fica guardada até o fim da medição. | O operador estaciona sobre o ponto e mede hi com trena. | Veiga et al. 2012, p. 231–232 |
| hi = 1,50 m e hs = 1,60 m são fixos em todas as fases; o erro de medição com trena (σ = 1 mm) é sorteado. | hi e hs são medidos a cada estação. | parâmetros de jogo (spec 003 FR-011) |
| O bastão com prisma é **arremessado** e crava a prumo onde cai, se for na zona-alvo. | O auxiliar leva o bastão até o ponto e o verticaliza com o nível de cantoneira. | mecânica de jogo (draft do autor) |
| A zona-alvo exige folga de 0,20 m entre a visada e o terreno e greide ≤ 50 % no ponto. | Não há valor normativo; depende do bom senso do operador. | parâmetros de jogo |
| Δh usa sempre a eq. 12.32, com a correção de curvatura e refração, mesmo em lances curtos, onde ela é desprezível e é mostrada. | Em lances curtos usa-se a eq. 12.30. | Veiga et al. 2012, p. 232–233 |
| Erros da estação total: 2″ no ângulo zenital e 2 mm + 2 ppm na distância. | Dependem do equipamento (classe da estação). | parâmetros de jogo |
| A fita zebrada é uma parede de altura total: não dá para pular por cima. | A fita sinaliza e isola a área de risco. | segurança do trabalho (Princípio II) |
| Quem cai no abismo depois da medição reaparece sobre o último PM, já do outro lado. | — | decisão 8 do `docs/decisoes.md` (Treinamento); Speedrun na spec 004 |
| A paridade de lances (erro de índice) é conferida por trecho geométrico, entre a RN e os lances trigonométricos. | idem: cada trecho entre pontos de cota conhecida. | NBR 13133:1994, 5.17.3 |

## Modos e dificuldades (spec 004)

| No jogo | No campo | Referência |
|---|---|---|
| No Speedrun, o terreno "desaba" atrás de Romário e derrota quem deixa a mira de ré ser alcançada antes da leitura. | Não existe: é pressão de jogo para decidir rápido. A lição real é que a ré precisa estar firme e estável até ser lida. | mecânica de jogo (draft do autor) |
| A fase pode ter RNs intermediárias: cada seção fecha na sua RN, com tolerância t = n·√k própria e caderneta recomeçando na cota conhecida. | Igual: seções curtas ajustadas a RNs de apoio limitam a propagação dos erros. | Veiga et al. 2012, p. 194 e 215 |
| A RN intermediária fechada vira checkpoint: depois de uma derrota, a seção recomeça nela com a caderneta preservada. | Uma seção fechada não precisa ser refeita se a próxima der errado. | prática de campo |
| Seção rejeitada (\|Ec\| ≥ 1,00 m) recomeça na sua RN inicial: sem custo no Treinamento, com perda de vida no Speedrun. | Refaz-se o trecho. | spec 002 FR-017c |
| Vidas, piquetes, tempos de graça e velocidades do colapso. | — | parâmetros de jogo (`public/data/modos.json`) |

## Bestiário e EPIs (spec 005)

| No jogo | No campo | Referência |
|---|---|---|
| A bola do tatu ou o Saci "perturbam" o PM: um erro de 5 a 30 mm entra na leitura de ré seguinte, e a caderneta marca a linha. | Um PM que se move entre a leitura de vante e a de ré invalida o lance; não há como saber quanto ele se moveu. | Veiga et al. 2012, p. 209–210; parâmetro de jogo |
| Só a mira que espera a próxima leitura de ré pode ser perturbada; sobre uma RN não há erro (o marco é fixo), e a estação total com Lagartonho ao lado não cai. | Qualquer mira ou tripé pode ser derrubado. | simplificação de jogo |
| O **repelente** aparece junto dos EPIs como "proteção complementar". | Repelente não é EPI pela NR-6; é medida de proteção individual contra insetos. | NR-6 (anexo I) |
| A perneira absorve um golpe de qualquer criatura. | Protege contra picadas de cobra, que atingem sobretudo pés e pernas. | NR-31 |
| Nenhum animal é pisado de verdade nem ferido: quem é afugentado foge e some, e o tatu só se enrola. | A Lei de Crimes Ambientais proíbe ferir ou matar a fauna silvestre; o trabalho de campo convive com os animais sem feri-los. | Lei 9.605/1998, art. 29 |
| Boitatá e Mula-sem-cabeça são só criaturas de fogo que ferem no contato e não são pisáveis; o repelente não os afasta. | — (figuras do folclore; sem base técnica) | Premissas da spec 005 |
| Fichas das criaturas: textos curtos de divulgação (bioma, curiosidade, conservação). | — | revisão do autor recomendada (T019) |

## Arte

- **Lagartonho:** cerca de 2 m de comprimento contando a cauda, maior que o 1,2 m da spec 008, para o colete e o
  capacete ficarem legíveis na resolução de 384 × 216.
