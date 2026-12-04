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

### Spec 004 (modos, dificuldades, vidas e checkpoints)

Decisões tomadas na implementação, registradas em `specs/004-modos-dificuldade/research.md`:

| Tema | Decisão | Por quê |
|---|---|---|
| Vidas e piquetes | Ficam no save Speedrun e passam de uma fase para a outra; no fim de jogo, as vidas voltam a 5. | A spec fala em "vidas restauradas" ao voltar ao mapa (US4.2). |
| O que a frente não pode alcançar | A mira de ré enquanto não for lida (ou a estação total no trigonométrico); depois da leitura, o novo PM. | O draft fala em ser derrotado "se você não instalar as réguas a tempo". |
| Seção rejeitada | Recomeça dentro da fase, na RN em que começou: no Treinamento sem custo, no Speedrun com perda de vida. A tela de resultado passa a ser só de conclusão. | Igual para RN intermediária e final (002 FR-017c). |
| Inimigos, piquetes, mapa | Inimigos ficam para a 005; o Difícil só liga a chave. Piquetes entram em forma mínima, antecipados da 005 FR-008. O mapa-múndi da 006 é, por enquanto, uma lista de fases por save. | Dependências ainda não implementadas. |
| "Fantasma" da SC-002 | É uma corrida de referência calculada com os tempos das animações, e não entradas gravadas. | Não quebra a cada recalibração da física; roda no `validar-fases`. |
| Beco sem saída perto da RN (correção da 002) | Fechar na RN final vale mesmo a menos do lance mínimo (4 m). | Um PM fincado a 1–4 m da RN deixava a faixa vazia. O bug foi achado pelo "fantasma". |
| Menus | O mouse só muda a seleção quando se move (`pointermove`). | Um menu que abria sob o cursor parado roubava a seleção feita pelo teclado. |

### Spec 005 (bestiário, pisão, tatu-bola e EPIs)

Registradas em `specs/005-inimigos-epi/research.md`:

| Tema | Decisão | Por quê |
|---|---|---|
| Boitatá e mula-sem-cabeça | Implementados na 005 (comportamento, arte e fichas); só as fases do Mundo 2 ficam para a spec 007. | Reverte o adiamento inicial: o PR #8 (implementação alternativa) já trazia arte e comportamento prontos, e FR-001 os lista. Valem como criaturas da fase de teste. |
| Tatu e obstáculos | A bola e a patrulha do tatu são barradas por plataformas sólidas, barreiras ativas e degraus acima de 0,45 m. | Antes a bola atravessava plataformas; ideia aproveitada do PR #8. O domínio recebe os obstáculos em metros (`ContextoCriaturas.obstaculos`). |
| Janela de graça do chute | Por 0,25 s (`epi.gracaChuteS`, tipo jogo) a bola recém-enrolada ou arremessada ignora o contato de Romário. | Evita chutar sem querer logo após o pisão e parar a própria bola ao pular depois de arremessar. |
| Qual mira pode ser perturbada | Só a que espera a próxima leitura de ré. Sobre uma RN não há erro, e a estação total não cai. | A leitura de um lance é calculada na instalação, e o marco da RN é fixo. |
| Bestiário | Os encontros ficam numa chave global (`str.bestiario`), fora dos saves. | É conteúdo didático, não progresso, e um save não deve alterar o outro (004 SC-004). |
| Repelente | Aparece como "proteção complementar", com a ressalva de que não é EPI da NR-6. | Correção didática (Princípio I). |
| Contato com a bola rolando | Não fere Romário. | Simplicidade: a bola serve para chutar e afugentar. |
| Teste sem colapso | `&semColapso` desliga a frente, só no modo e2e. | No Difícil, o colapso chega à RN-A em cerca de 5 s, pouco para testar as criaturas. |

### Spec 006 (mapa-múndi)

Registradas em `specs/006-mapa-mundi/research.md` e na implementação:

