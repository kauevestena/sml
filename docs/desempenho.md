# Desempenho (spec 001 — SC-001, SC-002)

Medições de 2026-12-02 sobre o build de produção (`npm run build`).

## Tamanho do download (SC-001: ≤ 3 MB gzip)

| Arquivo | Bruto | gzip |
|---|---|---|
| `assets/index-*.js` (Phaser 4 + jogo + arte gerada por código) | 1,42 MB | 0,38 MB |
| `assets/index-*.css` | 8 KB | 2 KB |
| Fonte Pixelify Sans (woff2 + woff, latin e latin-ext, 400 e 700) | 62 KB | ≈ 45 KB |
| `data/` (física + fase de teste) + `index.html` | < 2 KB | < 2 KB |
| **Total** | — | **≈ 0,42 MB** |

O CI falha se o total passar de 3 MB (`npm run orcamento`).

## Carga até a fase jogável (SC-001: ≤ 5 s a 10 Mbit/s)

- **0,86 s** do início da navegação até Romário no chão da fase de teste, com rede emulada de 10 Mbit/s e 40 ms de
  latência (Chromium headless, servidor local). No GitHub Pages real a latência de rede será maior; refazer a
  medição após o primeiro deploy.
- Desse total, a geração das texturas por código leva ≈ 0,19 s na fase de teste (260 m), medido em Node:
  - ≈ 0,07 s para sprites e fundo;
  - ≈ 0,11 s para o terreno.
  É feita uma vez por fase; ao reiniciar, as texturas são reaproveitadas.

## Taxa de quadros (SC-002: p95 do tempo de quadro ≤ 16,7 ms)

- **60 fps de média e p95 = 16,7 ms** em 5 s correndo pela fase de teste, em Chromium headless.
- ⚠️ Valor só indicativo: falta medir em notebook típico de laboratório e em celular de entrada (tarefa T035).
  Como medir: abrir a fase com `?e2e=1`, abrir o console e executar o trecho abaixo enquanto corre pela fase.

```js
(() => { const d = []; let a = performance.now(); const fim = a + 5000;
  const f = (t) => { d.push(t - a); a = t; if (t < fim) requestAnimationFrame(f); else {
    d.sort((x, y) => x - y); console.log('fps', d.length / 5, 'p95 ms', d[Math.floor(d.length * 0.95)]); } };
  requestAnimationFrame(f); })();
```
