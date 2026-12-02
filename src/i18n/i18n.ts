/**
 * Internacionalização PT-BR / EN (FR-011). Todo texto visível vem destes catálogos.
 */
import en from './en.json' with { type: 'json' };
import ptBR from './pt-BR.json' with { type: 'json' };

export const IDIOMAS = ['pt-BR', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];
export type Catalogo = Readonly<Record<string, string>>;

export const CATALOGOS: Readonly<Record<Idioma, Catalogo>> = { 'pt-BR': ptBR, en };

let atual: Idioma = 'pt-BR';
const ouvintes = new Set<(idioma: Idioma) => void>();

/** Português se o navegador preferir alguma variante de português; caso contrário, inglês. */
export function detectarIdioma(linguas: readonly string[]): Idioma {
  return linguas.some((l) => l.toLowerCase().startsWith('pt')) ? 'pt-BR' : 'en';
}

export const ehIdioma = (valor: unknown): valor is Idioma => IDIOMAS.includes(valor as Idioma);

export function idiomaAtual(): Idioma {
  return atual;
}

export function definirIdioma(idioma: Idioma): void {
  if (idioma === atual) return;
  atual = idioma;
  for (const ouvinte of ouvintes) ouvinte(idioma);
}

export function aoMudarIdioma(ouvinte: (idioma: Idioma) => void): () => void {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

/** Texto traduzido; `{nome}` é substituído pelos parâmetros. Chave ausente aparece entre ⟦ ⟧. */
export function t(chave: string, parametros: Readonly<Record<string, string | number>> = {}): string {
  const texto = CATALOGOS[atual][chave] ?? CATALOGOS['pt-BR'][chave];
  if (texto === undefined) return `⟦${chave}⟧`;
  return texto.replace(/\{(\w+)\}/g, (_, nome: string) => String(parametros[nome] ?? `{${nome}}`));
}
