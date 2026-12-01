# Quickstart: Nivelamento geométrico

**Feature**: `002-nivelamento-geometrico` (requer a 001 implementada)

## Rodar

```bash
npm run dev
```

Abrir `http://localhost:5173/str/?fase=teste-002&semente=42` (parâmetros de URL só no modo de desenvolvimento).

```bash
npm test -- nivelamento
```

## Validação manual por história

| História | Como validar |
|---|---|
| US1 | Conferir RN inicial + mira de ré; fincar a vante na faixa; Lagartoshi no meio; HUD com Δh = FM_ré − FM_vante; mira volta à aljava. Em subida, a faixa encolhe. |
| US2 | Chegar à RN final; conferir caderneta, Ec, k, t, estrelas; baixar CSV e abrir numa planilha. Fazer nº ímpar de lances e ver o alerta de erro de índice. |
| US3 | Tentar instalar: além de 80 m; em subida forte (leitura < 0,50 m); atrás de crista (obstrução); com meio numa poça larga — conferir cada mensagem e fonte. |
| US4 | Poça de 1,5 m no meio → nível deslocado ≤ 1 m; poça de 3 m → posição inválida. |
| US5 | Com visada longa, achar o fim da faixa no mini-perfil; pausar e abrir a caderneta parcial. |
| US6 | `npm test -- monteCarlo` imprime \|Ec\| médio para boas × más práticas (SC-002, SC-003). |

## Conferência com a apostila (SC-001)

- FS 1,488 / FI 1,438 → 5,000 m (Veiga p. 207).
- Ec = 2 mm, Dm = 219,01 m, n = 20 mm → t = 9,4 mm (Veiga p. 215–216).
