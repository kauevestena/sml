import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/regras.json' with { type: 'json' };
import { simularLanceTrig } from '../../../../src/domain/nivelamento/trigonometrico.ts';
import {
  colunasCaderneta,
  COLUNAS_CADERNETA,
  FORMATO_EN,
  FORMATO_PT,
  linhasCaderneta,
  paraCsv,
} from '../../../../src/domain/nivelamento/caderneta.ts';
import { simularLance, type PontoMudanca } from '../../../../src/domain/nivelamento/lance.ts';
import { carregarRegras } from '../../../../src/domain/nivelamento/regras.ts';
import { criarRng } from '../../../../src/domain/rng.ts';
import { Perfil } from '../../../../src/domain/terreno/perfil.ts';

const regras = carregarRegras(arquivo);
const exato = { ...regras, erro: { ...regras.erro, sigmaEstimativaMm: 0, sigmaPorMetroMm: 0 } };
const rampa = new Perfil([
  {
    vertices: [
      [0, 100],
      [400, 120],
    ],
  },
]);
const pm = (nome: string, x: number, miraId: 1 | 2): PontoMudanca => ({
  nome,
  x,
  cotaVerdadeiraM: rampa.z(x)!,
  miraId,
  inclinacaoGraus: 0,
  perturbacaoMm: 0,
});
const inst = { colimacaoSeg: 0, indiceMm: [0, 0] as const };
const lances = [
  simularLance(1, rampa, 30, pm('RN-A', 10, 1), pm('PM1', 50, 2), inst, exato, criarRng(1)),
  simularLance(2, rampa, 70, pm('PM1', 50, 2), pm('RN-B', 90, 1), inst, exato, criarRng(1)),
];

describe('caderneta (FR-012, SC-006)', () => {
  it('uma linha por lance, com cota acumulada a partir da RN inicial', () => {
    const linhas = linhasCaderneta(100.5, lances);
    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toMatchObject({ ponto: 'RN-A → PM1', distReM: 20, fmRe: 2.5, fmV: 0.5, desnivelM: 2 });
    expect(linhas[0]!.cotaM).toBeCloseTo(102.5, 9);
    expect(linhas[1]!.cotaM).toBeCloseTo(104.5, 9);
  });

  it('CSV em PT-BR usa ";" e vírgula decimal; em EN, "," e ponto', () => {
    const linhas = linhasCaderneta(100.5, lances);
    const cab = COLUNAS_CADERNETA.map((c) => c);
    const pt = paraCsv(linhas, cab, FORMATO_PT).split('\r\n');
    expect(pt[0]).toBe(cab.join(';'));
    expect(pt[1]).toContain('2,500');
    expect(pt[1]!.split(';')).toHaveLength(cab.length);
    const en = paraCsv(linhas, cab, FORMATO_EN).split('\r\n');
    expect(en[1]).toContain('2.500');
    expect(en[1]!.split(',')).toHaveLength(cab.length);
  });

  it('protege campos com separador ou aspas', () => {
    const linhas = linhasCaderneta(100.5, lances).map((l) => ({ ...l, ponto: 'A; "B"' }));
    const csv = paraCsv(linhas, [...COLUNAS_CADERNETA], FORMATO_PT);
    expect(csv.split('\r\n')[1]!.startsWith('"A; ""B"""')).toBe(true);
  });
});

describe('caderneta: formatação', () => {
  it('não escreve "-0,0" para zero negativo', () => {
    const [linha] = linhasCaderneta(100.5, lances);
    const csv = paraCsv([{ ...linha!, verifReMm: -0.0001 }], [...COLUNAS_CADERNETA], FORMATO_PT);
    expect(csv).not.toContain('-0,0');
  });
});

describe('caderneta com lance trigonométrico (spec 003 US3)', () => {
  it('linha própria com Di, Z em ° ′ ″, hi, hs e correção; colunas extras no CSV', () => {
    const trig = simularLanceTrig(
      3,
      { nome: 'RN-B', x: 90, cotaVerdadeiraM: rampa.z(90)! },
      { nome: 'PM3', x: 120, cotaVerdadeiraM: rampa.z(120)! },
      regras,
      criarRng(2),
    );
    const linhas = linhasCaderneta(100.5, [...lances, trig]);
    expect(linhas[2]).toMatchObject({
      tipo: 'trigonometrico',
      ponto: 'RN-B → PM3',
      fmRe: null,
      hiM: 1.5,
      hsM: 1.6,
    });
    expect(linhas[2]!.zDms).toMatch(/^\d+°\d{2}′\d{2}″$/);
    expect(linhas[2]!.distVM).toBeCloseTo(30, 1);
    const colunas = colunasCaderneta(linhas);
    expect(colunas).toContain('Di_m');
    expect(colunasCaderneta(linhasCaderneta(100.5, lances))).not.toContain('Di_m');
    const csv = paraCsv(linhas, colunas, FORMATO_PT).split('\r\n');
    expect(csv[3]!.split(';')).toHaveLength(colunas.length);
    expect(csv[3]).toContain('°');
    expect(csv[1]!.split(';')).toHaveLength(colunas.length);
  });
});