| Tema | Decisão | Por quê |
|---|---|---|
| Cena do mapa | A cena `Mapa` deixa de ser a lista provisória da 004: o mundo é Phaser (fundo, nós, Romário e câmera), e painel, aviso e botão da base são HTML sobre o canvas. | Segue a fronteira do projeto (mundo em Phaser, interface em HTML) e mantém o texto nos catálogos de i18n. |
| Movimento | Pontos do caminho em `movimento.ts` (domínio, testado): trajeto a 90 px/s, nó de passagem (a ponte) que não para, escolha do ramo pela seta apertada (cone de ≈ 67°), toque que anda até o vizinho. | Caminho guiado e sem erro de pontaria; a cena só desenha o resultado. |
| Saída da fase | `FaseTeste` grava a saída usada (`nivelamento.saidaFase`, final ou alternativa) na conclusão; `saidas` no save revela as arestas. | A RN alternativa da 1-4 abre o bônus 1-B sem alterar saves antigos (fase concluída conta como saída final). |
| Revelação | Caminhos novos aparecem com piquetes (um a cada 8 px) depois de 0,5 s; as arestas são marcadas como vistas ao começar, então recarregar não repete. Caminhos fixos (base → 1-1) não animam. | O jogador percebe o que mudou sem ter de comparar o mapa. |
| Nós | Bloqueados parecem pedras; o bônus (nó só alcançável por saída alternativa) fica oculto até abrir; fase sem arquivo mostra o cone de obra e o aviso "em construção". | A 1-1 é o único nó aberto num save novo, o que ajuda SC-001. |
| Painel do nó | Fica do lado oposto a Romário (acima ou abaixo da metade da tela) e não captura toques. | Não esconde o personagem nem atrapalha o toque. |
| Base de campo | Menu único (opções, EPIs e bestiário, glossário, tutorial, exportar, importar, fases de teste, reiniciar). A lista de fases da 004 vira "Fases de teste" para o professor. | FR-006; a entrada direta (`?fase=`) continua para os testes. |
| Exportar e importar | O arquivo traz `app`, `versao`, data e o save. Importar valida e recusa arquivo inválido, de outro jogo ou do outro save, pede confirmação e só substitui o save aberto. Reiniciar exige confirmação, com "Cancelar" selecionado. | SC-002 e 004 SC-004: um save nunca altera o outro. |
| Base de campo enxuta | Glossário com 13 termos e tutorial com 6 passos, em PT-BR e EN. | Basta para a 006; a ajuda completa fica para a 007/008. |

### Spec 008 (trilha sonora) — 2026-12-04

Pedido do autor: trilha que lembre "vagamente" a música clássica de plataforma, com tons brasileiros e viola caipira.

| Tema | Decisão | Por quê |
|---|---|---|
| Estilo, não melodia | O astral clássico (alegre, modo maior, baixo em contratempo, andamento vivo, timbres de 8 bits) é permitido; melodia, motivo, progressão reconhecível e timbre copiado não. Teste às cegas também para a música (SC-004). | Princípio III é inegociável: nada de música de jogos existentes. |
| Viola caipira | Instrumento sintetizado: cordas duplas dessintonizadas, ponteado e rasqueado, terças e sextas paralelas, afinação tipo cebolão. Ritmos: moda de viola/toada, baião, choro, cururu. | Dá o sotaque brasileiro pedido sem depender de gravações. |
| Produção | Síntese em código (Web Audio) com partituras em JSON (`public/data/musica/`); sequenciador em `src/domain/audio/`, puro e testado. | Originalidade e licença garantidas, orçamento de 3 MB intacto, coerente com a arte procedural. |
| Escopo agora | Só a spec 008 foi atualizada (US4, FR-011–FR-017, SC-004/005). Plano, tarefas e código vêm depois. | Autor pediu que a 007 siga como próxima tarefa de código. |

### Spec 009 (disputa em tela dividida) — 2026-12-03

Pedido do autor ("no fim da fila"): modo de tela dividida com desafiante e três modos de disputa; personagens
Luizão e Teiúzito; ideal com controle, mas jogável com 2 no teclado. Respostas do autor às dúvidas:

