import { describe, expect, it } from 'vitest';
import {
  arredMm,
  distanciaEstadimetrica,
  fiosConferem,
  verificacaoFios,
} from '../../../../src/domain/nivelamento/leituras.ts';

describe('leituras (FR-007, SC-001)', () => {
  it('distância = C × (FS − FI): exemplo da apostila, FS 1,488 e FI 1,438 → 5 m (Veiga p. 207)', () => {
    expect(distanciaEstadimetrica(1.488, 1.438, 100)).toBe(5);
  });

  it('verificação dos fios: |FM − (FS + FI)/2| ≤ 0,002 m (Veiga p. 206)', () => {
    expect(verificacaoFios(1.488, 1.463, 1.438)).toBeCloseTo(0, 9);
    expect(fiosConferem(1.488, 1.463, 1.438, 0.002)).toBe(true);
    expect(fiosConferem(1.488, 1.465, 1.438, 0.002)).toBe(true);
    expect(fiosConferem(1.488, 1.466, 1.438, 0.002)).toBe(false);
  });

  it('arredonda ao milímetro', () => {
    expect(arredMm(1.23456)).toBe(1.235);
    expect(arredMm(-0.0004)).toBe(-0);
  });
});
