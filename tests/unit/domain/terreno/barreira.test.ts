import { describe, expect, it } from 'vitest';
import { moverHorizontal } from '../../../../src/domain/terreno/colisao.ts';
import { criarMundo, SUB_POR_METRO } from '../../../../src/domain/terreno/mundo.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [100, 100],
    ],
  },
]);
const mundo = () =>
  criarMundo({
    perfil,
    plataformas: [],
    limites: { xMin: 0, xMax: 100, zQueda: 90 },
    zRef: 110,
    barreiras: [{ id: 'abismo-1', x: 50 }],
  });

describe('fita zebrada (barreira — spec 003 FR-002)', () => {
  it('bloqueia o movimento enquanto ativa, em qualquer altura', () => {
    const m = mundo();
    const meia = 6 * 256;
    for (const y of [m.yDeZ(100), m.yDeZ(104)]) {
      const corpo = { x: 49 * SUB_POR_METRO, y, meiaLargura: meia, altura: 28 * 256 };
      expect(moverHorizontal(m, corpo, 2 * SUB_POR_METRO, 0)).toBe(true);
      expect(corpo.x).toBe(50 * SUB_POR_METRO - meia);
    }
    const voltando = { x: 51 * SUB_POR_METRO, y: m.yDeZ(100), meiaLargura: meia, altura: 28 * 256 };
    expect(moverHorizontal(m, voltando, -2 * SUB_POR_METRO, 0)).toBe(true);
    expect(voltando.x).toBe(50 * SUB_POR_METRO + meia);
  });

  it('desativada (fita recolhida) não bloqueia', () => {
    const m = mundo();
    m.barreiras[0]!.ativa = false;
    const corpo = { x: 49 * SUB_POR_METRO, y: m.yDeZ(100), meiaLargura: 6 * 256, altura: 28 * 256 };
    expect(moverHorizontal(m, corpo, 2 * SUB_POR_METRO, 0)).toBe(false);
    expect(corpo.x).toBe(51 * SUB_POR_METRO);
  });
});
