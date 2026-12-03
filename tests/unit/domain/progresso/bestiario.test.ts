import { describe, expect, it } from 'vitest';
import { lerBestiario, registrarEncontros } from '../../../../src/domain/progresso/bestiario.ts';

describe('bestiário (FR-009)', () => {
  it('lê de forma tolerante e registra só tipos novos e conhecidos', () => {
    expect(lerBestiario(null)).toEqual({ versao: 1, encontradas: [] });
    expect(lerBestiario('{x')).toEqual({ versao: 1, encontradas: [] });
    expect(lerBestiario(JSON.stringify({ versao: 1, encontradas: ['tatu', 'dragao', 'tatu'] }))).toEqual({
      versao: 1,
      encontradas: ['tatu'],
    });
    const r = registrarEncontros({ versao: 1, encontradas: ['tatu'] }, ['tatu', 'saci']);
    expect(r).toEqual({ registro: { versao: 1, encontradas: ['tatu', 'saci'] }, novos: ['saci'] });
    expect(registrarEncontros(r.registro, ['saci']).novos).toEqual([]);
  });
});
