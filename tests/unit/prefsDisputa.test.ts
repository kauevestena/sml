import { describe, expect, it } from 'vitest';
import { TECLAS_PADRAO_DISPUTA } from '../../src/game/input/mapeamentoDisputa.ts';
import {
  CHAVE_PREFS_DISPUTA,
  carregarPrefsDisputa,
  PREFS_DISPUTA_PADRAO,
  salvarPrefsDisputa,
} from '../../src/persistencia/prefsDisputa.ts';

const memoria = () => {
  const dados = new Map<string, string>();
  return {
    dados,
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
  };
};

describe('preferências da disputa (spec 009, FR-014)', () => {
  it('usa chave própria, diferente da config e dos saves', () => {
    expect(CHAVE_PREFS_DISPUTA).toBe('str.disputa');
    expect(CHAVE_PREFS_DISPUTA).not.toBe('str.config');
  });

  it('sem nada salvo devolve os padrões', () => {
    expect(carregarPrefsDisputa(memoria())).toEqual(PREFS_DISPUTA_PADRAO);
    expect(carregarPrefsDisputa(null)).toEqual(PREFS_DISPUTA_PADRAO);
    expect(PREFS_DISPUTA_PADRAO.teclas).toEqual(TECLAS_PADRAO_DISPUTA);
    expect(PREFS_DISPUTA_PADRAO.semAtrapalhar).toBe(false);
  });

  it('grava e recarrega, escrevendo só na própria chave', () => {
    const m = memoria();
    m.setItem('str.config', 'CONFIG');
    m.setItem('str.save.speedrun', 'SAVE');
    const prefs = {
      ...PREFS_DISPUTA_PADRAO,
      modo: 'pontos' as const,
      fase: '2-3',
      dificuldade: 'dificil' as const,
      layout: 'ladoALado' as const,
      semAtrapalhar: true,
    };
    salvarPrefsDisputa(m, prefs);
    expect(carregarPrefsDisputa(m)).toEqual(prefs);
    expect([...m.dados.keys()].sort()).toEqual(['str.config', 'str.disputa', 'str.save.speedrun']);
    expect(m.getItem('str.config')).toBe('CONFIG');
    expect(m.getItem('str.save.speedrun')).toBe('SAVE');
  });

  it('JSON inválido, versão desconhecida ou valores fora do domínio voltam aos padrões campo a campo', () => {
    const m = memoria();
    m.setItem(CHAVE_PREFS_DISPUTA, '{não é json');
    expect(carregarPrefsDisputa(m)).toEqual(PREFS_DISPUTA_PADRAO);
    m.setItem(CHAVE_PREFS_DISPUTA, JSON.stringify({ versao: 99, modo: 'pontos' }));
    expect(carregarPrefsDisputa(m)).toEqual(PREFS_DISPUTA_PADRAO);
    m.setItem(
      CHAVE_PREFS_DISPUTA,
      JSON.stringify({
        versao: 1,
        modo: 'pontos',
        dificuldade: 'impossivel',
        layout: 3,
        fase: 7,
        semAtrapalhar: 'sim',
      }),
    );
    const lida = carregarPrefsDisputa(m);
    expect(lida.modo).toBe('pontos');
    expect(lida.dificuldade).toBe(PREFS_DISPUTA_PADRAO.dificuldade);
    expect(lida.layout).toBe(PREFS_DISPUTA_PADRAO.layout);
    expect(lida.fase).toBeNull();
    expect(lida.semAtrapalhar).toBe(false);
  });

  it('teclas com conflito entre os conjuntos voltam aos padrões', () => {
    const m = memoria();
    const ruim = [TECLAS_PADRAO_DISPUTA[0], TECLAS_PADRAO_DISPUTA[0]];
    m.setItem(CHAVE_PREFS_DISPUTA, JSON.stringify({ versao: 1, teclas: ruim }));
    expect(carregarPrefsDisputa(m).teclas).toEqual(TECLAS_PADRAO_DISPUTA);
  });

  it('armazenamento que falha ao gravar não derruba o jogo', () => {
    const quebrado = {
      getItem: () => null,
      setItem: () => {
        throw new Error('cheio');
      },
    };
    expect(() => salvarPrefsDisputa(quebrado, PREFS_DISPUTA_PADRAO)).not.toThrow();
  });
});
