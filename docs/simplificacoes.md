# Simplificações didáticas (Princípio I)

O jogo simplifica a prática de campo em alguns pontos, para caber num platformer 2D. Cada simplificação está
listada aqui, com a referência do procedimento real, para o professor comentar em aula.

## Nivelamento geométrico (spec 002)

| No jogo | No campo | Referência |
|---|---|---|
| O nível fica sempre **no alinhamento** das miras (vista 2D). | Basta o nível estar a igual distância das miras, mesmo fora do alinhamento. | Veiga et al. 2012, p. 201–202, fig. 12.10 |
| Uma árvore ou outro objeto no caminho bloqueia a visada por completo (não dá para contornar de lado). | Muda-se o nível de lugar, fora do alinhamento. | idem |
| Lagartonho monta e cala o nível instantaneamente. | A calagem (bolha centrada) leva tempo e exige cuidado. | Veiga et al. 2012, p. 196 |
| A mira fincada **parada** fica a prumo; fincada **em movimento** fica inclinada (até 3°) e lê a mais. | A verticalidade é garantida com o nível de cantoneira. | Veiga et al. 2012, p. 206 |
| A mira de ré volta "magicamente" para a aljava de Romário. | O auxiliar leva a mira de ré até o próximo ponto. | — |
| A mira fica apoiada no terreno, ao lado do marco da RN. | A mira é apoiada sobre a chapa da RN. | — |
| A última mira "gruda" na RN final se Romário estiver a até 1 m dela. | A mira é posicionada exatamente sobre a RN. | parâmetro de jogo |
| As leituras são simuladas: fio médio = linha de visada − cota da mira + erros (colimação, curvatura e refração, índice, inclinação, aleatório). O aleatório já inclui o arredondamento ao milímetro. | O operador lê a mira e estima o milímetro. | Veiga et al. 2012, p. 198, 203, 212–214, 233 |
| As distâncias vêm da estadimetria (C × (FS − FI)), com o erro de estimativa dos fios; a extensão nivelada k soma essas distâncias. | idem | Veiga et al. 2012, p. 207 |
| Plataformas (blocos e andaimes) não bloqueiam a visada e não servem de apoio para mira ou nível. | — | — |
| Fases com abismo não têm nivelamento geométrico: atravessar abismos é com o nivelamento trigonométrico. | idem | spec 003 |
| O fechamento é feito contra uma RN de cota conhecida (nivelamento amarrado). O contranivelamento fica para um modo futuro. | O controle de qualidade pode ser feito com nivelamento e contranivelamento. | NBR 13133:1994, 5.17.5 (Veiga et al. 2012, p. 214) |
| A opção "mostrar motivos" (etiqueta com a regra violada ao passar por um trecho inválido) está sempre ligada. | — | ligada só no Treinamento quando os modos existirem (spec 004) |

## Arte

- **Lagartonho:** cerca de 2 m de comprimento contando a cauda, maior que o 1,2 m da spec 008, para o colete e o
  capacete ficarem legíveis na resolução de 384 × 216.
