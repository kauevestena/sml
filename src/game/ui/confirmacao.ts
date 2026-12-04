/**
 * Modal de confirmação ("Tem certeza?") sobre qualquer tela (spec 008 US7, FR-023): fundo escurecido, janela com a
 * pergunta e a opção segura ("Cancelar") primeiro e selecionada. Esc, B ou "correr" cancelam; teclado, controle,
 * mouse e toque funcionam como em qualquer `Menu`, sem atalhos com Ctrl/Cmd/Alt.
 */
import { t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { Menu } from './menu.ts';

export interface OpcoesConfirmacao {
  /** Pergunta em destaque (título da janela). */
  readonly pergunta: () => string;
  /** Explicação do que acontece ao confirmar. */
  readonly texto?: () => string;
  readonly rotuloSim: () => string;
  readonly aoConfirmar: () => void;
  readonly aoCancelar: () => void;
}

/** Abre o modal; devolve uma função que o fecha (chamada também antes de `aoConfirmar`/`aoCancelar`). */
export function confirmar(ctx: Contexto, opcoes: OpcoesConfirmacao): () => void {
  const camada = ctx.overlay.camada('tela tela-modal');
  camada.setAttribute('role', 'dialog');
  camada.setAttribute('aria-modal', 'true');
  camada.setAttribute('aria-label', opcoes.pergunta());
  let menu: Menu | null = null;
  const fechar = () => {
    menu?.destruir();
    menu = null;
    camada.remove();
  };
  const cancelar = () => {
    fechar();
    opcoes.aoCancelar();
  };
  menu = new Menu(
    ctx,
    camada,
    [
      { rotulo: () => t('base.cancelar'), acao: cancelar },
      {
        rotulo: opcoes.rotuloSim,
        acao: () => {
          fechar();
          opcoes.aoConfirmar();
        },
      },
    ],
    {
      titulo: opcoes.pergunta,
      subtitulo: opcoes.texto,
      aoVoltar: cancelar,
      classe: 'menu-confirmar',
      inicial: 0,
    },
  );
  return fechar;
}
