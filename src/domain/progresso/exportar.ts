/**
 * Exportar e importar um save como arquivo (spec 006 FR-005, SC-002): para trocar de computador no laboratório.
 * O arquivo leva o tipo do save; importar só substitui o save do mesmo tipo (o outro nunca muda — 004 SC-004).
 */
import type { Modo, ParametrosModos } from '../modos/modos.ts';
import { normalizarSave, type Save } from './save.ts';

export const APP_ARQUIVO = 'str-super-topografo-romario';

export function exportarSave(save: Save, data: string): string {
  return JSON.stringify({ app: APP_ARQUIVO, versao: 1, exportadoEm: data, save }, null, 2);
}

export type ResultadoImportacao =
  | { readonly ok: true; readonly save: Save }
  | { readonly ok: false; readonly motivo: 'invalido' | 'outroJogo' | 'outroSave'; readonly tipo?: Modo };

export function importarSave(texto: string, tipo: Modo, p: ParametrosModos): ResultadoImportacao {
  let d: unknown;
  try {
    d = JSON.parse(texto);
  } catch {
    return { ok: false, motivo: 'invalido' };
  }
  if (typeof d !== 'object' || d === null) return { ok: false, motivo: 'invalido' };
  const arq = d as { app?: unknown; save?: { tipo?: unknown } };
  if (arq.app !== APP_ARQUIVO) return { ok: false, motivo: 'outroJogo' };
  const t = arq.save?.tipo;
  if (t !== tipo)
    return { ok: false, motivo: 'outroSave', tipo: t === 'treinamento' || t === 'speedrun' ? t : undefined };
  return { ok: true, save: normalizarSave(arq.save, tipo, p) };
}
