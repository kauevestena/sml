# Feature Specification: Nivelamento geométrico pelo método das visadas iguais

**Feature Branch**: `002-nivelamento-geometrico`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor: "Sua missão é fazer um nivelamento geométrico por visadas iguais para avançar em
terreno normal … ir instalando as réguas de vante dado que a primeira de ré já estará instalada … a régua que era de
ré no lance anterior volta para ele (como uma aljava) … o amigo instala no meio da seção um nível e calcula o
desnível, colocado no canto superior esquerdo, assim como a precisão do levantamento, entregue ao final na
bandeirinha … a cada instalação haverá um highlight do terreno onde se pode posicionar a régua de vante … em
terreno plano a faixa será grande, subindo morros será menor." Decisões: fincar a régua no chão; o auxiliar vai
ao ponto médio salvo obstáculos; precisão por erros simulados + fechamento numa RN de cota conhecida.

Fontes normativas: Veiga, Zanetti & Faggion (2012), *Fundamentos de Topografia*, cap. 12 (pp. 193–216),
que cita a ABNT NBR 13133:1994. Valores consolidados em `research.md`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Executar um lance completo (Priority: P1)

Romário começa a fase ao lado de uma RN com a **mira de ré já instalada** e carrega a outra mira (a "aljava" de
uma régua). O terreno à frente mostra uma **faixa destacada** onde a mira de vante pode ser fincada. Ele anda até
a faixa e aperta "instalar": a mira de vante é fincada a prumo. Lagartonho corre até o **ponto médio** entre as
miras, monta o nível, faz as leituras de ré e vante (fios superior, médio e inferior) e o HUD mostra o desnível do
lance. A mira de ré volta magicamente para a aljava de Romário; a mira de vante passa a ser a nova ré (ponto de
mudança) e a nova faixa destacada aparece à frente.

**Why this priority**: é o núcleo didático do jogo.

**Independent Test**: numa fase plana de teste, executar um lance e conferir no HUD: leituras, distâncias
(C × S), desnível = ré − vante, e o retorno da mira para a aljava.

**Acceptance Scenarios**:

1. **Given** o início da fase, **When** ela carrega, **Then** existe uma RN com cota conhecida, a mira de ré
   instalada sobre ela, Romário com uma mira na aljava e a faixa válida de vante destacada.
2. **Given** Romário dentro da faixa destacada e parado, **When** aperta "instalar", **Then** a mira é fincada
   verticalmente naquele ponto, Lagartonho se instala no ponto médio, as leituras são exibidas e o desnível do
   lance é somado ao desnível acumulado do HUD.
3. **Given** o lance concluído, **When** as leituras terminam, **Then** a mira de ré antiga retorna à aljava, a
   mira de vante vira a ré do próximo lance (mesmo ponto, sem se mover) e a nova faixa válida é calculada.
4. **Given** um terreno plano, **Then** a faixa válida é larga (limitada pela visada máxima); **Given** uma
   subida/descida, **Then** a faixa é mais curta, porque as leituras saem da mira (abaixo de 0,50 m ou acima do
   comprimento útil da mira).

---

### User Story 2 - Fechar a seção na RN final e receber a caderneta (Priority: P1)

Após vários lances, Romário chega à **bandeira da RN final** (cota conhecida). O jogo calcula a cota levada pelo
nivelamento, o **erro de fechamento**, a **tolerância** n·√k e mostra a **caderneta de campo** (estilo modelo G4
simplificado), o perfil longitudinal levantado e o resultado (aprovado, fora da tolerância ou rejeitado — FR-017), com nota em estrelas.

**Why this priority**: é a "entrega da precisão do levantamento" pedida no draft e o fechamento didático.

**Independent Test**: completar uma seção curta e conferir os valores da caderneta com cálculo manual.

**Acceptance Scenarios**:

1. **Given** a última mira de vante instalada sobre a RN final, **When** o lance é lido, **Then** a fase termina e
   a tela de resultado mostra: lances (ré, vante, distâncias, desníveis), cota calculada, cota conhecida, erro de
   fechamento Ec, extensão nivelada k (km), tolerância t = n·√k, Ec ≤ t?, e estrelas.
2. **Given** a tela de resultado, **When** o jogador pede, **Then** pode baixar a caderneta em CSV e imprimir.
3. **Given** a seção concluída com número **ímpar** de lances, **Then** o resultado aponta o erro de índice das
   miras não eliminado (NBR 13133 item 5.17.3, Veiga p. 212) e o efeito numérico no erro.
