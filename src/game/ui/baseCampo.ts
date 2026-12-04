/**
 * Base de campo (spec 006, FR-006, FR-005): do mapa-múndi, dá acesso a opções, EPIs e bestiário, glossário, tutorial,
 * exportar e importar o save (arquivo JSON, sem servidor), às fases de teste e a reiniciar o save ativo.
 */
import { exportarSave, importarSave } from '../../domain/progresso/exportar.ts';
import { saveNovo, type Save } from '../../domain/progresso/save.ts';
import { t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { FASES_DISPONIVEIS } from '../fases.ts';
import { TelaOpcoes } from '../scenes/Opcoes.ts';
import { conteudoBestiario } from './bestiario.ts';
import { Menu, type ItemMenu } from './menu.ts';
import { el } from './overlay.ts';

const TERMOS_GLOSSARIO = [
  'rn',
  'pm',
  'mira',
  'visada',
  'visadasIguais',
  'lance',
  'secao',
  'ec',
  'tolerancia',
  'trigonometrico',
  'zenital',
  'epi',
  'fase',
] as const;
const PASSOS_TUTORIAL = [1, 2, 3, 4, 5, 6] as const;

export interface AcoesBaseCampo {
  readonly save: () => Save;
  /** Nome e recordes de uma fase de teste (vêm da cena, que já tem os JSON das fases). */
  readonly nomeFase: (id: string) => string;
  readonly recordes: (id: string) => string;
  readonly entrarNaFase: (id: string) => void;
  /** Troca o save ativo por outro (importar ou reiniciar). */
  readonly gravar: (save: Save) => void;
  /** Fecha a base; `aviso` (opcional) aparece no mapa, que recarrega se o save mudou. */
  readonly voltarAoMapa: (aviso?: string) => void;
  readonly irAoTitulo: () => void;
}

export const nomeArquivoSave = (save: Save): string => `str-save-${save.tipo}.json`;

/** Baixa um texto como arquivo (Blob + âncora com `download`). */
function baixar(nome: string, texto: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Abre o seletor de arquivo e devolve o texto escolhido (null se cancelar). */
function escolherArquivo(): Promise<string | null> {
  return new Promise((resolver) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      const arquivo = input.files?.[0];
      input.remove();
      if (!arquivo) return resolver(null);
      arquivo.text().then(resolver, () => resolver(null));
    });
    input.addEventListener('cancel', () => {
      input.remove();
      resolver(null);
    });
    document.body.appendChild(input);
    input.click();
  });
}

const dataDeHoje = () => new Date().toISOString().slice(0, 10);

export class BaseCampo {
  private menu: Menu | null = null;
  private mensagem = '';
  private readonly ctx: Contexto;
  private readonly camada: HTMLElement;
  private readonly acoes: AcoesBaseCampo;
  private opcoes: TelaOpcoes | null = null;

  constructor(ctx: Contexto, camada: HTMLElement, acoes: AcoesBaseCampo) {
    this.ctx = ctx;
    this.camada = camada;
    this.acoes = acoes;
    this.abrir();
  }

  destruir(): void {
    this.menu?.destruir();
    this.menu = null;
  }

  private nomeSave(): string {
    return t(`save.${this.acoes.save().tipo}`);
  }

  private mostrar(itens: readonly ItemMenu[], opcoes: ConstructorParameters<typeof Menu>[3]): void {
    this.menu?.destruir();
    this.menu = new Menu(this.ctx, this.camada, itens, opcoes);
  }

  /** Painel de texto com rolagem e um item "Voltar" para a base. */
  private painel(cabecalho: () => HTMLElement): void {
    this.mostrar([{ rotulo: () => t('menu.voltar'), acao: () => this.abrir() }], {
      cabecalho,
      aoVoltar: () => this.abrir(),
      classe: 'menu-resultado',
    });
  }

  private abrir(): void {
    this.mostrar(
      [
        { rotulo: () => t('menu.opcoes'), acao: () => this.abrirOpcoes() },
        { rotulo: () => t('menu.bestiario'), acao: () => this.painel(conteudoBestiario) },
        { rotulo: () => t('base.glossario'), acao: () => this.painel(() => this.glossario()) },
        { rotulo: () => t('base.tutorial'), acao: () => this.painel(() => this.tutorial()) },
        { rotulo: () => t('base.exportar'), acao: () => this.exportar() },
        { rotulo: () => t('base.importar'), acao: () => void this.importar() },
        { rotulo: () => t('base.fasesTeste'), acao: () => this.abrirFases() },
        { rotulo: () => t('base.reiniciar'), acao: () => this.confirmarReinicio() },
        { rotulo: () => t('mapa.voltarTitulo'), acao: () => this.acoes.irAoTitulo() },
        { rotulo: () => t('menu.voltar'), acao: () => this.acoes.voltarAoMapa() },
      ],
      {
        titulo: () => t('base.titulo'),
        subtitulo: () => t('base.subtitulo', { save: this.nomeSave() }),
        rodape: this.mensagem ? () => this.mensagem : undefined,
        aoVoltar: () => this.acoes.voltarAoMapa(),
        classe: 'menu-mapa',
      },
    );
  }

