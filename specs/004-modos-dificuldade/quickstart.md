# Quickstart: Modos de jogo, dificuldades, vidas e checkpoints

**Feature**: `004-modos-dificuldade` (requer a 002 e a 003)

```bash
npm run dev
```

Abrir `http://localhost:5173/str/`.

| História | Como validar |
|---|---|
| US1 | Título → Treinamento → "Fase de teste: travessia longa". Não há colapso nem vidas no HUD. Cair no abismo leva ao último PM. As etiquetas de motivo aparecem perto dos trechos inválidos (dá para desligar no pause). |
| US2 | Título → Speedrun → mesma fase → Fácil. Aparecem o aviso e a contagem; depois o terreno desaba da esquerda. Fique parado: quando o desmoronamento chega à mira de ré, Romário perde uma vida. Em Médio a frente é mais rápida. |
| US3 | Difícil: a frente é um pouco mais rápida que no Médio. Os inimigos entram com a spec 005. |
| US4 | Feche a seção na RN intermediária (aviso com Ec e estrelas) e deixe o colapso alcançar: Romário volta à RN intermediária com a caderneta preservada. Perca todas as vidas: "Fim de jogo", e o Mapa volta com 5 vidas. |
| US5 | Conclua uma fase no Treinamento e confira no título que o Speedrun continua sem progresso. Conclua duas vezes e veja que fica só o melhor tempo e as melhores estrelas. |

Acesso direto (e2e, professor):
- `?fase=teste-004&modo=speedrun&dificuldade=facil`
- `?fase=teste-004` (Treinamento)

```bash
npm test -- modos progresso secoes
```

```bash
npm run validar-fases
```

O `validar-fases` imprime a margem da corrida de referência por dificuldade (SC-002: Difícil ≥ 20 %).
