import { describe, expect, it } from 'vitest';
import { sementeDaRevanche, sementeDoLance } from '../../../../src/domain/versus/semente.ts';

describe('sementes da disputa (spec 009, FR-009)', () => {
  it('a semente do lance só depende da semente da disputa e do índice (não da ordem de consumo)', () => {
    expect(sementeDoLance(42, 3)).toBe(sementeDoLance(42, 3));
    const a = [0, 1, 2, 3, 4].map((i) => sementeDoLance(42, i));
    const b = [4, 3, 2, 1, 0].map((i) => sementeDoLance(42, i)).reverse();
    expect(b).toEqual(a);
  });

  it('lances e disputas diferentes dão sementes diferentes (inteiros de 32 bits sem sinal)', () => {
    const todas = new Set<number>();
    for (let s = 1; s <= 20; s++) for (let i = 0; i < 20; i++) todas.add(sementeDoLance(s, i));
    expect(todas.size).toBe(400);
    for (const v of todas) {
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(2 ** 32);
    }
  });

  it('a revanche muda a semente, de forma reprodutível', () => {
    expect(sementeDaRevanche(42, 1)).not.toBe(42);
    expect(sementeDaRevanche(42, 1)).toBe(sementeDaRevanche(42, 1));
    expect(sementeDaRevanche(42, 1)).not.toBe(sementeDaRevanche(42, 2));
  });
});
