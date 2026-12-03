# Research: Bestiário brasileiro, pisão, tatu-bola e EPIs como power-ups

**Feature**: `005-inimigos-epi` | **Date**: 2026-12-03

Os parâmetros de comportamento são **de jogo** (`public/data/bestiario.json`), a calibrar em playtest (SC-002).

## 1. Escopo desta entrega

| Item | Decisão |
|---|---|
| Criaturas do Mundo 1 (tatu-bola, quero-quero, saúvas, pernilongos, marimbondos, Saci) | Implementadas. |
| Boitatá e mula-sem-cabeça | Implementados (T021–T023): Boitatá patrulha em senoide e a Mula espreita, investe `investidas` vezes e vai embora; nenhuma é pisável. Só as fases do Mundo 2 ficam para a spec 007. |
| Bestiário (FR-009) | Fichas nos catálogos de i18n; os encontros ficam numa chave global (`str.bestiario`), porque o conteúdo didático não é progresso de um save (004 SC-004). |
| Caixas e EPIs complementares só no Difícil (FR-006) | `entidadesAtivas` (004) já filtra. Nos demais modos, os EPIs complementares aparecem só na tela "EPIs e Bestiário". |

## 2. Colisão e pisão

- **Caixas:** Romário é uma caixa de 0,75 × 1,75 m (hitbox da spec 001); cada criatura tem a sua, no
  `bestiario.json`.
- **Pisão:** Romário caindo, com o pé no quadro anterior acima do topo da criatura (até 0,1 m abaixo) e as caixas
  se tocando.
- **Quique:** usa a velocidade de pulo da física; segurando o pulo, sobe como num pulo inteiro, e sem segurar sobe
  70 % disso.
- **Contato de lado:** dano, exceto contra a bola do tatu, que é chutada, e contra o Saci, que não fere.
- **Nunca pisáveis:** saúvas, pernilongos e marimbondos (pisar neles também é dano).

## 3. Comportamentos (máquinas de estado, dt em s)

| Criatura | Estados | Regras principais |
|---|---|---|
| Tatu-bola | ativa → enrolada → (rolando ⇄ enrolada) → fugindo; carregada | Anda e vira na borda de lacuna, no limite da fase ou a 6 m da origem. Pisado, enrola por 8 s e depois foge para a toca. Rola a 9 m/s; ao chegar ao limite da fase, quica; numa lacuna, cai e foge (escala e some). |
| Quero-quero | ativa (no ninho) → rasante → voltando → ativa | Com Romário a ≤ 7 m do ninho, dá um rasante de 1,4 s sobre onde ele estava; descansa 2 s entre rasantes. Pisado, foge voando. |
| Saúvas | ativa | Trilha estática de x0 a x1 no chão: dano se Romário estiver no chão sobre ela. |
| Pernilongos | ativa (vagando) → perseguindo ⇄ afastada | Perseguem a 2,2 m/s, ondulando, quando Romário está a ≤ 10 m; com repelente, se afastam; a mais de 18 m, voltam à origem. |
| Marimbondos | ativa (na casa) → perseguindo → voltando | Saem quando Romário passa a ≤ 5 m da casa; perseguem a 3,5 m/s; voltam quando ele se afasta 14 m; com repelente, se afastam. |
| Saci | oculta → ativa → dissipada | Surge quando Romário passa a origem e avança a 2,5 m/s até a mira de ré em espera. Ao alcançá-la, perturba o PM e some rindo. Romário em disparada o atravessa e o dissipa. |

"Fugindo" e "dissipada" saem de cena sem animação de morte (SC-001).

## 4. Perturbação do PM (FR-004)

- **Efeito:** o erro sorteado (5 a 30 mm, sinal aleatório — `regras.erro.perturbacaoPmMm`) é gravado no ponto de
  ré em espera. O modelo de erro da 002 já soma `perturbacaoMm` à leitura de ré e marca `perturbado` no lance.
- **Só na mira que ainda espera a leitura de ré**, nos estados `livre`, `lendoVante` e `devolvendo`:
  - a leitura de um lance já fincado é calculada na instalação, por isso um golpe em `indo` ou `lendoRe` não tem
    efeito (simplificação: Lagartonho segura a mira enquanto lê);
  - sobre uma RN não há erro, porque o marco é fixo e a mira é recolocada sobre ele;
  - a estação total, com Lagartonho ao lado, não é derrubada.
- **Uma perturbação por PM.**
- **Aviso:** "o ponto de mudança não pode se mover entre a leitura de vante e a de ré" (Veiga et al. 2012,
  p. 209–210).

## 5. EPIs (FR-005, FR-006)

| EPI | Tipo | Efeito no jogo | Função real (ficha) |
|---|---|---|---|
| Capacete com jugular | básico | sempre | protege a cabeça de impactos; a jugular o mantém no lugar (NR-6) |
| Camisa de manga longa e calça com faixas refletivas | básico | sempre | protegem do sol, de insetos e da vegetação; as faixas deixam o trabalhador visível (NR-6) |
| Botina | básico | sempre | protege os pés de perfurações, torções e animais peçonhentos (NR-6) |
| Perneira | complementar | absorve 1 dano; depois, 2 s invulnerável | protege as pernas de picadas de cobra (NR-31, trabalho rural) |
| Luvas de raspa | complementar | carregar e arremessar o tatu enrolado | couro: protegem as mãos de cortes e abrasão (NR-6) |
| Repelente | proteção complementar | 15 s: pernilongos e marimbondos se afastam | protege de insetos vetores de doenças; **não é EPI da NR-6** (documentado em `simplificacoes.md`) |

- **Fim da vida:** os EPIs complementares se perdem numa derrota, como os power-ups dos platformers.
- **Visual:** perneira e luvas aparecem no sprite, em quatro folhas de Romário; o repelente aparece como uma névoa
  leve em volta dele.

## 6. Caixas de equipamento (FR-007)

- **Entidade:** `{ "tipo": "caixa", "x": …, "props": { "conteudo": "perneira" | "luvas" | "repelente" } }`.
- **Abertura:** com o botão de ação (correr) apertado, com Romário no chão a até 1 m da caixa. Uma vez aberta,
  fica aberta e vazia.
- **Arte:** maleta metálica com faixa laranja e o pictograma do capacete; não lembra blocos de "?".

## 7. Testes de ponta a ponta

Pisões exigem tempo de reação; no e2e vão as interações determinísticas:
- presença de criaturas só no Difícil;
- abrir caixa e pegar a perneira;
- atravessar a trilha de saúvas: perde a perneira e depois a vida;
- o Saci alcança a mira de ré e o próximo lance sai "PM perturbado" na caderneta.

Os comportamentos finos ficam nos testes de unidade.
