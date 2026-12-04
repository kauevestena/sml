/**
 * Alturas: MIDI → Hz e deslocamento por graus dentro de uma escala (terças e sextas paralelas da dupla caipira).
 * TypeScript puro (spec 008, FR-014).
 */
export type Escala = 'maior' | 'menor';

const GRAUS: Readonly<Record<Escala, readonly number[]>> = {
  maior: [0, 2, 4, 5, 7, 9, 11],
  menor: [0, 2, 3, 5, 7, 8, 10],
};

export const hzDeMidi = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/**
 * Nota `graus` passos de escala acima (positivo) ou abaixo (negativo) de `midi`, na escala de `tonica`.
 * Nota fora da escala é tratada como o grau imediatamente abaixo. Terça = ±2 graus; sexta = ±5 graus.
 */
export function notaNaEscala(midi: number, tonica: number, escala: Escala, graus: number): number {
  const passos = GRAUS[escala];
  const rel = midi - tonica;
  const oitava = Math.floor(rel / 12);
  const classe = rel - oitava * 12;
  let indice = 0;
  for (let i = 0; i < passos.length; i++) if (passos[i]! <= classe) indice = i;
  const alvo = indice + graus;
  const o = oitava + Math.floor(alvo / passos.length);
  const i = ((alvo % passos.length) + passos.length) % passos.length;
  return tonica + o * 12 + passos[i]!;
}
