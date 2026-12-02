import { describe, expect, it } from 'vitest';
import { coletarPiquetes, entidadesAtivas, piquetesDaFase } from '../../../../src/domain/fase/piquetes.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [50, 100],
    ],
  },
  {
    vertices: [
      [60, 102],
      [100, 102],
    ],
  },
]);
const entidades = [
  { tipo: 'piquete', x: 10 },
  { tipo: 'tatu-bola', x: 20 },
  { tipo: 'piquete', x: 30, z: 103 },
  { tipo: 'caixa', x: 40 },
  { tipo: 'piquete', x: 55 },
  { tipo: 'piquete', x: 70 },
];

describe('piquetes coletáveis (US4.3; antecipado da 005 FR-008)', () => {
  it('lista os piquetes com id estável (índice na lista de entidades); sem z, ficam 0,8 m acima do chão; sobre lacuna sem z, ficam de fora', () => {
    expect(piquetesDaFase(entidades, perfil)).toEqual([
      { id: 'piquete-0', x: 10, z: 100.8 },
      { id: 'piquete-2', x: 30, z: 103 },
      { id: 'piquete-5', x: 70, z: 102.8 },
    ]);
  });

  it('coleta os que tocam o corpo de Romário e ainda não foram coletados', () => {
    const lista = piquetesDaFase(entidades, perfil);
    expect(coletarPiquetes(lista, new Set(), 10.5, 100)).toEqual(['piquete-0']);
    expect(coletarPiquetes(lista, new Set(['piquete-0']), 10.5, 100)).toEqual([]);
    expect(coletarPiquetes(lista, new Set(), 11, 100)).toEqual([]);
    // Pulando: o piquete alto (z = 103) é pego com o pé a 101,5 m.
    expect(coletarPiquetes(lista, new Set(), 30, 101.5)).toEqual(['piquete-2']);
    expect(coletarPiquetes(lista, new Set(), 30, 100)).toEqual([]);
  });
});

describe('entidades ativas por dificuldade (FR-005; 005 FR-006)', () => {
  it('sem inimigos ficam só os piquetes; com inimigos, tudo', () => {
    expect(entidadesAtivas(entidades, { inimigos: false }).map((e) => e.tipo)).toEqual([
      'piquete',
      'piquete',
      'piquete',
      'piquete',
    ]);
    expect(entidadesAtivas(entidades, { inimigos: true })).toHaveLength(entidades.length);
  });
});
