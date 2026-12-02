import { describe, expect, it } from 'vitest';
import arquivoRegras from '../../../../public/data/regras.json' with { type: 'json' };
import arquivoModos from '../../../../public/data/modos.json' with { type: 'json' };
import { carregarFase } from '../../../../src/domain/fase/carregarFase.ts';
import { carregarParametrosModos } from '../../../../src/domain/modos/modos.ts';
import { corridaReferencia, margemMaxima } from '../../../../src/domain/modos/referencia.ts';
import { carregarRegras, resolverRegras } from '../../../../src/domain/nivelamento/regras.ts';

const regras = carregarRegras(arquivoRegras);
const modos = carregarParametrosModos(arquivoModos);
const V = (2.25 * 60) / 16; // correr: px/quadro → m/s

const plana = carregarFase({
  versaoEsquema: 1,
  id: 'plana',
  mundo: 0,
  nome: { 'pt-BR': 'Plana', en: 'Flat' },
  regras: { visadaMaxM: 40 },
  perfil: {
    trechos: [
      {
        vertices: [
          [0, 100],
          [400, 100],
        ],
      },
    ],
  },
  rns: [
    { id: 'RN-A', x: 10, cota: 100, tipo: 'inicial' },
    { id: 'RN-M', x: 170, cota: 100, tipo: 'intermediaria' },
    { id: 'RN-B', x: 380, cota: 100, tipo: 'final' },
  ],
  inicio: { xRomario: 13 },
  limites: { xMin: 0, xMax: 400, zQueda: 90 },
});
const regrasPlana = resolverRegras(regras, plana.def.regras);
const correr = (gracaS: number, velocidadeMS: number, fase = plana, r = regrasPlana) =>
  corridaReferencia({ fase, regras: r, colapso: { gracaS, velocidadeMS }, vCorrerMS: V, margemAlvo: 0.2 });

describe('corrida de referência — "fantasma" calculado (SC-002, research §10)', () => {
  it('chega à RN final passando pela intermediária, com eventos em ordem', () => {
    const r = correr(4, 3.5);
    expect(r.secoes).toBe(2);
    expect(r.lances).toBeGreaterThanOrEqual(4);
    expect(r.eventos).toHaveLength(r.lances);
    for (let i = 1; i < r.eventos.length; i++)
      expect(r.eventos[i]!.tEvento).toBeGreaterThan(r.eventos[i - 1]!.tEvento);
    expect(r.tempoS).toBeGreaterThan(r.eventos.at(-1)!.tEvento);
    expect(r.margem).toBeCloseTo(Math.min(...r.eventos.map((e) => e.tFrente / e.tEvento)) - 1, 9);
  });

  it('a margem cai quando a frente fica mais rápida ou a graça mais curta', () => {
    const maxima = (gracaS: number, velocidadeMS: number) =>
      margemMaxima({ fase: plana, regras: regrasPlana, colapso: { gracaS, velocidadeMS }, vCorrerMS: V })
        .margem;
    const facil = maxima(8, 2);
    const medio = maxima(5, 3);
    const dificil = maxima(4, 3.5);
    expect(facil).toBeGreaterThan(medio);
    expect(medio).toBeGreaterThan(dificil);
    expect(dificil).toBeGreaterThan(0.2);
    expect(correr(0, 50).margem).toBeLessThan(0);
  });

  it('cumpre a margem pedida quando dá: a vante mais distante que ainda deixa 20 % de folga', () => {
    const r = correr(4, 3.5);
    expect(r.margem).toBeGreaterThanOrEqual(0.2);
  });

  it('atravessa abismo pelo trigonométrico (teste-003)', async () => {
    const def = (await import('../../../../public/data/fases/teste-003.json', { with: { type: 'json' } }))
      .default;
    const fase = carregarFase(def);
    const d = modos.dificuldades.dificil;
    const r = correr(d.gracaS, d.velocidadeMS, fase, resolverRegras(regras, fase.def.regras));
    expect(r.trigonometricos).toBe(1);
    expect(Number.isFinite(r.margem)).toBe(true);
  });
});
