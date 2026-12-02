# Research: Nivelamento geométrico pelo método das visadas iguais

**Feature**: `002-nivelamento-geometrico` | **Date**: 2026-12-01

Fonte principal: VEIGA, L. A. K.; ZANETTI, M. A. Z.; FAGGION, P. L. *Fundamentos de Topografia*. Curitiba: UFPR,
2012 — capítulo 12 (Altimetria). Páginas conforme numeração impressa no rodapé da apostila. A apostila cita a
ABNT NBR 13133:1994 (Execução de levantamento topográfico).

## 1. Valores normativos e de referência

| Regra | Valor | Fonte | Uso no jogo |
|---|---|---|---|
| Desnível do lance | Δh = leitura de ré − leitura de vante | Veiga p. 201, fig. 12.9 | `lance.ts` |
| Desnível da seção | soma algébrica dos lances | Veiga p. 204 | `secao.ts` |
| Nível a igual distância (não precisa estar alinhado) | — | Veiga p. 201–202, fig. 12.10 | simplificação 2D (alinhado) |
| Desnível independe da altura do nível | — | Veiga p. 202, fig. 12.11 | tooltip |
| Vantagem: minimiza curvatura, refração e colimação | — | Veiga p. 203, fig. 12.12 | modelo de erro |
| Verificação dos fios | \|FM − (FS + FI)/2\| ≤ 0,002 m | Veiga p. 206 | caderneta |
| Diferença ré × vante aceita | ≤ 2 m | Veiga p. 206 | faixa válida (nível ±1 m do meio) |
| Distância nível–mira | C × S, C = 100, S = FS − FI | Veiga p. 207 (ex.: FS 1,488, FI 1,438 → 5 m) | `leituras.ts` |
| Mira de vante vira ré sem sair do ponto | — | Veiga p. 209–210, fig. 12.20 | PM íntegro/perturbado |
| Comprimento das visadas | ≈ iguais, máx. 80 m, ideal 60 m | NBR 13133 5.17.1 (Veiga p. 211) | teto da visada máxima (fases podem reduzir — FR-016); ótimo do modelo de erro |
| Altura mínima da visada | > 50 cm do solo (reverberação) | NBR 13133 5.17.2 (Veiga p. 212) | faixa válida (linha ≥ 0,50 m acima do solo) |
| Alternância das miras; nº par de lances | — | NBR 13133 5.17.3 (Veiga p. 212) | aljava; paridade; erro de índice |
| Erro de índice | ΔH = LR + iA − (LV + iB); cancela com nº par | Veiga p. 212–214, eq. 12.8 | `modeloErro.ts` |
| Controle de qualidade | nivelamento × contranivelamento | NBR 13133 5.17.5 (Veiga p. 214) | fora do MVP (fechamento em RN) |
| Tolerância de fechamento | t = n·√k (k em km) | Veiga p. 215, eq. 12.2 | `fechamento.ts` |
| Classe IN (nível precisão alta) | n = 12 mm | Veiga p. 194 | tolerância em todos os modos (spec FR-018) |
| Exemplo resolvido | Ec = 2 mm; Dm = 219,01 m; t = 20 mm·√0,21901 = 9,4 mm | Veiga p. 215–216 | teste SC-001 |
| Classes de nível (desvio-padrão 1 km duplo) | baixa > 10; média ≤ 10; alta ≤ 3; muito alta ≤ 1 mm/km | Veiga p. 197, Tab. 12.1 (NBR) | calibração do erro aleatório |
| Leitura da mira | 4 algarismos; mm estimado | Veiga p. 198 | erro de estimativa σ_est |
| Curvatura + refração | (Dh²/2R)(1 − k), R = 6 400 000 m, k = 0,13 | Veiga p. 233, eq. 12.31 | `modeloErro.ts` |

Não constam na apostila (portanto **parâmetros de jogo**): comprimento útil da mira (4,00 m), altura do instrumento
(1,50 m), lance mínimo (4 m), desvios de colimação/inclinação/perturbação.

## 2. Faixa válida — derivação

Com mira de ré em x_r, candidata de vante em x_v (> x_r), nível em x_n e linha de visada horizontal
Zv = z(x_n) + hi:

