import { describe, expect, it } from 'vitest';
import { PassoFixo } from '../../../src/game/loop/passoFixo.ts';

describe('PassoFixo (FR-002)', () => {
  it('executa 1 passo a cada 1/60 s, independente da taxa de quadros da tela', () => {
    const laco = new PassoFixo();
    let passos = 0;
    // 120 Hz durante 1 s
    for (let i = 0; i < 120; i++) laco.avancar(1000 / 120, () => passos++);
    expect(passos).toBeGreaterThanOrEqual(59);
    expect(passos).toBeLessThanOrEqual(60);
  });

  it('limita a 5 sub-passos por quadro e descarta o atraso excedente', () => {
    const laco = new PassoFixo();
    let passos = 0;
    laco.avancar(2000, () => passos++);
    expect(passos).toBe(5);
    passos = 0;
    laco.avancar(1000 / 60, () => passos++);
    expect(passos).toBeLessThanOrEqual(2);
  });

  it('devolve o fator de interpolação e ignora delta negativo', () => {
    const laco = new PassoFixo();
    const alfa = laco.avancar(1000 / 120, () => undefined);
    expect(alfa).toBeCloseTo(0.5);
    expect(laco.avancar(-50, () => undefined)).toBeCloseTo(0.5);
    laco.reiniciar();
    expect(laco.avancar(0, () => undefined)).toBe(0);
  });
});
