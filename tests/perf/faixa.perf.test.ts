/**
 * Desempenho da faixa válida (SC-005): ≤ 4 ms por ponto de mudança numa fase de 1 km.
 * Fica fora do `npm test` porque a instrumentação de cobertura distorce o tempo; roda com `npm run perf`.
 */
import { describe, expect, it } from 'vitest';
import arquivo from '../../public/data/regras.json' with { type: 'json' };
import { calcularFaixa } from '../../src/domain/nivelamento/faixaValida.ts';
import { carregarRegras } from '../../src/domain/nivelamento/regras.ts';
import { Perfil, type PontoXZ } from '../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);

describe('desempenho (SC-005)', () => {
  it('calcula a faixa em ≤ 4 ms por ponto de mudança numa fase de 1 km', () => {
    const vertices: PontoXZ[] = [];
    for (let x = 0; x <= 1000; x += 5) vertices.push([x, 100 + 2 * Math.sin(x / 37) + Math.sin(x / 11)]);
    const t = { perfil: new Perfil([{ vertices }]), obstaculos: [], obstrucoes: [] };
    for (let i = 0; i < 20; i++) calcularFaixa(t, regras, 100 + i, 1000);
    const n = 200;
    const t0 = performance.now();
    for (let i = 0; i < n; i++) calcularFaixa(t, regras, 100 + (i % 700), 1000);
    const ms = (performance.now() - t0) / n;
    console.info(`SC-005: ${ms.toFixed(2)} ms por ponto de mudança`);
    expect(ms).toBeLessThan(4);
  });
});
