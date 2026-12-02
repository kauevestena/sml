import { describe, expect, it } from 'vitest';
import { criarRng } from '../../../src/domain/rng.ts';

describe('criarRng (PRNG com semente)', () => {
  it('é determinístico para a mesma semente', () => {
    const a = criarRng(42);
    const b = criarRng(42);
    const sa = Array.from({ length: 5 }, () => a.proximo());
    const sb = Array.from({ length: 5 }, () => b.proximo());
    expect(sa).toEqual(sb);
  });

  it('gera sequências diferentes para sementes diferentes', () => {
    expect(criarRng(1).proximo()).not.toEqual(criarRng(2).proximo());
  });

  it('produz valores em [0, 1)', () => {
    const r = criarRng(7);
    for (let i = 0; i < 10_000; i++) {
      const v = r.proximo();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('uniforme(a, b) respeita o intervalo', () => {
    const r = criarRng(3);
    for (let i = 0; i < 1000; i++) {
      const v = r.uniforme(5, 30);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThan(30);
    }
  });

  it('inteiro(min, max) inclui os extremos', () => {
    const r = criarRng(9);
    const vistos = new Set<number>();
    for (let i = 0; i < 2000; i++) vistos.add(r.inteiro(1, 3));
    expect([...vistos].sort()).toEqual([1, 2, 3]);
  });

  it('normal() tem média e desvio-padrão aproximados', () => {
    const r = criarRng(123);
    const n = 20_000;
    const amostras = Array.from({ length: n }, () => r.normal(10, 2));
    const media = amostras.reduce((s, v) => s + v, 0) / n;
    const desvio = Math.sqrt(amostras.reduce((s, v) => s + (v - media) ** 2, 0) / (n - 1));
    expect(media).toBeCloseTo(10, 1);
    expect(desvio).toBeCloseTo(2, 1);
  });
});
