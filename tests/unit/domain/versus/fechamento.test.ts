import { describe, expect, it } from 'vitest';
import { fechamentoDaDisputa } from '../../../../src/domain/versus/fechamento.ts';

describe('fechamento que vale na disputa (spec 009, FR-005; edge cases)', () => {
  it('com uma só seção, é o Ec e o t dela', () => {
    expect(fechamentoDaDisputa([{ ecMm: -4, tMm: 12 }])).toEqual({ ecMm: -4, toleranciaMm: 12 });
  });

  it('com várias seções, vale a pior relação |Ec|/t (como a situação e as estrelas da fase)', () => {
    const f = fechamentoDaDisputa([
      { ecMm: 3, tMm: 20 }, // 0,15
      { ecMm: -9, tMm: 12 }, // 0,75  ← pior
      { ecMm: 2, tMm: 8 }, // 0,25
    ]);
    expect(f).toEqual({ ecMm: -9, toleranciaMm: 12 });
  });

  it('empate de relação fica com a primeira seção', () => {
    expect(
      fechamentoDaDisputa([
        { ecMm: 6, tMm: 12 },
        { ecMm: 3, tMm: 6 },
      ]),
    ).toEqual({ ecMm: 6, toleranciaMm: 12 });
  });

  it('exige ao menos uma seção', () => {
    expect(() => fechamentoDaDisputa([])).toThrow();
  });
});
