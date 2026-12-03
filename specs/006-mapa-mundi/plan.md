# Implementation Plan: Mapa-múndi com caminhos guiados e bifurcações

**Branch**: `006-mapa-mundi` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

## Summary

O mapa-múndi substitui a lista provisória de fases da 004.

- **Grafo de dados:** o mapa (`public/data/mapa.json`) tem a base de campo, os nós de fase e um nó de passagem, e
  as arestas se revelam quando uma fase sai pela saída final ou pela alternativa.
- **Navegação:** Romário anda pelos caminhos revelados. Nas bifurcações, o direcional escolhe o ramo. Com o toque,
  basta tocar num nó vizinho.
- **Revelação:** um caminho novo se desenha com piquetes sendo cravados.
- **Informação do nó:** nome, conteúdo, estrelas e melhores tempos (no Speedrun, por dificuldade).
- **Base de campo:** dá acesso a opções, EPIs e bestiário, glossário, tutorial, exportar e importar o save e às
  fases de teste.
- **Saída secreta:** a **RN alternativa** termina a fase pela saída secreta e abre o ramo bônus.

## Technical Context

Igual à 005. Nenhuma dependência nova.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | Fechar na RN alternativa é fechar numa RN de cota conhecida (Ec e t normais); glossário com os termos do jogo | ✅ |
| II. Segurança do Trabalho | Base de campo reúne EPIs e tutorial | ✅ |
| III. Originalidade/IP | Mapa visto de cima com arte própria (cerrado e serra/mata); caminhos de terra com piquetes | ✅ |
| IV. Domínio puro testado | `mapa/grafo.ts`, `progresso/exportar.ts`, saídas no save, RN alternativa no levantamento: testes antes | ✅ |
| V. Web estática | Save exportado/importado como arquivo JSON, sem servidor | ✅ |
| VI. Sensação clássica | Caminho guiado, bifurcações, revelação animada | ✅ |
| VII. Acessível | Teclado, gamepad e toque; painel do nó em texto | ✅ |
| VIII. Simplicidade | As fases da campanha (007) ainda não existem: os nós do Mundo 1 usam as fases de teste e os do Mundo 2 aparecem "em construção" | ✅ |

## Source Code (incremento)

```text
public/data/mapa.json                          # grafo dos dois mundos
public/data/fases/teste-006.json               # bônus "lagoa" (provisório, ramo da saída alternativa)
public/data/fases/teste-004.json               # + RN alternativa (RN-S)
specs/006-mapa-mundi/contracts/mapa.schema.json
src/domain/mapa/grafo.ts                       # arestas reveladas, vizinhos, alcance, direção, caminho
src/domain/progresso/save.ts                   # saídas, arestas vistas, posição no mapa
src/domain/progresso/exportar.ts               # exportar/importar save (SC-002)
src/domain/nivelamento/levantamento.ts, secoes.ts  # RN alternativa e saída da fase
src/game/arte/mapa.ts                          # fundo do mapa, nós, Romário visto de cima
src/game/scenes/Mapa.ts                        # mapa-múndi (substitui a lista)
src/game/ui/baseCampo.ts                       # glossário, tutorial, exportar/importar
tests/unit/domain/mapa/grafo.test.ts, progresso/exportar.test.ts
tests/e2e/mapa.spec.ts
```

## Complexity Tracking

Nenhuma violação. As fases da campanha (1-1 a 2-B) são da spec 007. Até lá, o mapa aponta o Mundo 1 para as fases
de teste e marca o Mundo 2 como "em construção".
