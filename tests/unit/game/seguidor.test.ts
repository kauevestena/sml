import { describe, expect, it } from 'vitest';
import { SEGUIDOR_PADRAO, seguirAlvo, type EstadoSeguidor } from '../../../src/game/render/seguidor.ts';

const novo = (x = 0): EstadoSeguidor => ({ x, v: 0, andando: false });

describe('seguirAlvo (auxiliar acompanhando o topógrafo)', () => {
  it('chega ao alvo e para, sem ultrapassar', () => {
    const s = novo();
    let maxX = 0;
    for (let i = 0; i < 300; i++) {
      seguirAlvo(s, 100, 1);
      maxX = Math.max(maxX, s.x);
    }
    expect(s.x).toBeCloseTo(100, 0);
    expect(s.andando).toBe(false);
    expect(s.v).toBe(0);
    expect(maxX).toBeLessThanOrEqual(100 + SEGUIDOR_PADRAO.pararPx);
  });

  it('acelera e freia aos poucos (sem trancos)', () => {
    const s = novo();
    let vAnterior = 0;
    for (let i = 0; i < 200; i++) {
      seguirAlvo(s, 200, 1);
      expect(Math.abs(s.v - vAnterior)).toBeLessThanOrEqual(SEGUIDOR_PADRAO.aceleracao + 1e-9);
      expect(Math.abs(s.v)).toBeLessThanOrEqual(SEGUIDOR_PADRAO.velMax);
      vAnterior = s.v;
    }
  });

  it('não liga e desliga com o alvo mexendo pouco (zona morta)', () => {
    const s = novo(100);
    for (let i = 0; i < 60; i++) seguirAlvo(s, 100 + (i % 2 ? 3 : -3), 1);
    expect(s.x).toBe(100);
    expect(s.andando).toBe(false);
  });

  it('acompanha um alvo na disparada sem ficar para trás', () => {
    const s = novo(-26);
    let alvo = 0;
    for (let i = 0; i < 600; i++) {
      alvo += 3;
      seguirAlvo(s, alvo, 1);
    }
    expect(alvo - s.x).toBeLessThan(60);
  });

  it('o resultado independe da taxa de quadros (aprox.)', () => {
    const a = novo();
    const b = novo();
    for (let i = 0; i < 120; i++) seguirAlvo(a, 80, 1);
    for (let i = 0; i < 288; i++) seguirAlvo(b, 80, 60 / 144);
    expect(Math.abs(a.x - b.x)).toBeLessThan(2);
  });
});
