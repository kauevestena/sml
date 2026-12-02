import { describe, expect, it } from 'vitest';
import { converterTiled, type MapaTiled } from '../../scripts/tiled-para-fase.ts';
import { carregarFase } from '../../src/domain/fase/carregarFase.ts';

const mapa: MapaTiled = {
  properties: [
    { name: 'id', value: 'teste-900' },
    { name: 'nomePt', value: 'Mini' },
    { name: 'nomeEn', value: 'Mini' },
    { name: 'zReferencia', value: 110 },
  ],
  layers: [
    {
      name: 'perfil',
      type: 'objectgroup',
      objects: [
        {
          x: 0,
          y: 160,
          polyline: [
            { x: 0, y: 0 },
            { x: 320, y: 0 },
            { x: 480, y: -16 },
          ],
        },
        {
          x: 560,
          y: 144,
          polyline: [
            { x: 0, y: 0 },
            { x: 320, y: 0 },
          ],
        },
      ],
    },
    {
      name: 'plataformas',
      type: 'objectgroup',
      objects: [
        { x: 640, y: 112, width: 64, height: 8, properties: [{ name: 'tipo', value: 'atravessavel' }] },
      ],
    },
    {
      name: 'marcadores',
      type: 'objectgroup',
      objects: [
        { name: 'inicio', x: 48, y: 160, point: true },
        { name: 'RN-1', x: 32, y: 160, point: true, properties: [{ name: 'tipo', value: 'inicial' }] },
        { name: 'RN-2', x: 800, y: 144, point: true, properties: [{ name: 'tipo', value: 'final' }] },
      ],
    },
    {
      name: 'entidades',
      type: 'objectgroup',
      objects: [
        { name: 'tatu-bola', x: 160, y: 160, point: true },
        {
          name: 'caixa',
          x: 240,
          y: 160,
          point: true,
          properties: [{ name: 'epi', value: 'perneira' }],
        },
      ],
    },
  ],
};

describe('conversor Tiled → fase', () => {
  it('gera uma fase que passa no carregador, com abismos nas lacunas e cotas das RNs do perfil', () => {
    const fase = converterTiled(mapa);
    expect(fase.perfil.trechos[0]!.vertices).toEqual([
      [0, 100],
      [20, 100],
      [30, 101],
    ]);
    expect(fase.abismos).toEqual([{ id: 'abismo-1', x0: 30, x1: 35 }]);
    expect(fase.rns.map((r) => r.cota)).toEqual([100, 101]);
    expect(fase.plataformas[0]).toMatchObject({
      x: 40,
      zTopo: 103,
      largura: 4,
      altura: 0.5,
      tipo: 'atravessavel',
    });
    expect(fase.inicio.xRomario).toBe(3);
    expect(fase.entidades).toEqual([
      { tipo: 'tatu-bola', x: 10 },
      { tipo: 'caixa', x: 15, props: { epi: 'perneira' } },
    ]);
    expect(() => carregarFase(fase)).not.toThrow();
  });

  it('rejeita RN fora do terreno', () => {
    const ruim = structuredClone(mapa);
    ruim.layers[2]!.objects![1]!.x = 31 * 16;
    expect(() => converterTiled(ruim)).toThrow(/fora do terreno/);
  });
});