4. **Given** t < |Ec| < 1,00 m, **Then** a fase é concluída "fora da tolerância" (0 estrelas, caminho desbloqueado);
   **Given** |Ec| ≥ 1,00 m, **Then** o levantamento é rejeitado e a seção recomeça na sua RN inicial.

---

### User Story 3 - Entender por que não dá para fincar ali (Priority: P2)

Se Romário tenta instalar fora da faixa válida, a mira não é fincada e um balão explica a regra violada, com a
fonte: "Visada maior que a máxima da fase (teto de 80 m, NBR 13133, 5.17.1)", "Leitura abaixo de 0,50 m — reverberação (NBR 13133,
5.17.2)", "Leitura acima do comprimento da mira", "Linha de visada obstruída", "Lance menor que o mínimo",
"Lagartonho não tem onde montar o nível a ±1 m do ponto médio (diferença ré/vante > 2 m)".

**Why this priority**: transforma erro do jogador em aprendizado.

**Independent Test**: tentar instalar em cada tipo de ponto inválido de uma fase de teste e conferir a mensagem.

**Acceptance Scenarios**:

1. **Given** Romário fora da faixa, **When** aperta "instalar", **Then** nada é fincado e aparece a mensagem da
   primeira regra violada (em PT-BR ou EN).
2. **Given** a opção "mostrar motivos" ligada (Treinamento), **Then** trechos inválidos visíveis exibem ícones com
   o motivo ao passar perto.

---

### User Story 4 - Obstáculo no ponto médio (Priority: P2)

Se o ponto médio cai em água, rocha ou buraco, Lagartonho procura o ponto firme mais próximo **até 1 m** do meio
(diferença entre visadas de ré e vante ≤ 2 m, Veiga p. 206). Se não houver, aquela posição de vante é inválida e a
faixa destacada já a exclui.

**Independent Test**: fase com poças; conferir que a faixa tem "buracos" nos pontos cujo meio cai na poça larga.

**Acceptance Scenarios**:

1. **Given** um ponto médio sobre poça de 1,5 m, **When** a vante é fincada, **Then** Lagartonho monta o nível na
   borda firme (deslocamento ≤ 1 m) e a caderneta registra distâncias de ré e vante diferentes.
2. **Given** um ponto médio sobre poça de 3 m, **Then** essa posição de vante não aparece como válida.

---

### User Story 5 - Mini-perfil e caderneta durante a fase (Priority: P3)

Uma faixa estreita no topo mostra o perfil completo da fase, posição das miras, do nível, da RN final e a faixa
válida inteira (que pode passar de 2 telas). Na pausa, o jogador consulta a caderneta parcial.

**Independent Test**: em fase com visadas longas, localizar o fim da faixa válida pelo mini-perfil.

**Acceptance Scenarios**:

1. **Given** uma faixa válida maior que a tela, **Then** o mini-perfil mostra seu início e fim.
2. **Given** o jogo pausado, **When** o jogador abre a caderneta, **Then** vê os lances já executados.

---

### User Story 6 - Boas práticas afetam a precisão (Priority: P3)

O erro final depende das escolhas do jogador: visadas próximas da ideal (60 m) dão menos erro por quilômetro
que muitas visadas curtas ou visadas no limite; fincar a mira **em movimento** inclina a mira (leitura maior);
número ímpar de lances deixa erro de índice; um ponto de mudança perturbado (inimigo/Saci, spec 005) introduz erro
até que o lance seja refeito.

**Independent Test**: jogar a mesma seção com semente fixa de duas formas (boas práticas vs. más práticas) e
comparar Ec.

**Acceptance Scenarios**:

1. **Given** semente fixa, **When** a mesma seção é feita com visadas ~60 m e número par de lances, **Then** |Ec|
   é menor que fazendo com visadas de 10 m e número ímpar de lances (média de 100 simulações).
2. **Given** Romário correndo, **When** instala a mira sem parar, **Then** a mira fica inclinada, a leitura
   aumenta e o balão sugere usar o nível de cantoneira (Veiga p. 206).

### Edge Cases

- Faixa válida vazia (terreno impossível de nivelar geometricamente: abismo, paredão > comprimento da mira):
  o jogo indica que é preciso nivelamento trigonométrico (spec 003) ou, em fases 1–2, isso nunca ocorre por design.
