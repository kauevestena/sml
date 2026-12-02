/**
 * Fonte de entrada: botões virtuais de toque (FR-009), em HTML sobre o canvas, semitransparentes.
 * Aparecem em dispositivos de toque; em retrato, um aviso pede para girar o aparelho.
 */
import { aoMudarIdioma, t } from '../../i18n/i18n.ts';
import type { ControladorEntrada } from './acoes.ts';
import type { Acao } from './mapeamento.ts';

interface DefBotao {
  readonly acao: Acao;
  readonly rotulo: string;
  readonly classe: string;
}

const BOTOES: readonly DefBotao[] = [
  { acao: 'esquerda', rotulo: '◀', classe: 'toque-esquerda' },
  { acao: 'direita', rotulo: '▶', classe: 'toque-direita' },
  { acao: 'baixo', rotulo: '▼', classe: 'toque-baixo' },
  { acao: 'cima', rotulo: '▲', classe: 'toque-cima' },
  { acao: 'pular', rotulo: 'A', classe: 'toque-a' },
  { acao: 'correr', rotulo: 'B', classe: 'toque-b' },
  { acao: 'instalar', rotulo: 'Y', classe: 'toque-y' },
  { acao: 'pausa', rotulo: '❚❚', classe: 'toque-pausa' },
];

export const ehDispositivoDeToque = () =>
  window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;

export class FonteToque {
  readonly elemento: HTMLElement;
  private readonly aviso: HTMLElement;

  constructor(entrada: ControladorEntrada, pai: HTMLElement, opacidade: number) {
    this.elemento = document.createElement('div');
    this.elemento.className = 'toque';
    this.elemento.style.setProperty('--opacidade-toque', String(opacidade));
    for (const def of BOTOES) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = `toque-botao ${def.classe}`;
      botao.textContent = def.rotulo;
      botao.setAttribute('aria-label', def.acao);
      const soltar = () => entrada.definir('toque', def.acao, false);
      botao.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        botao.setPointerCapture?.(e.pointerId);
        entrada.definir('toque', def.acao, true);
      });
      botao.addEventListener('pointerup', soltar);
      botao.addEventListener('pointercancel', soltar);
      botao.addEventListener('lostpointercapture', soltar);
      botao.addEventListener('contextmenu', (e) => e.preventDefault());
      this.elemento.appendChild(botao);
    }
    pai.appendChild(this.elemento);

    this.aviso = document.createElement('div');
    this.aviso.className = 'aviso-retrato';
    document.body.appendChild(this.aviso);
    const traduzir = () => (this.aviso.textContent = t('toque.girar'));
    traduzir();
    aoMudarIdioma(traduzir);

    const ativar = () => document.body.classList.add('com-toque');
    if (ehDispositivoDeToque()) ativar();
    window.addEventListener('touchstart', ativar, { once: true, passive: true });
  }

  mostrar(visivel: boolean): void {
    this.elemento.hidden = !visivel;
  }
}
