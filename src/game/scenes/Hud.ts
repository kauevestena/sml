/**
 * HUD em HTML (FR-012): canto superior esquerdo reservado ao levantamento (spec 002); canto superior direito
 * para tempo e vidas (spec 004); avisos curtos no centro.
 */
import { aoMudarIdioma, t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { el } from '../ui/overlay.ts';

export class Hud {
  private readonly raiz: HTMLElement;
  private readonly levantamento: HTMLElement;
  private readonly status: HTMLElement;
  private readonly aviso: HTMLElement;
  private segundos = 0;
  private timerAviso: number | undefined;
  private readonly sairIdioma: () => void;

  constructor(ctx: Contexto) {
    this.raiz = ctx.overlay.camada('hud');
    this.levantamento = el('div', 'hud-levantamento');
    this.status = el('div', 'hud-status');
    this.aviso = el('div', 'hud-aviso');
    this.aviso.setAttribute('role', 'status');
    this.raiz.append(this.levantamento, this.status, this.aviso);
    this.sairIdioma = aoMudarIdioma(() => this.desenhar());
    this.desenhar();
  }

  atualizarTempo(segundos: number): void {
    const inteiro = Math.floor(segundos);
    if (inteiro === this.segundos) return;
    this.segundos = inteiro;
    this.desenharStatus();
  }

  avisar(texto: string, duracaoMs = 2500): void {
    this.aviso.textContent = texto;
    this.aviso.classList.add('visivel');
    window.clearTimeout(this.timerAviso);
    this.timerAviso = window.setTimeout(() => this.aviso.classList.remove('visivel'), duracaoMs);
  }

  destruir(): void {
    window.clearTimeout(this.timerAviso);
    this.sairIdioma();
    this.raiz.remove();
  }

  private desenhar(): void {
    this.levantamento.replaceChildren(
      el('div', 'hud-rotulo', t('hud.levantamento')),
      el('div', 'hud-valor', t('hud.semLances')),
    );
    this.desenharStatus();
  }

  private desenharStatus(): void {
    const mm = String(Math.floor(this.segundos / 60)).padStart(2, '0');
    const ss = String(this.segundos % 60).padStart(2, '0');
    this.status.replaceChildren(
      el('div', '', `${t('hud.tempo')} ${mm}:${ss}`),
      el('div', '', `${t('hud.vidas')} —`),
    );
  }
}
