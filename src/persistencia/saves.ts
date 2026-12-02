/**
 * Persistência dos dois saves (spec 004, FR-009): uma chave de localStorage por modo, para que um nunca altere o
 * outro (SC-004). Leitura tolerante (campos inválidos voltam ao padrão) e escrita que ignora falhas (modo privado,
 * cota cheia), como a configuração.
 */
import type { Modo, ParametrosModos } from '../domain/modos/modos.ts';
import { lerSave, type Save } from '../domain/progresso/save.ts';
import type { Armazenamento } from './config.ts';

export const CHAVE_SAVE: Readonly<Record<Modo, string>> = {
  treinamento: 'str.save.treinamento',
  speedrun: 'str.save.speedrun',
};

export function carregarSave(armazenamento: Armazenamento | null, modo: Modo, p: ParametrosModos): Save {
  let texto: string | null;
  try {
    texto = armazenamento?.getItem(CHAVE_SAVE[modo]) ?? null;
  } catch {
    texto = null;
  }
  return lerSave(texto, modo, p);
}

export function gravarSave(armazenamento: Armazenamento | null, save: Save): void {
  try {
    armazenamento?.setItem(CHAVE_SAVE[save.tipo], JSON.stringify(save));
  } catch {
    // Armazenamento cheio ou bloqueado: segue sem persistir.
  }
}