| Tema | Decisão do autor | Como ficou nas specs |
|---|---|---|
| Quem é o Teiúzito | "Exatamente a mesma função do Lagartonho, só outro personagem, similar a Mario e Luigi" | Teiúzito = teiú auxiliar com as mesmas animações e função (008 FR-009); Luizão = contraponto humano de Romário (008 FR-008). **Premissa adotada:** P1 = Romário + Lagartonho, P2 = Luizão + Teiúzito |
| Formato da disputa | Pistas paralelas **e** possibilidade de atrapalhar o rival | Duas pistas com levantamento próprio; itens (tatu-bola, redemoinho) lançados na pista do rival (009 US4, FR-010); opção "sem atrapalhar" |
| Constituição | Pode emendar | v1.0.3 (PATCH): Princípios II e III cobrem Luizão e Teiúzito; novo item no checklist de PI |
| Nome "Speedrun" | (decisão do agente) já é modo de jogo na 004 | Modos de disputa: **Velocidade / Precisão / Pontos** (EN: Speed run / Accuracy / Points) |
| Controle e teclado | Ideal com ≥ 1 controle; 2 no mesmo teclado possível | Três configurações (2 controles; 1 controle + teclado; só teclado com dois conjuntos de teclas) — 009 FR-011 |

Parâmetros de pontuação (pesos, `f`, penalidades, janelas) são **parâmetros de jogo**, a calibrar por playtest.
Fora de escopo: desafiante CPU/fantasma, online, mais de 2 jogadores, melhor de N.


### Spec 007 (campanha de 12 fases) — 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| RN alternativa | Fica na **1-4** e na **2-4** (e não na 1-5/2-5 da tabela da spec). | O grafo da 006 já liga 1-4→1-B e 2-4→2-B; manter o grafo evita remendar o mapa e os saves. |
| Prelúdios suaves | As fases íngremes (2-1, 2-4, 2-B) começam com um trecho de greide baixo. | Garante a extensão ≥ 200 m (FR-006) e a margem ≥ 20 % no Difícil (004 SC-002): a frente de colapso é mais rápida que uma subida de 25 %. |
| Greide da 2-4 | Pico de 25 % sem RN intermediária. | Com RN-M, a seção encurtada cairia na margem do Difícil. |
| Obstruções (2-3, 2-5) | Rochas/construções de ~1,1 m sobre rampas de subida. | Acima de ~1 m, o chão do nível não tem linha de visada (a mira de ré fica a 1,5 m e a folga mínima é 0,5 m). |
| Bônus | Têm caixa e piquetes, mas nenhuma criatura. | Desafio de precisão (1-B) e de velocidade (2-B); os inimigos descaracterizariam. |
| Fases de teste | Continuam na base de campo; saves antigos que citam `teste-00x` não são migrados. | O mapa agora usa os ids reais; os saves de teste eram provisórios. |
| Avisos do validador | Tédio (> 15 s de caminhada sem decisão) e tempo mínimo fora de 25–180 s avisam sem reprovar; a paridade aparece como informação ("mínimo ímpar"). | O mínimo ímpar não é erro: o jogador completa com um lance a mais. |