- Romário pula e aperta "instalar" no ar: não instala.
- Linha de visada tangencia uma crista de morro: considerada obstruída se passar a menos de 0,50 m do terreno.
- Lance que termina exatamente sobre a RN final: obrigatório para encerrar a seção (a bandeira fica sobre a RN).
- Jogador passa da RN final sem instalar nela: a faixa válida continua apontando a RN; a fase não termina.
- Mira de ré atingida/deslocada antes da leitura (tatu-bola rolando, Saci): o PM fica "perturbado", um erro
  sorteado é somado ao lance e a linha é sinalizada na caderneta (detalhe na spec 005).
- Erro de fechamento ≥ 1,00 m: na prática não ocorre com o modelo de erro (mm); o limite é uma salvaguarda contra
  defeitos e futuros "enganos" simulados — se ocorrer, o levantamento é rejeitado (FR-017c).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Cada fase MUST começar com uma RN de cota conhecida e a mira de ré instalada sobre ela; Romário
  carrega exatamente uma mira (aljava de uma régua).
- **FR-002**: As duas miras MUST se alternar entre ré e vante (a de ré do lance anterior retorna à aljava e é
  fincada como vante do lance seguinte), conforme NBR 13133 item 5.17.3 (Veiga p. 212); cada mira tem identidade
  (Mira 1, Mira 2) e erro de índice próprio.
- **FR-003**: A instalação MUST ocorrer só com Romário no chão e dentro da faixa válida; a mira é fincada no x de
  Romário, sobre o terreno.
- **FR-004**: A faixa válida MUST ser recalculada a cada novo ponto de mudança e conter apenas posições x_v que
  satisfaçam simultaneamente, com o nível em x_n (ponto médio ou deslocado ≤ 1 m) e linha de visada
  Zv = z(x_n) + hi:
  (a) visadas nível–mira ≤ visada máxima da fase (teto de 80 m — NBR 13133, 5.17.1; ver FR-016);
  (b) |d_ré − d_vante| ≤ 2 m (Veiga p. 206);
  (c) leituras de fio médio ≥ 0,50 m (NBR 13133, 5.17.2) e fios superior/inferior dentro do comprimento útil da mira;
  (d) linha de visada não obstruída pelo terreno/objetos (folga ≥ 0,50 m);
  (e) lance ≥ lance mínimo (parâmetro de jogo);
  (f) existe solo firme para o nível em x_n e para a mira em x_v.
- **FR-005**: A faixa MUST ser destacada sobre o terreno com cor **e** padrão (hachura) acessível a daltônicos,
  inclusive no mini-perfil.
- **FR-006**: Lagartonho MUST ir ao ponto médio; se inválido, ao ponto firme mais próximo dentro de ±1 m; montar o
  nível e realizar leituras de fio superior (FS), médio (FM) e inferior (FI) em ré e vante.
- **FR-007**: Distância nível–mira MUST ser calculada por C × S, com C = 100 e S = FS − FI (Veiga p. 207); a
  verificação |FM − (FS + FI)/2| ≤ 0,002 m (Veiga p. 206) MUST constar na caderneta.
- **FR-008**: Desnível do lance MUST ser Δh = leitura de ré − leitura de vante (fio médio) (Veiga p. 201); desnível
  da seção = soma algébrica dos lances (Veiga p. 204).
- **FR-009**: O HUD (canto superior esquerdo) MUST mostrar: desnível acumulado (m, 3 casas), cota atual, número de
  lances (com indicação de paridade), extensão nivelada e precisão estimada (desvio-padrão propagado).
- **FR-010**: As leituras simuladas MUST incluir erros conforme o modelo do `data-model.md`: erro aleatório de
  leitura (dependente da distância), erro de colimação proporcional à diferença de visadas, erro de índice de cada
  mira, inclinação da mira quando fincada em movimento, efeito de curvatura e refração ((d²/2R)(1 − k),
  R = 6 400 000 m, k = 0,13 — Veiga p. 233) e perturbação de ponto de mudança. Todo sorteio usa RNG com semente.
- **FR-011**: Ao instalar a vante sobre a RN final, a fase MUST calcular Ec = cota calculada − cota conhecida,
  k = extensão nivelada em km, t = n·√k (Veiga p. 194 e p. 215) e exibir resultado e caderneta.
- **FR-012**: A caderneta MUST ter colunas: ponto visado, distância de ré, FS/FM/FI de ré e vante, distância de
  vante, desnível, cota — e permitir exportar CSV e imprimir.
- **FR-013**: Tentar instalar fora da faixa MUST mostrar o motivo (primeira regra violada) com referência à fonte,
  em PT-BR/EN.
- **FR-014**: Todos os parâmetros normativos MUST ser lidos de `regras` (`contracts/regras.schema.json`), com campo
  de fonte para cada valor; valores de jogo marcados como tais.
