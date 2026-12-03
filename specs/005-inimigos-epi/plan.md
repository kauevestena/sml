# Implementation Plan: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Branch**: `005-inimigos-epi` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

## Summary

No Speedrun Difícil, as fases ganham as criaturas do **Mundo 1**:
- tatu-bola, quero-quero, trilha de saúvas, nuvem de pernilongos, casa de marimbondos e o Saci (redemoinho);
- pisar afugenta, nunca mata (SC-001), e o tatu-bola enrola;
- a bola do tatu pode ser chutada, ou carregada e arremessada com luvas de raspa;
- a bola rolando e o Saci perturbam a mira de ré que espera a próxima leitura: um erro de 5 a 30 mm entra no
  lance e a caderneta marca "PM perturbado" (FR-004).

EPIs:
- os básicos são permanentes e explicados em fichas (NR-6);
- os complementares saem de **caixas de equipamento** abertas com o botão de ação: perneira, luvas de raspa e
  repelente.

O **Bestiário** guarda a ficha de cada criatura depois do primeiro encontro. Comportamentos, colisões, EPIs e
perturbação ficam no domínio puro, testado antes.

## Technical Context

Igual à 004 (TypeScript 6.0, Phaser 4.2.1, Vitest, Playwright, Ajv). Nenhuma dependência nova.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Correção Didática | PM perturbado entra no modelo de erro já existente (002) e é explicado (Veiga p. 209–210); fichas de EPI citam NR-6/NR-31; o repelente é uma proteção, não um EPI da NR-6 (documentado) | ✅ |
| II. Segurança do Trabalho | Romário nunca sem EPI básico; perneira, luvas e repelente com função real explicada | ✅ |
| III. Originalidade/IP | Criaturas da fauna e do folclore brasileiros, com arte própria; caixas de equipamento em vez de blocos golpeados por baixo (FR-007) | ✅ |
| IV. Domínio puro testado | `inimigos/criaturas.ts`, `interacoes.ts`, `epi.ts`, `progresso/bestiario.ts`, `Levantamento.perturbarRe`: testes antes | ✅ |
| V. Web estática | Bestiário em `localStorage` | ✅ |
| VI. Sensação clássica | Pisão com quique (mais alto segurando o pulo), chute da bola, invulnerabilidade piscando | ✅ |
| VII. Acessível/respeitoso | Nenhum animal morre; o Saci não é alvo de pisão; tatu-bola com ficha de conservação | ✅ |
| VIII. Simplicidade | Boitatá e mula-sem-cabeça (Mundo 2) entram agora só como criaturas e arte (T021–T023); as fases do Mundo 2 ficam para a spec 007 | ✅ |

## Source Code (incremento)

```text
public/data/bestiario.json                   # parâmetros das criaturas e dos EPIs (tipo jogo)
public/data/fases/teste-005.json             # fase de teste com todas as criaturas do Mundo 1 e caixas
specs/005-inimigos-epi/contracts/            # bestiario.schema.json; entidades no esquema de fase
src/domain/inimigos/parametros.ts            # carregar/validar bestiario.json
src/domain/inimigos/criaturas.ts             # criação a partir das entidades e máquina de estados por tipo
src/domain/inimigos/interacoes.ts            # Romário × criaturas: pisão, dano, chute, carregar, dissipar
src/domain/inimigos/epi.ts                   # perneira, luvas, repelente, invulnerabilidade; caixas
src/domain/progresso/bestiario.ts            # encontros registrados (chave global)
src/domain/nivelamento/levantamento.ts       # perturbarRe
src/domain/fisica/controlador.ts             # quicar (pisão)
src/game/arte/criaturas.ts                   # sprites das criaturas e da caixa; Romário com perneira/luvas
src/game/inimigos/ControleCriaturas.ts       # sprites, eventos, perturbação, Lagartonho pula a bola
src/game/ui/bestiario.ts                     # tela "EPIs e Bestiário" (pausa e mapa)
tests/unit/domain/inimigos/*.test.ts, progresso/bestiario.test.ts
tests/e2e/inimigos.spec.ts
```

## Key Design Notes

- **Só no Difícil:** `entidadesAtivas` (004) já descarta criaturas e caixas sem `inimigos`.
- **Dano:**
  - com invulnerabilidade, nada acontece;
  - com perneira, Romário a perde e fica 2 s invulnerável;
  - sem nada disso, derrota `dano` (004 FR-004).
- **Perturbação:** só na mira que espera a próxima leitura de ré, ou seja, no ponto protegido nos estados `livre`,
  `lendoVante` e `devolvendo`. Sobre uma RN não há erro (o marco é fixo e a mira é recolocada); a estação total
  com Lagartonho ao lado não é derrubada (research §4).
- **Validador:** confere tipos de entidade e conteúdo das caixas.

## Complexity Tracking

Nenhuma violação. Boitatá e mula-sem-cabeça são criaturas do Mundo 2: o comportamento, a arte e as fichas entram na 005 (aproveitados da implementação alternativa do PR #8); só as fases do Mundo 2 ficam para a spec 007.
