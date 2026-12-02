# Data Model: Nivelamento geométrico

**Feature**: `002-nivelamento-geometrico` | **Date**: 2026-12-01

Unidades: metros (m) e milímetros (mm) onde indicado; ângulos em segundos de arco ("). Fontes em `research.md`.

## Regras (`public/data/regras.json`, esquema em `contracts/regras.schema.json`)

Cada parâmetro é `{ "valor": …, "fonte": "…", "tipo": "norma" | "jogo" }`.

| Chave | Valor padrão | Tipo | Fonte |
|---|---|---|---|
| `visadaMaxM` | 80 | norma | NBR 13133 5.17.1 (Veiga p. 211) — teto; cada fase pode reduzir (FR-016) |
| `visadaIdealM` | 60 | norma | idem |
| `difVisadasMaxM` | 2 | norma | Veiga p. 206 |
| `alturaMinVisadaM` | 0.50 | norma | NBR 13133 5.17.2 (Veiga p. 212) |
| `tolFioMedioM` | 0.002 | norma | Veiga p. 206 |
| `constanteEstadimetrica` | 100 | norma | Veiga p. 207 |
| `lancesPares` | true | norma | NBR 13133 5.17.3 (Veiga p. 212) |
| `tolFechamentoNmm` | 12 | norma | Veiga p. 194 (classe IN) — igual em todos os modos (FR-018) |
| `limiteErroGrosseiroM` | 1.00 | jogo | salvaguarda: \|Ec\| ≥ este valor ⇒ levantamento rejeitado (FR-017c) |
| `raioTerraM` | 6400000 | norma | Veiga p. 233 |
| `coefRefracao` | 0.13 | norma | Veiga p. 233 |
| `comprimentoMiraM` | 4.00 | jogo | mira comercial típica |
| `alturaInstrumentoM` | 1.50 | jogo | — |
| `alturaEstacaoM` | 1.50 | jogo | hi da estação total (spec 003) |
| `alturaPrismaM` | 1.60 | jogo | hs fixo em todas as fases (spec 003 FR-011) |
| `lanceMinM` | 4 | jogo | — |
| `passoAmostragemM` | 0.25 | jogo | precisão da faixa (bordas refinadas a 1 px) |
| `erro.sigmaEstimativaMm` | 0.5 | jogo | estimativa do mm (Veiga p. 198) |
| `erro.sigmaPorMetroMm` | 0.008333 | jogo | σ_est/60 → ótimo em 60 m |
| `erro.colimacaoMaxSeg` | 10 | jogo | — |
| `erro.indiceMaxMm` | 2 | jogo | — |
| `erro.inclinacaoMaxGraus` | 3 | jogo | — |
| `erro.velParadoPxQ` | 0.25 | jogo | abaixo disso, fincada "parada" |
| `erro.perturbacaoPmMm` | [5, 30] | jogo | spec 005 |
| `estrelas` | [0.25, 0.5, 1.0] | jogo | frações de t para 3/2/1 estrelas |

Sobrescritas por fase: campo `regras` da fase (ex.: `{ "visadaMaxM": 40 }`). `visadaMaxM` sobrescrita nunca pode
passar de 80 (validador da spec 007). `alturaPrismaM` e `tolFechamentoNmm` não aceitam sobrescrita.

## Entidades

### Mira

- `id: 1 | 2`, `erroIndiceMm` (sorteado por fase em ±`indiceMaxMm`), `estado: "aljava" | "re" | "vante"`,
  `x`, `inclinacaoGraus`.

### PontoMudanca (PM)

- `x`, `cotaVerdadeira = z(x)`, `cotaCalculada`, `miraId`, `perturbado: boolean`, `erroPerturbacaoMm`,
  `ehRN?: string` (id da RN).

### Leitura

- `fsM`, `fmM`, `fiM` (arredondadas ao mm), `distanciaM = C·(fs − fi)`, `verificacaoFiosM = fm − (fs + fi)/2`,
  `componentesErroMm: { colimacao, curvRefr, indice, inclinacao, aleatorio, perturbacao }`.

### Lance (geométrico)

- `n` (ordinal na seção), `xRe`, `xVante`, `xNivel`, `hiM`, `re: Leitura`, `vante: Leitura`,
  `desnivelM = re.fm − vante.fm`, `difVisadasM = |dRe − dVante|`, `alertas: string[]`.
- Lance trigonométrico: ver spec 003.

### Secao

- `rnInicial`, `rnFinal`, `lances: Lance[]`, `extensaoKm = Σ(dRe + dVante)/1000`, `desnivelM = Σ desnivel`,
  `paridadeOk = lances.length % 2 === 0`.

### ResultadoFechamento

- `cotaCalculada = cota(rnInicial) + secao.desnivelM`, `cotaConhecida`, `ecMm = 1000·(cotaCalculada − cotaConhecida)`,
  `kKm = extensaoKm`, `tMm = n·√k`, `sigmaPropagadoMm`,
  `situacao: "aprovado" | "foraTolerancia" | "rejeitado"` (FR-017: |ec| ≤ t; t < |ec| < limiteErroGrosseiro;
  |ec| ≥ limiteErroGrosseiro), `estrelas` (FR-015; 0 se não aprovado).

### FaixaValida

- `intervalos: { x0, x1 }[]` válidos para a vante, com `xNivelPara(x)`; `motivos: { x0, x1, regra }[]` para os
  trechos inválidos (regras: `visadaMax`, `difVisadas`, `alturaMinVisada`, `leituraForaMira`, `obstrucao`,
  `lanceMin`, `soloNivel`, `soloMira`).

### Caderneta (exportação CSV)

Colunas (PT-BR; EN traduz cabeçalhos): `ponto; tipo; dist_re_m; FS_re; FM_re; FI_re; FS_v; FM_v; FI_v; dist_v_m;
desnivel_m; cota_m; verif_fios_re_mm; verif_fios_v_mm; alertas`. Separador `;` e decimal `,` em PT-BR; `,` e `.`
em EN. Linhas trigonométricas (spec 003) acrescentam `Di_m; Z_dms; hi_m; hs_m; corr_cr_mm`.

## Algoritmos

### Faixa válida (`faixaValida.ts`)

```text
para x_v de x_r + lanceMin até x_r + 2·visadaMax + difVisadasMax, passo p:
  m = (x_r + x_v)/2
  para δ em [0, +p, −p, +2p, −2p, …] com |δ| ≤ difVisadasMax/2:
    x_n = m + δ
    se soloFirme(x_n) e soloFirme(x_v) e visadas ≤ visadaMax
       e leiturasNaMira(x_n, x_r, x_v) e linhaLivre(x_n, x_r, x_v):
         marcar x_v válido com x_n; parar
  senão registrar primeira regra violada (prioridade: lacuna/solo > visadaMax > difVisadas > leitura > obstrução)
refinar bordas por bissecção até 1/16 m
```

`linhaLivre`: Zv − maxZ(x_r, x_v) ≥ alturaMinVisada e Zv ≥ zTopo + alturaMinVisada para obstruções no intervalo.

### Simulação do lance (`lance.ts`)

```text
para cada visada (ré, vante):
  L_v = Zv − z(x_mira)
  L = L_v + d·tan(ε) + (d²/2R)(1−k) + i_mira + L_v·(1/cos θ − 1) + N(0, σ(d)) [+ e_pm]
  fm = arred_mm(L); fs = arred_mm(L + d/200); fi = arred_mm(L − d/200)   # cada fio com ruído próprio pequeno
desnivel = fm_re − fm_vante
```

### Precisão estimada no HUD

`sigmaPropagadoMm = √(Σ_lances 2·σ(d_lance)²)`; projeção da tolerância `t` com a extensão atual.