  private abrirOpcoes(): void {
    this.menu?.destruir();
    this.menu = null;
    this.opcoes = new TelaOpcoes(this.ctx, () => {
      this.opcoes = null;
      this.abrir();
    });
  }

  private glossario(): HTMLElement {
    const raiz = el('div', 'resultado bestiario');
    raiz.appendChild(el('h1', 'menu-titulo', t('glossario.titulo')));
    const grade = el('div', 'fichas');
    for (const termo of TERMOS_GLOSSARIO) {
      const f = el('div', 'ficha');
      f.append(
        el('h3', 'ficha-titulo', t(`glossario.${termo}.nome`)),
        el('p', 'ficha-texto', t(`glossario.${termo}.texto`)),
      );
      grade.appendChild(f);
    }
    raiz.appendChild(grade);
    return raiz;
  }

  private tutorial(): HTMLElement {
    const raiz = el('div', 'resultado bestiario');
    raiz.appendChild(el('h1', 'menu-titulo', t('tutorial.titulo')));
    const grade = el('div', 'fichas');
    for (const n of PASSOS_TUTORIAL) {
      const f = el('div', 'ficha');
      f.append(
        el('h3', 'ficha-titulo', t(`tutorial.passo${n}.nome`)),
        el('p', 'ficha-texto', t(`tutorial.passo${n}.texto`)),
      );
      grade.appendChild(f);
    }
    raiz.appendChild(grade);
    return raiz;
  }

  private exportar(): void {
    const save = this.acoes.save();
    const arquivo = nomeArquivoSave(save);
    baixar(arquivo, exportarSave(save, dataDeHoje()));
    this.mensagem = t('base.exportado', { arquivo });
    this.abrir();
  }

  private async importar(): Promise<void> {
    const texto = await escolherArquivo();
    if (texto === null) return;
    const save = this.acoes.save();
    const r = importarSave(texto, save.tipo, this.ctx.modos!);
    if (!r.ok) {
      this.mensagem =
        r.motivo === 'invalido'
          ? t('base.importarInvalido')
          : r.motivo === 'outroJogo'
            ? t('base.importarOutroJogo')
            : t('base.importarOutroSave', { tipo: r.tipo ? t(`save.${r.tipo}`) : '?' });
      this.abrir();
      return;
    }
    this.confirmar(t('base.importarConfirmar', { save: this.nomeSave() }), t('base.importarSim'), () => {
      this.acoes.gravar(r.save);
      this.acoes.voltarAoMapa(t('base.importarOk', { save: this.nomeSave() }));
    });
  }

  private confirmarReinicio(): void {
    this.confirmar(t('base.reiniciarConfirmar', { save: this.nomeSave() }), t('base.confirmarSim'), () => {
      this.acoes.gravar(saveNovo(this.acoes.save().tipo, this.ctx.modos!));
      this.mensagem = '';
      this.acoes.voltarAoMapa();
    });
  }

  /** Pergunta de confirmação: o item de segurança ("Cancelar") vem primeiro e é o selecionado. */
  private confirmar(pergunta: string, rotuloSim: string, aoConfirmar: () => void): void {
    this.mostrar(
      [
        { rotulo: () => t('base.cancelar'), acao: () => this.abrir() },
        { rotulo: () => rotuloSim, acao: aoConfirmar },
      ],
      { titulo: () => pergunta, aoVoltar: () => this.abrir(), classe: 'menu-mapa' },
    );
  }

  /** Lista de fases de teste (a do professor, vinda da 004): entra direto em qualquer uma. */
  private abrirFases(): void {
    this.mostrar(
      [
        ...FASES_DISPONIVEIS.map((id) => ({
          rotulo: () => this.acoes.nomeFase(id),
          detalhe: () => this.acoes.recordes(id),
          acao: () => this.acoes.entrarNaFase(id),
        })),
        { rotulo: () => t('menu.voltar'), acao: () => this.abrir() },
      ],
      {
        titulo: () => t('base.fasesTeste'),
        aoVoltar: () => this.abrir(),
        classe: 'menu-mapa',
      },
    );
  }
}
