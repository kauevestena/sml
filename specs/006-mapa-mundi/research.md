# Research: Mapa-múndi com caminhos guiados e bifurcações

**Feature**: `006-mapa-mundi` | **Date**: 2026-12-03

## 1. Grafo e revelação (FR-001–FR-003)

- **Nós:** `base`, `fase` (com `fase`, o arquivo da fase, ou `null` = em construção) e `passagem` (ponte entre os
  mundos).
- **Arestas:** levam `revela: null` (sempre visíveis) ou `{ no, saida }`. São reveladas quando a fase daquele nó
  foi concluída por aquela saída.
- **O save guarda** as **saídas usadas** (`"teste-004:alternativa"`), e não as arestas: o mapa pode ganhar
  caminhos sem invalidar saves.
- **Saves da 004:** não tinham saídas, então cada fase concluída conta como saída final.
- **Alcance:** um nó só é alcançável se houver caminho revelado desde a base. Revelar uma aresta solta não abre
  nada.
- **Sentidos:** o caminho é percorrido nos dois sentidos.

## 2. Saída alternativa (FR-003)

- A fase pode ter **uma** RN `alternativa`, entre a RN inicial e a final, na última seção.
- Fincar a mira sobre ela fecha a seção ali, com Ec contra a cota dela e t = n·√k normal, e termina a fase pela
  saída "alternativa".
- O fechamento é só geométrico: a RN alternativa não fica do outro lado de um abismo.
- A `teste-004` ganha a RN-S (x = 285 m), que abre o bônus `teste-006`, provisório até a spec 007.

## 3. Movimento no mapa (FR-002)

- **Direcional:** escolhe o vizinho cujo primeiro trecho de caminho forma o menor ângulo com a direção (até
  ~67°). Romário anda pelos pontos da aresta a 90 px/s.
- **Nó de passagem:** não para; segue em frente, se houver um único caminho adiante.
- **Toque ou clique:** num nó vizinho, anda até ele; no nó atual, confirma.
- **Posição:** fica no save (`mapa.posicao`) a cada chegada.

## 4. Revelação animada (US2.1)

- Arestas reveladas que ainda não estão em `mapa.arestasVistas` são desenhadas aos poucos, com um piquete cravado
  a cada 8 px.
- Ao terminar, entram em `arestasVistas`. Recarregar não repete a animação.

## 5. Base de campo (FR-006)

| Item | Conteúdo |
|---|---|
| Opções | a tela de opções da 001 |
| EPIs e bestiário | a tela da 005 |
| Glossário | termos de `docs/glossario.md` mais usados no jogo, PT/EN |
| Tutorial | passos curtos: andar e pular, faixa válida e instalar, visadas iguais, abismo e prisma, fechamento e caderneta, Speedrun |
| Exportar save | baixa `str-save-<modo>.json` |
| Importar save | escolhe um arquivo; confere jogo e tipo e pede confirmação antes de substituir (o outro save não muda — 004 SC-004) |
| Fases de teste | a lista da 004, para o professor ir direto a qualquer fase |

## 6. Arte (FR-007)

- **Tamanho:** o mapa tem 768 × 216 px, com dois mundos lado a lado. A câmera acompanha Romário.
- **Mundo 1, "Campus e Cerrado":** capim pontilhado, árvores de copa redonda, cupinzeiros e prédios do campus perto
  da base.
- **Mundo 2, "Serra e Mata Atlântica":** mata escura, serra ao fundo e rio.
- **Nós:**
  - fase: marco com anel colorido, conforme esteja aberta, concluída (bandeira) ou em construção (cone);
  - base: barraca;
  - passagem: ponte.
- **Romário visto de cima:** capacete branco e camisa laranja, 2 quadros.
- Tudo é gerado por código; nada de tiles de terceiros.
