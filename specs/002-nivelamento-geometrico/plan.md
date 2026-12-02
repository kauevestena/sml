# Implementation Plan: Nivelamento geométrico pelo método das visadas iguais

**Branch**: `002-nivelamento-geometrico` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-nivelamento-geometrico/spec.md`

## Summary

Implementar o ciclo de lance (mira de ré na RN → faixa válida → fincar vante → Lagartonho monta o nível no meio
ou a ±1 m → leituras FS/FM/FI com erros simulados → desnível → retorno da mira à aljava), o fechamento na RN final
com tolerância n·√k, a caderneta (tela + CSV + impressão), o HUD de levantamento e o mini-perfil. Toda a
topografia fica em `src/domain/nivelamento/` (TS puro, determinístico, testado contra os exemplos da apostila
Veiga et al. 2012). Regras e fontes em `research.md`; entidades e algoritmos em `data-model.md`.

## Technical Context

**Language/Version**: TypeScript 7.x (strict)

**Primary Dependencies**: Phaser 4.2.x (apenas em `src/game/`); fundação da feature 001

**Storage**: `localStorage` (resultado por fase — integrado na spec 004)

**Testing**: Vitest (domínio, incluindo simulações de Monte Carlo com semente para SC-002/SC-003); Playwright
(fumaça: concluir a fase de teste 002 por script de entrada)

**Target Platform**: igual à 001

**Project Type**: jogo web estático

**Performance Goals**: faixa válida ≤ 4 ms por PM (SC-005); sem queda de fps ao redesenhar a faixa

**Constraints**: determinismo (mesma semente ⇒ mesmos resultados); todos os valores normativos vindos de `regras.json`

**Scale/Scope**: seções de 0,2–1,2 km, 4–20 lances

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | Cada regra com fonte em `regras.json`; testes reproduzem exemplos da apostila (SC-001) | ✅ |
| II. Segurança do Trabalho | Lagartonho com EPI; dica do nível de cantoneira | ✅ |
| III. Originalidade/IP | Lagartonho não montável, não come inimigos; checklist no PR de arte | ✅ |
| IV. Domínio puro testado | `src/domain/nivelamento/**` sem Phaser; testes antes | ✅ |
| V. Web estática | Caderneta exportada no cliente (Blob/CSV, `window.print`) | ✅ |
| VI. Sensação clássica | Instalar só no chão; sem travar o movimento | ✅ |
| VII. Acessível | Faixa com cor + hachura; mensagens PT/EN | ✅ |
| VIII. Simplicidade | Contranivelamento fora do MVP | ✅ |

## Project Structure

### Documentation (this feature)

```text
specs/002-nivelamento-geometrico/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── regras.schema.json
└── tasks.md
```

### Source Code (incremento sobre a 001)

```text
public/data/
├── regras.json
└── fases/teste-002.json               # plano + ondulações + poças + RN final
src/domain/nivelamento/
├── regras.ts                          # carga/validação + sobrescritas por fase
├── leituras.ts                        # C×S, verificação dos fios, arredondamento
├── modeloErro.ts                      # colimação, curv./refr., índice, inclinação, aleatório, perturbação
├── faixaValida.ts                     # intervalos + motivos + x_nivel
├── lance.ts                           # simulação de um lance
├── secao.ts                           # acúmulo, paridade, extensão, σ propagado
├── fechamento.ts                      # Ec, k, t, estrelas
└── caderneta.ts                       # linhas, CSV PT/EN
src/game/nivelamento/
├── Aljava.ts                          # estado das miras (1 e 2), retorno "mágico"
├── MiraSprite.ts
├── Lagartonho.ts                      # máquina de estados: correr → montar → ler → desmontar
├── FaixaRenderer.ts                   # cor + hachura; ícones de motivo (Treinamento)
├── LinhaVisada.ts                     # linha tracejada durante a leitura
├── HudLevantamento.ts                 # canto superior esquerdo
├── MiniPerfil.ts
└── scenes/Resultado.ts                # caderneta, perfil, estrelas, CSV, imprimir
tests/unit/domain/nivelamento/*.test.ts
tests/e2e/lance.spec.ts
```

**Structure Decision**: mesma fronteira domínio × jogo da 001.

## Key Design Notes

- **Máquina de estados do lance**: `aguardandoVante → lagartoshiIndo → montandoNivel → lendo → retornoMira →
  aguardandoVante` (ou `fechamento` se a vante está na RN final). O movimento de Romário nunca é travado.
- **Retorno da mira**: animação curta (arco de luz) da ré antiga até a aljava; a mira da aljava é sempre a "outra"
  (alternância automática Mira 1/Mira 2 — NBR 5.17.3).
- **Instalação**: verificação exata no x de Romário (não só pela amostragem da faixa); se inválido, balão com o
  motivo (FR-013) e som curto.
- **RNG**: semente por fase + tentativa; registrada no resultado para reprodutibilidade.

## Complexity Tracking

Nenhuma violação.
