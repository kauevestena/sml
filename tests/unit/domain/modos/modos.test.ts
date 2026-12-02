import { describe, expect, it } from 'vitest';
import arquivo from '../../../../public/data/modos.json' with { type: 'json' };
import {
  carregarParametrosModos,
  DIFICULDADES,
  ehDificuldade,
  ehModo,
  ErroModos,
  regrasDaPartida,
} from '../../../../src/domain/modos/modos.ts';

const p = carregarParametrosModos(arquivo);

describe('parâmetros dos modos (FR-003, FR-006)', () => {
  it('carrega o arquivo do jogo com os valores iniciais da spec', () => {
    expect(p.vidasIniciais).toBe(5);
    expect(p.piquetesPorVida).toBe(100);
    expect(p.dificuldades.facil).toEqual({ gracaS: 8, velocidadeMS: 2, inimigos: false });
    expect(p.dificuldades.medio).toEqual({ gracaS: 5, velocidadeMS: 3, inimigos: false });
    expect(p.dificuldades.dificil).toEqual({ gracaS: 4, velocidadeMS: 3.5, inimigos: true });
  });

  it('recusa arquivos inválidos', () => {
    expect(() => carregarParametrosModos(null)).toThrow(ErroModos);
    expect(() => carregarParametrosModos({ ...arquivo, versaoEsquema: 2 })).toThrow(/versaoEsquema/);
    expect(() => carregarParametrosModos({ ...arquivo, vidasIniciais: 0 })).toThrow(/vidasIniciais/);
    const semMedio = { ...arquivo, dificuldades: { ...arquivo.dificuldades, medio: undefined } };
    expect(() => carregarParametrosModos(semMedio)).toThrow(/medio/);
    const lenta = {
      ...arquivo,
      dificuldades: { ...arquivo.dificuldades, facil: { gracaS: 8, velocidadeMS: 0, inimigos: false } },
    };
    expect(() => carregarParametrosModos(lenta)).toThrow(/velocidadeMS/);
  });

  it('as dificuldades ficam mais rápidas em ordem (US2.3, US3)', () => {
    const v = DIFICULDADES.map((d) => p.dificuldades[d].velocidadeMS);
    expect(v[0]).toBeLessThan(v[1]!);
    expect(v[1]).toBeLessThan(v[2]!);
  });

  it('reconhece modos e dificuldades', () => {
    expect(ehModo('speedrun')).toBe(true);
    expect(ehModo('livre')).toBe(false);
    expect(ehDificuldade('medio')).toBe(true);
    expect(ehDificuldade('impossivel')).toBe(false);
  });
});

describe('regras da partida (FR-002, FR-005)', () => {
  it('Treinamento: sem colapso, sem inimigos, sem vidas e a queda não derrota', () => {
    for (const d of DIFICULDADES) {
      expect(regrasDaPartida('treinamento', d, p)).toEqual({
        colapso: null,
        inimigos: false,
        vidas: false,
        quedaDerrota: false,
      });
    }
  });

  it('Speedrun: colapso pela dificuldade; inimigos só no Difícil', () => {
    expect(regrasDaPartida('speedrun', 'facil', p)).toEqual({
      colapso: { gracaS: 8, velocidadeMS: 2 },
      inimigos: false,
      vidas: true,
      quedaDerrota: true,
    });
    expect(regrasDaPartida('speedrun', 'medio', p).inimigos).toBe(false);
    expect(regrasDaPartida('speedrun', 'dificil', p)).toMatchObject({
      colapso: { gracaS: 4, velocidadeMS: 3.5 },
      inimigos: true,
    });
  });
});
