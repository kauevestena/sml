/**
 * HUD em HTML (FR-012): canto superior esquerdo reservado ao levantamento (spec 002); canto superior direito
 * para tempo, vidas, piquetes e distância do colapso (spec 004, FR-008); avisos curtos no centro.
 */
import { aoMudarIdioma, idiomaAtual, t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { el } from '../ui/overlay.ts';
import { formatarTempo } from '../ui/tempo.ts';

export interface StatusHud {
  readonly tempoS: number;
  /** null no Treinamento (sem vidas). */
  readonly vidas: number | null;
  readonly piquetes: number;
  /** EPIs complementares em uso (spec 005), já traduzidos; null sem bestiário na fase. */
  readonly epi?: string | null;
  /** Colapso: contagem da graça, ou distância da frente ao ponto protegido (m); null sem colapso. */
  readonly colapso: { readonly gracaS: number } | { readonly distanciaM: number | null } | null;
  /** Linhas extras com classe CSS (disputa, spec 009: penalidades, pontos, janela final). */
  readonly extras?: readonly (readonly [string, string])[];
  /** Sem a linha de piquetes (a disputa não os conta). */
  readonly semPiquetes?: boolean;
}

/** Abaixo desta distância (m) o colapso aparece em alerta. */
const ALERTA_COLAPSO_M = 10;

export class Hud {
  private readonly raiz: HTMLElement;
  private readonly caixaLevantamento: HTMLElement;
  private readonly status: HTMLElement;
  private readonly aviso: HTMLElement;
  private estado: StatusHud = { tempoS: 0, vidas: null, piquetes: 0, colapso: null };
  private assinatura = '';
  private linhasLevantamento: (() => string[]) | null = null;
  private timerAviso: number | undefined;
  private readonly sairIdioma: () => void;

  /** `pai`: contêiner de uma pista da disputa (spec 009); sem ele, o HUD cobre a tela inteira. */
  constructor(ctx: Contexto, pai: HTMLElement | null = null) {
    if (pai) {
      this.raiz = el('div', 'camada hud');
      pai.appendChild(this.raiz);
    } else this.raiz = ctx.overlay.camada('hud');
    this.caixaLevantamento = el('div', 'hud-levantamento');
    this.status = el('div', 'hud-status');
    this.aviso = el('div', 'hud-aviso');
    this.aviso.setAttribute('role', 'status');
    this.raiz.append(this.caixaLevantamento, this.status, this.aviso);
    this.sairIdioma = aoMudarIdioma(() => this.desenhar());
    this.desenhar();
  }

  /** Atualiza o canto direito; só redesenha quando o texto muda (décimos de segundo, metros). */
  atualizarStatus(s: StatusHud): void {
    this.estado = s;
    this.desenharStatus();
  }

  /** Preenche a área de levantamento (spec 002, FR-009); a função é reavaliada ao trocar de idioma. */
  levantamento(linhas: (() => string[]) | null): void {
    this.linhasLevantamento = linhas;
    this.desenhar();
  }

  avisar(texto: string, duracaoMs = 2500): void {
    this.aviso.textContent = texto;
    this.aviso.classList.add('visivel');
    window.clearTimeout(this.timerAviso);
    this.timerAviso = window.setTimeout(() => this.aviso.classList.remove('visivel'), duracaoMs);
  }

  /** Camada para elementos posicionados sobre o mundo (etiquetas de leitura, mini-perfil). */
  get camada(): HTMLElement {
    return this.raiz;
  }

  destruir(): void {
    window.clearTimeout(this.timerAviso);
    this.sairIdioma();
    this.raiz.remove();
  }

  private desenhar(): void {
    const linhas = this.linhasLevantamento?.() ?? [t('hud.semLances')];
    this.caixaLevantamento.replaceChildren(
      el('div', 'hud-rotulo', t('hud.levantamento')),
      ...linhas.map((l) => el('div', 'hud-valor', l)),
    );
    this.assinatura = '';
    this.desenharStatus();
  }

  private desenharStatus(): void {
    const s = this.estado;
    const linhas: [string, string][] = [['', `${t('hud.tempo')} ${formatarTempo(s.tempoS)}`]];
    if (!s.semPiquetes) {
      linhas.push(['', s.vidas === null ? t('hud.semVidas') : `${t('hud.vidas')} ×${s.vidas}`]);
      linhas.push(['', `${t('hud.piquetes')} ×${s.piquetes}`]);
    }
    for (const extra of s.extras ?? []) linhas.push([extra[0], extra[1]]);
    if (s.epi) linhas.push(['hud-epi', s.epi]);
    const c = s.colapso;
    if (c && 'gracaS' in c) linhas.push(['hud-colapso', t('hud.colapsoEm', { s: Math.ceil(c.gracaS) })]);
    else if (c && c.distanciaM !== null) {
      const m = Math.max(0, c.distanciaM);
      linhas.push([
        m < ALERTA_COLAPSO_M ? 'hud-colapso alerta' : 'hud-colapso',
        t('hud.colapsoDist', { m: m.toLocaleString(idiomaAtual(), { maximumFractionDigits: 0 }) }),
      ]);
    }
    const assinatura = linhas.map(([c1, x]) => c1 + x).join('|');
    if (assinatura === this.assinatura) return;
    this.assinatura = assinatura;
    this.status.replaceChildren(...linhas.map(([classe, texto]) => el('div', classe, texto)));
  }
}
