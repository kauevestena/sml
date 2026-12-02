import { describe, expect, it } from 'vitest';
import {
  aoMudarIdioma,
  CATALOGOS,
  definirIdioma,
  detectarIdioma,
  idiomaAtual,
  t,
} from '../../src/i18n/i18n.ts';

describe('i18n (FR-011, SC-005)', () => {
  it('PT-BR e EN têm exatamente as mesmas chaves, sem textos vazios', () => {
    const pt = Object.keys(CATALOGOS['pt-BR']).sort();
    const en = Object.keys(CATALOGOS.en).sort();
    expect(en).toEqual(pt);
    for (const catalogo of Object.values(CATALOGOS)) {
      for (const texto of Object.values(catalogo)) expect(texto.trim()).not.toBe('');
    }
  });

  it('os mesmos parâmetros {x} aparecem nos dois idiomas', () => {
    const params = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const chave of Object.keys(CATALOGOS['pt-BR'])) {
      expect(params(CATALOGOS.en[chave]!)).toEqual(params(CATALOGOS['pt-BR'][chave]!));
    }
  });

  it('detecta português pelo navegador e usa inglês nos demais casos', () => {
    expect(detectarIdioma(['pt-BR', 'en'])).toBe('pt-BR');
    expect(detectarIdioma(['pt-PT'])).toBe('pt-BR');
    expect(detectarIdioma(['es-ES', 'en-US'])).toBe('en');
    expect(detectarIdioma([])).toBe('en');
  });

  it('troca de idioma a quente, notifica e interpola parâmetros', () => {
    const vistos: string[] = [];
    const sair = aoMudarIdioma((i) => vistos.push(i));
    definirIdioma('en');
    expect(idiomaAtual()).toBe('en');
    expect(t('menu.idioma', { idioma: 'English' })).toBe('Language: English');
    definirIdioma('en');
    definirIdioma('pt-BR');
    expect(t('menu.idioma', { idioma: 'Português' })).toBe('Idioma: Português');
    expect(vistos).toEqual(['en', 'pt-BR']);
    sair();
    expect(t('chave.inexistente')).toBe('⟦chave.inexistente⟧');
    expect(t('menu.idioma')).toBe('Idioma: {idioma}');
  });
});
