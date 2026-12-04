/**
 * Viola caipira (spec 008, FR-012): cinco cursos de cordas duplas em afinação do tipo cebolão (aqui em Ré: o
 * acorde aberto de Ré maior). Funções puras que descrevem as cordas a soar; o sintetizador só as toca.
 */
export const CEBOLAO_RE: readonly number[] = [57, 62, 66, 69, 74];

export type QualidadeAcorde = 'M' | 'm';
export type DirecaoRasqueado = 'baixo' | 'cima';

export interface Corda {
  readonly midi: number;
  /** Dessintonia da corda dentro do curso (centésimos de semitom). */
  readonly cents: number;
}

/** Dessintonia das duas cordas de um curso: pequena e oposta, para o "chorus" característico. */
const DESSINTONIA_CENTS = 5;
/** Cursos graves (os dois primeiros) têm a segunda corda em oitava acima. */
const CURSOS_EM_OITAVA = 2;

/** Acorde por pestana: `raiz` semitons acima do Ré aberto; no menor, a terça (3º curso) desce um semitom. */
export function acordeCebolao(raiz: number, qualidade: QualidadeAcorde): number[] {
  return CEBOLAO_RE.map((m, curso) => m + raiz - (qualidade === 'm' && curso === 2 ? 1 : 0));
}

export function cordasDoCurso(curso: number, midi: number): [Corda, Corda] {
  const segunda = curso < CURSOS_EM_OITAVA ? midi + 12 : midi;
  return [
    { midi, cents: -DESSINTONIA_CENTS },
    { midi: segunda, cents: DESSINTONIA_CENTS },
  ];
}

/** Curso que toca uma nota solta (ponteado): os graves nos cursos de oitava, o resto em uníssono. */
export const cursoDaNota = (midi: number): number => (midi < 64 ? 0 : 4);

/** Rasqueado: os cursos entram escalonados em `espalhamentoS` no total (baixo = grave→agudo). */
export function rasquear(
  acorde: readonly number[],
  direcao: DirecaoRasqueado,
  espalhamentoS: number,
): { midi: number; curso: number; atrasoS: number }[] {
  const ordem = acorde.map((midi, curso) => ({ midi, curso }));
  if (direcao === 'cima') ordem.reverse();
  const n = Math.max(1, ordem.length - 1);
  return ordem.map((c, i) => ({ ...c, atrasoS: (espalhamentoS * i) / n }));
}
