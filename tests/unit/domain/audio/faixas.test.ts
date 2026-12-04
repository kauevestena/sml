import { readdirSync, readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import esquema from '../../../../specs/008-identidade-visual-audio/contracts/musica.schema.json' with { type: 'json' };
import esquemaEfeitos from '../../../../specs/008-identidade-visual-audio/contracts/efeitos.schema.json' with { type: 'json' };
import { carregarEfeitos } from '../../../../src/domain/audio/efeitos.ts';
import { carregarPartitura, USOS, type Partitura } from '../../../../src/domain/audio/partitura.ts';
import { expandir } from '../../../../src/domain/audio/sequenciador.ts';

const DIR = 'public/data/musica';
const ler = (nome: string): unknown => JSON.parse(readFileSync(`${DIR}/${nome}`, 'utf8'));
const arquivos = readdirSync(DIR).filter((a) => a.endsWith('.json') && a !== 'efeitos.json');
const ajv = new Ajv2020({ allErrors: true, strict: false });

describe('faixas do jogo (spec 008, FR-013)', () => {
  const faixas: Partitura[] = arquivos.map((a) => carregarPartitura(ler(a)));

  it.each(arquivos)('%s passa no esquema e no carregador', (a) => {
    const valido = ajv.compile(esquema);
    expect(valido(ler(a)), JSON.stringify(valido.errors)).toBe(true);
  });

  it('há ao menos uma faixa para cada uso', () => {
    for (const uso of USOS)
      expect(
        faixas.some((f) => f.uso === uso),
        uso,
      ).toBe(true);
  });

  it('ids únicos e coincidem com o nome do arquivo', () => {
    expect(new Set(faixas.map((f) => f.id)).size).toBe(faixas.length);
    expect(arquivos.map((a) => a.replace('.json', '')).sort()).toEqual(faixas.map((f) => f.id).sort());
  });

  it('faixas de fundo fazem laço; vitória e derrota não', () => {
    for (const f of faixas) expect(f.laco, f.id).toBe(!['vitoria', 'derrota'].includes(f.uso));
  });

  it('a viola caipira está presente em todas as faixas (identidade da trilha)', () => {
    for (const f of faixas)
      expect(
        f.vozes.some((v) => v.instrumento === 'viola'),
        f.id,
      ).toBe(true);
  });

  it('as faixas de fundo cabem em poucos KB e a volta completa soa por todo o compasso', () => {
    for (const a of arquivos) expect(readFileSync(`${DIR}/${a}`).length).toBeLessThan(20_000);
    for (const f of faixas.filter((x) => x.laco)) {
      const ev = expandir(f, { transposicao: 0, semente: 1, volta: 0 });
      const duracao = (f.compasso * f.compassos * 60) / f.andamento;
      expect(ev.length, f.id).toBeGreaterThan(50);
      // Sem silêncios longos (> 1,5 s) dentro da volta: o laço não "morre" no meio.
      const fins = ev.map((e) => e.tS).sort((x, y) => x - y);
      for (let i = 1; i < fins.length; i++) expect(fins[i]! - fins[i - 1]!, f.id).toBeLessThan(1.5);
      expect(fins.at(-1)!).toBeLessThanOrEqual(duracao);
    }
  });
});

describe('efeitos.json', () => {
  it('passa no esquema e no carregador, cobrindo FR-016', () => {
    const bruto = ler('efeitos.json');
    const valido = ajv.compile(esquemaEfeitos);
    expect(valido(bruto), JSON.stringify(valido.errors)).toBe(true);
    const e = carregarEfeitos(bruto);
    for (const nome of ['instalar', 'recusada', 'pisao', 'piquete', 'fita', 'secao', 'conclusao'])
      expect(e[nome], nome).toBeDefined();
  });
});