### Spec 008 (áudio implementado) — 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| Escopo desta etapa | Só a trilha e os efeitos (US4, FR-011–FR-017); arte e personagens da 008 ficam em tarefas próprias. | A arte de Romário/Lagartonho já existe; o que era novo e independente era o áudio. |
| Serviço próprio de áudio | O Phaser segue com `noAudio`; `ServicoAudio` usa Web Audio direto. | Controle total de síntese, laço sem emenda e pan, sem arquivos de áudio. |
| Faixas por cena | Título, mapa, fase do Mundo 1/2, vitória e derrota; a mesma faixa não reinicia ao recomeçar a cena; vitória/derrota não são cortadas por faixas de fundo. | Recomeços frequentes (checkpoint) não podem picotar a música. |
| Ritmos | Título = cururu, mapa = toada, Mundo 1 = baião (Ré maior), Mundo 2 = choro (Mi menor). | Sotaque brasileiro pedido pelo autor, com viola caipira de cordas duplas. |
| Volumes | Passos de 10 % nas Opções, curva quadrática, 100 % → 0 % (mudo). | Controle simples por teclado/toque, sem slider. |
| Acessibilidade | Todo efeito tem aviso visual (HUD, poeira, piquete que some); nenhum aviso depende só de som. | Princípio VII e FR-016. |
| Originalidade | Melodias novas; o "astral de plataforma clássica" só como estilo. Teste às cegas fica para o autor (SC-004). | Princípio III. |

### Spec 009 (disputa em tela dividida) — etapa A, 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| Entrega em etapas | A (domínio e dados), B (entrada de 2 jogadores), C (pistas na tela). | A feature é grande; o domínio testado primeiro reduz risco da cena. |
| Duas pistas | Uma cena Phaser por pista, cada uma com seu contexto (entrada, HUD, sem save). | Reaproveita a `CenaFase` inteira sem separá-la em mundo e apresentação. |
| Justiça | `Levantamento.erroPorLance`: erro de cada lance derivado de (semente, seção, tentativa, nº do lance). Opcional, desligado no jogo solo. | Perturbar o PM de um jogador (item) não pode mudar o erro do rival; o solo mantém os sorteios de antes. |
| `t_ref` | Calculado pela corrida de referência na dificuldade escolhida (≈ 50 ms). | Normaliza os pontos entre fases; é o mesmo "fantasma" do `validar-fases`. |
| Janela final em Precisão | O que resta do limite de segurança (900 s). | A Precisão não tem colapso; o limite evita partidas eternas. |
| Parâmetros | `versus.json`, todos `tipo jogo`: pesos 0,5/0,5, f = 2, penalidade 10 s, janela 60 s, contagem 3 s, recarga 15 s. | Valores iniciais da spec; a calibrar por playtest. |

### Spec 009 — etapa B (entrada de 2 jogadores), 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| Atribuição | `Atribuicao` (domínio): controle novo fica com o primeiro lugar vazio; tecla do conjunto de J dá o teclado a J, ou ao outro jogador se J já tem controle; `trocar`, `liberar`, `desconectarGamepad` (esvazia o lugar e exige reatribuir). | US3.1/3.2/3.4; regra pura e testada, a leitura dos dispositivos fica em `src/game`. |
| Teclas | Uma tecla por ação, sete ações (`item` é nova); P1 A/D/W/S/F/G/R, P2 ←/→/↑/↓/./,/`/`. Conflito impedido dentro e entre conjuntos; Ctrl/Cmd/Alt recusados; Esc e Enter reservadas à pausa. | FR-011; Esc/Enter já pausam/confirmam em todo o jogo. |
| “Pular” sobe a mira | Na disputa, a tecla de pular também liga “cima” (mira, como no jogo solo). | Evita uma oitava ação e conflito com a tecla W/↑. |
| Fontes | `FonteTecladoDisputa` (uma escuta, um `ControladorEntrada` por jogador, só ativa na disputa) e `FonteGamepadIndice` (controle fixo, sem adoção automática). O remapeamento reaproveita a captura do `FonteTeclado`. | Mantém os menus sem duplo tratamento da tecla capturada; não mexe no jogo solo. |
| Preferências | `str.disputa` (versão 1), validada campo a campo; teclas inválidas voltam ao padrão. Nunca toca `str.config` nem os saves. | FR-014, SC-001. |

