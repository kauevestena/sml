import { describe, expect, it } from 'vitest';
import {
  ALTURA_ILUSTRACAO,
  emblemaVetorial,
  ilustracaoAbertura,
  LARGURA_ILUSTRACAO,
} from '../../../src/game/arte/ilustracao.ts';

/** Conta aberturas e fechamentos de cada tag (o SVG gerado não usa tags autofechadas aninhadas de forma ambígua). */
function balanceado(svg: string): boolean {
  const pilha: string[] = [];
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    const [, fecha, nome, auto] = m;
    if (auto) continue;
    if (!fecha) pilha.push(nome!);
    else if (pilha.pop() !== nome) return false;
  }
  return pilha.length === 0;
}

describe('ilustração da abertura (spec 008 US7, FR-021)', () => {
  const svg = ilustracaoAbertura();

  it('é um SVG bem formado, com viewBox e tamanho declarados', () => {
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toMatch(new RegExp(`viewBox="[\\d.-]+ [\\d.-]+ ${LARGURA_ILUSTRACAO} ${ALTURA_ILUSTRACAO}"`));
    expect(balanceado(svg)).toBe(true);
    expect(balanceado(emblemaVetorial())).toBe(true);
  });

  it('sem texto, script nem referência externa (textos só nos catálogos de i18n)', () => {
    for (const s of [svg, emblemaVetorial()]) {
      expect(s).not.toMatch(/<text|<script|<image|<foreignObject|href=|on[a-z]+=/i);
      // Só referências internas a gradientes e recortes.
      for (const [, ref] of s.matchAll(/url\(([^)]*)\)/g)) expect(ref).toMatch(/^#[\w-]+$/);
    }
  });

  it('usa as cores dos personagens: uniforme laranja, faixa refletiva, papo amarelo e língua do teiú', () => {
    for (const cor of ['#ff7d1f', '#f2f6fa', '#ffd23a', '#e8587a', '#ff7417', '#e0cc9c'])
      expect(svg.toLowerCase(), cor).toContain(cor);
  });

  it('todo recorte usado está definido, sem ids repetidos', () => {
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, ref] of svg.matchAll(/url\(#([\w-]+)\)/g)) expect(ids).toContain(ref);
  });

  it('é determinística e leve', () => {
    expect(ilustracaoAbertura()).toBe(svg);
    expect(emblemaVetorial()).toBe(emblemaVetorial());
    expect(svg.length).toBeLessThan(80_000);
  });
});
