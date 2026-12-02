# Feature Specification: Mapa-múndi com caminhos guiados e bifurcações

**Feature Branch**: `006-mapa-mundi`

**Created**: 2026-12-01

**Status**: Draft

**Input**: Draft do autor: "Deverá haver uma vista de mundo 2D, similar ao mapa de seleção de fases dos platformers
clássicos, com alguns trechos onde há bifurcação e outros onde não há, e o caminho guiado." Escopo: 2 mundos,
~12 fases.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navegar entre fases desbloqueadas (Priority: P1)

O jogador vê o mapa do mundo visto de cima, com Romário sobre um nó (fase). Ao mover o direcional, Romário
caminha pelo caminho até o próximo nó disponível. Nós não desbloqueados e caminhos ocultos não são percorríveis.
Ao confirmar sobre um nó, entra na fase (no save Speedrun, escolhe antes a dificuldade — spec 004). O mapa
mostrado é sempre o do save ativo (Treinamento ou Speedrun).

**Why this priority**: é a navegação principal da campanha.

**Independent Test**: com progresso salvo artificial, percorrer o mapa e entrar em fases.

**Acceptance Scenarios**:

1. **Given** um save novo (Treinamento ou Speedrun), **Then** apenas a fase 1-1 está disponível e Romário está na
   "Base de campo".
2. **Given** um nó com caminho único, **When** o jogador aperta na direção do caminho, **Then** Romário anda
   automaticamente até o próximo nó.
3. **Given** um nó de bifurcação, **Then** o jogador escolhe a direção; ambos os ramos levam adiante.

---

### User Story 2 - Revelar caminhos ao concluir fases (Priority: P1)

**Independent Test**: concluir 1-1 e ver o caminho até 1-2 se desenhar (animação de "piquetes sendo cravados").

**Acceptance Scenarios**:

1. **Given** fase concluída, **When** volta ao mapa, **Then** o caminho seguinte se revela com animação e é salvo.
2. **Given** fase com **saída alternativa** (levar o nivelamento até uma RN alternativa escondida), **Then** abre o
   ramo bônus.

---

### User Story 3 - Informações e recordes no mapa (Priority: P2)

**Independent Test**: posicionar sobre nó concluído e ver nome, estrelas e tempos por modo.

**Acceptance Scenarios**:

1. **Given** cursor sobre um nó, **Then** aparecem nome da fase, conteúdo didático (ex.: "introduz nivelamento
   trigonométrico"), estrelas e, no save Speedrun, melhores tempos por dificuldade.

### Edge Cases

- Progresso corrompido em `localStorage`: oferecer reinício seguro (sem travar).
- Toque: tocar num nó adjacente desbloqueado move Romário até ele.
- Passagem do Mundo 1 para o 2: após concluir a fase final do Mundo 1.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O mapa MUST ser um grafo de nós (fases, base de campo, nós de passagem) e arestas com estado
  (oculta/revelada); definido em arquivo de dados.
- **FR-002**: Movimento MUST seguir as arestas reveladas (caminho guiado); bifurcações exigem escolha.
- **FR-003**: Fases com saída alternativa MUST revelar arestas diferentes conforme a RN de chegada.
- **FR-004**: Dois mundos com temas: Mundo 1 "Campus e Cerrado" (relevo suave) e Mundo 2 "Serra e Mata
  Atlântica" (relevo acidentado, mais abismos).
- **FR-005**: O progresso (arestas reveladas, fases concluídas, posição) MUST persistir localmente **por save**
  (Treinamento e Speedrun são independentes — spec 004 FR-009); cada save pode ser exportado/importado como arquivo
  (para trocar de computador no laboratório).
- **FR-006**: "Base de campo" MUST dar acesso a opções, bestiário (spec 005), glossário e tutorial.
- **FR-007**: Arte do mapa MUST ser original (Princípio III), com placeholders CC0 até a arte final.

### Key Entities

- **Nó**: id, tipo, posição, fase associada, mundo.
- **Aresta**: origem, destino, condição de revelação (fase X concluída / saída alternativa Y), estado.
- **Progresso**: save (`treinamento` | `speedrun`), arestas reveladas, recordes, nó atual.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Jogador novo encontra e entra na fase 1-1 em ≤ 15 s sem instrução.
- **SC-002**: Exportar → importar um save restaura 100 % do estado dele sem alterar o outro (teste automatizado).

## Assumptions

- Cerca de 12 fases: 5 principais + 1 bônus por mundo (detalhe na spec 007).
- O mapa é vista de cima 2D com tiles de 16 px; não há segredos que exijam habilidade de plataforma no mapa.