### Spec 009 — etapa C2 (duas pistas jogáveis), 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| Orquestração | `CenaDisputa` (lobby, sessão, contagem, pausa, resultado, revanche, placar) e duas `CenaFase` (`Pista1`, `Pista2`) lançadas com `DadosPistaDisputa`; cada pista usa a câmera na sua metade (viewport 384×216), o seu `ControladorEntrada` e o seu HUD em HTML. | Reaproveita a fase inteira (física, levantamento, colapso, criaturas) sem duplicar código; cada pista segue a escala do jogo solo (FR-003). |
| Tela | O canvas vira 384×432 (empilhado, padrão) ou 768×216 (lado a lado) só durante a partida e volta a 384×216 ao sair; o lobby fica no tamanho normal. | Nenhuma pista ganha zoom; o resto do jogo não muda. |
| Relógio | A sessão avança em passo fixo na cena da disputa, não numa pista: continua correndo enquanto uma pista se recompõe de uma queda e pausa as duas juntas. | A penalidade é só tempo (FR-007); o relógio não pode depender de uma das pistas. |
| Sem vidas nem save | Na disputa a pista não lê nem grava saves e o bestiário global não avança; queda, dano, colapso e seção rejeitada viram +10 s e volta ao último PM. | FR-007, FR-014, SC-001. |
| Atribuição no lobby | Botão do controle sem dono ocupa o primeiro lugar vazio; no teclado só a tecla de **correr** de cada jogador o põe no lugar (as setas continuam navegando o menu). O aperto que atribui um controle não age como confirmar/voltar no menu (`consumirAperto`). | Evita sair do lobby ao apertar B para "entrar". |
| Precisão | Sem colapso e sem inimigos; limite de segurança de 900 s. Velocidade e Pontos seguem o colapso e os inimigos da dificuldade. | FR-005. |
| Textos | Mensagens de derrota e de aviso da pista usam textos neutros (`disputa.derrota.*`) e o nome do personagem/auxiliar vem de `personagem.*`, para a pista de Luizão e Teiúzito não falar de Romário e Lagartonho. | Princípio VII (clareza) e FR-001. |
| Identificação | P1 = moldura contínua amarela + selo “J1”; P2 = moldura tracejada ciano + selo “J2”; o vencedor leva ★ no cabeçalho além da cor. | A identificação nunca depende só de cor. |
| Aparelhos só de toque | A entrada “Disputa (2 jogadores)” some no título (ponteiro grosso e sem hover). | FR-017: a disputa precisa de teclado ou controle. |

