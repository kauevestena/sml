import { describe, expect, it } from 'vitest';
import { ReservaItem, sortearItem } from '../../../../src/domain/versus/itens.ts';
import { criarRng } from '../../../../src/domain/rng.ts';

describe('itens de disputa (spec 009, FR-010, US4.5)', () => {
  it('um item por vez: não abre outra caixa enquanto tiver item', () => {
    const r = new ReservaItem();
    expect(r.podeAbrir(0)).toBe(true);
    expect(r.abrir('tatu-bola', 0)).toBe(true);
    expect(r.item).toBe('tatu-bola');
    expect(r.podeAbrir(1)).toBe(false);
    expect(r.abrir('redemoinho', 1)).toBe(false);
    expect(r.item).toBe('tatu-bola');
  });

  it('usar devolve o item, esvazia a mão e inicia a recarga', () => {
    const r = new ReservaItem();
    r.abrir('redemoinho', 0);
    expect(r.usar(10, 15)).toBe('redemoinho');
    expect(r.item).toBeNull();
    expect(r.podeAbrir(20)).toBe(false); // em recarga até 25
    expect(r.recargaRestanteS(20)).toBeCloseTo(5, 9);
    expect(r.podeAbrir(25)).toBe(true);
  });

  it('usar sem item não faz nada nem inicia recarga', () => {
    const r = new ReservaItem();
    expect(r.usar(5, 15)).toBeNull();
    expect(r.podeAbrir(5)).toBe(true);
  });

  it('o sorteio é determinístico por semente e cobre o conjunto parametrizado', () => {
    const itens = ['tatu-bola', 'redemoinho'] as const;
    const a = Array.from({ length: 30 }, (_, i) => sortearItem(itens, criarRng(i)));
    const b = Array.from({ length: 30 }, (_, i) => sortearItem(itens, criarRng(i)));
    expect(a).toEqual(b);
    expect(new Set(a)).toEqual(new Set(itens));
  });

  it('conjunto vazio é erro de configuração', () => {
    expect(() => sortearItem([], criarRng(1))).toThrow(/itens/);
  });
});
