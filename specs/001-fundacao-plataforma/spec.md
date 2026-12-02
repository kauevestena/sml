# Feature Specification: Fundação de plataforma (motor, controles, física e deploy)

**Feature Branch**: `001-fundacao-plataforma`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor: "Browser game, voltado para funcionar a partir do GitHub Pages … joga-se como nos
jogos clássicos de plataforma em um plano ZX … mecânicas de movimentação, estilo do pulo e fluidez muito
similares aos padrões dos platformers clássicos de 16 bits." Decisões: Phaser 4 + TypeScript; teclado, gamepad
e toque; interface bilíngue.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Correr e pular numa fase de teste pelo navegador (Priority: P1)

Um estudante abre o link do jogo no GitHub Pages, o jogo carrega e ele controla Romário numa fase de teste com
chão plano, rampas suaves, plataformas e um buraco: anda, corre, pula com altura variável e sente a resposta
imediata dos controles, como num platformer clássico de 16 bits.

**Why this priority**: sem movimento fluido nada do resto (topografia, modos, inimigos) funciona; é a base do
"feel" exigido pelo autor.

**Independent Test**: abrir a URL publicada, jogar a fase de teste do início ao fim, cair no buraco e reaparecer.

**Acceptance Scenarios**:

1. **Given** a página publicada, **When** o estudante a abre num navegador-alvo, **Then** a fase de teste está
   jogável em até 5 s (10 Mbit/s) sem instalar nada.
2. **Given** Romário parado, **When** o jogador segura "direita", **Then** ele acelera até a velocidade de andar;
   **When** também segura "correr", **Then** acelera até a velocidade de corrida e, após correr ~2 s sem parar no
   chão, atinge a velocidade de disparada.
3. **Given** Romário no chão, **When** o jogador toca rapidamente "pular", **Then** ele dá um pulo curto;
   **When** segura "pular", **Then** o pulo é mais alto; correndo, o pulo vai mais alto e mais longe.
4. **Given** Romário acabou de sair da borda de uma plataforma, **When** o jogador aperta "pular" em até 6 quadros,
   **Then** o pulo acontece (coyote time); **Given** "pular" apertado até 6 quadros antes de tocar o chão,
   **Then** o pulo é executado ao aterrissar (jump buffer).
5. **Given** uma rampa de até 30 % de greide, **When** Romário a sobe ou desce, **Then** ele acompanha o perfil
   do terreno sem "quicar" nem atravessar o chão, sendo mais lento na subida e mais rápido na descida.
6. **Given** um buraco, **When** Romário cai abaixo do limite da fase, **Then** o evento "queda" é emitido para o
   sistema de modos tratar (nesta feature: reaparecer no início).

---

### User Story 2 - Jogar com teclado, gamepad ou toque (Priority: P1)

O estudante pode jogar no notebook (teclado), com um controle USB/Bluetooth, ou no celular/tablet com botões
virtuais na tela, e pode remapear as teclas.

**Why this priority**: o autor exigiu os três dispositivos; aulas usam laboratórios e celulares.

**Independent Test**: completar a fase de teste com cada dispositivo separadamente; remapear "pular" e confirmar.

**Acceptance Scenarios**:

1. **Given** teclado, **When** o jogador usa as teclas padrão (setas/WASD mover, Z/Espaço pular, X/Shift
   correr-ação, C instalar/trocar equipamento, Esc/Enter pausa), **Then** todas as ações funcionam e nenhuma usa Ctrl.
2. **Given** um gamepad padrão conectado, **When** o jogador aperta qualquer botão, **Then** o jogo passa a aceitar o
   gamepad (direcional/analógico, A pular, B/X correr, Y instalar, Start pausa).
3. **Given** um dispositivo de toque em paisagem, **When** a fase começa, **Then** aparecem direcional virtual e
   botões de ação semitransparentes que não cobrem o HUD.
4. **Given** a tela de opções, **When** o jogador remapeia uma ação, **Then** o novo mapeamento é salvo e
   restaurado ao reabrir o jogo; conflitos são impedidos.

---

### User Story 3 - Alternar idioma PT-BR / EN (Priority: P2)

**Why this priority**: o README define o jogo como bilíngue; textos didáticos precisam existir nos dois idiomas
desde a fundação para não haver retrabalho.

**Independent Test**: trocar o idioma no menu e verificar que todos os textos visíveis mudam e a escolha persiste.

**Acceptance Scenarios**:

1. **Given** primeira visita, **When** o navegador está em português, **Then** o jogo abre em PT-BR; caso
   contrário, em EN.
2. **Given** o menu de opções, **When** o jogador troca o idioma, **Then** todos os textos mudam sem recarregar.

---

### User Story 4 - Câmera, HUD base e pausa (Priority: P2)

**Why this priority**: a câmera estilo clássico (olhar à frente na direção do movimento) e o espaço reservado
do HUD no canto superior esquerdo são pré-requisitos para a spec 002.

**Independent Test**: percorrer a fase de teste nos dois sentidos e pausar/retomar.

**Acceptance Scenarios**:

1. **Given** Romário correndo para a direita, **When** ele muda de sentido, **Then** a câmera desloca suavemente o
   enquadramento para mostrar mais espaço à frente.
2. **Given** o jogo rodando, **When** a aba perde o foco ou o jogador aperta "pausa", **Then** o jogo pausa.

---

### User Story 5 - Publicação automática no GitHub Pages (Priority: P3)

**Independent Test**: fazer merge na `main` e verificar a nova versão publicada.

**Acceptance Scenarios**:

1. **Given** um push na `main` com CI verde, **When** o workflow termina, **Then** a versão nova está no Pages.
2. **Given** um PR, **When** o CI roda, **Then** typecheck, lint, testes e build são obrigatórios.

### Edge Cases

- Queda de framerate (aba em segundo plano, máquina lenta): o passo fixo não pode "teletransportar" Romário
  através do chão (limite de sub-passos por quadro).
- Pulo encostado em teto/plataforma: velocidade vertical zera sem grudar.
- Plataforma "atravessável por baixo" (one-way): sobe por baixo, apoia por cima, desce com baixo+pular.
- Gamepad desconectado durante o jogo: pausa automática.
- Celular em retrato: aviso para girar o aparelho.
- Junção de dois segmentos de rampa com greides diferentes: sem tropeço nem "salto".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O jogo MUST rodar como site estático no GitHub Pages, sem backend, nos navegadores-alvo da constituição.
- **FR-002**: A simulação MUST usar passo fixo de 60 Hz, independente da taxa de quadros da tela, com no máximo
  5 sub-passos por quadro.
- **FR-003**: Posições e velocidades MUST usar ponto fixo de 1/256 px (ajuste de implementação: 1/16 px não
  representa as acelerações iniciais, ex. 1,5/16 px/quadro²) e parâmetros de física lidos de arquivo de
  configuração (ver `data-model.md`).
- **FR-004**: O controlador do personagem MUST oferecer: andar, correr (botão), disparada após tempo correndo no
  chão, derrapagem ao inverter sentido, pulo com altura variável (gravidade reduzida enquanto o botão é segurado e
  o personagem sobe), pulo mais alto em função da velocidade horizontal, velocidade máxima de queda,
  coyote time e jump buffer configuráveis.
- **FR-005**: O terreno MUST ser representado como **perfil longitudinal** z(x) (polilinha em metros) com lacunas
  (abismos), mais plataformas retangulares sólidas e atravessáveis por baixo.
- **FR-006**: Rampas MUST ser percorríveis até um greide máximo configurável (padrão 100 % para movimento;
  fases didáticas usam greides realistas — ver spec 007); a velocidade MUST ser afetada pelo greide.
- **FR-007**: A escala MUST ser 1 m = 16 px; resolução interna 384×216 com pixels nítidos e escala inteira sempre
  que a tela comportar ≥ 2×; abaixo disso (ex.: celulares), ajuste fracionário para não desperdiçar tela.
- **FR-008**: A câmera MUST seguir Romário com zona morta e "olhar à frente" na direção do movimento, limitada aos
  limites da fase.
- **FR-009**: Entradas MUST ser abstraídas em ações (mover, pular, correr/ação, instalar/trocar, pausa) com
  suporte a teclado, Gamepad API e toque; ações remapeáveis no teclado; nenhuma ação padrão com Ctrl/Cmd/Alt.
- **FR-010**: Configurações (mapeamento, idioma, volumes) MUST persistir em `localStorage`.
- **FR-011**: Todo texto visível MUST vir de catálogos de tradução PT-BR e EN; faltar chave é erro de teste.
- **FR-012**: O HUD MUST reservar o canto superior esquerdo para os dados de levantamento (preenchidos pela spec 002)
  e o direito para tempo/vidas (spec 004).
- **FR-013**: O jogo MUST pausar ao perder foco e ao desconectar gamepad.
- **FR-014**: O domínio (física, terreno) MUST ser TypeScript puro, sem Phaser, com testes unitários.
- **FR-015**: O repositório MUST ter CI (typecheck, lint, testes, build) e deploy automático no Pages a partir da `main`.
- **FR-016**: O sistema MUST carregar fases a partir de arquivos JSON no formato definido em
  `contracts/fase.schema.json`.

### Key Entities

- **Perfil do terreno**: sequência ordenada de vértices (x, z) em metros, com trechos de lacuna; fornece z(x),
  greide e normal em qualquer x.
- **Plataforma**: retângulo (sólido ou atravessável por baixo), em metros.
- **Parâmetros de física**: valores de velocidade, aceleração, gravidade e janelas de tolerância de entrada.
- **Estado do jogador**: posição, velocidade, no chão/no ar, direção, medidor de disparada, temporizadores.
- **Configurações**: mapeamento de entrada, idioma, volumes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Fase de teste jogável em ≤ 5 s após abrir a URL numa conexão de 10 Mbit/s; download inicial ≤ 3 MB gzip.
- **SC-002**: 60 fps estáveis (p95 do tempo de quadro ≤ 16,7 ms) em notebook de laboratório típico.
- **SC-003**: Em playtest com ≥ 8 estudantes, ≥ 75 % avaliam os controles como "tão bons quanto ou melhores que"
  platformers clássicos que conhecem (escala de 5 pontos, nota ≥ 4).
- **SC-004**: 100 % das ações jogáveis com teclado, gamepad e toque (checklist manual por dispositivo).
- **SC-005**: 0 chaves de tradução faltando em PT-BR e EN (teste automatizado).
- **SC-006**: Cobertura de testes do domínio (física/terreno) ≥ 90 % de linhas.

## Assumptions

- Valores iniciais de física são inspirados na ordem de grandeza documentada publicamente pela comunidade de TAS
  para platformers de 16 bits e serão calibrados em playtest; números de física não são protegidos por direito
  autoral, mas nenhum código/asset de terceiros será usado.
- Toque é suportado apenas em orientação paisagem.
- A fase de teste desta feature é técnica (sem topografia); o conteúdo didático vem das specs 002+.
- Tiled é usado como editor; o jogo lê o JSON exportado (sem depender do Tiled em tempo de execução).