- **FR-015**: Nota em estrelas: 3 se |Ec| ≤ 0,25 t; 2 se ≤ 0,5 t; 1 se ≤ t; 0 (fora da tolerância) se > t.
- **FR-016**: A visada máxima MUST ser definida por fase (`regras.visadaMaxM` da fase), nunca acima de 80 m
  (teto da NBR 13133, 5.17.1); valores menores são usados para dar ritmo, de modo que a fase **nunca seja
  entediante nem impossível, e sempre desafiadora** (calibração por playtest — spec 007).
- **FR-017**: O resultado do fechamento MUST ter três situações:
  (a) **aprovado** — |Ec| ≤ t: fase concluída com estrelas (FR-015);
  (b) **fora da tolerância** — t < |Ec| < limite de erro grosseiro: fase concluída com 0 estrelas, caminho do mapa
  desbloqueado normalmente, caderneta destaca o problema;
  (c) **rejeitado** — |Ec| ≥ limite de erro grosseiro (1,00 m, parâmetro de jogo — salvaguarda): derrota; refazer a
  seção desde a RN em que ela começou (no Speedrun custa uma vida — spec 004).
- **FR-018**: O coeficiente da tolerância MUST ser n = 12 mm em todos os modos e dificuldades (classe IN da
  NBR 13133, nível de precisão alta — Veiga p. 194).

### Key Entities

- **RN (referência de nível)**: ponto com cota conhecida; início e fim de seção; RNs intermediárias são checkpoints
  (spec 004).
- **Mira**: identificador (1 ou 2), comprimento útil, erro de índice, estado (na aljava, fincada como ré/vante),
  inclinação.
- **Ponto de mudança (PM)**: posição x, cota verdadeira (do terreno), cota calculada, estado (íntegro/perturbado).
- **Lance**: x_ré, x_vante, x_nível, hi, leituras FS/FM/FI de ré e vante, distâncias, Δh, componentes de erro.
- **Seção**: RN inicial, RN final, lances, extensão nivelada, Ec, t, situação (aprovado, fora da tolerância, rejeitado).
- **Faixa válida**: conjunto de intervalos de x válidos + motivo de invalidade por trecho.
- **Regras**: parâmetros normativos e de jogo com fonte.
- **Caderneta**: visão tabular da seção para exibição/exportação.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Os exemplos numéricos da apostila (ex.: distância 5 m em FS 1,488/FI 1,438, p. 207; Ec = 2 mm e
  t = 9,4 mm, p. 215–216) são reproduzidos exatamente por testes automatizados.
- **SC-002**: Para um jogador que segue boas práticas (visadas 40–70 m, número par de lances, instala parado),
  |Ec| ≤ 0,5 t em ≥ 95 % de 1 000 simulações com sementes diferentes.
- **SC-003**: Para um jogador que viola sistematicamente as boas práticas (visadas < 10 m, instala correndo,
  número ímpar de lances), a média de |Ec| é ≥ 2× a do caso de SC-002.
- **SC-004**: Em sala, ≥ 80 % dos estudantes que completaram as fases 1-1 e 1-2 explicam corretamente, em questão
  aberta, por que o nível fica no meio e por que a faixa encolhe em subidas.
- **SC-005**: Cálculo da faixa válida leva ≤ 4 ms por novo ponto de mudança (fase de 1 km).
- **SC-006**: Caderneta exportada em CSV abre corretamente em planilhas comuns (separador e decimal configuráveis
  PT/EN).

## Assumptions

- Vista 2D: o nível fica sempre no alinhamento das miras (a apostila, p. 201–202, admite fora do alinhamento a igual
  distância — registrado como simplificação didática).
- Altura do instrumento hi = 1,50 m (parâmetro de jogo); a independência do desnível em relação a hi
  (Veiga p. 202, fig. 12.11) é explicada em tooltip.
- Comprimento útil da mira = 4,00 m (parâmetro de jogo; mira comercial típica — a apostila não fixa valor).
- Lance mínimo = 4 m (parâmetro de jogo, evita fincar duas vezes no mesmo lugar).
- "Visada mínima" do draft é interpretada como a **altura mínima da visada** (0,50 m acima do solo, NBR 5.17.2).
- O fechamento é feito contra RN de cota conhecida (nivelamento "amarrado"); contranivelamento (Veiga p. 215) fica
  como possível modo futuro.
- A classe do nível (desvio-padrão por km, Tabela 12.1, p. 197) parametriza a magnitude do erro aleatório.
