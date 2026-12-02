import { describe, expect, it } from 'vitest';
import {
  ARREMESSO_PADRAO,
  trajetoria,
  velocidadeDoTempo,
} from '../../../../src/domain/nivelamento/arremesso.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const plano = new Perfil([
  {
    vertices: [
      [0, 100],
      [400, 100],
    ],
  },
]);
const abismo = new Perfil([
  {
    vertices: [
      [0, 100],
      [100, 100],
    ],
  },
  {
    vertices: [
      [106, 100],
      [400, 100],
    ],
  },
]);
const paredao = new Perfil([
  {
    vertices: [
      [0, 100],
      [100, 100],
    ],
  },
  {
    vertices: [
      [106, 104],
      [400, 104],
    ],
  },
]);

describe('arremesso do bastão (FR-004)', () => {
  it('segue a parábola e pousa no terreno', () => {
    const v = 14;
    const t = trajetoria(plano, 50, 100, 45, v, 1, ARREMESSO_PADRAO);
    expect(t.pouso).not.toBeNull();
    // Alcance aproximado de uma parábola lançada a 1,4 m de altura.
    const g = ARREMESSO_PADRAO.gravidade;
    const vx = v * Math.SQRT1_2;
    const vz = v * Math.SQRT1_2;
    const tVoo = (vz + Math.sqrt(vz * vz + 2 * g * ARREMESSO_PADRAO.alturaMaoM)) / g;
    expect(t.pouso!.x).toBeCloseTo(50 + vx * tVoo, 1);
    expect(t.pouso!.z).toBeCloseTo(100, 6);
    expect(t.pontos[0]).toEqual([50, 100 + ARREMESSO_PADRAO.alturaMaoM]);
    const esquerda = trajetoria(plano, 50, 100, 45, v, -1, ARREMESSO_PADRAO);
    expect(esquerda.pouso!.x).toBeCloseTo(50 - vx * tVoo, 1);
  });

  it('cai no abismo se for curto; bate na parede do paredão', () => {
    const curto = trajetoria(abismo, 98, 100, 30, 4, 1, ARREMESSO_PADRAO);
    expect(curto.pouso).toBeNull();
    expect(curto.motivo).toBe('abismo');
    const parede = trajetoria(paredao, 99, 100, 20, 9, 1, ARREMESSO_PADRAO);
    expect(parede.pouso).toBeNull();
    expect(parede.motivo).toBe('parede');
    const sobre = trajetoria(paredao, 99, 100, 55, 12, 1, ARREMESSO_PADRAO);
    expect(sobre.pouso!.x).toBeGreaterThan(106);
    expect(sobre.pouso!.z).toBeCloseTo(104, 6);
  });

  it('a força vai e volta enquanto o botão é segurado', () => {
    const p = ARREMESSO_PADRAO;
    expect(velocidadeDoTempo(0, p)).toBe(p.velMinMs);
    expect(velocidadeDoTempo(p.periodoForcaS / 2, p)).toBeCloseTo(p.velMaxMs, 9);
    expect(velocidadeDoTempo(p.periodoForcaS, p)).toBeCloseTo(p.velMinMs, 9);
  });
});
