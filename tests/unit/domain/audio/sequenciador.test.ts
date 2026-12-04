import { describe, expect, it } from 'vitest';
import { carregarPartitura, type Partitura } from '../../../../src/domain/audio/partitura.ts';
import { Sequenciador, expandir } from '../../../../src/domain/audio/sequenciador.ts';

const partitura = (extra: Record<string, unknown> = {}): Partitura =>
  carregarPartitura({
    versaoEsquema: 1,
    id: 't',
    tipo: 'jogo',
    titulo: { 'pt-BR': 'T', en: 'T' },
    uso: 'fase1',
    ritmo: 'baiao',
    andamento: 120, // 0,5 s por tempo
    compasso: 4,
    compassos: 2, // 8 tempos = 4 s
    laco: true,
    tonica: 62,
    escala: 'maior',
    vozes: [
      {
        instrumento: 'triangulo',
        ganho: 0.5,
        notas: [
          [0, 1, 50],
          [4, 1, 52],
        ],
      },
      { instrumento: 'pulso', ganho: 0.4, duty: 0.25, notas: [[2, 0.5, 74]] },
    ],
    ...extra,
  });

describe('expansão da partitura (spec 008, FR-014)', () => {
  it('converte tempos em segundos conforme o andamento', () => {
    const ev = expandir(partitura(), { transposicao: 0, semente: 1, volta: 0 });
    const tri = ev.filter((e) => e.instrumento === 'triangulo');
    expect(tri.map((e) => e.tS)).toEqual([0, 2].map((t) => expect.closeTo(t, 1)));
    expect(tri[0]!.durS).toBeCloseTo(0.5, 6);
    expect(tri[0]!.hz).toBeCloseTo(146.83, 1); // D3
  });

  it('transposição desloca todas as alturas em semitons', () => {
    const a = expandir(partitura(), { transposicao: 0, semente: 1, volta: 0 });
    const b = expandir(partitura(), { transposicao: 2, semente: 1, volta: 0 });
    expect(b[0]!.hz / a[0]!.hz).toBeCloseTo(2 ** (2 / 12), 6);
  });

  it('é determinístico: mesma semente, mesmos eventos; sementes distintas variam só o ganho e o instante', () => {
    const o = { transposicao: 0, volta: 0 };
    const x = expandir(partitura(), { ...o, semente: 5 });
    const y = expandir(partitura(), { ...o, semente: 5 });
    const z = expandir(partitura(), { ...o, semente: 6 });
    expect(y).toEqual(x);
    expect(z).not.toEqual(x);
    expect(z.map((e) => e.hz)).toEqual(x.map((e) => e.hz));
    for (const [i, e] of x.entries()) {
      expect(Math.abs(e.tS - z[i]!.tS)).toBeLessThanOrEqual(0.02);
      expect(Math.abs(e.ganho - z[i]!.ganho)).toBeLessThanOrEqual(0.2 * e.ganho + 1e-9);
    }
  });

  it('viola ponteada vira um par de cordas por nota; harmonia em terça acrescenta outro par abaixo', () => {
    const p = partitura({
      vozes: [{ instrumento: 'viola', ganho: 0.5, harmonia: 'terca', notas: [[0, 1, 78]] }],
    });
    const ev = expandir(p, { transposicao: 0, semente: 1, volta: 0 });
    expect(ev).toHaveLength(4);
    expect(ev.every((e) => e.instrumento === 'viola' && e.ataque === 'ponteado')).toBe(true);
    const hz = [...new Set(ev.map((e) => Math.round(e.hz)))].sort((a, b) => a - b);
    expect(hz).toEqual([Math.round(2 ** ((74 - 69) / 12) * 440), Math.round(2 ** ((78 - 69) / 12) * 440)]);
  });

  it('rasqueado gera uma corda dupla por curso, escalonadas no tempo', () => {
    const p = partitura({
      vozes: [{ instrumento: 'viola', ganho: 0.5, notas: [], rasqueados: [[1, 0.5, 0, 'M', 'baixo']] }],
    });
    const ev = expandir(p, { transposicao: 0, semente: 1, volta: 0 });
    expect(ev).toHaveLength(10);
    expect(ev.every((e) => e.ataque === 'rasqueado')).toBe(true);
    const tempos = [...new Set(ev.map((e) => e.tS))].sort((a, b) => a - b);
    expect(tempos).toHaveLength(5);
    expect(tempos[4]! - tempos[0]!).toBeGreaterThan(0.01);
    expect(tempos[4]! - tempos[0]!).toBeLessThan(0.08);
  });
});

describe('Sequenciador (laço, janela de agendamento)', () => {
  it('entrega cada evento uma vez, em ordem, sem pular nem repetir entre janelas', () => {
    const s = new Sequenciador(partitura(), { semente: 3, inicioS: 10 });
    const todos = [];
    for (let t = 10; t < 18; t += 0.37) todos.push(...s.coletar(Math.min(t + 0.37, 18)));
    const tri = todos.filter((e) => e.instrumento === 'triangulo').map((e) => e.tS);
    expect(tri).toHaveLength(4); // 2 por volta × 2 voltas em 8 s
    expect(tri[0]).toBeGreaterThanOrEqual(10);
    expect([...tri].sort((a, b) => a - b)).toEqual(tri);
  });

  it('laço sem emenda: a volta começa exatamente quando termina a anterior', () => {
    const s = new Sequenciador(partitura(), { semente: 3, inicioS: 0 });
    const ev = s.coletar(8.0001).filter((e) => e.instrumento === 'triangulo');
    const volta2 = ev.filter((e) => e.tS >= 4 - 0.03);
    expect(volta2[0]!.tS).toBeCloseTo(4, 1);
    expect(s.duracaoDaVoltaS).toBeCloseTo(4, 9);
  });

  it('sem laço termina e não entrega mais nada', () => {
    const s = new Sequenciador(partitura({ laco: false }), { semente: 3, inicioS: 0 });
    expect(s.terminou).toBe(false);
    s.coletar(100);
    expect(s.terminou).toBe(true);
    expect(s.coletar(200)).toEqual([]);
  });

  it('a variação por semente muda entre voltas mas é reprodutível', () => {
    const rodar = () => {
      const s = new Sequenciador(partitura(), { semente: 9, inicioS: 0 });
      return s.coletar(8.0001).filter((e) => e.instrumento === 'triangulo');
    };
    const a = rodar();
    expect(rodar()).toEqual(a);
    expect(a[0]!.ganho).not.toBe(a[2]!.ganho);
  });
});
