import { describe, expect, it } from 'vitest';
import { notaTempo, pontos, qualidade } from '../../../../src/domain/versus/pontuacao.ts';

const params = { pesoTempo: 0.5, pesoPrecisao: 0.5, fatorLimite: 2 };

describe('pontuação da disputa (spec 009, FR-005, FR-006)', () => {
  it('qualidade = 100·max(0, 1 − |Ec|/t); zero se |Ec| > t', () => {
    expect(qualidade(0, 12)).toBe(100);
    expect(qualidade(6, 12)).toBeCloseTo(50, 9);
    expect(qualidade(-3, 12)).toBeCloseTo(75, 9); // sinal não importa
    expect(qualidade(12, 12)).toBe(0);
    expect(qualidade(20, 12)).toBe(0);
  });

  it('tolerância não positiva zera a qualidade (fase sem tolerância válida)', () => {
    expect(qualidade(0, 0)).toBe(0);
    expect(qualidade(1, -3)).toBe(0);
  });

  it('nota de tempo: 1 em t_ref, 0 em t_lim = f·t_ref, linear no meio, saturada fora', () => {
    expect(notaTempo(100, 100, 2)).toBe(1);
    expect(notaTempo(200, 100, 2)).toBe(0);
    expect(notaTempo(150, 100, 2)).toBeCloseTo(0.5, 9);
    expect(notaTempo(60, 100, 2)).toBe(1);
    expect(notaTempo(500, 100, 2)).toBe(0);
  });

  it('f ≤ 1 é inválido (t_lim precisa ser maior que t_ref)', () => {
    expect(() => notaTempo(100, 100, 1)).toThrow(/fator/);
  });

  it('pontos = 1000·(w_t·S_t + w_p·S_p), comparável entre fases pela normalização por t_ref', () => {
    // Perfeito: tempo = t_ref e Ec = 0.
    expect(pontos(params, { ecMm: 0, toleranciaMm: 12, tempoS: 90, tRefS: 90 })).toBeCloseTo(1000, 9);
    // Meia precisão, tempo no meio da janela.
    expect(pontos(params, { ecMm: 6, toleranciaMm: 12, tempoS: 135, tRefS: 90 })).toBeCloseTo(500, 9);
    // Mesma proporção em fase 3× mais longa dá a mesma nota.
    const a = pontos(params, { ecMm: 3, toleranciaMm: 12, tempoS: 120, tRefS: 100 });
    const b = pontos(params, { ecMm: 3, toleranciaMm: 12, tempoS: 360, tRefS: 300 });
    expect(a).toBeCloseTo(b, 9);
  });

  it('pesos assimétricos', () => {
    const p = { pesoTempo: 0.8, pesoPrecisao: 0.2, fatorLimite: 2 };
    expect(pontos(p, { ecMm: 12, toleranciaMm: 12, tempoS: 90, tRefS: 90 })).toBeCloseTo(800, 9);
  });
});
