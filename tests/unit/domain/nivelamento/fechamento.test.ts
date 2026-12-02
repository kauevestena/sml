import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { estrelasPara, fecharSecao, toleranciaMm } from '../../../../src/domain/nivelamento/fechamento.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';

const regras = carregarRegras(arquivo);

describe('fechamento (FR-011, FR-015, FR-017, FR-018, SC-001)', () => {
  it('reproduz o exemplo da apostila: n = 20 mm, Dm = 219,01 m → t = 9,4 mm (Veiga p. 215–216)', () => {
    expect(toleranciaMm(20, 0.21901).toFixed(1)).toBe('9.4');
  });

  it('usa n = 12 mm (classe IN) e classifica a situação', () => {
    const ok = fecharSecao(
      { cotaCalculadaM: 100.002, cotaConhecidaM: 100, extensaoKm: 0.25, sigmaPropagadoMm: 1 },
      regras,
    );
    expect(ok.tMm).toBeCloseTo(6, 9);
    expect(ok.ecMm).toBeCloseTo(2, 6);
    expect(ok.situacao).toBe('aprovado');
    expect(ok.estrelas).toBe(2);

    const fora = fecharSecao(
      { cotaCalculadaM: 99.99, cotaConhecidaM: 100, extensaoKm: 0.25, sigmaPropagadoMm: 1 },
      regras,
    );
    expect(fora.situacao).toBe('foraTolerancia');
    expect(fora.estrelas).toBe(0);

    const rejeitado = fecharSecao(
      { cotaCalculadaM: 101.2, cotaConhecidaM: 100, extensaoKm: 0.25, sigmaPropagadoMm: 1 },
      regras,
    );
    expect(rejeitado.situacao).toBe('rejeitado');
    expect(rejeitado.estrelas).toBe(0);
  });

  it('estrelas por fração da tolerância: 3 (≤ 0,25 t), 2 (≤ 0,5 t), 1 (≤ t), 0 (> t)', () => {
    const f = regras.estrelas;
    expect(estrelasPara(1, 10, f)).toBe(3);
    expect(estrelasPara(-2.5, 10, f)).toBe(3);
    expect(estrelasPara(4, 10, f)).toBe(2);
    expect(estrelasPara(9, 10, f)).toBe(1);
    expect(estrelasPara(10.5, 10, f)).toBe(0);
  });
});
