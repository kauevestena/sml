/**
 * Parâmetros de física (public/data/fisica.json) e conversão para ponto fixo.
 * Unidade interna: 1/256 px (SUB) por quadro de 1/60 s. Ver specs/001-fundacao-plataforma/data-model.md.
 */
export const SUB = 256;
export const PX_POR_METRO = 16;

export interface FaixaPulo {
  readonly velXAte: number;
  readonly vy: number;
}

/** Valores como no arquivo JSON (px/quadro, px/quadro², quadros, px). */
export interface ParametrosFisica {
  readonly andarVelMax: number;
  readonly correrVelMax: number;
  readonly disparadaVelMax: number;
  readonly disparadaQuadros: number;
  readonly aceleracaoChao: number;
  readonly atritoChao: number;
  readonly derrapagem: number;
  readonly aceleracaoAr: number;
  readonly puloVelInicial: readonly FaixaPulo[];
  readonly gravidadeSegurando: number;
  readonly gravidade: number;
  readonly quedaMax: number;
  readonly coyoteQuadros: number;
  readonly bufferPuloQuadros: number;
  readonly correcaoCantoPx: number;
  readonly snapDescidaPx: number;
  readonly greideMaxCaminhavel: number;
  readonly fatorSubida: number;
  readonly fatorDescida: number;
  readonly hitbox: { readonly largura: number; readonly altura: number };
}

/** Mesmos parâmetros em ponto fixo (inteiros em SUB), prontos para o controlador. */
export interface ParametrosFixos {
  readonly andarVelMax: number;
  readonly correrVelMax: number;
  readonly disparadaVelMax: number;
  readonly disparadaQuadros: number;
  readonly aceleracaoChao: number;
  readonly atritoChao: number;
  readonly derrapagem: number;
  readonly aceleracaoAr: number;
  readonly puloVelInicial: readonly FaixaPulo[];
  readonly gravidadeSegurando: number;
  readonly gravidade: number;
  readonly quedaMax: number;
  readonly coyoteQuadros: number;
  readonly bufferPuloQuadros: number;
  readonly correcaoCanto: number;
  readonly snapDescida: number;
  readonly greideMaxCaminhavel: number;
  readonly fatorSubida: number;
  readonly fatorDescida: number;
  readonly meiaLargura: number;
  readonly altura: number;
}

const CAMPOS_POSITIVOS = [
  'andarVelMax',
  'correrVelMax',
  'disparadaVelMax',
  'disparadaQuadros',
  'aceleracaoChao',
  'atritoChao',
  'derrapagem',
  'aceleracaoAr',
  'gravidadeSegurando',
  'gravidade',
  'quedaMax',
  'greideMaxCaminhavel',
] as const;

const CAMPOS_NAO_NEGATIVOS = [
  'coyoteQuadros',
  'bufferPuloQuadros',
  'correcaoCantoPx',
  'snapDescidaPx',
  'fatorSubida',
  'fatorDescida',
] as const;

function numero(obj: Record<string, unknown>, campo: string): number {
  const v = obj[campo];
  if (typeof v !== 'number' || !Number.isFinite(v))
    throw new Error(`fisica.json: "${campo}" deve ser número.`);
  return v;
}

/** Valida o objeto lido de fisica.json; lança Error com mensagem clara se algo estiver errado. */
export function validarParametrosFisica(dado: unknown): ParametrosFisica {
  if (typeof dado !== 'object' || dado === null) throw new Error('fisica.json: objeto esperado.');
  const obj = dado as Record<string, unknown>;
  for (const campo of CAMPOS_POSITIVOS) {
    if (numero(obj, campo) <= 0) throw new Error(`fisica.json: "${campo}" deve ser > 0.`);
  }
  for (const campo of CAMPOS_NAO_NEGATIVOS) {
    if (numero(obj, campo) < 0) throw new Error(`fisica.json: "${campo}" deve ser ≥ 0.`);
  }
  const andar = numero(obj, 'andarVelMax');
  const correr = numero(obj, 'correrVelMax');
  const disparada = numero(obj, 'disparadaVelMax');
  if (!(andar <= correr && correr <= disparada)) {
    throw new Error('fisica.json: exige andarVelMax ≤ correrVelMax ≤ disparadaVelMax.');
  }
  const pulo = obj.puloVelInicial;
  if (!Array.isArray(pulo) || pulo.length === 0)
    throw new Error('fisica.json: "puloVelInicial" deve ser lista.');
  let anterior = -Infinity;
  for (const faixa of pulo as Record<string, unknown>[]) {
    const ate = numero(faixa, 'velXAte');
    const vy = numero(faixa, 'vy');
    if (ate <= anterior) throw new Error('fisica.json: "puloVelInicial" deve ter velXAte crescente.');
    if (vy >= 0) throw new Error('fisica.json: "puloVelInicial.vy" deve ser negativo (para cima).');
    anterior = ate;
  }
  const hitbox = obj.hitbox as Record<string, unknown> | undefined;
  if (!hitbox || numero(hitbox, 'largura') <= 0 || numero(hitbox, 'altura') <= 0) {
    throw new Error('fisica.json: "hitbox" deve ter largura e altura > 0.');
  }
  return obj as unknown as ParametrosFisica;
}

const fixo = (v: number) => Math.round(v * SUB);

export function paraPontoFixo(p: ParametrosFisica): ParametrosFixos {
  return {
    andarVelMax: fixo(p.andarVelMax),
    correrVelMax: fixo(p.correrVelMax),
    disparadaVelMax: fixo(p.disparadaVelMax),
    disparadaQuadros: Math.round(p.disparadaQuadros),
    aceleracaoChao: fixo(p.aceleracaoChao),
    atritoChao: fixo(p.atritoChao),
    derrapagem: fixo(p.derrapagem),
    aceleracaoAr: fixo(p.aceleracaoAr),
    puloVelInicial: p.puloVelInicial.map((f) => ({ velXAte: fixo(f.velXAte), vy: fixo(f.vy) })),
    gravidadeSegurando: fixo(p.gravidadeSegurando),
    gravidade: fixo(p.gravidade),
    quedaMax: fixo(p.quedaMax),
    coyoteQuadros: Math.round(p.coyoteQuadros),
    bufferPuloQuadros: Math.round(p.bufferPuloQuadros),
    correcaoCanto: fixo(p.correcaoCantoPx),
    snapDescida: fixo(p.snapDescidaPx),
    greideMaxCaminhavel: p.greideMaxCaminhavel,
    fatorSubida: p.fatorSubida,
    fatorDescida: p.fatorDescida,
    meiaLargura: fixo(p.hitbox.largura / 2),
    altura: fixo(p.hitbox.altura),
  };
}
