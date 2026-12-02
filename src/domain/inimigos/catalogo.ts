/**
 * Catálogo puro do bestiário brasileiro e dos EPIs (spec 005, FR-001, FR-005, FR-006, FR-009).
 * Textos visíveis (nomes, biomas, curiosidades, conservação e tooltips NR-6) ficam nos catálogos de i18n.
 */

export const TIPOS_CRIATURA = [
  'tatu-bola',
  'quero-quero',
  'formigueiro',
  'pernilongos',
  'marimbondos',
  'saci',
  'boitata',
  'mula-sem-cabeca',
] as const;

export type TipoCriatura = (typeof TIPOS_CRIATURA)[number];

const CONJUNTO_CRIATURAS: ReadonlySet<string> = new Set(TIPOS_CRIATURA);

export function ehTipoCriatura(v: unknown): v is TipoCriatura {
  return typeof v === 'string' && CONJUNTO_CRIATURAS.has(v);
}

export const EPIS_BASICOS = ['capacete', 'camisa', 'calca', 'botina'] as const;
export type TipoEpiBasico = (typeof EPIS_BASICOS)[number];

export const EPIS_COMPLEMENTARES = ['perneira', 'luvas', 'repelente'] as const;
export type TipoEpiComplementar = (typeof EPIS_COMPLEMENTARES)[number];

export const TODOS_EPIS = [...EPIS_BASICOS, ...EPIS_COMPLEMENTARES] as const;
export type TipoEpi = (typeof TODOS_EPIS)[number];

const CONJUNTO_EPIS_COMP: ReadonlySet<string> = new Set(EPIS_COMPLEMENTARES);

export function ehEpiComplementar(v: unknown): v is TipoEpiComplementar {
  return typeof v === 'string' && CONJUNTO_EPIS_COMP.has(v);
}

export interface FichaCriaturaMeta {
  readonly tipo: TipoCriatura;
  readonly mundos: readonly (1 | 2)[];
  /** Pode receber pisão por cima (afugenta ou enrola, nunca mata — Princípio VII). */
  readonly pisavel: boolean;
  /** Foge enquanto o repelente está ativo (FR-006). */
  readonly afugentadaPorRepelente: boolean;
  /** É afugentada ao ser atingida pelo tatu-bola rolando ou carregado (FR-003). */
  readonly afugentadaPorTatu: boolean;
  readonly meiaLarguraM: number;
  readonly alturaM: number;
}

export const METADADOS_CRIATURA: Readonly<Record<TipoCriatura, FichaCriaturaMeta>> = {
  'tatu-bola': {
    tipo: 'tatu-bola',
    mundos: [1, 2],
    pisavel: true,
    afugentadaPorRepelente: false,
    afugentadaPorTatu: true,
    meiaLarguraM: 0.42,
    alturaM: 0.65,
  },
  'quero-quero': {
    tipo: 'quero-quero',
    mundos: [1, 2],
    pisavel: true,
    afugentadaPorRepelente: false,
    afugentadaPorTatu: true,
    meiaLarguraM: 0.42,
    alturaM: 0.85,
  },
  formigueiro: {
    tipo: 'formigueiro',
    mundos: [1, 2],
    pisavel: false,
    afugentadaPorRepelente: false,
    afugentadaPorTatu: false,
    meiaLarguraM: 0.65,
    alturaM: 0.45,
  },
  pernilongos: {
    tipo: 'pernilongos',
    mundos: [1, 2],
    pisavel: false,
    afugentadaPorRepelente: true,
    afugentadaPorTatu: true,
    meiaLarguraM: 0.45,
    alturaM: 0.75,
  },
  marimbondos: {
    tipo: 'marimbondos',
    mundos: [1, 2],
    pisavel: false,
    afugentadaPorRepelente: true,
    afugentadaPorTatu: true,
    meiaLarguraM: 0.45,
    alturaM: 0.75,
  },
  saci: {
    tipo: 'saci',
    mundos: [1, 2],
    pisavel: false,
    afugentadaPorRepelente: false,
    afugentadaPorTatu: false,
    meiaLarguraM: 0.45,
    alturaM: 1.35,
  },
  boitata: {
    tipo: 'boitata',
    mundos: [2],
    pisavel: false,
    afugentadaPorRepelente: false,
    afugentadaPorTatu: false,
    meiaLarguraM: 0.6,
    alturaM: 0.75,
  },
  'mula-sem-cabeca': {
    tipo: 'mula-sem-cabeca',
    mundos: [2],
    pisavel: false,
    afugentadaPorRepelente: false,
    afugentadaPorTatu: true,
    meiaLarguraM: 0.65,
    alturaM: 1.35,
  },
};
