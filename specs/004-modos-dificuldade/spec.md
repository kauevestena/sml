# Feature Specification: Modos de jogo, dificuldades, vidas e checkpoints

**Feature Branch**: `004-modos-dificuldade`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor: "Haverá dois modos de jogo: treinamento de agrimensor, onde não há perigos e você apenas
precisa instalar as réguas onde deve; e speedrun, onde o mundo vai caindo atrás de você e, se você não instalar as
réguas a tempo, será derrotado. Três dificuldades no speedrun: fácil (mundo cai mais devagar, sem inimigos), médio
(mais rápido, sem inimigos) e difícil (um pouco mais rápido que o médio, com inimigos)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Treinamento de agrimensor (Priority: P1)

O estudante escolhe "Treinamento" ao entrar numa fase: não há inimigos nem colapso do mundo, não há limite de
tempo, as dicas didáticas ficam ligadas e cair num abismo apenas o faz reaparecer no último ponto de mudança, sem
perder vida nem dados.

**Why this priority**: é o modo de aprendizagem em aula; precisa funcionar antes do modo de desafio.

**Independent Test**: completar uma fase em Treinamento caindo de propósito num abismo.

**Acceptance Scenarios**:

1. **Given** modo Treinamento, **Then** nenhum inimigo é instanciado e não há colapso.
2. **Given** queda num abismo, **Then** Romário reaparece junto ao último PM com o levantamento intacto.
3. **Given** modo Treinamento, **Then** a opção "mostrar motivos" (spec 002 US3) vem ligada por padrão.

---

### User Story 2 - Speedrun Fácil e Médio: o mundo desaba atrás (Priority: P1)

Em Speedrun, após um tempo de graça, uma **frente de colapso** avança da esquerda para a direita a velocidade
constante, derrubando o terreno. Se ela alcançar Romário **ou** a mira de ré antes de o lance atual ser lido,
o jogador é derrotado (perde uma vida). Fácil é mais lento que Médio; nenhum dos dois tem inimigos.

**Why this priority**: é o modo de desafio pedido no draft; cria pressão para decisões rápidas e corretas.

**Independent Test**: em Fácil, ficar parado e verificar a derrota quando o colapso alcança a ré; repetir
instalando rápido e verificar que dá para vencer.

**Acceptance Scenarios**:

1. **Given** Speedrun Fácil, **When** a fase começa, **Then** há um aviso, contagem do tempo de graça e a frente de
   colapso começa a avançar na velocidade de Fácil.
2. **Given** a frente de colapso alcança a mira de ré de um lance ainda não lido, **Then** o levantamento rompe e
   Romário perde uma vida.
3. **Given** Médio, **Then** a frente é mais rápida que em Fácil e ainda não há inimigos.

---

### User Story 3 - Speedrun Difícil com inimigos (Priority: P2)

Em Difícil, o colapso é um pouco mais rápido que em Médio e os inimigos da spec 005 aparecem.

**Independent Test**: jogar uma fase em Difícil e confirmar inimigos + velocidade.

**Acceptance Scenarios**:

1. **Given** Difícil, **Then** os inimigos posicionados na fase são instanciados e o colapso usa a velocidade de Difícil.

---

### User Story 4 - Vidas, game over e checkpoints em RNs intermediárias (Priority: P2)

No Speedrun, Romário tem vidas. Fases longas têm **RN intermediária**: ao fechar a seção nela, ela vira
checkpoint (reaparece ali, com o levantamento até ela preservado). Ao perder todas as vidas, volta ao mapa-múndi.

**Independent Test**: perder vida após a RN intermediária e reaparecer nela; perder todas e voltar ao mapa.

**Acceptance Scenarios**:

1. **Given** a seção até a RN intermediária fechada, **When** Romário é derrotado depois dela, **Then** reaparece na
   RN intermediária com a caderneta preservada até ali e o colapso reinicia atrás dela.
