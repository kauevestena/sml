import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { criarRng } from '../../../../src/domain/rng.ts';
import {
  erroColimacaoM,
  erroCurvRefrM,
  erroInclinacaoM,
  inclinacaoAoFincar,
  leituraObservada,
  sigmaContinuoMm,
  sigmaLeituraMm,
  sigmaPorKmMm,
} from '../../../../src/domain/nivelamento/modeloErro.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';

const regras = carregarRegras(arquivo);

describe('modelo de erro (FR-010)', () => {
  it('erro aleatório: σ(d) = √(σ_est² + (σ_d·d)²), mínimo por km na visada ideal de 60 m', () => {
    expect(sigmaLeituraMm(0, regras)).toBeCloseTo(0.5, 6);
    expect(sigmaLeituraMm(60, regras)).toBeCloseTo(Math.SQRT1_2, 3);
    expect(sigmaPorKmMm(60, regras)).toBeCloseTo(2.887, 2);
    expect(sigmaPorKmMm(60, regras)).toBeLessThan(sigmaPorKmMm(10, regras));
    expect(sigmaPorKmMm(60, regras)).toBeLessThan(sigmaPorKmMm(80, regras));
    expect(sigmaPorKmMm(60, regras)).toBeLessThan(3); // classe de precisão alta, ≤ 3 mm/km (Veiga p. 197)
  });

  it('colimação e curvatura/refração cancelam no desnível com visadas iguais', () => {
    expect(erroColimacaoM(60, 10)).toBeCloseTo(60 * Math.tan(10 / 206264.806), 12);
    expect(erroColimacaoM(40, 10) - erroColimacaoM(40, 10)).toBe(0);
    expect(erroCurvRefrM(80, regras)).toBeCloseTo((80 * 80 * 0.87) / (2 * 6400000), 12);
    expect(erroCurvRefrM(50, regras) - erroCurvRefrM(50, regras)).toBe(0);
    expect(Math.abs(erroColimacaoM(41, 10) - erroColimacaoM(39, 10))).toBeGreaterThan(0);
  });

  it('inclinação: zero com a mira fincada parada; cresce com a velocidade até o máximo', () => {
    expect(inclinacaoAoFincar(0.1, 2.25, regras)).toBe(0);
    expect(inclinacaoAoFincar(2.25, 2.25, regras)).toBe(3);
    expect(inclinacaoAoFincar(-1.125, 2.25, regras)).toBeCloseTo(1.5, 9);
    expect(inclinacaoAoFincar(9, 2.25, regras)).toBe(3);
    expect(erroInclinacaoM(2, 0)).toBe(0);
    expect(erroInclinacaoM(2, 3)).toBeCloseTo(2 * (1 / Math.cos((3 * Math.PI) / 180) - 1), 12);
  });

  it('leitura observada soma os componentes; sem aleatório é determinística', () => {
    const semAleatorio = { ...regras, erro: { ...regras.erro, sigmaEstimativaMm: 0, sigmaPorMetroMm: 0 } };
    const r = leituraObservada(
      1.5,
      50,
      { colimacaoSeg: 10, indiceMm: 1.2, inclinacaoGraus: 0, perturbacaoMm: 3 },
      semAleatorio,
      criarRng(1),
    );
    const esperado = 1.5 + erroColimacaoM(50, 10) + erroCurvRefrM(50, regras) + 0.0012 + 0.003;
    expect(r.valorM).toBeCloseTo(esperado, 12);
    expect(r.componentesMm.indice).toBeCloseTo(1.2, 9);
    expect(r.componentesMm.aleatorio).toBe(0);
    expect(r.componentesMm.perturbacao).toBe(3);
  });

  it('o erro da leitura anotada (arredondada ao mm) tem a dispersão σ(d) prevista (semente fixa)', () => {
    const rng = criarRng(7);
    const contexto = { colimacaoSeg: 0, indiceMm: 0, inclinacaoGraus: 0, perturbacaoMm: 0 };
    const desvio = (v: number[]) => {
      const m = v.reduce((s, x) => s + x, 0) / v.length;
      return { m, dp: Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length) };
    };
    const continuo: number[] = [];
    const anotado: number[] = [];
    for (let i = 0; i < 8000; i++) {
      // Leitura verdadeira variando dentro do mm, como no campo.
      const verdadeira = 1 + i * 0.000173;
      const r = leituraObservada(verdadeira, 60, contexto, regras, rng);
      continuo.push(r.componentesMm.aleatorio);
      anotado.push((Math.round(r.valorM * 1000) / 1000 - verdadeira) * 1000);
    }
    expect(Math.abs(desvio(continuo).m)).toBeLessThan(0.05);
    expect(desvio(continuo).dp).toBeCloseTo(sigmaContinuoMm(60, regras), 1);
    expect(desvio(anotado).dp).toBeCloseTo(sigmaLeituraMm(60, regras), 1);
  });
});