### Spec 009 — etapa C3 (itens que atrapalham o rival e desempenho), 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| Caixas de disputa | `caixasDeDisputa` (domínio puro): uma caixa a cada `caixasEspacamentoM` (45 m) a partir do início, até meio intervalo antes da RN final; sai do lugar se cairia numa lacuna, degrau ou outra caixa. Ids `disputa-<n>` iguais nas duas pistas. | A pista de P1 e a de P2 têm as mesmas caixas nos mesmos lugares (justiça); a reta final fica livre. |
| Qual item sai | `itemDaCaixa(semente, n)`: sorteio por (semente da disputa, nº da caixa), fora do fluxo do erro de leitura. A caixa n dá o mesmo item aos dois jogadores; a revanche muda a semente. | FR-009 (mesmas condições para os dois) e o plano: perturbar por item não desloca os sorteios do rival. |
| Um item por vez | `ReservaItem` (já pronta na etapa A): com item em mãos ou em recarga (`recargaItemS`, 15 s) a caixa não abre; a etiqueta sobre a caixa diz por quê (“Mão cheia: use o item (R)” ou “Recarregando… 12 s”). | US4.5; o jogador entende por que não abriu. |
| Lançar | `criaturaDoItem` cria, na pista do rival, uma criatura da spec 005: tatu-bola **rolando** ou redemoinho do Saci **ativo**, `lancamentoAFrenteM` (10 m) à frente dele, rumo à mira de ré em espera (recua até achar chão; sem chão, o item fica na mão). Daí em diante valem as regras da 005: `perturbarRe` (uma vez por PM; sobre RN não há erro), pisão/fita zebrada interrompem a bola, disparada dissipa o Saci. | Nenhuma regra nova (US4); nenhum animal morre nem se fere (bola pisada só enrola e foge; o Saci some). |
| Sem mira em espera | Enquanto o rival mede (mira já calculada) a bola rola de volta na direção dele e o Saci espera a próxima mira; sem efeito se nada o aguarda. | Edge case da spec: o item "some ao sair da tela" em vez de punir quem o lançou. |
| “Atrapalhar o rival” | Opção do lobby (sim/não, na chave própria `str.disputa`). Em “não” as pistas não têm caixas, o botão de item não faz nada e o HUD não mostra a linha do item. | FR-010 (“sem atrapalhar” remove caixas e itens). |
| Controles do item | Teclado: R (P1) e / (P2); controle: RB/R1 ou RT/R2. O HUD de cada pista mostra “Item: … (tecla)”, a recarga ou “abra uma caixa”; a tecla vem do mapa do jogador. | A informação nunca depende só de cor ou de ícone. |
| Arte | A caixa de disputa reaproveita a maleta da de equipamento, com faixa ciano e anel branco no lugar do capacete; o ícone do item que sobe ao abrir é o próprio sprite da bola ou do redemoinho. | Sem arte nova além da caixa; registrada em `ASSETS.md`. |
| Desempenho (SC-005) | `npm run perf` (`tests/perf/disputa.perf.test.ts`) simula 2 min com duas pistas (física, criaturas, contatos e itens lançados): ≈ 0,01 ms por quadro de domínio, com folga sobre o limite de 1 ms. No navegador (Chromium sem GPU, `deviceScaleFactor` 1, duas pistas correndo): mediana e p95 de 16,7 ms por quadro, ≈ 59 fps médios (picos isolados de coleta de lixo). | O custo está no desenho das duas metades, não na simulação; o teste de domínio protege contra regressão e a medição em navegador fica como evidência. A confirmação em notebook de laboratório é do autor. |

### Spec 008 — mapa-múndi de 16 bits (US6), 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| Pedido | O autor pediu um mapa com cara e sensação de mapa de plataforma clássica de 16 bits. Virou a US6 da spec 008 (FR-018–FR-020, SC-006): só o **estilo** — relevo em camadas com contorno escuro, água animada, estradas largas, marcos em relevo, herói visto de cima —, com temas do projeto. | Princípio III: nenhum tile, ícone, personagem, construção ou layout de mapa existente; os nós e caminhos continuam os de `mapa.json`. |
| Temas | Mundo 1: chapada de arenito (paredão estratificado; a 1-3 fica no alto e as estradas sobem por escadas), morros arredondados **sem rosto**, campus, fogueira da base de campo, vereda com buritis e lagoa, mata de galeria. Mundo 2: pontões de granito como os da serra do mar, mata atlântica em maciços (contorno só na borda), cachoeira, riacho e lago. | Paisagens brasileiras reconhecíveis por quem estuda topografia, em vez de motivos genéricos de jogo. |
| Marcos | Mesmos nomes de quadro (`aberto`, `concluido`, `bloqueado`, `construcao`, `base`, `ponte`: contrato dos e2e); a variante vem de `marcoDoNo` (domínio, testado): vermelho para fase com saída alternativa, marco geodésico (pilar de concreto com chapa) para a última fase de cada mundo. Concluído leva a bandeirola de baliza; bloqueado é o mesmo disco em cinza. | Estado e variante distinguíveis pela forma, não só pela cor (Princípio VII); a pedra cinza antiga se confundia com a decoração. |
| Estradas | Pintadas em memória (`pintarEstradas`) numa textura de canvas: só os caminhos revelados; na revelação, a estrada cresce atrás dos piquetes (`trechoAte`, domínio) e é repintada a cada 2 px; no fim, tudo é repintado do zero. Sobre a água nada é pintado (a ponte é o marco). | Mesmo visual em repouso e durante a revelação, sem um segundo estilo de trilha. |
| Animação | Água em 4 quadros (troca a cada 220 ms), cachoeira caindo, fumaça da fogueira (tween), Romário em 3 rumos × 2 quadros escolhidos pelo trecho do caminho (lado espelhado), marcando passo quando parado, com sombra. | Vida no mapa sem custo: o fundo é uma imagem só; a água é uma camada trocada por textura. |
| Painel | Janela azul com moldura branca (CSS), em cima ou embaixo conforme a posição do nó na tela, como antes. | Legível sobre o terreno claro; não esconde o nó atual. |
| Custo | O fundo leva ≈ 0,25 s para ser pintado uma vez por sessão (a textura fica no cache do Phaser); o orçamento de download não muda (arte é código). | FR-020. |

