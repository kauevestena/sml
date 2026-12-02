# Implementation Plan: Nivelamento trigonométrico para atravessar abismos

**Branch**: `003-nivelamento-trigonometrico` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

## Summary

A fita zebrada impede de pular o abismo até a medição. Romário troca a mira pelo bastão com prisma, e Lagartonho
instala a estação total sobre o último PM. Romário mira e arremessa o bastão para a zona-alvo do outro lado.
Lagartonho mede Z e Di, o Δh segue a eq. 12.32 (Veiga) com erros simulados, a fita é recolhida, Lagartonho salta
o abismo e o ponto do prisma vira o novo PM, ré do próximo lance geométrico. Fórmulas, zona-alvo e arremesso ficam
no domínio puro, testados; ver `research.md` e `data-model.md`.

## Technical Context

Igual à 002 (TypeScript 6.0, Phaser 4.2.1, Vitest, Playwright). Nenhuma dependência nova.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | Eq. 12.30–12.32 com fonte; exercícios 12.4.3 e 12.4.5 em teste (SC-001) | ✅ |
| II. Segurança do Trabalho | Fita zebrada como barreira real; recolhida só após a medição | ✅ |
| III. Originalidade/IP | Arremesso de bastão é mecânica genérica; arte própria registrada | ✅ |
| IV. Domínio puro testado | `trigonometrico.ts`, `zonaAlvo.ts`, `arremesso.ts`, barreiras: testes antes | ✅ |
| V. Web estática | Sem dependências novas | ✅ |
| VI. Sensação clássica | Movimento livre, exceto enquanto mira | ✅ |
| VII. Acessível | Zona-alvo com cor + hachura; mensagens PT/EN; tecla remapeável | ✅ |
| VIII. Simplicidade | Lances longos e taqueometria fora | ✅ |

## Source Code (incremento)

```text
public/data/regras.json                      # + distTrigMaxM, folgaVisadaTrigM, greideMaxPrisma, erros da estação
public/data/fases/teste-003.json             # abismo de 6 m com a outra margem 1 m mais alta
src/domain/terreno/mundo.ts, colisao.ts      # barreiras (fita zebrada)
src/domain/nivelamento/trigonometrico.ts     # Δh (12.30/12.32), Z em ° ′ ″, simulação com erros
src/domain/nivelamento/zonaAlvo.ts           # zona-alvo do outro lado do abismo
src/domain/nivelamento/arremesso.ts          # trajetória e pouso
src/domain/nivelamento/levantamento.ts       # troca de equipamento, medição, paridade por trechos
src/domain/nivelamento/caderneta.ts          # colunas trigonométricas
src/game/arte/topografia.ts                  # bastão com prisma, estação total, fita zebrada
src/game/nivelamento/ControleLevantamento.ts # modos prisma/mirando/voando/medindo; salto do Lagartonho
tests/unit/domain/nivelamento/{trigonometrico,zonaAlvo,arremesso}.test.ts, terreno/barreira.test.ts
tests/e2e/abismo.spec.ts
```

## Key Design Notes

- **Estados do controle:**
  - geométrico: `livre → (002)`;
  - trigonométrico: `livre → trocando → prisma ⇄ mirando → voando → (retornando → prisma) | medindo → devolvendo → livre | fim`.
- **"Instalar" é contextual** (research §5): finca na faixa; perto do abismo, fora da faixa, troca para o prisma.
- **Nivelamento por fase:** ativo em toda fase com RN inicial e final, salvo `"nivelamento": false`.
- **Validador:** o `validar-fases` passa a resolver abismos pelo caminho trigonométrico.

## Complexity Tracking

Nenhuma violação.
