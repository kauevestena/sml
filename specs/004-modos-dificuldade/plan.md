# Implementation Plan: Modos de jogo, dificuldades, vidas e checkpoints

**Branch**: `004-modos-dificuldade` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

## Summary

Dois saves independentes (Treinamento e Speedrun) escolhidos na tela de título, cada um em sua chave de
`localStorage`, com progresso e recordes. No Speedrun, o jogador escolhe a dificuldade ao entrar na fase.

Depois do tempo de graça, uma **frente de colapso** avança da esquerda e derruba o terreno. Ela derrota Romário se
alcançar ele ou o **ponto protegido**, que é a mira de ré ainda não lida (ou a estação total ainda não usada).

As derrotas custam vida e levam ao último checkpoint. Os checkpoints são as **RNs intermediárias**: cada seção fecha
na sua RN, como numa poligonal de nivelamento com RNs de apoio. No Treinamento não há colapso nem perda de vida.

Regras de modo, colapso, vidas, saves, recordes, seções e a corrida de referência (SC-002) ficam no domínio puro,
testado antes; ver `research.md` e `data-model.md`.

## Technical Context

Igual à 003 (TypeScript 6.0, Phaser 4.2.1, Vitest, Playwright, Ajv). Nenhuma dependência nova.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | RN intermediária fecha a seção com t = n·√k próprio (Veiga p. 194/215); n = 12 mm em todos os modos (002 FR-018) | ✅ |
| II. Segurança do Trabalho | Colapso é perigo de jogo, não prática de campo; nada ensina comportamento inseguro | ✅ |
| III. Originalidade/IP | Frente de colapso, vidas e checkpoints são mecânicas genéricas; arte nova (piquete, desmoronamento) registrada | ✅ |
| IV. Domínio puro testado | `modos/`, `progresso/`, `nivelamento/secoes.ts`, `fase/piquetes.ts`: testes antes | ✅ |
| V. Web estática | Recordes só em `localStorage`; sem backend | ✅ |
| VI. Sensação clássica | Vidas, checkpoint e tempo de graça como nos platformers; física intocada | ✅ |
| VII. Acessível | Treinamento sem pressão de tempo; aviso e contagem antes do colapso; textos PT/EN | ✅ |
| VIII. Simplicidade | Mapa-múndi (006) e inimigos (005) fora: lista provisória de fases e chave `inimigos` | ✅ |

## Source Code (incremento)

```text
public/data/modos.json                         # vidas, piquetes/vida, recuo do checkpoint, dificuldades (tipo jogo)
public/data/fases/teste-004.json               # fase longa: RN intermediária, abismo, piquetes
specs/004-modos-dificuldade/contracts/         # modos.schema.json, save.schema.json
src/domain/modos/modos.ts                      # Modo, Dificuldade, parâmetros, regras da partida
src/domain/modos/colapso.ts                    # frente de colapso, ponto protegido, derrota
src/domain/modos/tempos.ts                     # tempos das animações do lance (compartilhados com o jogo)
src/domain/modos/referencia.ts                 # corrida de referência ("fantasma" calculado, SC-002)
src/domain/progresso/save.ts                   # saves, vidas, piquetes, recordes (puro)
src/domain/nivelamento/secoes.ts               # seções entre RNs e checkpoint (NivelamentoFase)
src/domain/nivelamento/levantamento.ts         # numeração contínua, mira inicial e semente por seção
src/domain/fase/piquetes.ts                    # piquetes coletáveis (antecipado da 005 FR-008)
src/persistencia/saves.ts                      # leitura/escrita das duas chaves
src/game/scenes/Titulo.ts                      # escolha do save com resumo
src/game/scenes/Mapa.ts                        # lista provisória de fases do save (vira o mapa-múndi na 006)
src/game/scenes/FaseTeste.ts                   # sessão: colapso, derrota, vidas, checkpoint, recordes
src/game/render/colapso.ts                     # desmoronamento do terreno e dos objetos atrás da frente
src/game/nivelamento/ControleLevantamento.ts   # seções, ponto protegido, motivos opcionais, Lagartonho se salva
src/game/nivelamento/Resultado.ts              # resumo por seção, tempo e recorde
src/game/scenes/Hud.ts, Pausa.ts               # tempo, vidas, piquetes, distância do colapso; motivos no pause
tests/unit/domain/{modos,progresso}/*.test.ts, nivelamento/secoes.test.ts, fase/piquetes.test.ts
tests/e2e/modos.spec.ts
```

## Key Design Notes

- **Sessão da fase:**
  - `create` recebe `{ faseId, modo, dificuldade, retomada? }`;
  - a derrota reinicia a cena com a `retomada`: seções fechadas, checkpoint, tempo acumulado e piquetes coletados;
  - assim nada do visual (miras, fitas, objetos caídos) sobra da tentativa anterior.
- **Ponto protegido:**
  - em `livre`/`prisma`/`mirando`/`voando`/`retornando`, é a ré atual;
  - em `indo`/`lendoRe`/`medindo`, é a ré do lance em leitura;
  - a partir de `lendoVante`, é o novo PM;
  - em `fim`, não há.
- **Checkpoint:**
  - quando a seção fecha numa RN intermediária, aprovada ou fora da tolerância, a próxima seção começa nela com a
    mira que ficou ali;
  - se a seção for rejeitada (|Ec| ≥ 1,00 m), ela recomeça na própria RN inicial.
- **Validador:** `validar-fases` passa a validar `modos.json` e a imprimir a margem da corrida de referência por
  dificuldade. Falha se Difícil ficar abaixo de 20 % (SC-002).

## Complexity Tracking

Nenhuma violação. O mapa-múndi (006) é substituído por uma lista provisória de fases por save. Os inimigos (005)
são só a chave `inimigos` da dificuldade. Os piquetes coletáveis, da 005 FR-008, foram antecipados em forma mínima
para cumprir a US4 cenário 3.
