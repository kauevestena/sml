/**
 * Tela de opções (HTML): remapeamento de teclas sem Ctrl/Meta/Alt e sem conflitos (FR-009, FR-010),
 * idioma (FR-011) e restauração dos padrões.
 */
import { definirIdioma, idiomaAtual, t, type Idioma } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { ACOES, MAPA_PADRAO, remapear, type Acao, type MapaTeclado } from '../input/mapeamento.ts';
import { CONFIG_PADRAO } from '../../persistencia/config.ts';
import { Menu, type ItemMenu } from '../ui/menu.ts';
import { TelaTeclasDisputa } from '../ui/teclasDisputa.ts';

const NOMES_TECLAS: Readonly<Record<string, string>> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Escape: 'Esc',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift ▸',
  Enter: 'Enter',
  Backspace: '⌫',
  Tab: 'Tab',
  Period: '.',
  Comma: ',',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  Minus: '-',
  Equal: '=',
};

export function nomeDaTecla(codigo: string): string {
  if (codigo === 'Space') return t('tecla.espaco');
  if (NOMES_TECLAS[codigo]) return NOMES_TECLAS[codigo];
  const letra = /^Key([A-Z])$/.exec(codigo) ?? /^Digit(\d)$/.exec(codigo);
  if (letra) return letra[1]!;
  const numpad = /^Numpad(\w+)$/.exec(codigo);
  if (numpad) return `Num ${numpad[1]}`;
  return codigo;
}

const porCento = (v: number): number => Math.round(v * 100);

const outroIdioma = (i: Idioma): Idioma => (i === 'pt-BR' ? 'en' : 'pt-BR');

export function alternarIdioma(ctx: Contexto): void {
  const novo = outroIdioma(idiomaAtual());
  definirIdioma(novo);
  ctx.salvarConfig({ ...ctx.config, idioma: novo });
}

export class TelaOpcoes {
  private readonly camada: HTMLElement;
  private readonly menu: Menu;
  private mensagem = '';
  private readonly ctx: Contexto;
  private readonly aoFechar: () => void;

  constructor(ctx: Contexto, aoFechar: () => void) {
    this.ctx = ctx;
    this.aoFechar = aoFechar;
    this.camada = ctx.overlay.camada('tela tela-opcoes');
    const itens: ItemMenu[] = [
      ...ACOES.map((acao) => ({
        rotulo: () => `${t(`acao.${acao}`)}: ${ctx.config.teclado[acao].map(nomeDaTecla).join(' / ')}`,
        acao: () => this.capturar(acao),
      })),
      { rotulo: () => t('opcoes.teclasDisputa'), acao: () => this.abrirTeclasDisputa() },
      {
        rotulo: () => t('opcoes.volumeMusica', { pct: porCento(ctx.config.volumes.musica) }),
        acao: () => this.ajustarVolume('musica'),
      },
      {
        rotulo: () => t('opcoes.volumeEfeitos', { pct: porCento(ctx.config.volumes.efeitos) }),
        acao: () => this.ajustarVolume('efeitos'),
      },
      {
        rotulo: () => t('menu.idioma', { idioma: t(`idioma.${idiomaAtual()}`) }),
        acao: () => alternarIdioma(ctx),
      },
      { rotulo: () => t('opcoes.restaurar'), acao: () => this.restaurar() },
      { rotulo: () => t('menu.voltar'), acao: () => this.fechar() },
    ];
    this.menu = new Menu(ctx, this.camada, itens, {
      titulo: () => t('opcoes.titulo'),
      subtitulo: () => t('opcoes.teclado'),
      rodape: () => this.mensagem,
      aoVoltar: () => this.fechar(),
      classe: 'menu-opcoes',
    });
  }

  fechar(): void {
    this.ctx.teclado.cancelarCaptura();
    this.menu.destruir();
    this.camada.remove();
    this.aoFechar();
  }

  /** Troca esta tela pela das teclas da disputa e volta para cá ao sair dela (spec 009, FR-011). */
  private abrirTeclasDisputa(): void {
    this.ctx.teclado.cancelarCaptura();
    this.menu.destruir();
    this.camada.remove();
    new TelaTeclasDisputa(this.ctx, () => new TelaOpcoes(this.ctx, this.aoFechar));
  }

  private aplicar(mapa: MapaTeclado): void {
    this.ctx.salvarConfig({ ...this.ctx.config, teclado: mapa });
    this.ctx.teclado.definirMapa(mapa);
  }

  /** Sobe o volume em passos de 10 %; passando de 100 % volta a 0 (som desligado). Efeito toca como amostra. */
  private ajustarVolume(canal: 'musica' | 'efeitos'): void {
    const atual = this.ctx.config.volumes[canal];
    const novo = atual >= 0.995 ? 0 : Math.min(1, Math.round((atual + 0.1) * 10) / 10);
    this.ctx.salvarConfig({ ...this.ctx.config, volumes: { ...this.ctx.config.volumes, [canal]: novo } });
    this.ctx.audio.aplicarVolumes();
    if (canal === 'efeitos') this.ctx.audio.efeito('piquete');
    this.menu.desenhar();
  }

  private restaurar(): void {
    this.aplicar(MAPA_PADRAO);
    this.ctx.salvarConfig({ ...this.ctx.config, volumes: CONFIG_PADRAO.volumes });
    this.ctx.audio.aplicarVolumes();
    this.mensagem = t('opcoes.restaurado');
    this.menu.desenhar();
  }

  private capturar(acao: Acao): void {
    const nome = t(`acao.${acao}`);
    this.mensagem = t('opcoes.pressioneTecla', { acao: nome });
    this.menu.desenhar();
    this.ctx.teclado.capturarProximaTecla((evento) => {
      if (evento.code === 'Escape') {
        this.mensagem = '';
      } else {
        const r = remapear(this.ctx.config.teclado, acao, evento.code);
        if (r.ok) {
          this.aplicar(r.mapa);
          this.mensagem = t('opcoes.salvo', { acao: nome });
        } else if (r.motivo === 'modificador') {
          this.mensagem = t('opcoes.erroModificador');
        } else {
          this.mensagem = t('opcoes.erroConflito', { acao: t(`acao.${r.acaoConflitante}`) });
        }
      }
      this.menu.desenhar();
    });
  }
}
