# Research: Nivelamento trigonométrico para atravessar abismos

**Feature**: `003-nivelamento-trigonometrico` | **Date**: 2026-12-02

Fonte: VEIGA, L. A. K.; ZANETTI, M. A. Z.; FAGGION, P. L. *Fundamentos de Topografia*. Curitiba: UFPR, 2012 —
seção 12.4 (p. 231–234).

## 1. Fórmulas e valores

| Regra | Valor | Fonte | Uso no jogo |
|---|---|---|---|
| Lances curtos | visadas de até 150 m | Veiga p. 231 | `distTrigMaxM` (zona-alvo) |
| Desnível (lances curtos) | Δh = hi − hs + Di·cos Z | Veiga p. 232, eq. 12.30 | `trigonometrico.ts` |
| Forma com Dh | Δh = hi − hs + Dh·cotg Z | Veiga eq. 12.29 | teste de consistência |
| Correção de curvatura e refração | (Dh²/2R)(1 − k), R = 6 400 000 m, k = 0,13 | Veiga p. 233, eq. 12.31 | calculada e exibida |
| Lances longos | Δh = hi − hs + Dh·cotg Z + (Dh²/2R)(1 − k) | Veiga eq. 12.32 | usada sempre (o termo é desprezível em lances curtos) |
| Exercício 12.4.3 | Di = 124,32 m; Z = 81°10′25″; hi = 1,45 m; hs = 1,67 m | Veiga p. 233 | SC-001 |

A apostila não traz a resposta dos exercícios. Pelas fórmulas:
- **Exercício 12.4.3:**
  - pela eq. 12.30: Δh = 18,856 m;
  - Dh = 122,848 m;
  - correção = 1,0 mm;
  - pela eq. 12.32: Δh = 18,857 m.
- **Exercício 12.4.5** (Di = 101,3 m; Z = 132°14′33″, abaixo do horizonte): Δh = −68,121 m.

## 2. Modelo de erro (FR-007)

Parâmetros de jogo em `regras.json`; a apostila não fixa valores:
- **Ângulo zenital:** σ = 2″ (estação total típica).
- **Distância inclinada:** σ = 2 mm + 2 ppm.
- **Alturas hi e hs:** σ = 1 mm, porque são medidas com trena. O valor anotado é o nominal; o verdadeiro difere
  pelo sorteio.
- **Curvatura e refração:** simuladas como desvio do zênite aparente. O alvo parece (Dh²/2R)(1 − k) mais baixo,
  e a eq. 12.32 devolve esse valor.

Para Di ≈ 30 m, o σ do Δh fica ≈ 1,5 mm, dominado pelas alturas. Esse valor é comparável a dois lances geométricos.

## 3. Zona-alvo (FR-005)

Do outro lado do abismo, uma posição x_a é válida se:
- tem solo firme (fora de lacuna e de obstáculo);
- Dh = x_a − x_estação ≤ 150 m;
- a linha de visada da estação (z_PM + hi) ao prisma (z(x_a) + hs) passa a pelo menos 0,20 m de terreno e de
  obstruções (parâmetro de jogo);
- o greide no ponto é ≤ 50 %, para o bastão cravar a prumo (parâmetro de jogo);
- fica antes da próxima lacuna e não passa da RN final (pode ser a própria RN final).

As bordas são refinadas por bissecção, como na faixa válida da 002.

## 4. Arremesso (FR-004)

- **Trajetória:** parábola em metros, g = 9,81 m/s², com saída da mão de Romário a 1,4 m do chão.
- **Ajuste:** ângulo de 15° a 75° (cima/baixo, começa em 45°); velocidade de 6 a 20 m/s, oscilando enquanto o
  botão é segurado (vai e volta em 1,4 s).
- **Pouso:** o bastão crava a prumo onde a parábola encontra o terreno.
  - Se ele atinge a face de um paredão (mais de 0,3 m abaixo do topo), cai no abismo.
  - Se pousa fora da zona-alvo, volta à mão de Romário depois de 1 s, com a mensagem do motivo.
- **Previsão:** a trajetória prevista (arco pontilhado) usa a mesma função pura, por isso coincide com o voo.

## 5. Controles (decisão de implementação)

"Instalar/trocar" (C, Y no gamepad) é contextual, sem tecla nova e sem Ctrl:
- **Ao instalar:**
  - na faixa válida → finca a mira (002);
  - fora dela, perto de um abismo marcado (até 12 m antes da fita) → troca a mira pelo bastão com prisma, e
    Lagartonho leva a estação total ao último PM.
- **No modo prisma:**
  - segurar C → mira (cima/baixo ajusta o ângulo);
  - soltar → arremessa;
  - toque curto (< 0,25 s) → volta para a mira.

Enquanto mira, Romário fica parado; o resto do tempo, o movimento é livre.

## 6. Fita zebrada (FR-002)

Barreira de colisão de altura total, a 0,5 m antes da borda do abismo (`Mundo.barreiras`, no domínio). Ela é
desativada quando a medição termina. Só existe em fases com nivelamento: fases de plataforma pura, como a
`teste-001`, declaram `"nivelamento": false`.

## 7. Outras decisões

- **Paridade:** o erro de índice cancela se **cada trecho geométrico** (entre RNs e lances trigonométricos) tiver
  número par de lances. Com só geométricos, é a regra da 002.
- **Queda no abismo depois da medição:** Romário reaparece sobre o último PM, sem custo (decisão 8 do
  `docs/decisoes.md`). A medição permanece válida.
- **Lagartonho:** atravessa o abismo com um salto próprio quando Romário já está do outro lado (FR-009).
- **Árvores** (decisão do autor, 2026-12-02): são só decoração, num plano atrás do personagem, e não bloqueiam a
  visada. O tipo `arvore` sai de `obstrucoesVisada` no esquema de fase. Rochas e construções continuam podendo
  obstruir.

## 8. Fora de escopo

- Nivelamento trigonométrico de lances longos (geodésico): só citado no relatório.
- Taqueometria (Veiga p. 234).
- Speedrun e colapso do mundo (spec 004).
