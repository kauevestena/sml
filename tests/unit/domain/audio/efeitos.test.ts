import { describe, expect, it } from 'vitest';
import { carregarEfeitos, passosDoEfeito } from '../../../../src/domain/audio/efeitos.ts';

const bruto = {
  versaoEsquema: 1,
  tipo: 'jogo',
  efeitos: {
    instalar: [{ onda: 'pulso', duty: 0.5, f0: 440, f1: 880, dur: 0.1, ganho: 0.4 }],
    piquete: [
      { onda: 'triangulo', f0: 660, f1: 660, dur: 0.06, ganho: 0.4 },
      { onda: 'triangulo', f0: 990, f1: 990, dur: 0.08, ganho: 0.4, atraso: 0.06 },
    ],
  },
};

describe('efeitos sintetizados (spec 008, FR-016)', () => {
  it('carrega receitas e calcula duração total', () => {
    const e = carregarEfeitos(bruto);
    expect(Object.keys(e)).toEqual(['instalar', 'piquete']);
    expect(passosDoEfeito(e, 'piquete')).toHaveLength(2);
    expect(passosDoEfeito(e, 'piquete')[1]!.atraso).toBeCloseTo(0.06, 9);
    expect(passosDoEfeito(e, 'instalar')[0]!.atraso).toBe(0);
  });

  it('rejeita onda desconhecida, frequência não positiva e receita vazia', () => {
    const ruim = structuredClone(bruto) as unknown as { efeitos: Record<string, unknown[]> };
    ruim.efeitos.instalar = [{ onda: 'serra', f0: 440, f1: 880, dur: 0.1, ganho: 0.4 }];
    expect(() => carregarEfeitos(ruim)).toThrow(/onda/);
    ruim.efeitos.instalar = [{ onda: 'pulso', f0: 0, f1: 880, dur: 0.1, ganho: 0.4 }];
    expect(() => carregarEfeitos(ruim)).toThrow(/f0/);
    ruim.efeitos.instalar = [];
    expect(() => carregarEfeitos(ruim)).toThrow(/vazia/);
  });

  it('efeito desconhecido é erro de programação', () => {
    expect(() => passosDoEfeito(carregarEfeitos(bruto), 'pisao')).toThrow(/pisao/);
  });
});