- d_r = x_n − x_r; d_v = x_v − x_n; exigir d_r ≤ 80 e d_v ≤ 80 e |d_r − d_v| ≤ 2 ⇔ |x_n − (x_r + x_v)/2| ≤ 1.
- FM_r = Zv − z(x_r); FM_v = Zv − z(x_v); FS/FI = FM ± d/200 (pois d = 100·(FS − FI)).
- Exigir FI ≥ 0 e FS ≤ L_mira em ambas as miras (leitura dentro da mira).
- Exigir Zv − z(x) ≥ 0,50 m para todo x em [x_r, x_v] (inclui FM ≥ 0,50 nas extremidades) e Zv ≥ topo de cada
  obstrução no caminho + 0,50 m.
- Exigir solo firme em x_n e x_v (não lacuna, não obstáculo).

**Rampa uniforme de greide s** (subida, nível centrado): FM_v = hi − d·s ≥ 0,50 ⇒ d ≤ (hi − 0,50)/s.
Com hi = 1,50: s = 2 % → d ≤ 50 m; 5 % → 20 m; 10 % → 10 m; 20 % → 5 m. Em plano, o limite é 80 m.
Isso reproduz a intuição do draft: **faixa larga no plano, estreita nos morros**.

**Eficiência**: o máximo de uma polilinha num intervalo está num vértice ou extremo, então a checagem de visada é
O(vértices no intervalo). Amostrar x_v a cada 0,25 m (≤ 641 candidatos), x_n em ±1 m a cada 0,25 m (≤ 9, o centro
primeiro), refinando as bordas da faixa por bissecção até 1 px. Estimativa < 1 ms por PM.

## 3. Modelo de erro — racional

Para cada visada de distância d, leitura observada L = L_verdadeira + e_col + e_cr + e_idx + e_incl + e_ale (+ e_pm):

- **Colimação**: e_col = d·tan ε (ε fixo por fase, sorteado em ±ε_max). No desnível: ε·(d_r − d_v) → cancela com
  visadas iguais (Veiga p. 203).
- **Curvatura + refração**: e_cr = (d²/2R)(1 − k) → cancela com visadas iguais.
- **Índice da mira**: e_idx = i da mira usada (Mira 1 ou 2) → cancela com nº par de lances (Veiga eq. 12.8).
- **Inclinação**: e_incl = L·(1/cos θ − 1), θ = 0 se Romário estava parado ao fincar; θ = θ_max·min(1, |vx|/v_correr)
  se em movimento (lembrete do nível de cantoneira, Veiga p. 206).
- **Aleatório**: e_ale ~ N(0, σ(d)), σ(d) = √(σ_est² + (σ_d·d)²), com σ_est = 0,5 mm (estimativa do milímetro,
  Veiga p. 198) e σ_d = σ_est/60 m. Por km nivelado com visadas d: σ_km² = (1000/d)·σ(d)², mínimo exatamente em
  **d = 60 m** (a visada ideal da NBR), com σ_km ≈ 2,9 mm/km — compatível com nível de precisão alta (≤ 3 mm/km,
  Tab. 12.1). Visadas de 10 m → ≈ 5,1 mm/km; de 80 m → ≈ 3,0 mm/km.
- **PM perturbado** (specs 005): e_pm ~ ±U(5, 30) mm, uma vez, sinalizado.

**Arredondamento ao milímetro** (decisão de implementação): a leitura anotada é arredondada ao mm, e esse
arredondamento faz parte da estimativa do milímetro. Por isso o aleatório contínuo usa √(σ(d)² − 1/12 mm²), e a
leitura anotada fica com erro total σ(d).

Medido no teste de Monte Carlo (1 000 sementes cada):
- **SC-002:** 96,5 % das partidas com |Ec| ≤ 0,5 t;
- **SC-003:** |Ec| médio das más práticas = 3,2 × o das boas.

Faixa válida: 0,8 ms por ponto de mudança numa fase de 1 km (SC-005).

Verificação do SC-002 (boas práticas, n = 12 mm): σ ≈ 2,9·√k mm; 0,5·t = 6·√k mm ≈ 2,07σ ⇒ ≈ 96 % das partidas
com |Ec| ≤ 0,5 t (antes dos pequenos sistemáticos residuais).

## 4. Alternativas consideradas

- **Cálculo exato + nota por regras**: descartado pelo autor (a "precisão" perderia sentido).
- **Contranivelamento obrigatório**: realista (NBR 5.17.5), mas dobra o tempo de fase e conflita com o colapso do
  Speedrun; fica como modo futuro.
- **Nível posicionado pelo jogador**: mais lento; o autor preferiu Lagartonho no meio salvo obstáculos.
