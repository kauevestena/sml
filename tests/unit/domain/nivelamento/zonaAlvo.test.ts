import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import type { TerrenoNivelamento } from '../../../../src/domain/nivelamento/faixaValida.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import { avaliarAlvo, calcularZonaAlvo } from '../../../../src/domain/nivelamento/zonaAlvo.ts';
import { Perfil, type PontoXZ } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);
const terreno = (trechos: PontoXZ[][], extras: Partial<TerrenoNivelamento> = {}): TerrenoNivelamento => ({
  perfil: new Perfil(trechos.map((vertices) => ({ vertices }))),
  obstaculos: extras.obstaculos ?? [],
  obstrucoes: extras.obstrucoes ?? [],
});
const abismo = { x0: 100, x1: 106 };
const comAbismo = terreno([
  [
    [0, 100],
    [100, 100],
  ],
  [
    [106, 101],
    [400, 101],
  ],
]);

describe('zona-alvo do prisma (FR-005)', () => {
  it('fica do outro lado do abismo, até Dh = 150 m da estação (Veiga p. 231)', () => {
    const z = calcularZonaAlvo(comAbismo, regras, 90, abismo, 400);
    expect(z.intervalos).toHaveLength(1);
    expect(z.intervalos[0]!.x0).toBeCloseTo(106, 6);
    expect(z.intervalos[0]!.x1).toBeCloseTo(240, 1);
    expect(avaliarAlvo(comAbismo, regras, 90, abismo, 103, 400)).toBe('abismo');
    expect(avaliarAlvo(comAbismo, regras, 90, abismo, 95, 400)).toBe('abismo');
    expect(avaliarAlvo(comAbismo, regras, 90, abismo, 245, 400)).toBe('distTrigMax');
    expect(avaliarAlvo(comAbismo, regras, 90, abismo, 120, 400)).toBeNull();
  });

  it('não passa da RN final e para antes do próximo abismo', () => {
    expect(avaliarAlvo(comAbismo, regras, 90, abismo, 130, 125)).toBe('alemDaRnFinal');
    const dois = terreno([
      [
        [0, 100],
        [100, 100],
      ],
      [
        [106, 101],
        [150, 101],
      ],
      [
        [160, 101],
        [400, 101],
      ],
    ]);
    const z = calcularZonaAlvo(dois, regras, 90, abismo, 400);
    expect(Math.max(...z.intervalos.map((i) => i.x1))).toBeLessThanOrEqual(150);
    expect(avaliarAlvo(dois, regras, 90, abismo, 170, 400)).toBe('abismo');
  });

  it('visada obstruída por crista ou rocha; solo firme; greide', () => {
    const crista = terreno([
      [
        [0, 100],
        [100, 100],
      ],
      [
        [106, 101],
        [120, 101],
        [125, 104],
        [130, 101],
        [400, 101],
      ],
    ]);
    expect(avaliarAlvo(crista, regras, 90, abismo, 150, 400)).toBe('obstrucaoTrig');
    expect(avaliarAlvo(crista, regras, 90, abismo, 115, 400)).toBeNull();
    const rocha = terreno(
      [
        [
          [0, 100],
          [100, 100],
        ],
        [
          [106, 101],
          [400, 101],
        ],
      ],
      { obstrucoes: [{ x0: 110, x1: 111, zTopo: 104 }], obstaculos: [{ x0: 140, x1: 145 }] },
    );
    expect(avaliarAlvo(rocha, regras, 90, abismo, 130, 400)).toBe('obstrucaoTrig');
    const semRocha = terreno(
      [
        [
          [0, 100],
          [100, 100],
        ],
        [
          [106, 101],
          [400, 101],
        ],
      ],
      { obstaculos: [{ x0: 140, x1: 145 }] },
    );
    expect(avaliarAlvo(semRocha, regras, 90, abismo, 142, 400)).toBe('soloPrisma');
    const ingreme = terreno([
      [
        [0, 100],
        [100, 100],
      ],
      [
        [106, 101],
        [110, 101],
        [112, 103],
        [400, 103],
      ],
    ]);
    expect(avaliarAlvo(ingreme, regras, 90, abismo, 111, 400)).toBe('greidePrisma');
  });
});
