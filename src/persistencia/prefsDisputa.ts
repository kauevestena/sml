/**
 * Preferências da disputa em tela dividida (spec 009, FR-014): última escolha de modo, fase, dificuldade, layout,
 * "sem atrapalhar" e as teclas dos dois conjuntos. Chave de `localStorage` PRÓPRIA: nunca lê nem grava os saves
 * Treinamento/Speedrun, seus recordes ou a config geral. Não há recordes de disputa (Princípio V).
 */
import { ehDificuldade, type Dificuldade } from '../domain/modos/modos.ts';
import { ehModoDisputa, type ModoDisputa } from '../domain/versus/decisao.ts';
import {
  problemasDasTeclas,
  TECLAS_PADRAO_DISPUTA,
  type TeclasDisputa,
} from '../game/input/mapeamentoDisputa.ts';
import type { Armazenamento } from './config.ts';

export const CHAVE_PREFS_DISPUTA = 'str.disputa';
export const VERSAO_PREFS_DISPUTA = 1;

export const LAYOUTS_DISPUTA = ['empilhado', 'ladoALado'] as const;
export type LayoutDisputa = (typeof LAYOUTS_DISPUTA)[number];
const ehLayout = (v: unknown): v is LayoutDisputa => LAYOUTS_DISPUTA.includes(v as LayoutDisputa);

export interface PrefsDisputa {
  readonly versao: 1;
  readonly modo: ModoDisputa;
  /** Id da fase; null = a primeira disponível. */
  readonly fase: string | null;
  readonly dificuldade: Dificuldade;
  readonly layout: LayoutDisputa;
  readonly semAtrapalhar: boolean;
  readonly teclas: TeclasDisputa;
}

export const PREFS_DISPUTA_PADRAO: PrefsDisputa = {
  versao: 1,
  modo: 'velocidade',
  fase: null,
  dificuldade: 'medio',
  layout: 'empilhado',
  semAtrapalhar: false,
  teclas: TECLAS_PADRAO_DISPUTA,
};

export function carregarPrefsDisputa(armazenamento: Armazenamento | null): PrefsDisputa {
  let bruto: unknown;
  try {
    const texto = armazenamento?.getItem(CHAVE_PREFS_DISPUTA);
    if (!texto) return PREFS_DISPUTA_PADRAO;
    bruto = JSON.parse(texto);
  } catch {
    return PREFS_DISPUTA_PADRAO;
  }
  if (typeof bruto !== 'object' || bruto === null) return PREFS_DISPUTA_PADRAO;
  const p = bruto as Record<string, unknown>;
  if (p.versao !== VERSAO_PREFS_DISPUTA) return PREFS_DISPUTA_PADRAO; // migrações futuras entram aqui
  return {
    versao: 1,
    modo: ehModoDisputa(p.modo) ? p.modo : PREFS_DISPUTA_PADRAO.modo,
    fase: typeof p.fase === 'string' && p.fase !== '' ? p.fase : null,
    dificuldade: ehDificuldade(p.dificuldade) ? p.dificuldade : PREFS_DISPUTA_PADRAO.dificuldade,
    layout: ehLayout(p.layout) ? p.layout : PREFS_DISPUTA_PADRAO.layout,
    semAtrapalhar: p.semAtrapalhar === true,
    teclas: problemasDasTeclas(p.teclas).length === 0 ? (p.teclas as TeclasDisputa) : TECLAS_PADRAO_DISPUTA,
  };
}

export function salvarPrefsDisputa(armazenamento: Armazenamento | null, prefs: PrefsDisputa): void {
  try {
    armazenamento?.setItem(CHAVE_PREFS_DISPUTA, JSON.stringify(prefs));
  } catch {
    // Armazenamento cheio ou bloqueado (modo privado): segue sem persistir.
  }
}
