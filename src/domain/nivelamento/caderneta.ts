/**
 * Caderneta de campo (FR-012): uma linha por lance, no estilo de caderneta de nivelamento, e exportação em CSV
 * com separador e decimal configuráveis (PT-BR: ";" e ","; EN: "," e ".") — SC-006. Lances trigonométricos
 * (spec 003) acrescentam as colunas Di, Z (° ′ ″), hi, hs e a correção de curvatura e refração.
 */
import type { AlertaLance, Lance } from './lance.ts';
import { formatarDms } from './trigonometrico.ts';

export type TipoLance = Lance['tipo'];

export interface LinhaCaderneta {
  readonly n: number;
  readonly tipo: TipoLance;
  readonly ponto: string;
  readonly distReM: number | null;
  readonly fsRe: number | null;
  readonly fmRe: number | null;
  readonly fiRe: number | null;
  readonly fsV: number | null;
  readonly fmV: number | null;
  readonly fiV: number | null;
  /** Distância de vante (geométrico) ou horizontal Dh (trigonométrico). */
  readonly distVM: number;
  readonly desnivelM: number;
  readonly cotaM: number;
  readonly verifReMm: number | null;
  readonly verifVMm: number | null;
  readonly alertas: readonly AlertaLance[];
  readonly diM: number | null;
  readonly zDms: string | null;
  readonly hiM: number | null;
  readonly hsM: number | null;
  readonly corrCrMm: number | null;
}

/** Colunas do nivelamento geométrico (o jogo traduz os cabeçalhos). */
export const COLUNAS_CADERNETA = [
  'ponto',
  'dist_re_m',
  'FS_re',
  'FM_re',
  'FI_re',
  'FS_v',
  'FM_v',
  'FI_v',
  'dist_v_m',
  'desnivel_m',
  'cota_m',
  'verif_fios_re_mm',
  'verif_fios_v_mm',
  'alertas',
] as const;

/** Colunas extras quando há lance trigonométrico. */
export const COLUNAS_TRIG = ['tipo', 'Di_m', 'Z_dms', 'hi_m', 'hs_m', 'corr_cr_mm'] as const;

export type Coluna = (typeof COLUNAS_CADERNETA)[number] | (typeof COLUNAS_TRIG)[number];

export interface FormatoCsv {
  readonly separador: string;
  readonly decimal: string;
}

export const FORMATO_PT: FormatoCsv = { separador: ';', decimal: ',' };
export const FORMATO_EN: FormatoCsv = { separador: ',', decimal: '.' };

export function linhasCaderneta(cotaInicialM: number, lances: readonly Lance[]): LinhaCaderneta[] {
  let cota = cotaInicialM;
  return lances.map((l) => {
    cota += l.desnivelM;
    const comum = {
      n: l.n,
      tipo: l.tipo,
      ponto: `${l.pontoRe.nome} → ${l.pontoVante.nome}`,
      desnivelM: l.desnivelM,
      cotaM: Math.round(cota * 1000) / 1000,
    };
    if (l.tipo === 'trigonometrico') {
      return {
        ...comum,
        distReM: null,
        fsRe: null,
        fmRe: null,
        fiRe: null,
        fsV: null,
        fmV: null,
        fiV: null,
        distVM: l.dhM,
        verifReMm: null,
        verifVMm: null,
        alertas: l.pontoRe.perturbacaoMm ? ['perturbado'] : [],
        diM: l.diM,
        zDms: formatarDms(l.zenitalGraus),
        hiM: l.hiM,
        hsM: l.hsM,
        corrCrMm: l.correcaoCrMm,
      };
    }
    return {
      ...comum,
      distReM: l.re.distanciaM,
      fsRe: l.re.fsM,
      fmRe: l.re.fmM,
      fiRe: l.re.fiM,
      fsV: l.vante.fsM,
      fmV: l.vante.fmM,
      fiV: l.vante.fiM,
      distVM: l.vante.distanciaM,
      verifReMm: l.re.verificacaoFiosM * 1000,
      verifVMm: l.vante.verificacaoFiosM * 1000,
      alertas: l.alertas,
      diM: null,
      zDms: null,
      hiM: null,
      hsM: null,
      corrCrMm: null,
    };
  });
}

