/**
 * Atribuição de dispositivos aos dois jogadores da disputa (spec 009, FR-011, US3).
 *
 * "Aperte um botão" no lobby: um controle que ainda não tem dono fica com o primeiro lugar vazio; uma tecla do
 * conjunto do jogador J dá o teclado a J (se J já tem controle, o teclado assume o outro jogador, que usa o conjunto
 * de teclas do seu lugar). Os lugares podem ser trocados antes da largada. A desconexão de um controle esvazia o
 * lugar e exige nova atribuição. TypeScript puro: quem lê os dispositivos fica em `src/game`.
 */
export type Jogador = 0 | 1;

export type Fonte = { readonly tipo: 'teclado' } | { readonly tipo: 'gamepad'; readonly indice: number };

export type ModoEntrada = 'doisControles' | 'controleETeclado' | 'teclado';

export interface DicasLobby {
  /** "Recomendado: pelo menos 1 controle" (US3.5). */
  readonly recomendarControle: boolean;
  /** Teclados baratos podem não registrar muitas teclas ao mesmo tempo (ghosting). */
  readonly avisoTeclado: boolean;
}

const outro = (j: Jogador): Jogador => (j === 0 ? 1 : 0);

export class Atribuicao {
  private readonly lugares: [Fonte | null, Fonte | null] = [null, null];
  private readonly esperando = new Set<Jogador>();

  fonte(jogador: Jogador): Fonte | null {
    return this.lugares[jogador];
  }

  pronta(): boolean {
    return this.lugares[0] !== null && this.lugares[1] !== null;
  }

  modoEntrada(): ModoEntrada | null {
    const [a, b] = this.lugares;
    if (!a || !b) return null;
    const controles = Number(a.tipo === 'gamepad') + Number(b.tipo === 'gamepad');
    return controles === 2 ? 'doisControles' : controles === 1 ? 'controleETeclado' : 'teclado';
  }

  jogadorDoGamepad(indice: number): Jogador | null {
    for (const j of [0, 1] as const) {
      const f = this.lugares[j];
      if (f?.tipo === 'gamepad' && f.indice === indice) return j;
    }
    return null;
  }

  /** Jogadores cujo controle caiu e ainda não foram reatribuídos. */
  aguardandoReatribuicao(): Jogador[] {
    return ([0, 1] as const).filter((j) => this.esperando.has(j) && this.lugares[j] === null);
  }

  /** Um botão do controle `indice` foi apertado. Devolve o jogador que o recebeu, ou null se nada mudou. */
  apertarGamepad(indice: number): Jogador | null {
    if (this.jogadorDoGamepad(indice) !== null) return null;
    const lugar = this.lugares[0] === null ? 0 : this.lugares[1] === null ? 1 : null;
    if (lugar === null) return null;
    this.ocupar(lugar, { tipo: 'gamepad', indice });
    return lugar;
  }

  /** Uma tecla do conjunto do jogador `doConjunto` foi apertada. Devolve quem ficou com o teclado, ou null. */
  apertarTeclado(doConjunto: Jogador): Jogador | null {
    const meu = this.lugares[doConjunto];
    if (meu === null) {
      this.ocupar(doConjunto, { tipo: 'teclado' });
      return doConjunto;
    }
    if (meu.tipo === 'teclado') return null;
    const j = outro(doConjunto);
    if (this.lugares[j] !== null) return null;
    this.ocupar(j, { tipo: 'teclado' });
    return j;
  }

  /** Esvazia o lugar de `jogador` para receber outro dispositivo. */
  liberar(jogador: Jogador): void {
    this.lugares[jogador] = null;
  }

  trocar(): void {
    this.lugares.reverse();
  }

  /** O controle `indice` foi desconectado. Devolve o jogador afetado, ou null se ele não era de ninguém. */
  desconectarGamepad(indice: number): Jogador | null {
    const j = this.jogadorDoGamepad(indice);
    if (j === null) return null;
    this.lugares[j] = null;
    this.esperando.add(j);
    return j;
  }

  private ocupar(jogador: Jogador, fonte: Fonte): void {
    this.lugares[jogador] = fonte;
    this.esperando.delete(jogador);
  }
}

export function dicasDoLobby(controlesConectados: number, atribuicao: Atribuicao): DicasLobby {
  return {
    recomendarControle: controlesConectados === 0,
    avisoTeclado: controlesConectados === 0 || atribuicao.modoEntrada() === 'teclado',
  };
}
