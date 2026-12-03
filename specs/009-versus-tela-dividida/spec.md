# Feature Specification: Disputa em tela dividida (Velocidade, Precisão e Pontos)

**Feature Branch**: `009-versus-tela-dividida`

**Created**: 2026-12-03

**Status**: Draft

**Input**: Pedido do autor (2026-12-03, "no fim da fila"): "deve haver um modo de tela dividida, com um desafiante, com
3 modos: _speed run_, _accuracy_ e _points_. O primeiro é puramente baseado em tempo, o segundo só na qualidade do
levantamento obtido e o terceiro mistura ambos. Os personagens agora são **Luizão** (cor de marca-texto, amarelo
quase verde) e **Teiúzito** (lembra 'teodolito', muito engraçado). Este modo é especialmente adequado com pelo menos
um joystick conectado, mas também pode considerar 2 jogadores no mesmo teclado." Decisões de formato (autor):
**pistas paralelas com possibilidade de atrapalhar o rival**; Teiúzito tem **exatamente a função do Lagartonho**,
sendo apenas outro personagem (relação análoga a dupla de irmãos de jogos clássicos, sem aludir a eles).

> **Nomenclatura**: "Speedrun" já é um **modo de jogo** (spec 004). Os três modos desta spec são **modos de disputa**
> e se chamam, em PT-BR/EN: **Velocidade / Speed run**, **Precisão / Accuracy** e **Pontos / Points**. Não confundir
> os dois conceitos (ver `docs/glossario.md`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Duas pessoas, uma fase, tela dividida (Priority: P1)

Na tela de título há uma terceira entrada, **Disputa (2 jogadores)**, ao lado dos saves Treinamento e Speedrun. Dois
jogadores escolhem fase, modo de disputa e dificuldade e então correm **na mesma fase, cada um em sua metade da
tela**, com **levantamento próprio** (miras, nível, caderneta, RNs, PMs). **P1** joga com **Romário + Lagartonho** e
**P2** com **Luizão + Teiúzito**.

**Why this priority**: é o coração do pedido; sem a pista paralela não há disputa.

**Independent Test**: iniciar uma disputa com dois controles (e outra só com teclado), nivelar a mesma fase nas duas
metades e conferir que ações de um jogador nunca afetam a pista do outro (exceto itens — US4).

**Acceptance Scenarios**:

1. **Given** a tela de título, **Then** aparece "Disputa (2 jogadores)"; nela o jogador escolhe a fase (qualquer fase
   da campanha — spec 007), o modo de disputa, a dificuldade (Fácil/Médio/Difícil, spec 004) e confirma.
2. **Given** a disputa iniciada, **Then** a tela mostra duas pistas com o **mesmo terreno, mesmas RNs e mesmo
   colapso**, uma por jogador, cada uma com seu HUD, e uma contagem regressiva sincronizada de largada.
3. **Given** os dois jogadores nivelando, **Then** cada um tem sua caderneta, seu fechamento Ec e sua tolerância t
   (spec 002) calculados de forma independente.
4. **Given** um jogador que conclui a fase, **Then** o outro continua jogando até concluir ou esgotar a janela final
   (FR-008); em seguida aparece o resultado (US5).

---

### User Story 2 - Três modos de disputa: Velocidade, Precisão e Pontos (Priority: P1)

- **Velocidade (Speed run)**: vence quem concluir **no menor tempo**. Só o tempo conta.
- **Precisão (Accuracy)**: vence quem tiver o **melhor levantamento** (menor erro de fechamento relativo à
  tolerância). O tempo **não** conta.
- **Pontos (Points)**: **mistura** tempo e precisão numa pontuação única; vence quem somar mais pontos.

**Why this priority**: são as três regras de vitória pedidas; juntas cobrem "quem é mais rápido", "quem mede
melhor" e "quem equilibra".

**Independent Test**: com resultados simulados (tempo, |Ec|, t) dos dois jogadores, conferir o vencedor e a
pontuação de cada modo por testes de domínio, e jogar uma disputa de cada modo.

**Acceptance Scenarios**:

1. **Given** o modo Velocidade e dois jogadores que concluíram, **Then** vence o de menor tempo, ainda que sua
   estimativa esteja fora da tolerância (t < |Ec| < 1,00 m); a tela de resultado, porém, mostra os Ec e t de ambos e
   o aviso didático "rápido, mas fora da tolerância" (spec 002 FR-017b).
2. **Given** o modo Precisão, **Then** não há colapso do mundo nem pontuação por tempo; vence a maior **nota de
   qualidade** (FR-005); o desempate é o menor |Ec|, depois o menor tempo.
3. **Given** o modo Pontos, **Then** a pontuação é `pontos = 1000 · (w_t · S_t + w_p · S_p)` (FR-006), exibida em
   tempo real como estimativa e fixada no fechamento da última seção.
4. **Given** um levantamento rejeitado (|Ec| ≥ 1,00 m, spec 002 FR-017c), **Then** em qualquer modo a seção
   recomeça na RN em que começou, com a penalidade de FR-007 — a salvaguarda de erro grosseiro vale também em
   Velocidade.

---

### User Story 3 - Jogar com controle(s) ou com dois no mesmo teclado (Priority: P1)

O modo é pensado para **ao menos um controle conectado**: com **dois controles**, cada jogador usa o seu; com **um
controle + teclado**, o controle é de um jogador e o teclado do outro; com **só teclado**, os dois dividem o
teclado, cada um com seu conjunto de teclas.

**Why this priority**: o autor exigiu esses dois cenários de dispositivo; aulas e laboratórios nem sempre têm dois
controles.

**Independent Test**: completar uma disputa em cada configuração (2 controles; 1 controle + teclado; só teclado) e
remapear teclas de P2 sem afetar P1.

**Acceptance Scenarios**:

1. **Given** o lobby da disputa, **When** cada jogador aperta um botão do controle (ou uma tecla do seu conjunto),
   **Then** o dispositivo fica atribuído a P1 ou P2, exibido na tela; a atribuição pode ser trocada antes da largada.
2. **Given** um controle e um teclado, **Then** o controle fica com o primeiro jogador que o usar e o teclado
   assume o outro; **Given** só teclado, **Then** P1 usa o conjunto da esquerda (padrão: **A/D** mover, **W** pular,
   **S** descer/agachar, **F** correr-ação, **G** instalar/trocar equipamento, **R** usar item) e P2 o da direita
   (padrão: **←/→** mover, **↑** pular, **↓** descer/agachar, **.** correr-ação, **,** instalar/trocar equipamento,
   **/** usar item) — valores iniciais, nenhum com Ctrl/Cmd/Alt (spec 001 FR-009).
3. **Given** a tela de opções, **When** um jogador remapeia uma ação do teclado da disputa, **Then** o mapeamento é
   salvo por jogador, os conflitos **entre os dois conjuntos** são impedidos e o do outro jogador não muda.
4. **Given** um controle desconectado durante a disputa, **Then** o jogo pausa para os dois (spec 001 FR-013) e, ao
   reconectar, pede para reatribuir (aperte um botão).
5. **Given** o lobby, **When** nenhum controle estiver conectado, **Then** aparece a dica "recomendado: pelo menos 1
   controle" e o aviso de que teclados baratos podem não registrar muitas teclas ao mesmo tempo.

---

### User Story 4 - Atrapalhar o rival (Priority: P2)

Cada pista tem **caixas de disputa** (abertas com o botão de ação, como as caixas da spec 005 FR-007). Cada uma dá
**um item** que o jogador guarda e **lança na pista do rival** com o botão "usar item". Os itens reaproveitam
criaturas e mecânicas da spec 005, sem inventar regras novas: a **tatu-bola** (rola até a mira de ré do rival e
perturba o PM) e o **redemoinho do Saci** (avança até a mira de ré do rival).

**Why this priority**: o autor escolheu "pistas paralelas **+ atrapalhar**"; entrega a interação entre os jogadores
sem comprometer o levantamento individual, que já funciona sozinho (US1).

**Independent Test**: lançar a tatu-bola na pista do rival e conferir que o PM dele fica "perturbado" com erro
sinalizado na caderneta **dele**; repetir com o redemoinho e conferir que o rival pode dissipá-lo.

**Acceptance Scenarios**:

1. **Given** um jogador com o item tatu-bola, **When** usa o item, **Then** uma tatu-bola enrolada rola na pista do
   rival, à frente dele, em direção à mira de ré dele; se alcançá-la, o PM fica perturbado (erro sorteado de spec 005
   FR-004) e a caderneta do rival marca a linha com a explicação.
2. **Given** o redemoinho lançado, **When** o rival o atravessa em disparada, **Then** ele se dissipa (spec 005 US3).
3. **Given** a tatu-bola rolando na pista, **When** o rival a pisa ou a bloqueia (fita zebrada, spec 003), **Then**
   ela é interrompida/afugentada sem dano ao animal.
4. **Given** a opção "sem atrapalhar" ligada no lobby, **Then** as caixas de disputa não aparecem e nenhum item
   existe (disputa "pura").
5. **Given** um item em mãos, **Then** o jogador não pode abrir outra caixa até usá-lo; após o uso há recarga
   parametrizada antes de abrir a próxima.

---

### User Story 5 - Resultado comparativo e revanche (Priority: P2)

Ao fim, a tela mostra **lado a lado** para cada jogador: tempo, Ec, t, estrelas (spec 002 FR-015), nota de
qualidade, pontos (modo Pontos) e o vencedor, com o **motivo** da vitória e um resumo didático ("P2 venceu em
Precisão: |Ec| = 3 mm contra 11 mm"). Há botões **Revanche** (mesma configuração), **Trocar configuração** e
**Voltar ao título**; a caderneta de cada jogador pode ser vista/exportada (spec 002 FR-012).

**Why this priority**: fecha o ciclo da disputa e explora o valor didático (comparar os dois levantamentos).

**Independent Test**: terminar uma disputa e conferir vencedor, motivo, placar da sessão e que a revanche reinicia
com a mesma fase e semente de modo, mas **nova** semente de erros.

**Acceptance Scenarios**:

1. **Given** o fim da disputa, **Then** aparecem os dados dos dois jogadores e o vencedor (ou "empate", FR-005).
2. **Given** várias disputas seguidas com **Revanche**, **Then** o placar da sessão (vitórias de cada jogador) é
   mantido até sair para o título.
3. **Given** a disputa concluída, **Then** nenhum dado dos saves Treinamento ou Speedrun muda (SC-001).

---

### User Story 6 - Luizão e Teiúzito em cena (Priority: P3)

Em disputa, **P2 joga com Luizão e Teiúzito**: Luizão é um topógrafo humano de EPIs em **amarelo-limão fluorescente,
tipo marca-texto, quase verde**; Teiúzito é o teiú auxiliar dele, com **exatamente a mesma função, animações e
mecânicas do Lagartonho** (monta o nível, lê a mira, monta a estação total), e cujo nome é um trocadilho entre
*teiú* e *teodolito*. A arte, as animações e o checklist de originalidade são definidos na spec 008 (US5).

**Why this priority**: identidade e humor do modo; não muda regra alguma (os personagens são equivalentes em jogo).

**Independent Test**: revisão com o checklist do Princípio III (constituição 1.0.3) e jogo de uma disputa conferindo
que Luizão/Teiúzito e Romário/Lagartonho têm física e animações equivalentes.

**Acceptance Scenarios**:

1. **Given** uma disputa, **Then** P1 aparece como Romário (laranja) com Lagartonho e P2 como Luizão
   (amarelo-limão) com Teiúzito, sempre com EPIs básicos (Princípio II).
2. **Given** dois jogadores com a mesma habilidade, **Then** a personagem escolhida não altera velocidade, pulo,
   alcance nem erros de leitura (equivalência mecânica).
3. **Given** a identificação de cada metade, **Then** ela não depende só de cor: ícone/rótulo "P1"/"P2" e borda com
   padrão distinto (Princípio VII).

### Edge Cases

- Jogador **cai num abismo, sofre dano, é alcançado pelo colapso ou tem a seção rejeitada**: em disputa **não há
  vidas**; ele volta ao último ponto seguro (último PM/RN intermediária; início da seção se rejeitada) e recebe a
  **penalidade de tempo** (FR-007), que conta no tempo/pontos; em Precisão a penalidade não altera a nota.
- Um jogador conclui e o outro **não termina na janela final**: ele é "não concluiu" — perde em Velocidade e Pontos
  (zero pontos de tempo e de precisão); em Precisão, o seu levantamento parcial não conta e o outro vence.
- **Limite de segurança** na Precisão (sem relógio de pontuação): se nenhum dos dois concluir em tempo máximo
  parametrizado, a disputa termina como "sem vencedor" para evitar partidas eternas.
- Dois jogadores concluem com a **mesma pontuação/nota**: empate declarado; Revanche oferecida (sem prorrogação).
- Pausa: qualquer jogador pausa e **ambas as pistas congelam**; perder foco da janela pausa.
- **Tatu-bola/redemoinho lançado** quando o rival não tem mira de ré fincada: o item continua à frente dele e some
  ao sair da tela (sem efeito), ou o jogador é impedido de usá-lo (parâmetro).
- Dois controles idênticos conectados: a atribuição é por ordem de aperto de botão, nunca por índice fixo.
- **Toque**: o modo não é suportado em dispositivos só de toque (a entrada fica oculta); controle conectado ao
  celular funciona como em desktop.
- Teclado: **ghosting** (teclados que não registram combinações) — as teclas padrão dos dois conjuntos foram
  escolhidas para minimizar combinações problemáticas, mas não é garantido; é aviso, não erro (US3.5).
- Fase de nivelamento trigonométrico (spec 003) na disputa: a estação total e o bastão com prisma funcionam em cada
  pista exatamente como em jogo solo; zonas-alvo e fitas zebradas são por pista.
- Fases com RN alternativa (spec 007 FR-002): disponíveis, cada jogador escolhe o seu caminho (a saída secreta não
  altera a disputa; só o fechamento da seção avaliada conta).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A tela de título MUST oferecer a entrada **Disputa (2 jogadores)**, independente dos saves
  Treinamento e Speedrun (spec 004); ela **não** usa o mapa-múndi (spec 006): o lobby escolhe fase, modo de disputa
  e dificuldade. Todas as fases da campanha MUST estar selecionáveis (sem exigir progresso nos saves).
- **FR-002**: A disputa MUST ter **duas pistas paralelas**: cada jogador tem sua própria sessão de fase (miras, nível,
  caderneta, RNs, PMs, checkpoint), sobre **o mesmo terreno** (mesma fase), com a mesma frente de colapso e
  dificuldade (spec 004). Fora dos itens (FR-010), uma pista **MUST NOT** afetar a outra.
- **FR-003**: A **tela dividida** MUST manter para cada jogador a vista lógica de 384×216 (mesma escala do jogo
  solo, sem vantagem de zoom), com dois layouts — **empilhado** (padrão) e **lado a lado** (768×216) —, escala
  inteira e opção de alternar no lobby e em opções. O HUD (spec 004 FR-008) MUST aparecer em cada metade; ícone/rótulo
  e borda com padrão MUST identificar P1/P2 sem depender de cor.
- **FR-004**: Os três **modos de disputa** MUST ser: **Velocidade**, **Precisão** e **Pontos**, com regras de
  vitória de FR-005/FR-006. Nomes PT-BR/EN em catálogos de i18n.
- **FR-005**: Regras de vitória e pontuação (parâmetros em `versus.json`, `tipo jogo`):
  - **Velocidade**: `tempo = tempo de relógio até fechar a RN final + penalidades (FR-007)`; vence o menor `tempo`.
  - **Precisão**: `qualidade = 100 · max(0, 1 − |Ec| / t)` (0 se |Ec| > t; Ec, t como na spec 002 FR-011/FR-018,
    com n = 12 mm); vence a maior `qualidade`; desempate pelo menor |Ec|, depois pelo menor `tempo`; se ainda
    empatar, **empate**. Não há colapso nem pontuação por tempo; vale o limite de segurança (Edge Cases).
  - O **erro grosseiro** (|Ec| ≥ 1,00 m — spec 002 FR-017c) MUST ser rejeitado em todos os modos.
- **FR-006**: **Pontos**: `pontos = 1000 · (w_t · S_t + w_p · S_p)`, com `S_p = qualidade / 100` (FR-005) e
  `S_t = clamp((t_lim − tempo) / (t_lim − t_ref), 0, 1)`, onde `t_ref` é o **tempo mínimo estimado** da fase para a
  dificuldade (validador — spec 007 FR-003/"fantasma" da spec 004 SC-002) e `t_lim = f · t_ref`. Valores iniciais:
  `w_t = w_p = 0,5`, `f = 2,0` (parâmetros de jogo, a calibrar por playtest). Pontos são comparáveis entre fases por
  serem normalizados por `t_ref`. Maior pontuação vence; desempate como em Precisão.
- **FR-007**: Em disputa **MUST NOT** haver vidas. Queda em abismo, dano sem proteção (spec 005), alcance pela frente
  de colapso e seção rejeitada MUST levar ao último ponto seguro (spec 004 FR-007) com **penalidade de tempo**
  (parâmetro, inicial 10 s) que soma ao `tempo` (Velocidade e Pontos); a seção rejeitada recomeça na RN em que
  começou. A penalidade não afeta a `qualidade`.
- **FR-008**: Quando o primeiro jogador conclui, o outro MUST ter uma **janela final** parametrizada (inicial 60 s,
  zerada em Precisão — usa o limite de segurança) para concluir; esgotada, é "não concluiu". Colapso, dificuldade e
  inimigos seguem a spec 004 (Difícil liga inimigos); em **Precisão** não há colapso nem inimigos.
- **FR-009**: **Justiça entre pistas**: os erros sorteados de leitura (spec 002 FR-010) e os parâmetros de inimigos
  MUST ser derivados de **(semente da disputa, índice do lance)** — não da ordem de consumo do RNG — de modo que, nas
  mesmas condições, os dois jogadores recebam o mesmo erro por lance. A semente muda a cada Revanche.
- **FR-010**: **Itens de disputa**: caixas de disputa MUST dar um item de um conjunto parametrizado — inicialmente
  **tatu-bola** e **redemoinho do Saci** (spec 005 FR-003/FR-004) —, guardado em mãos (um por vez), lançado na pista
  do rival com "usar item" e seguido de recarga (parâmetro). O efeito é o PM perturbado do rival, com erro sinalizado
  na **caderneta dele**. **Nenhum animal morre** nem é ferido (Princípio VII). A opção "sem atrapalhar" MUST remover
  caixas e itens.
- **FR-011**: **Entrada**: o modo MUST suportar (a) 2 controles, (b) 1 controle + teclado e (c) só teclado com dois
  conjuntos de teclas; atribuição de dispositivo ao jogador por "aperte um botão" no lobby (spec 001 US2), trocável
  antes da largada. Nenhum atalho padrão MUST usar Ctrl/Cmd/Alt; o teclado MUST ser **remapeável por jogador**, com
  conflito impedido entre os dois conjuntos. Desconexão de controle pausa (spec 001 FR-013) e exige reatribuição.
  Toque não é suportado nesta modalidade.
- **FR-012**: **Personagens**: P1 = Romário + Lagartonho; P2 = **Luizão + Teiúzito** (spec 008 US5). A escolha não
  altera nenhum parâmetro de jogo (física, alcance, erros): Luizão/Teiúzito usam os mesmos parâmetros e animações que
  Romário/Lagartonho. Todos MUST aparecer com EPIs básicos (Princípio II).
- **FR-013**: **Resultado**: a tela final MUST mostrar, por jogador, tempo, Ec, t, estrelas (spec 002 FR-015),
  qualidade, pontos (modo Pontos), vencedor e motivo; oferecer **Revanche**, **Trocar configuração** e **Voltar ao
  título**; manter o **placar da sessão** (vitórias) enquanto durar a sessão; e permitir ver/exportar a caderneta de
  cada jogador (spec 002 FR-012).
- **FR-014**: **Persistência**: a disputa MUST gravar apenas **preferências** (último modo de disputa, fase,
  dificuldade, layout, "sem atrapalhar" e teclas dos dois conjuntos) numa chave de `localStorage` **própria**, sem
  jamais ler ou alterar os saves Treinamento e Speedrun nem seus recordes (spec 004 FR-009). Não há recordes de
  disputa nem ranking online (Princípio V).
- **FR-015**: **Áudio e desempenho**: uma só música; efeitos sonoros com **pan** para o lado de cada pista; o jogo
  MUST manter ≥ 60 fps estáveis com as duas pistas em notebook de laboratório típico (Princípio V).
- **FR-016**: Domínio puro (Princípio IV): a lógica de **pontuação**, **desempate**, **semente por lance**, **janela
  final**, **limite de segurança** e **penalidades** MUST ficar em `src/domain/versus/` (TypeScript puro,
  determinístico, sem `phaser`), testada antes da implementação; parâmetros em `public/data/versus.json`
  (esquema próprio, **todos `tipo jogo`**, nenhum normativo novo); `npm run validar-fases` MUST conferir o arquivo e
  que cada fase da campanha tem `t_ref` definido para as três dificuldades.
- **FR-017**: Todo texto novo MUST estar nos catálogos de i18n PT-BR/EN; "Luizão" e "Teiúzito" não se traduzem
  (spec 008 FR-007).

### Key Entities

- **Sessão de disputa**: fase, modo de disputa, dificuldade, semente, layout, opção "sem atrapalhar", duas pistas,
  estado (lobby, contagem, em jogo, janela final, resultado).
- **Pista**: jogador (P1/P2), personagem (Romário+Lagartonho / Luizão+Teiúzito), sessão de fase própria (spec 004),
  tempo, penalidades, item em mãos, estado de conclusão.
- **Modo de disputa**: `velocidade` | `precisao` | `pontos`; pesos, `f`, penalidade, janelas e limites (`versus.json`).
- **Item de disputa**: tipo (`tatu-bola` | `redemoinho`), recarga, alvo (pista do rival).
- **Atribuição de dispositivo**: jogador → (`gamepad` índice | `teclado` conjunto 1/2).
- **Placar da sessão**: vitórias de cada jogador e empates (não persistido além da sessão).
- **Preferências de disputa**: último modo/fase/dificuldade/layout/teclas, em chave própria.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Concluir disputas **nunca** altera os saves Treinamento ou Speedrun (teste automatizado, como
  spec 004 SC-004).
- **SC-002**: Com a mesma semente e os mesmos lances, os dois jogadores recebem os mesmos erros de leitura
  (teste de domínio, FR-009).
- **SC-003**: Pontuação, vencedor e desempate dos três modos são reproduzíveis por testes de domínio, incluindo
  empate, "não concluiu" e erro grosseiro.
- **SC-004**: Em playtest, ≥ 80 % das duplas completam uma disputa nas três configurações de dispositivo
  (2 controles; 1 controle + teclado; só teclado) sem ajuda e sem conflito de teclas num teclado de laboratório típico.
- **SC-005**: ≥ 60 fps estáveis com duas pistas ativas em notebook de laboratório típico (`npm run perf`).
- **SC-006**: Em playtest, ≥ 70 % dos estudantes dizem que a disputa "ajudou a perceber o efeito do erro de leitura
  e da distância das visadas na precisão" (valor didático) e ≤ 20 % acham o modo "injusto".
- **SC-007**: Em teste às cegas, < 20 % associam Luizão e Teiúzito a personagens existentes (spec 008 SC-002).

## Assumptions

- **Fila**: esta spec entra no **fim da fila** (depois da 008) e depende de 001, 002, 003, 004, 005, 007 e 008;
  usa só o que elas definem (nenhuma regra normativa nova de topografia).
- **Personagens**: Luizão é o contraponto humano de Romário e Teiúzito o contraponto de Lagartonho (mesma função,
  só outro personagem); P1 = Romário + Lagartonho, P2 = Luizão + Teiúzito, fixos (não há seleção de personagem).
- **Desafiante** é sempre humano; um desafiante CPU/"fantasma", disputa online, mais de 2 jogadores e
  "melhor de N" estão **fora de escopo** (nada de backend — Princípio V).
- Todos os valores de pontuação, pesos, `f`, penalidade, janelas, limites e recargas são **parâmetros de jogo**
  (`tipo jogo`), a calibrar por playtest; a tolerância continua sendo t = n·√k, n = 12 mm (spec 002 FR-018).
- O modo **Velocidade** premia só o tempo por pedido do autor; o aviso didático do resultado (FR-013/US2.1) compensa
  mostrando o fechamento e a tolerância de cada um.
- A renderização (câmeras múltiplas do Phaser vs. cenas independentes) fica para o `plan.md` da spec 009.
