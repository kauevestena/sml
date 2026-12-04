import { describe, expect, it } from 'vitest';
import { acordeCebolao, cordasDoCurso, rasquear, CEBOLAO_RE } from '../../../../src/domain/audio/viola.ts';

describe('viola caipira (spec 008, FR-012)', () => {
  it('afinação cebolão em Ré: cinco cursos formando o acorde de Ré maior', () => {
    expect(CEBOLAO_RE).toEqual([57, 62, 66, 69, 74]);
    const classes = new Set(CEBOLAO_RE.map((m) => m % 12));
    expect([...classes].sort((a, b) => a - b)).toEqual([2, 6, 9]); // D, F#, A
  });

  it('acordes por pestana: maior sobe tudo; menor abaixa a terça', () => {
    expect(acordeCebolao(0, 'M')).toEqual([57, 62, 66, 69, 74]);
    expect(acordeCebolao(5, 'M')).toEqual([62, 67, 71, 74, 79]); // Sol maior
    expect(acordeCebolao(0, 'm')).toEqual([57, 62, 65, 69, 74]); // Ré menor
  });

  it('cursos graves em oitava e agudos em uníssono, com dessintonia pequena e oposta', () => {
    const grave = cordasDoCurso(0, 57);
    expect(grave).toHaveLength(2);
    expect(grave[0]!.midi).toBe(57);
    expect(grave[1]!.midi).toBe(69);
    const agudo = cordasDoCurso(4, 74);
    expect(agudo.map((c) => c.midi)).toEqual([74, 74]);
    expect(agudo[0]!.cents).toBe(-agudo[1]!.cents);
    expect(Math.abs(agudo[0]!.cents)).toBeGreaterThan(0);
    expect(Math.abs(agudo[0]!.cents)).toBeLessThanOrEqual(8);
  });

  it('rasqueado escalona os cursos: para baixo do grave ao agudo, para cima ao contrário', () => {
    const acorde = acordeCebolao(0, 'M');
    const baixo = rasquear(acorde, 'baixo', 0.04);
    expect(baixo.map((n) => n.midi)).toEqual(acorde);
    expect(baixo[0]!.atrasoS).toBe(0);
    expect(baixo.at(-1)!.atrasoS).toBeCloseTo(0.04, 9);
    const cima = rasquear(acorde, 'cima', 0.04);
    expect(cima.map((n) => n.midi)).toEqual([...acorde].reverse());
    expect(cima.map((n) => n.atrasoS)).toEqual(baixo.map((n) => n.atrasoS));
  });
});
