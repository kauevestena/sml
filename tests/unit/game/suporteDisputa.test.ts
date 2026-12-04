import { describe, expect, it } from 'vitest';
import { disputaSuportada } from '../../../src/game/disputa/suporte.ts';

describe('suporte da disputa (spec 009, FR-017)', () => {
  const consulta = (toqueSomente: boolean) => (q: string) => ({
    matches: toqueSomente && q === '(hover: none) and (pointer: coarse)',
  });

  it('aparelho só de toque (ponteiro grosso, sem hover) não oferece a disputa', () => {
    expect(disputaSuportada(consulta(true))).toBe(false);
  });

  it('computador, com ou sem tela de toque, oferece', () => {
    expect(disputaSuportada(consulta(false))).toBe(true);
  });

  it('sem matchMedia (ambiente sem navegador) não bloqueia', () => {
    expect(disputaSuportada(undefined)).toBe(true);
  });
});
