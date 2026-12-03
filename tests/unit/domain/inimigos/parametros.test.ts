import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/bestiario.json' with { type: 'json' };
import esquema from '../../../../specs/005-inimigos-epi/contracts/bestiario.schema.json' with { type: 'json' };
import {
  carregarBestiario,
  ErroBestiario,
  TIPOS_CRIATURA,
} from '../../../../src/domain/inimigos/parametros.ts';

interface Arquivo {
  criaturas: Record<string, Record<string, unknown>>;
  epi: Record<string, unknown>;
}
const copia = (): Arquivo => structuredClone(arquivo) as unknown as Arquivo;

describe('bestiario.json × esquema (005)', () => {
  const validar = new Ajv2020({ allErrors: true, strict: false }).compile(esquema);

  it('o arquivo do jogo é válido no esquema e cobre todos os tipos de criatura', () => {
    expect(validar(arquivo), JSON.stringify(validar.errors)).toBe(true);
    for (const tipo of TIPOS_CRIATURA) expect(arquivo.criaturas).toHaveProperty(tipo);
  });

  it('o esquema recusa duração/velocidade zero ou negativa', () => {
    const d = copia();
    d.criaturas.tatu!.enroladoS = 0;
    expect(validar(d)).toBe(false);
    const e = copia();
    e.epi.invulneravelS = -1;
    expect(validar(e)).toBe(false);
  });

  it('o esquema recusa criatura ausente', () => {
    const d = copia();
    delete d.criaturas.mula;
    expect(validar(d)).toBe(false);
  });
});

describe('carregarBestiario (validação estrita)', () => {
  it.each([
    ['nulo', null],
    ['texto', 'x'],
  ])('recusa arquivo inválido: %s', (_nome, dado) => {
    expect(() => carregarBestiario(dado)).toThrow(ErroBestiario);
  });

  it.each([
    ['tatu', 'enroladoS', 0],
    ['tatu', 'velocidadeMS', 0],
    ['tatu', 'rolarS', -1],
    ['queroquero', 'rasanteS', 0],
    ['boitata', 'velocidadeMS', 0],
    ['mula', 'velocidadeMS', 0],
    ['mula', 'pausaS', 0],
    ['epi', 'invulneravelS', 0],
    ['epi', 'repelenteS', 0],
  ])('recusa %s.%s = %s', (grupo, campo, valor) => {
    const d = copia();
    (grupo === 'epi' ? d.epi : d.criaturas[grupo]!)[campo] = valor;
    expect(() => carregarBestiario(d)).toThrow(new RegExp(`${grupo}\\.${campo}`));
  });

  it('exige número inteiro ≥ 1 de investidas da Mula', () => {
    const d = copia();
    d.criaturas.mula!.investidas = 0;
    expect(() => carregarBestiario(d)).toThrow(/mula\.investidas/);
    d.criaturas.mula!.investidas = 2.5;
    expect(() => carregarBestiario(d)).toThrow(/mula\.investidas/);
  });

  it('aceita o formigueiro sem largura (a trilha define o alcance)', () => {
    expect(carregarBestiario(arquivo).criaturas.formigueiro.largura).toBe(0);
  });

  it('carrega Boitatá e Mula-sem-cabeça', () => {
    const p = carregarBestiario(arquivo);
    expect(p.criaturas.boitata.amplitudeM).toBeGreaterThan(0);
    expect(p.criaturas.mula.investidas).toBe(3);
    expect(p.epi.gracaChuteS).toBeGreaterThan(0);
  });
});