/** Colunas a exibir/exportar: as trigonométricas só se houver lance trigonométrico. */
export function colunasCaderneta(linhas: readonly LinhaCaderneta[]): Coluna[] {
  return linhas.some((l) => l.tipo === 'trigonometrico')
    ? [...COLUNAS_CADERNETA, ...COLUNAS_TRIG]
    : [...COLUNAS_CADERNETA];
}

/** Valor de uma coluna: número (com casas) ou texto; null = vazio. */
export function valorColuna(
  l: LinhaCaderneta,
  c: Coluna,
): { numero: number; casas: number; sinal?: boolean } | { texto: string } | null {
  const n = (v: number | null, casas: number, sinal = false) =>
    v === null ? null : { numero: v, casas, sinal };
  switch (c) {
    case 'ponto':
      return { texto: l.ponto };
    case 'dist_re_m':
      return n(l.distReM, 3);
    case 'FS_re':
      return n(l.fsRe, 3);
    case 'FM_re':
      return n(l.fmRe, 3);
    case 'FI_re':
      return n(l.fiRe, 3);
    case 'FS_v':
      return n(l.fsV, 3);
    case 'FM_v':
      return n(l.fmV, 3);
    case 'FI_v':
      return n(l.fiV, 3);
    case 'dist_v_m':
      return n(l.distVM, 3);
    case 'desnivel_m':
      return n(l.desnivelM, 3, true);
    case 'cota_m':
      return n(l.cotaM, 3);
    case 'verif_fios_re_mm':
      return n(l.verifReMm, 1);
    case 'verif_fios_v_mm':
      return n(l.verifVMm, 1);
    case 'alertas':
      return { texto: '' };
    case 'tipo':
      return { texto: l.tipo };
    case 'Di_m':
      return n(l.diM, 3);
    case 'Z_dms':
      return l.zDms === null ? null : { texto: l.zDms };
    case 'hi_m':
      return n(l.hiM, 3);
    case 'hs_m':
      return n(l.hsM, 3);
    case 'corr_cr_mm':
      return n(l.corrCrMm, 2);
  }
}

function campo(valor: string, formato: FormatoCsv): string {
  return valor.includes(formato.separador) || valor.includes('"') || valor.includes('\n')
    ? `"${valor.replaceAll('"', '""')}"`
    : valor;
}

export interface RotulosCsv {
  readonly cabecalho?: (c: Coluna) => string;
  readonly alerta?: (a: AlertaLance) => string;
  readonly tipo?: (t: TipoLance) => string;
}

/** CSV com cabeçalho; números em metros com 3 casas (mm) e verificações em mm com 1 casa. */
export function paraCsv(
  linhas: readonly LinhaCaderneta[],
  colunas: readonly Coluna[],
  formato: FormatoCsv,
  rotulos: RotulosCsv = {},
): string {
  const num = (v: number, casas: number) => {
    const texto = v.toFixed(casas);
    return (/^-0\.?0*$/.test(texto) ? texto.slice(1) : texto).replace('.', formato.decimal);
  };
  const texto = (l: LinhaCaderneta, c: Coluna): string => {
    if (c === 'alertas') return l.alertas.map(rotulos.alerta ?? ((a) => a)).join(' / ');
    if (c === 'tipo') return (rotulos.tipo ?? ((t) => t))(l.tipo);
    const v = valorColuna(l, c);
    if (v === null) return '';
    return 'texto' in v ? v.texto : num(v.numero, v.casas);
  };
  const corpo = linhas.map((l) => colunas.map((c) => campo(texto(l, c), formato)).join(formato.separador));
  const cab = colunas.map((c) => campo(rotulos.cabecalho?.(c) ?? c, formato)).join(formato.separador);
  return [cab, ...corpo].join('\r\n');
}
