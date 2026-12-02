import { describe, expect, it } from 'vitest';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

// Dois trechos: plano + rampa de 10 % (0–40 m) e, após uma lacuna de 5 m, um trecho em descida.
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [20, 100],
      [40, 102],
    ],
  },
  {
    vertices: [
      [45, 103],
      [55, 101],
    ],
  },
]);

describe('Perfil (perfil longitudinal z(x))', () => {
  it('interpola z(x) nos segmentos', () => {
    expect(perfil.z(0)).toBe(100);
    expect(perfil.z(10)).toBe(100);
    expect(perfil.z(30)).toBeCloseTo(101);
    expect(perfil.z(40)).toBe(102);
    expect(perfil.z(50)).toBeCloseTo(102);
  });

  it('retorna null em lacunas e fora dos limites', () => {
    expect(perfil.z(42)).toBeNull();
    expect(perfil.z(-1)).toBeNull();
    expect(perfil.z(56)).toBeNull();
    expect(perfil.emLacuna(42)).toBe(true);
    expect(perfil.emLacuna(10)).toBe(false);
  });

  it('calcula o greide do segmento (no vértice, o segmento à direita; no último, o anterior)', () => {
    expect(perfil.greide(10)).toBe(0);
    expect(perfil.greide(20)).toBeCloseTo(0.1);
    expect(perfil.greide(30)).toBeCloseTo(0.1);
    expect(perfil.greide(40)).toBeCloseTo(0.1);
    expect(perfil.greide(50)).toBeCloseTo(-0.2);
    expect(perfil.greide(42)).toBeNull();
  });

  it('identifica o trecho de um x', () => {
    expect(perfil.trechoDe(5)).toBe(0);
    expect(perfil.trechoDe(45)).toBe(1);
    expect(perfil.trechoDe(43)).toBe(-1);
  });

  it('lista as lacunas entre trechos', () => {
    expect(perfil.lacunas()).toEqual([{ x0: 40, x1: 45 }]);
  });

  it('expõe os limites do perfil', () => {
    expect(perfil.xMin).toBe(0);
    expect(perfil.xMax).toBe(55);
  });

  it('maxZ(a, b) usa extremos e vértices internos, ignorando lacunas', () => {
    expect(perfil.maxZ(0, 10)).toBe(100);
    expect(perfil.maxZ(10, 30)).toBeCloseTo(101);
    expect(perfil.maxZ(30, 50)).toBe(103);
    expect(perfil.maxZ(50, 30)).toBe(103);
    expect(perfil.maxZ(41, 44)).toBeNull();
  });

  it('rejeita perfis inválidos', () => {
    expect(() => new Perfil([])).toThrow();
    expect(() => new Perfil([{ vertices: [[0, 0]] }])).toThrow();
    expect(
      () =>
        new Perfil([
          {
            vertices: [
              [0, 0],
              [0, 1],
            ],
          },
        ]),
    ).toThrow();
    expect(
      () =>
        new Perfil([
          {
            vertices: [
              [0, 0],
              [10, 0],
            ],
          },
          {
            vertices: [
              [5, 0],
              [20, 0],
            ],
          },
        ]),
    ).toThrow();
  });
});
