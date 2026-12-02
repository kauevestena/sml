/**
 * Formatação de tempos de fase (spec 004): mm:ss,d em PT-BR e mm:ss.d em EN.
 */
import { idiomaAtual } from '../../i18n/i18n.ts';

export function formatarTempo(segundos: number): string {
  const decimos = Math.floor(Math.max(0, segundos) * 10);
  const mm = String(Math.floor(decimos / 600)).padStart(2, '0');
  const ss = String(Math.floor(decimos / 10) % 60).padStart(2, '0');
  const sep = idiomaAtual() === 'pt-BR' ? ',' : '.';
  return `${mm}:${ss}${sep}${decimos % 10}`;
}

export const estrelasTexto = (n: number): string => '★'.repeat(n) + '☆'.repeat(3 - n);
