/**
 * Parâmetros das criaturas e dos EPIs (spec 005; `public/data/bestiario.json`, todos de jogo).
 */
export const TIPOS_CRIATURA = [
  'tatu',
  'queroquero',
  'formigueiro',
  'pernilongos',
  'marimbondos',
  'saci',
] as const;
export type TipoCriatura = (typeof TIPOS_CRIATURA)[number];
export const ehTipoCriatura = (v: unknown): v is TipoCriatura => TIPOS_CRIATURA.includes(v as TipoCriatura);

export const CONTEUDOS_CAIXA = ['perneira', 'luvas', 'repelente'] as const;
export type ConteudoCaixa = (typeof CONTEUDOS_CAIXA)[number];
export const ehConteudoCaixa = (v: unknown): v is ConteudoCaixa =>
  CONTEUDOS_CAIXA.includes(v as ConteudoCaixa);

interface Caixa {
  readonly largura: number;
  readonly altura: number;
}
export interface ParamTatu extends Caixa {
  readonly velocidadeMS: number;
  readonly raioPatrulhaM: number;
  readonly enroladoS: number;
  readonly rolarMS: number;
  readonly rolarS: number;
  readonly fugirMS: number;
}
export interface ParamQueroquero extends Caixa {
  readonly alertaM: number;
  readonly rasanteS: number;
  readonly voltaS: number;
  readonly descansoS: number;
  readonly alturaVooM: number;
  readonly fugirMS: number;
}
export interface ParamNuvem extends Caixa {
  readonly velocidadeMS: number;
  readonly desistirM: number;
  readonly fugirMS: number;
}
export interface ParamPernilongos extends ParamNuvem {
  readonly alcanceM: number;
}
export interface ParamMarimbondos extends ParamNuvem {
  readonly gatilhoM: number;
}
export interface ParamSaci extends Caixa {
  readonly velocidadeMS: number;
}
export interface ParamEPI {
  readonly invulneravelS: number;
  readonly repelenteS: number;
  readonly alcanceCaixaM: number;
  readonly quiqueSemPulo: number;
}

export interface ParametrosBestiario {
  readonly criaturas: {
    readonly tatu: ParamTatu;
    readonly queroquero: ParamQueroquero;
    readonly formigueiro: Caixa;
    readonly pernilongos: ParamPernilongos;
    readonly marimbondos: ParamMarimbondos;
    readonly saci: ParamSaci;
  };
  readonly epi: ParamEPI;
}

const OBRIGATORIOS: Readonly<Record<TipoCriatura | 'epi', readonly string[]>> = {
  tatu: ['largura', 'altura', 'velocidadeMS', 'raioPatrulhaM', 'enroladoS', 'rolarMS', 'rolarS', 'fugirMS'],
  queroquero: ['largura', 'altura', 'alertaM', 'rasanteS', 'voltaS', 'descansoS', 'alturaVooM', 'fugirMS'],
  formigueiro: ['altura'],
  pernilongos: ['largura', 'altura', 'alcanceM', 'velocidadeMS', 'desistirM', 'fugirMS'],
  marimbondos: ['largura', 'altura', 'gatilhoM', 'velocidadeMS', 'desistirM', 'fugirMS'],
  saci: ['largura', 'altura', 'velocidadeMS'],
  epi: ['invulneravelS', 'repelenteS', 'alcanceCaixaM', 'quiqueSemPulo'],
};

export class ErroBestiario extends Error {
  override name = 'ErroBestiario';
}

function grupo(dado: unknown, nome: string): Record<string, number> {
  if (typeof dado !== 'object' || dado === null)
    throw new ErroBestiario(`bestiario.json: "${nome}" ausente.`);
  const saida: Record<string, number> = {};
  for (const chave of OBRIGATORIOS[nome.replace('criaturas.', '') as TipoCriatura | 'epi']) {
    const v = (dado as Record<string, unknown>)[chave];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0)
      throw new ErroBestiario(
        `bestiario.json: "${nome.replace('criaturas.', '')}.${chave}" deve ser número ≥ 0.`,
      );
    saida[chave] = v;
  }
  return { largura: 0, ...saida };
}

export function carregarBestiario(dado: unknown): ParametrosBestiario {
  if (typeof dado !== 'object' || dado === null) throw new ErroBestiario('bestiario.json: objeto esperado.');
  const d = dado as Record<string, unknown>;
  if (d.versaoEsquema !== 1) throw new ErroBestiario('bestiario.json: versaoEsquema deve ser 1.');
  const c = (d.criaturas ?? {}) as Record<string, unknown>;
  const criaturas = Object.fromEntries(TIPOS_CRIATURA.map((t) => [t, grupo(c[t], `criaturas.${t}`)]));
  return {
    criaturas: criaturas as unknown as ParametrosBestiario['criaturas'],
    epi: grupo(d.epi, 'epi') as unknown as ParamEPI,
  };
}
