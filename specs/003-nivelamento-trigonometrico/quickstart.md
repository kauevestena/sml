# Quickstart: Nivelamento trigonométrico

**Feature**: `003-nivelamento-trigonometrico` (requer a 002)

```bash
npm run dev
```

Abrir `http://localhost:5173/str/?fase=teste-003&semente=42`.

| História | Como validar |
|---|---|
| US1 | Nivelar até perto do abismo e ver a fita bloquear. Fora da faixa, aperte C: o bastão aparece e Lagartonho leva a estação ao último PM. Arremesse na zona-alvo e confira Δh = hi − hs + Di·cos Z no aviso. A fita cai, Romário pula e Lagartonho salta depois. |
| US2 | Segure C para ver o arco previsto; cima/baixo mudam o ângulo. Arremesse no abismo: o bastão volta e aparece o motivo. |
| US3 | Concluir a fase: a caderneta tem a linha trigonométrica com Di, Z (° ′ ″), hi, hs e a correção de curvatura e refração. |

```bash
npm test -- trigonometrico
```

Reproduz o exercício 12.4.3 de Veiga (Δh = 18,857 m com a eq. 12.32).
