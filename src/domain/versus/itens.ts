/**
 * Itens de disputa (spec 009, FR-010): um item por vez na mão, lançado na pista do rival, com recarga depois do uso.
 */
import type { Rng } from '../rng.ts';
import type { TipoItem } from './parametros.ts';

export class ReservaItem {
  item: TipoItem | null = null;
  private liberaEmS = 0;

  podeAbrir(agoraS: number): boolean {
    return this.item === null && agoraS >= this.liberaEmS;
  }

  abrir(tipo: TipoItem, agoraS: number): boolean {
    if (!this.podeAbrir(agoraS)) return false;
    this.item = tipo;
    return true;
  }

  /** Usa o item da mão e inicia a recarga; sem item, não faz nada. */
  usar(agoraS: number, recargaS: number): TipoItem | null {
    const item = this.item;
    if (item === null) return null;
    this.item = null;
    this.liberaEmS = agoraS + recargaS;
    return item;
  }

  recargaRestanteS(agoraS: number): number {
    return Math.max(0, this.liberaEmS - agoraS);
  }
}

export function sortearItem(itens: readonly TipoItem[], rng: Rng): TipoItem {
  if (itens.length === 0) throw new Error('itens: conjunto vazio');
  return itens[rng.inteiro(0, itens.length - 1)]!;
}
