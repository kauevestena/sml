import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/mapa.json' with { type: 'json' };
import { arestasReveladas, carregarMapa, idAresta, caminho } from '../../../../src/domain/mapa/grafo.ts';
import {
  alvoDeToque,
  arestasNovas,
  comprimento,
  piquetesDoCaminho,
  pontoNoCaminho,
  seguirAdiante,
  trechoAte,
} from '../../../../src/domain/mapa/movimento.ts';

const mapa = carregarMapa(arquivo);
const tudo = mapa.arestas.map((a) => idAresta(a.de, a.para));
const com = (...ids: string[]) => ids.map((i) => idAresta(...(i.split('>') as [string, string])));

describe('trajeto no caminho (US1.2)', () => {
  const reta = [
    [0, 0],
    [30, 40],
  ] as const;
  const dobra = [
    [0, 0],
    [10, 0],
    [10, 10],
  ] as const;

  it('comprimento soma os trechos', () => {
    expect(comprimento(reta)).toBe(50);
    expect(comprimento(dobra)).toBe(20);
    expect(comprimento([[5, 5]])).toBe(0);
  });

  it('pontoNoCaminho anda pelo trajeto e para nas pontas', () => {
    expect(pontoNoCaminho(reta, 25)).toEqual({ x: 15, y: 20, dx: 0.6, dy: 0.8 });
    expect(pontoNoCaminho(dobra, 15)).toMatchObject({ x: 10, y: 5, dx: 0, dy: 1 });
    expect(pontoNoCaminho(reta, -3)).toMatchObject({ x: 0, y: 0 });
    expect(pontoNoCaminho(reta, 999)).toMatchObject({ x: 30, y: 40 });
  });

  it('o caminho do mapa real tem comprimento positivo', () => {
    expect(comprimento(caminho(mapa, 'base', '1-1'))).toBe(48);
  });
});

describe('nó de passagem não para (research §3)', () => {
  it('segue em frente se há um único caminho adiante', () => {
    expect(seguirAdiante(mapa, tudo, 'ponte', '1-5')).toBe('2-1');
    expect(seguirAdiante(mapa, tudo, 'ponte', '2-1')).toBe('1-5');
  });

  it('não segue em nó de fase, base ou sem caminho adiante', () => {
    expect(seguirAdiante(mapa, tudo, '1-2', '1-1')).toBeNull();
    expect(seguirAdiante(mapa, tudo, 'base', null)).toBeNull();
    // Ponte com só um lado revelado: nada adiante.
    expect(seguirAdiante(mapa, com('1-5>ponte'), 'ponte', '1-5')).toBeNull();
  });
});

describe('toque ou clique (edge case)', () => {
  const reveladas = arestasReveladas(mapa, {
    concluidas: ['1-1', '1-2'],
    saidas: ['1-1:final', '1-2:final'],
  });

  it('toque num vizinho desbloqueado manda andar até ele', () => {
    expect(alvoDeToque(mapa, reveladas, '1-2', 196, 72)).toEqual({ tipo: 'ir', no: '1-3' });
    expect(alvoDeToque(mapa, reveladas, '1-2', 202, 160)).toEqual({ tipo: 'ir', no: '1-4' });
  });

  it('toque no nó atual confirma', () => {
    expect(alvoDeToque(mapa, reveladas, '1-2', 133, 117)).toEqual({ tipo: 'confirmar', no: '1-2' });
  });

  it('toque longe de tudo, ou num nó não adjacente, não faz nada', () => {
    expect(alvoDeToque(mapa, reveladas, '1-2', 300, 20)).toBeNull();
    expect(alvoDeToque(mapa, reveladas, '1-2', 280, 112)).toBeNull(); // 1-5 ainda longe
    expect(alvoDeToque(mapa, reveladas, '1-2', 420, 128)).toBeNull(); // 2-1 oculto
  });
});

describe('revelação animada (US2.1, research §4)', () => {
  it('só as arestas reveladas que ainda não foram vistas animam', () => {
    const r = com('base>1-1', '1-1>1-2', '1-2>1-3');
    expect(arestasNovas(r, [])).toEqual(r);
    expect(arestasNovas(r, com('base>1-1', '1-1>1-2'))).toEqual(com('1-2>1-3'));
    expect(arestasNovas(r, r)).toEqual([]);
  });

  it('um piquete a cada 8 px, a partir do primeiro passo, sem passar da ponta', () => {
    const pts = [
      [0, 0],
      [20, 0],
    ] as const;
    expect(piquetesDoCaminho(pts, 8)).toEqual([
      { x: 8, y: 0 },
      { x: 16, y: 0 },
    ]);
    expect(piquetesDoCaminho([[0, 0]], 8)).toEqual([]);
  });
});

describe('trecho do caminho até uma distância (estrada sendo revelada, spec 008 US6)', () => {
  const pontos = [
    [0, 0],
    [10, 0],
    [10, 20],
  ] as const;

  it('corta no meio de um segmento e mantém os vértices anteriores', () => {
    expect(trechoAte(pontos, 15)).toEqual([
      [0, 0],
      [10, 0],
      [10, 5],
    ]);
  });

  it('distância zero ou negativa dá só o início; além do fim dá o caminho inteiro', () => {
    expect(trechoAte(pontos, 0)).toEqual([[0, 0]]);
    expect(trechoAte(pontos, -3)).toEqual([[0, 0]]);
    expect(trechoAte(pontos, 99)).toEqual(pontos.map((p) => [...p]));
  });

  it('caminho vazio continua vazio', () => {
    expect(trechoAte([], 5)).toEqual([]);
  });
});
