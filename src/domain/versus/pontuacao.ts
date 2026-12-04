/**
 * Pontuação da disputa (spec 009, FR-005 e FR-006). Funções puras; os parâmetros vêm de `versus.json` (tipo jogo).
 */
export interface PesosPontuacao {
  readonly pesoTempo: number;
  readonly pesoPrecisao: number;
  /** Fator f de t_lim = f · t_ref (> 1). */
  readonly fatorLimite: number;
}

export interface MedidaPista {
  /** Erro de fechamento (mm, com sinal). */
  readonly ecMm: number;
  /** Tolerância t (mm) do trecho (spec 002 FR-018). */
  readonly toleranciaMm: number;
  /** Tempo de relógio até fechar + penalidades (s). */
  readonly tempoS: number;
  /** Tempo mínimo estimado da fase na dificuldade (s). */
  readonly tRefS: number;
}

/** Nota de qualidade (0–100): `100 · max(0, 1 − |Ec|/t)`. Tolerância inválida zera. */
export function qualidade(ecMm: number, toleranciaMm: number): number {
  if (!(toleranciaMm > 0)) return 0;
  return 100 * Math.max(0, 1 - Math.abs(ecMm) / toleranciaMm);
}

/** `S_t = clamp((t_lim − tempo) / (t_lim − t_ref), 0, 1)` com `t_lim = f · t_ref`. */
export function notaTempo(tempoS: number, tRefS: number, fatorLimite: number): number {
  if (!(fatorLimite > 1)) throw new Error('fator de limite deve ser maior que 1');
  const limite = fatorLimite * tRefS;
  return Math.min(1, Math.max(0, (limite - tempoS) / (limite - tRefS)));
}

/** `pontos = 1000 · (w_t · S_t + w_p · S_p)` (modo Pontos). */
export function pontos(p: PesosPontuacao, m: MedidaPista): number {
  const st = notaTempo(m.tempoS, m.tRefS, p.fatorLimite);
  const sp = qualidade(m.ecMm, m.toleranciaMm) / 100;
  return 1000 * (p.pesoTempo * st + p.pesoPrecisao * sp);
}
