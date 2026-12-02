/**
 * Modos de jogo e dificuldades (spec 004, FR-001 a FR-006): parâmetros de `public/data/modos.json` (parâmetros de
 * jogo, sem norma) e as regras que valem numa partida.
 */
export const MODOS = ['treinamento', 'speedrun'] as const;
export type Modo = (typeof MODOS)[number];
export const DIFICULDADES = ['facil', 'medio', 'dificil'] as const;
export type Dificuldade = (typeof DIFICULDADES)[number];

export interface ParametrosDificuldade {
  readonly gracaS: number;
  readonly velocidadeMS: number;
  readonly inimigos: boolean;
}

export interface ParametrosModos {
  readonly vidasIniciais: number;
  readonly piquetesPorVida: number;
  readonly recuoCheckpointM: number;
  readonly margemReferencia: number;
  readonly dificuldades: Readonly<Record<Dificuldade, ParametrosDificuldade>>;
}

export interface RegrasPartida {
  /** null no Treinamento (sem colapso — FR-002). */
  readonly colapso: { readonly gracaS: number; readonly velocidadeMS: number } | null;
  /** Inimigos (e caixas de equipamento) só no Speedrun Difícil (FR-005; 005 FR-006). */
  readonly inimigos: boolean;
  /** Derrotas custam vida (só Speedrun). */
  readonly vidas: boolean;
  /** Cair num abismo derrota (Speedrun) ou leva ao último PM (Treinamento). */
  readonly quedaDerrota: boolean;
}

export class ErroModos extends Error {
  override name = 'ErroModos';
}

export const ehModo = (v: unknown): v is Modo => MODOS.includes(v as Modo);
export const ehDificuldade = (v: unknown): v is Dificuldade => DIFICULDADES.includes(v as Dificuldade);

function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new ErroModos(`modos.json: ${mensagem}`);
}

const numero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function carregarParametrosModos(dado: unknown): ParametrosModos {
  exigir(typeof dado === 'object' && dado !== null, 'objeto JSON esperado.');
  const d = dado as Record<string, unknown>;
  exigir(d.versaoEsquema === 1, 'versaoEsquema deve ser 1.');
  exigir(Number.isInteger(d.vidasIniciais) && (d.vidasIniciais as number) >= 1, 'vidasIniciais ≥ 1.');
  exigir(Number.isInteger(d.piquetesPorVida) && (d.piquetesPorVida as number) >= 1, 'piquetesPorVida ≥ 1.');
  exigir(numero(d.recuoCheckpointM) && d.recuoCheckpointM >= 0, 'recuoCheckpointM ≥ 0.');
  exigir(numero(d.margemReferencia) && d.margemReferencia >= 0, 'margemReferencia ≥ 0.');
  const difs = (d.dificuldades ?? {}) as Record<string, unknown>;
  const dificuldades = {} as Record<Dificuldade, ParametrosDificuldade>;
  for (const nome of DIFICULDADES) {
    const p = difs[nome] as Record<string, unknown> | undefined;
    exigir(typeof p === 'object' && p !== null, `dificuldades.${nome} ausente.`);
    exigir(numero(p.gracaS) && p.gracaS >= 0, `dificuldades.${nome}.gracaS ≥ 0.`);
    exigir(numero(p.velocidadeMS) && p.velocidadeMS > 0, `dificuldades.${nome}.velocidadeMS > 0.`);
    exigir(typeof p.inimigos === 'boolean', `dificuldades.${nome}.inimigos booleano.`);
    dificuldades[nome] = { gracaS: p.gracaS, velocidadeMS: p.velocidadeMS, inimigos: p.inimigos };
  }
  return {
    vidasIniciais: d.vidasIniciais as number,
    piquetesPorVida: d.piquetesPorVida as number,
    recuoCheckpointM: d.recuoCheckpointM,
    margemReferencia: d.margemReferencia,
    dificuldades,
  };
}

export function regrasDaPartida(modo: Modo, dificuldade: Dificuldade, p: ParametrosModos): RegrasPartida {
  if (modo === 'treinamento') return { colapso: null, inimigos: false, vidas: false, quedaDerrota: false };
  const d = p.dificuldades[dificuldade];
  return {
    colapso: { gracaS: d.gracaS, velocidadeMS: d.velocidadeMS },
    inimigos: d.inimigos,
    vidas: true,
    quedaDerrota: true,
  };
}
