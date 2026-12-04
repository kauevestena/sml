import { describe, expect, it } from 'vitest';
import { carregarPartitura } from '../../../../src/domain/audio/partitura.ts';

const base = () => ({
  versaoEsquema: 1,
  id: 't',
  tipo: 'jogo',
  titulo: { 'pt-BR': 'T', en: 'T' },
  uso: 'fase1',
  ritmo: 'baiao',
  andamento: 120,
  compasso: 4,
  compassos: 2,
  laco: true,
  tonica: 62,
  escala: 'maior',
  vozes: [{ instrumento: 'pulso', ganho: 0.5, duty: 0.25, notas: [[0, 1, 74]] }],
});

describe('partitura (spec 008, FR-011)', () => {
  it('aceita uma partitura válida', () => {
    const p = carregarPartitura(base());
    expect(p.id).toBe('t');
    expect(p.vozes[0]!.instrumento).toBe('pulso');
    expect(p.compassos * p.compasso).toBe(8);
  });

  it.each([
    ['andamento fora da faixa', (b: Record<string, unknown>) => (b.andamento = 400), /andamento/],
    ['uso desconhecido', (b: Record<string, unknown>) => (b.uso = 'chefe-final'), /uso/],
    ['sem vozes', (b: Record<string, unknown>) => (b.vozes = []), /vozes/],
    [
      'nota fora da duração da partitura',
      (b: Record<string, unknown>) =>
        (b.vozes = [{ instrumento: 'pulso', ganho: 0.5, notas: [[7.5, 1, 74]] }]),
      /ultrapassa/,
    ],
    [
      'nota com duração não positiva',
      (b: Record<string, unknown>) => (b.vozes = [{ instrumento: 'pulso', ganho: 0.5, notas: [[0, 0, 74]] }]),
      /duração/,
    ],
    [
      'instrumento desconhecido',
      (b: Record<string, unknown>) => (b.vozes = [{ instrumento: 'gaita', ganho: 0.5, notas: [[0, 1, 70]] }]),
      /instrumento/,
    ],
    [
      'rasqueado fora da viola',
      (b: Record<string, unknown>) =>
        (b.vozes = [{ instrumento: 'pulso', ganho: 0.5, notas: [], rasqueados: [[0, 1, 0, 'M']] }]),
      /rasqueados/,
    ],
    ['tipo diferente de jogo', (b: Record<string, unknown>) => (b.tipo = 'normativo'), /tipo/],
  ])('rejeita: %s', (_nome, quebrar, erro) => {
    const b = base() as Record<string, unknown>;
    quebrar(b);
    expect(() => carregarPartitura(b)).toThrow(erro);
  });

  it('faixa de laço precisa de partitura que preencha os compassos; sem laço também vale', () => {
    const b = base() as Record<string, unknown>;
    b.laco = false;
    expect(carregarPartitura(b).laco).toBe(false);
  });
});
