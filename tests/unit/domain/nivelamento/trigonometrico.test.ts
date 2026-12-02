import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import {
  correcaoCurvRefrM,
  desnivelTrig,
  desnivelTrigLongo,
  dmsParaGraus,
  formatarDms,
  simularLanceTrig,
} from '../../../../src/domain/nivelamento/trigonometrico.ts';
import { criarRng } from '../../../../src/domain/rng.ts';

const regras = carregarRegras(arquivo);
const exato = {
  ...regras,
  erro: { ...regras.erro, estacaoAngularSeg: 0, estacaoDistanciaMm: 0, estacaoDistanciaPpm: 0, alturaMm: 0 },
};

describe('nivelamento trigonométrico (FR-006, SC-001)', () => {
  it('exercício 12.4.3 de Veiga: Di = 124,32 m, Z = 81°10′25″, hi = 1,45 m, hs = 1,67 m', () => {
    const z = dmsParaGraus(81, 10, 25);
    // Eq. 12.30 (lances curtos): Δh = hi − hs + Di·cos Z.
    expect(desnivelTrig(1.45, 1.67, 124.32, z)).toBeCloseTo(18.8558, 4);
    // Eq. 12.31–12.32: Dh = Di·sen Z = 122,848 m; correção (Dh²/2R)(1 − k) ≈ 1,0 mm.
    expect(correcaoCurvRefrM(122.84778, regras)).toBeCloseTo(0.001026, 6);
    expect(desnivelTrigLongo(1.45, 1.67, 124.32, z, regras)).toBeCloseTo(18.8568, 4);
  });

  it('exercício 12.4.5 (Z > 90°, ponto abaixo): Δh ≈ −68,121 m', () => {
    expect(desnivelTrig(1.54, 1.56, 101.3, dmsParaGraus(132, 14, 33))).toBeCloseTo(-68.1209, 3);
  });

  it('as formas com Dh·cotg Z e Di·cos Z coincidem (eq. 12.29 e 12.30)', () => {
    const z = dmsParaGraus(85, 30, 0);
    const di = 60;
    const dh = di * Math.sin((z * Math.PI) / 180);
    expect(1.5 - 1.6 + dh / Math.tan((z * Math.PI) / 180)).toBeCloseTo(desnivelTrig(1.5, 1.6, di, z), 9);
  });

  it('formata ângulos em graus, minutos e segundos', () => {
    expect(formatarDms(dmsParaGraus(81, 10, 25))).toBe('81°10′25″');
    expect(formatarDms(dmsParaGraus(90, 0, 0))).toBe('90°00′00″');
    expect(formatarDms(89.99999)).toBe('90°00′00″');
  });

  it('sem erros, a simulação devolve o desnível verdadeiro entre os pontos', () => {
    const l = simularLanceTrig(
      3,
      { nome: 'PM2', x: 100, cotaVerdadeiraM: 101.2 },
      { nome: 'PM3', x: 130, cotaVerdadeiraM: 102.7 },
      exato,
      criarRng(1),
    );
    expect(l.tipo).toBe('trigonometrico');
    expect(l.desnivelVerdadeiroM).toBeCloseTo(1.5, 9);
    expect(l.desnivelM).toBeCloseTo(1.5, 3);
    expect(l.hiM).toBe(1.5);
    expect(l.hsM).toBe(1.6);
    expect(l.dhM).toBeCloseTo(30, 2);
    expect(l.zenitalGraus).toBeLessThan(90);
    expect(l.correcaoCrMm).toBeGreaterThan(0);
  });

  it('com erros (semente fixa), o erro do desnível fica na ordem de milímetros', () => {
    const rng = criarRng(7);
    const erros = Array.from({ length: 2000 }, () => {
      const l = simularLanceTrig(
        1,
        { nome: 'A', x: 0, cotaVerdadeiraM: 100 },
        { nome: 'B', x: 30, cotaVerdadeiraM: 99 },
        regras,
        rng,
      );
      return (l.desnivelM - l.desnivelVerdadeiroM) * 1000;
    });
    const media = erros.reduce((s, e) => s + e, 0) / erros.length;
    const dp = Math.sqrt(erros.reduce((s, e) => s + (e - media) ** 2, 0) / erros.length);
    expect(Math.abs(media)).toBeLessThan(0.15);
    expect(dp).toBeGreaterThan(1);
    expect(dp).toBeLessThan(2.5);
  });
});
