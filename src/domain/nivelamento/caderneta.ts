/**
 * Caderneta de campo (FR-012): uma linha por lance, no estilo de caderneta de nivelamento geométrico, e exportação
 * em CSV com separador e decimal configuráveis (PT-BR: ";" e ","; EN: "," e ".") — SC-006.
 */
import type { AlertaLance, Lance } from './lance.ts';

export interface LinhaCaderneta {
  readonly n: number;
  readonly ponto: string;
  readonly distReM: number;
  readonly fsRe: number;
  readonly fmRe: number;
  readonly fiRe: number;
  readonly fsV: number;
  readonly fmV: number;
  readonly fiV: number;
  readonly distVM: number;
  readonly desnivelM: number;
  readonly cotaM: number;
  readonly verifReMm: number;
  readonly verifVMm: number;
  readonly alertas: readonly AlertaLance[];
}

/** Identificadores das colunas (o jogo traduz os cabeçalhos). */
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
    return {
      n: l.n,
      ponto: `${l.pontoRe.nome} → ${l.pontoVante.nome}`,
      distReM: l.re.distanciaM,
      fsRe: l.re.fsM,
      fmRe: l.re.fmM,
      fiRe: l.re.fiM,
      fsV: l.vante.fsM,
      fmV: l.vante.fmM,
      fiV: l.vante.fiM,
      distVM: l.vante.distanciaM,
      desnivelM: l.desnivelM,
      cotaM: Math.round(cota * 1000) / 1000,
      verifReMm: l.re.verificacaoFiosM * 1000,
      verifVMm: l.vante.verificacaoFiosM * 1000,
      alertas: l.alertas,
    };
  });
}

function campo(valor: string, formato: FormatoCsv): string {
  return valor.includes(formato.separador) || valor.includes('"') || valor.includes('\n')
    ? `"${valor.replaceAll('"', '""')}"`
    : valor;
}

/** CSV com cabeçalho; números em metros com 3 casas (mm) e verificações em mm com 1 casa. */
export function paraCsv(
  linhas: readonly LinhaCaderneta[],
  cabecalhos: readonly string[],
  formato: FormatoCsv,
  rotuloAlerta: (a: AlertaLance) => string = (a) => a,
): string {
  const num = (v: number, casas: number) => {
    const texto = v.toFixed(casas);
    return (/^-0\.?0*$/.test(texto) ? texto.slice(1) : texto).replace('.', formato.decimal);
  };
  const corpo = linhas.map((l) =>
    [
      l.ponto,
      num(l.distReM, 3),
      num(l.fsRe, 3),
      num(l.fmRe, 3),
      num(l.fiRe, 3),
      num(l.fsV, 3),
      num(l.fmV, 3),
      num(l.fiV, 3),
      num(l.distVM, 3),
      num(l.desnivelM, 3),
      num(l.cotaM, 3),
      num(l.verifReMm, 1),
      num(l.verifVMm, 1),
      l.alertas.map(rotuloAlerta).join(' / '),
    ]
      .map((v) => campo(v, formato))
      .join(formato.separador),
  );
  return [cabecalhos.map((c) => campo(c, formato)).join(formato.separador), ...corpo].join('\r\n');
}
