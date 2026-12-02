# Data Model: Nivelamento trigonométrico

**Feature**: `003-nivelamento-trigonometrico` | **Date**: 2026-12-02

## Regras — novas chaves (`public/data/regras.json`; esquema em specs/002/contracts/regras.schema.json)

| Chave | Valor | Tipo | Fonte |
|---|---|---|---|
| `distTrigMaxM` | 150 | norma | Veiga p. 231 (lances curtos) |
| `folgaVisadaTrigM` | 0.20 | jogo | — |
| `greideMaxPrisma` | 0.5 | jogo | — |
| `erro.estacaoAngularSeg` | 2 | jogo | estação total típica |
| `erro.estacaoDistanciaMm` | 2 | jogo | idem |
| `erro.estacaoDistanciaPpm` | 2 | jogo | idem |
| `erro.alturaMm` | 1 | jogo | medição de hi e hs com trena |

`alturaEstacaoM` (1,50) e `alturaPrismaM` (1,60) já existiam (spec 002) e continuam sem sobrescrita por fase
(FR-011).

## Fase — mudanças no esquema (specs/001/contracts/fase.schema.json)

- `nivelamento` (booleano, padrão `true`): `false` em fases só de plataforma, como a `teste-001`.
- `obstrucoesVisada[].tipo`: `rocha` | `construcao`. O tipo `arvore` foi removido, porque árvores são
  decorativas.

## Entidades

### Barreira (domínio — `Mundo.barreiras`)
- `id` (do abismo);
- `x0`, `x1` em subpixels;
- `ativa: boolean`.

Ativa, bloqueia o movimento horizontal em toda a altura.

### LanceTrigonometrico
- **Identificação:** `tipo: 'trigonometrico'`, `n`, `pontoRe` (PM com a estação), `pontoVante` (ponto do prisma),
  `xEstacao`.
- **Alturas:** `hiM`, `hsM` (nominais).
- **Medidas:**
  - `diM` (distância inclinada);
  - `zenitalGraus`;
  - `dhM = Di·sen Z`;
  - `correcaoCrMm`.
- **Desnível:** `desnivelM = hi − hs + Di·cos Z + (Dh²/2R)(1 − k)`, arredondado ao mm; `desnivelVerdadeiroM`.
- `componentesErro`: angular (″), distância (mm), alturas (mm).

`Lance` passa a ser `LanceGeometrico | LanceTrigonometrico`. A seção soma os desníveis dos dois; a extensão k
soma Dh para os trigonométricos.

### ZonaAlvo
Mesmo formato da `Faixa` da 002: `intervalos` e `motivos`. As regras dos motivos são:
- `abismo`: aquém do abismo;
- `soloPrisma`;
- `distTrigMax`;
- `obstrucaoTrig`;
- `greidePrisma`;
- `alemDaRnFinal`.

### Arremesso
- **Entrada:** `x0` e `z0` em m, `anguloGraus`, `velocidadeMs`.
- **Saída:** `pontos[]` a 60 Hz e `pouso: { x, z } | null` (`null` = caiu no abismo ou bateu na parede).

### Caderneta — colunas novas
- `Di_m`, `Z_dms`, `hi_m`, `hs_m`, `corr_cr_mm`: vazias nas linhas geométricas.
- Nas linhas trigonométricas, ficam vazias as colunas de fios e a distância de ré; `dist_v_m` recebe Dh.
