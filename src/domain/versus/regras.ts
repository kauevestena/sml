/**
 * Regras da partida de cada pista da disputa (spec 009, FR-007, FR-008): sem vidas; derrota, queda e seção
 * rejeitada levam ao último ponto seguro com penalidade de tempo (a cena soma a penalidade na sessão).
 * Velocidade e Pontos seguem o colapso e os inimigos da dificuldade (spec 004); a Precisão não tem colapso
 * nem inimigos.
 */
import type { Dificuldade, ParametrosModos, RegrasPartida } from '../modos/modos.ts';
import type { ModoDisputa } from './decisao.ts';

export function regrasDaDisputa(
  modo: ModoDisputa,
  dificuldade: Dificuldade,
  p: ParametrosModos,
): RegrasPartida {
  if (modo === 'precisao') return { colapso: null, inimigos: false, vidas: false, quedaDerrota: false };
  const d = p.dificuldades[dificuldade];
  return {
    colapso: { gracaS: d.gracaS, velocidadeMS: d.velocidadeMS },
    inimigos: d.inimigos,
    vidas: false,
    quedaDerrota: false,
  };
}
