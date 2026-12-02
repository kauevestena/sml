import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { Levantamento, TOLERANCIA_RN_M } from '../../../../src/domain/nivelamento/levantamento.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);
const perfil = new Perfil([
  {
    vertices: [
      [0, 100],
      [500, 100],
    ],
  },
]);
const novo = (semente = 1) =>
  new Levantamento({
    terreno: { perfil, obstaculos: [], obstrucoes: [] },
    regras,
    rnInicial: { id: 'RN-A', x: 10, cota: 100 },
    rnFinal: { id: 'RN-B', x: 250, cota: 100 },
    semente,
    vCorrerPxQ: 2.25,
  });

describe('levantamento: ciclo do lance (US1, FR-001 a FR-003)', () => {
  it('começa com a Mira 1 de ré sobre a RN inicial e a Mira 2 na aljava', () => {
    const l = novo();
    expect(l.re).toMatchObject({ nome: 'RN-A', x: 10, miraId: 1 });
    expect(l.aljava).toBe(2);
    expect(l.lances).toHaveLength(0);
    expect(l.faixa.intervalos.length).toBeGreaterThan(0);
  });

  it('instala só no chão e na faixa; a vante vira ré e a mira antiga volta à aljava', () => {
    const l = novo();
    expect(l.instalar(60, 0, false)).toEqual({ ok: false, regra: 'noAr' });
    expect(l.instalar(300, 0, true)).toEqual({ ok: false, regra: 'alemDaRnFinal' });
    const r = l.instalar(90, 0, true);
    expect(r.ok).toBe(true);
    expect(l.lances).toHaveLength(1);
    expect(l.re).toMatchObject({ nome: 'PM1', x: 90, miraId: 2 });
    expect(l.aljava).toBe(1);
    expect(l.faixa.xRe).toBe(90);
    expect(Math.abs(l.desnivelAcumuladoM)).toBeLessThan(0.01);
    expect(l.cotaAtualM).toBeCloseTo(100 + l.desnivelAcumuladoM, 9);
  });

  it('fincar correndo inclina a mira', () => {
    const l = novo();
    const r = l.instalar(90, 2.25, true);
    expect(r.ok && r.lance.pontoVante.inclinacaoGraus).toBe(3);
  });

  it('fecha ao instalar sobre a RN final (com tolerância de posicionamento) e encerra', () => {
    const l = novo();
    l.instalar(90, 0, true);
    l.instalar(170, 0, true);
    const r = l.instalar(250 - TOLERANCIA_RN_M / 2, 0, true);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lance.pontoVante).toMatchObject({ nome: 'RN-B', x: 250 });
    expect(r.fechamento).not.toBeNull();
    expect(l.resultado?.situacao).toBe('aprovado');
    expect(l.resultado?.kKm).toBeCloseTo(0.24, 2);
    expect(l.instalar(260, 0, true)).toEqual({ ok: false, regra: 'encerrado' });
  });

  it('recomeça a seção na RN inicial (levantamento rejeitado — FR-017c)', () => {
    const l = novo();
    l.instalar(90, 0, true);
    l.reiniciarSecao();
    expect(l.lances).toHaveLength(0);
    expect(l.re).toMatchObject({ nome: 'RN-A', x: 10 });
    expect(l.tentativa).toBe(2);
    expect(l.resultado).toBeNull();
  });

  it('é determinístico com a mesma semente', () => {
    const a = novo(42);
    const b = novo(42);
    for (const x of [90, 170, 250]) {
      a.instalar(x, 0, true);
      b.instalar(x, 0, true);
    }
    expect(a.resultado).toEqual(b.resultado);
  });
});
