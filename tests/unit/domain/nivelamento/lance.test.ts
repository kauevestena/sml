import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { simularLance, type Lance, type PontoMudanca } from '../../../../src/domain/nivelamento/lance.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import {
  desnivelAcumuladoM,
  extensaoKm,
  paridadeOk,
  residuoIndiceMm,
  sigmaPropagadoMm,
} from '../../../../src/domain/nivelamento/secao.ts';
import { criarRng } from '../../../../src/domain/rng.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);
const exato = { ...regras, erro: { ...regras.erro, sigmaEstimativaMm: 0, sigmaPorMetroMm: 0 } };
const semErro = { colimacaoSeg: 0, indiceMm: [0, 0] as const };
const rampa = new Perfil([
  {
    vertices: [
      [0, 100],
      [400, 120],
    ],
  },
]);
const plano = new Perfil([
  {
    vertices: [
      [0, 100],
      [400, 100],
    ],
  },
]);

const pm = (
  perfil: Perfil,
  nome: string,
  x: number,
  miraId: 1 | 2,
  extra: Partial<PontoMudanca> = {},
): PontoMudanca => ({
  nome,
  x,
  cotaVerdadeiraM: perfil.z(x)!,
  miraId,
  inclinacaoGraus: 0,
  perturbacaoMm: 0,
  ...extra,
});

describe('lance (FR-006 a FR-008)', () => {
  it('sem erros: FM = linha de visada − cota da mira e Δh = ré − vante (Veiga p. 201)', () => {
    const l = simularLance(
      1,
      plano,
      50,
      pm(plano, 'RN-A', 10, 1),
      pm(plano, 'PM1', 90, 2),
      semErro,
      exato,
      criarRng(1),
    );
    expect(l.re.fmM).toBe(1.5);
    expect(l.vante.fmM).toBe(1.5);
    expect(l.re.fsM).toBe(1.7);
    expect(l.re.fiM).toBe(1.3);
    expect(l.re.distanciaM).toBe(40);
    expect(l.desnivelM).toBe(0);
    expect(l.difVisadasM).toBe(0);
    expect(l.alertas).toEqual([]);

    const s = simularLance(
      1,
      rampa,
      30,
      pm(rampa, 'RN-A', 10, 1),
      pm(rampa, 'PM1', 50, 2),
      semErro,
      exato,
      criarRng(1),
    );
    // Subida: a vante está 2 m acima, então Δh = ré − vante = 2,5 − 0,5 = +2 m.
    expect(s.desnivelM).toBeCloseTo(2, 9);
    expect(s.desnivelVerdadeiroM).toBeCloseTo(2, 9);
    expect(s.re.fmM).toBe(2.5);
    expect(s.vante.fmM).toBe(0.5);
  });

  it('colimação cancela com visadas iguais e sobra com visadas diferentes', () => {
    const inst = { colimacaoSeg: 10, indiceMm: [0, 0] as const };
    const igual = simularLance(
      1,
      plano,
      50,
      pm(plano, 'A', 10, 1),
      pm(plano, 'B', 90, 2),
      inst,
      exato,
      criarRng(1),
    );
    expect(igual.re.componentesErroMm.colimacao - igual.vante.componentesErroMm.colimacao).toBeCloseTo(0, 12);
    const diferente = simularLance(
      1,
      plano,
      51,
      pm(plano, 'A', 10, 1),
      pm(plano, 'B', 90, 2),
      inst,
      exato,
      criarRng(1),
    );
    expect(
      Math.abs(diferente.re.componentesErroMm.colimacao - diferente.vante.componentesErroMm.colimacao),
    ).toBeGreaterThan(0.09);
    expect(diferente.difVisadasM).toBe(2);
  });

  it('o erro de índice cancela com número par de lances (alternância das miras — Veiga eq. 12.8)', () => {
    const inst = { colimacaoSeg: 0, indiceMm: [1.5, -0.7] as const };
    const l1 = simularLance(
      1,
      plano,
      50,
      pm(plano, 'A', 10, 1),
      pm(plano, 'PM1', 90, 2),
      inst,
      exato,
      criarRng(1),
    );
    const l2 = simularLance(
      2,
      plano,
      130,
      pm(plano, 'PM1', 90, 2),
      pm(plano, 'B', 170, 1),
      inst,
      exato,
      criarRng(1),
    );
    expect(residuoIndiceMm([l1])).toBeCloseTo(2.2, 9);
    expect(residuoIndiceMm([l1, l2])).toBeCloseTo(0, 9);
    expect(paridadeOk([l1])).toBe(false);
    expect(paridadeOk([l1, l2])).toBe(true);
  });

  it('mira inclinada lê a mais e gera alerta; PM perturbado também', () => {
    const l = simularLance(
      1,
      plano,
      50,
      pm(plano, 'A', 10, 1),
      pm(plano, 'B', 90, 2, { inclinacaoGraus: 3, perturbacaoMm: 12 }),
      semErro,
      exato,
      criarRng(1),
    );
    expect(l.vante.fmM).toBeGreaterThan(1.5);
    expect(l.alertas).toContain('inclinada');
    expect(l.alertas).toContain('perturbado');
  });

  it('paridade por trechos geométricos entre lances trigonométricos (spec 003)', () => {
    const g = simularLance(
      1,
      plano,
      50,
      pm(plano, 'A', 10, 1),
      pm(plano, 'B', 90, 2),
      semErro,
      exato,
      criarRng(1),
    );
    const t = { ...g, tipo: 'trigonometrico' } as unknown as Lance;
    expect(paridadeOk([g, g, t, g])).toBe(false);
    expect(paridadeOk([g, g, t, g, g])).toBe(true);
    expect(paridadeOk([g, t, g])).toBe(false);
  });

  it('seção: desnível acumulado, extensão em km, σ propagado (FR-009)', () => {
    const rng = criarRng(3);
    const l1 = simularLance(
      1,
      rampa,
      30,
      pm(rampa, 'A', 10, 1),
      pm(rampa, 'PM1', 50, 2),
      semErro,
      regras,
      rng,
    );
    const l2 = simularLance(
      2,
      rampa,
      70,
      pm(rampa, 'PM1', 50, 2),
      pm(rampa, 'B', 90, 1),
      semErro,
      regras,
      rng,
    );
    expect(desnivelAcumuladoM([l1, l2])).toBeCloseTo(4, 2);
    expect(extensaoKm([l1, l2])).toBeCloseTo(0.08, 2);
    expect(sigmaPropagadoMm([l1, l2], regras)).toBeGreaterThan(0.5);
    expect(desnivelAcumuladoM([])).toBe(0);
    expect(sigmaPropagadoMm([], regras)).toBe(0);
  });
});