### Spec 008 — tela de abertura (US7), 2026-12-04

| Tema | Decisão | Por quê |
|---|---|---|
| Pedido | O autor pediu uma abertura antes do título, com **Continuar** e **Novo jogo** (com "Tem certeza?") e uma ilustração no espírito das artes promocionais de plataforma clássica: Romário animado à esquerda, Lagartonho "durão" à direita (braços cruzados, língua bífida), costas com costas. Virou a US7 da spec 008 (FR-021–FR-024, SC-007). | Primeira impressão do jogo e porta de entrada dos saves. Da referência vem só o estilo (Princípio III). |
| Fluxo | Boot → **Abertura** → Título. Os links diretos (`?fase=`, `?disputa=`) pulam a abertura, e "Voltar ao título" vai ao título. Disputa, bestiário, Opções e Idioma continuam no título (resposta do autor). | A abertura decide só "continuar ou recomeçar"; o resto não muda de lugar. |
| Continuar | Aparece só com progresso em algum save (`temProgresso`, domínio: fase concluída, saída, recorde, piquete ou vida perdida) e vem selecionado. Leva ao título com os dois saves intactos e mostra quantas fases cada save tem. | Resposta do autor: "Continuar carrega os dois saves". Andar no mapa ou mudar a dificuldade não é progresso, porque nada se perde. |
| Novo jogo | Com progresso, abre o modal; ao confirmar, grava `saveNovo` em cada save que não é o inicial (`ehSaveNovo`). Sem progresso, segue ao título sem gravar nada, e quem nunca jogou continua sem chaves no `localStorage`. Bestiário, `str.config` e `str.disputa` nunca são apagados. | Resposta do autor: "Novo jogo zera os dois" e o "Tem certeza?" só quando há progresso a perder. |
| Modal | `src/game/ui/confirmacao.ts`, reutilizável: camada escurecida com `role="dialog"` e `aria-modal`, "Cancelar" primeiro e selecionado, Esc/B/correr cancelam. Enquanto ele está aberto, o menu da abertura sai (só um menu ouve a entrada) e volta no mesmo item ao cancelar. | Opção segura por padrão, como na base de campo; nada de atalho com Ctrl/Cmd/Alt. |
| Ilustração | SVG gerado por código (`ilustracaoAbertura`, ≈ 42 KB, determinístico, testado: bem formado, sem texto nem referência externa, com as cores dos personagens). Contorno grosso da cor da tinta, sombras de cel por recorte, brilhos em gradiente radial. Romário tem a cabeça assentada no meio dos ombros, sem pescoço, o nariz redondo bem no meio do bigode e a outra mão na cintura. A cauda de Lagartonho fica erguida em curva, desenhada como forma que afina (não pisa nela). Inserido como `<img>` com texto alternativo traduzido; escala nítida em qualquer resolução. | FR-021: arte como código, como o resto do jogo, trocável por arte encomendada. |
| Logotipo e fundo | Emblema em vetor (`emblemaVetorial`) + "STR" em Pixelify Sans com contorno e sombra, como no título. O fundo é azul chapado com curvas de nível concêntricas em CSS, com uma curva mestra a cada cinco. | O logotipo segue o nosso (FR-006). As curvas de nível são a identidade do projeto. |
| Música | A abertura já pede a faixa do título, que começa no primeiro gesto e segue sem reiniciar no título. | Sem silêncio nem corte na passagem. |