2. **Given** 0 vidas, **Then** "fim de jogo" e retorno ao mapa com vidas restauradas ao padrão.
3. **Given** 100 piquetes coletados, **Then** +1 vida.

---

### User Story 5 - Recordes e medalhas locais (Priority: P3)

Por fase e por modo/dificuldade, o jogo guarda o melhor tempo, as estrelas de precisão (spec 002) e exibe no mapa.

**Independent Test**: completar uma fase duas vezes; verificar que só o melhor resultado fica salvo.

**Acceptance Scenarios**:

1. **Given** fase concluída, **Then** tempo e estrelas são salvos por modo/dificuldade em `localStorage`.

### Edge Cases

- Fase concluída fora da tolerância (Ec > t): ver spec 002 FR-017.
- Colapso alcança Lagartoshi enquanto monta o nível: Lagartoshi sempre consegue se salvar (salto); só ré/Romário
  contam para derrota.
- Pausa congela o colapso; perder foco pausa.
- Trocar de modo no meio da fase: só saindo para o mapa (fase reinicia).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Ao entrar numa fase, o jogador MUST escolher Treinamento ou Speedrun (Fácil/Médio/Difícil); a última
  escolha fica pré-selecionada.
- **FR-002**: Treinamento MUST desligar inimigos, colapso e limite de tempo; queda MUST levar ao último PM sem custo.
- **FR-003**: Speedrun MUST ter frente de colapso com tempo de graça e velocidade por dificuldade, parametrizados
  (valores iniciais na tabela abaixo, a calibrar).
- **FR-004**: Derrota no Speedrun MUST ocorrer quando: a frente alcança Romário; a frente alcança a mira de ré de um
  lance não lido; Romário cai em abismo; Romário sofre dano sem proteção (spec 005).
- **FR-005**: Inimigos MUST existir só no Speedrun Difícil.
- **FR-006**: Vidas iniciais = 5 (parâmetro); +1 a cada 100 piquetes; game over retorna ao mapa.
- **FR-007**: RNs intermediárias MUST funcionar como checkpoints, preservando a caderneta até elas.
- **FR-008**: O HUD (canto superior direito) MUST mostrar tempo, vidas, piquetes e distância da frente de colapso
  até a mira de ré.
- **FR-009**: Progresso, recordes e estrelas MUST ser salvos localmente por fase × modo × dificuldade.
- **FR-010**: O desbloqueio do caminho no mapa MUST ocorrer ao concluir a fase em [NEEDS CLARIFICATION: qualquer
  modo (inclusive Treinamento) ou somente em Speedrun?].

| Parâmetro (jogo) | Fácil | Médio | Difícil |
|---|---|---|---|
| Tempo de graça | 8 s | 5 s | 4 s |
| Velocidade do colapso | 2,0 m/s | 3,0 m/s | 3,5 m/s |
| Inimigos | não | não | sim |

Referência: andar ≈ 4,7 m/s, correr ≈ 8,4 m/s, disparada ≈ 11,3 m/s (spec 001, valores iniciais).

### Key Entities

- **Sessão de fase**: modo, dificuldade, tempo, vidas, piquetes, checkpoint atual.
- **Frente de colapso**: posição x, velocidade, estado.
- **Recorde**: fase, modo, dificuldade, melhor tempo, melhores estrelas, data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em playtest, Fácil é concluído na 1ª–3ª tentativa por ≥ 80 % dos estudantes; Difícil por ≤ 40 % na 1ª.
- **SC-002**: Toda fase é concluível em Difícil por um jogador experiente com margem ≥ 20 % sobre a frente de
  colapso (verificado por "fantasma" de referência gravado).
- **SC-003**: Nenhuma perda de dados de progresso ao recarregar a página (teste automatizado).

## Assumptions

- O colapso é visual e mecânico (terreno some atrás), não um cronômetro abstrato.
- Recordes são locais (sem ranking online, conforme constituição — sem backend).
