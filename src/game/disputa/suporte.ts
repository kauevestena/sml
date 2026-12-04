/**
 * Suporte da disputa (spec 009, FR-017): precisa de teclado ou de controle; aparelhos só de toque (ponteiro grosso e
 * sem passar o mouse por cima) não oferecem a entrada.
 */
export function disputaSuportada(
  matchMedia: ((consulta: string) => { readonly matches: boolean }) | undefined = typeof window ===
  'undefined'
    ? undefined
    : window.matchMedia?.bind(window),
): boolean {
  if (!matchMedia) return true;
  return !matchMedia('(hover: none) and (pointer: coarse)').matches;
}
