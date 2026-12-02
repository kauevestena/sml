/**
 * Fonte de entrada: teclado (FR-009). Usa `KeyboardEvent.code` e o mapeamento remapeável.
 * Combinações com Ctrl/Meta/Alt são ignoradas (ficam para o navegador).
 */
import type { ControladorEntrada } from './acoes.ts';
import { acaoDaTecla, type MapaTeclado } from './mapeamento.ts';

export type OuvinteTeclaBruta = (evento: KeyboardEvent) => void;

export class FonteTeclado {
  private mapa: MapaTeclado;
  private capturador: ((evento: KeyboardEvent) => void) | null = null;
  private readonly ouvintesBrutos = new Set<OuvinteTeclaBruta>();
  private readonly entrada: ControladorEntrada;
  private readonly alvo: Window;

  constructor(entrada: ControladorEntrada, mapa: MapaTeclado, alvo: Window = window) {
    this.entrada = entrada;
    this.mapa = mapa;
    this.alvo = alvo;
    alvo.addEventListener('keydown', this.aoDescer);
    alvo.addEventListener('keyup', this.aoSubir);
    alvo.addEventListener('blur', this.aoPerderFoco);
  }

  definirMapa(mapa: MapaTeclado): void {
    this.mapa = mapa;
    this.entrada.liberar('teclado');
  }

  /** Entrega a próxima tecla apertada a `aoCapturar` (tela de remapeamento) em vez de ao jogo. */
  capturarProximaTecla(aoCapturar: (evento: KeyboardEvent) => void): void {
    this.entrada.liberar('teclado');
    this.capturador = aoCapturar;
  }

  cancelarCaptura(): void {
    this.capturador = null;
  }

  /** Teclas brutas (menus usam Enter/Espaço/Esc diretamente). */
  aoTeclaBruta(ouvinte: OuvinteTeclaBruta): () => void {
    this.ouvintesBrutos.add(ouvinte);
    return () => this.ouvintesBrutos.delete(ouvinte);
  }

  destruir(): void {
    this.alvo.removeEventListener('keydown', this.aoDescer);
    this.alvo.removeEventListener('keyup', this.aoSubir);
    this.alvo.removeEventListener('blur', this.aoPerderFoco);
  }

  private readonly aoDescer = (evento: KeyboardEvent) => {
    if (this.capturador) {
      evento.preventDefault();
      const capturador = this.capturador;
      this.capturador = null;
      capturador(evento);
      return;
    }
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
    const acao = acaoDaTecla(this.mapa, evento.code);
    if (acao) evento.preventDefault();
    if (!evento.repeat) for (const ouvinte of [...this.ouvintesBrutos]) ouvinte(evento);
    if (acao) this.entrada.definir('teclado', acao, true);
  };

  private readonly aoSubir = (evento: KeyboardEvent) => {
    const acao = acaoDaTecla(this.mapa, evento.code);
    if (acao) this.entrada.definir('teclado', acao, false);
  };

  private readonly aoPerderFoco = () => this.entrada.liberar('teclado');
}
