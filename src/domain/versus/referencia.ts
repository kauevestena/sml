/**
 * Tempo de referência t_ref da disputa (spec 009, FR-006): o tempo mínimo estimado da fase na dificuldade escolhida,
 * dado pela corrida de referência ("fantasma" — spec 004 SC-002; mesmo cálculo do `validar-fases`).
 */
import type { FaseCarregada } from '../fase/carregarFase.ts';
import type { Regras } from '../nivelamento/regras.ts';
import { margemMaxima } from '../modos/referencia.ts';
import type { Dificuldade, ParametrosModos } from '../modos/modos.ts';

export function tempoReferenciaS(
  fase: FaseCarregada,
  regras: Regras,
  dificuldade: Dificuldade,
  modos: ParametrosModos,
  vCorrerMS: number,
): number {
  const { gracaS, velocidadeMS } = modos.dificuldades[dificuldade];
  const r = margemMaxima({ fase, regras, colapso: { gracaS, velocidadeMS }, vCorrerMS });
  if (!(r.tempoS > 0) || !Number.isFinite(r.tempoS))
    throw new Error(`t_ref indefinido para a fase ${fase.def.id} em ${dificuldade}`);
  return r.tempoS;
}
