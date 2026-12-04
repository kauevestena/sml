# Implementation Plan: Formato de fases e campanha de 12 fases

**Branch**: `007-fases` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

## Summary

As 12 fases da campanha (Mundo 1: 1-1…1-5 + bônus 1-B; Mundo 2: 2-1…2-5 + bônus 2-B) são dados JSON em
`public/data/fases/`, no formato da 001 (sem mudar o esquema), ligadas ao mapa da 006.

- **Autoria:** as fases foram geradas por um roteiro compacto (rampas de greide, ondulações senoidais e abismos, RNs
  sobre vértices de 5 m). O roteiro não faz parte do jogo; o que vale é o JSON.
- **Conversor Tiled:** `scripts/tiled-para-fase.ts` passa a ler obstáculos, obstruções, entidades e regras da fase.
- **Validador:** além de esquema e nivelabilidade, informa tempo mínimo e margem por dificuldade e avisa tédio.
- **Guia:** `docs/guia-fases.md` (SC-003).

## Technical Context

Igual à 006. Nenhuma dependência nova; `src/domain/**` não muda.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | Greides ≤ 25 %; visadas dentro do teto da NBR; valores normativos só em `regras.json` | ✅ |
| II. Segurança do Trabalho | Piquetes, caixas de EPI e criaturas nas fases (sem morte de animais) | ✅ |
| III. Originalidade/IP | Nomes e relevos próprios (cerrado/serra); nenhum asset novo | ✅ |
| IV. Domínio puro testado | `campanha.test.ts` confere a tabela do FR-004 e o conversor tem testes | ✅ |

## Project Structure

```text
public/data/fases/<id>.json        # 12 fases + teste-001..006
public/data/mapa.json              # nós apontam para os ids reais
scripts/tiled-para-fase.ts         # camadas obstaculos, obstrucoes, entidades
scripts/validar-fases.ts           # estimativas e avisos (FR-003, FR-008)
src/game/fases.ts                  # FASES_CAMPANHA, FASES_DISPONIVEIS (testes), FASES_CONHECIDAS
tests/unit/domain/fase/campanha.test.ts
tests/e2e/campanha.spec.ts
docs/guia-fases.md
```

## Notas de projeto

- A RN alternativa fica na 1-4 e na 2-4 (grafo da 006); ver `docs/decisoes.md`.
- Fases íngremes têm prelúdio suave para caber na margem do Difícil (004 SC-002).
