/**
 * Mapa-múndi do save ativo (spec 006): caminhos guiados com bifurcações, revelados pelas saídas das fases (com
 * piquetes sendo cravados), painel do nó com conteúdo e recordes, escolha da dificuldade no Speedrun (004 FR-001)
 * e base de campo (opções, EPIs e bestiário, glossário, tutorial, exportar/importar save, fases de teste).
 */
import Phaser from 'phaser';
import type { FaseDef } from '../../domain/fase/carregarFase.ts';
import {
  arestasReveladas,
  caminho,
  carregarMapa,
  nosAlcancaveis,
  vizinhoNaDirecao,
  vizinhos,
  type Mapa,
  type NoMapa,
  type Ponto,
} from '../../domain/mapa/grafo.ts';
import { DIFICULDADES, type Dificuldade, type Modo } from '../../domain/modos/modos.ts';
import { exportarSave, importarSave } from '../../domain/progresso/exportar.ts';
import {
  escolherDificuldade,
  marcarArestasVistas,
  moverNoMapa,
  type Save,
} from '../../domain/progresso/save.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import { fundoMapa, COR_CAMINHO } from '../arte/mapa.ts';
import { registrar } from '../arte/texturas.ts';
import { CHAVE_CONTEXTO, type Contexto } from '../contexto.ts';
import { FASES_DISPONIVEIS } from '../fases.ts';
import { conteudoBestiario } from '../ui/bestiario.ts';
import { conteudoGlossario, conteudoTutorial } from '../ui/baseCampo.ts';
import { Menu, type ItemMenu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';
import { estrelasTexto, formatarTempo } from '../ui/tempo.ts';
import { TelaOpcoes } from './Opcoes.ts';

const LETRA: Record<Dificuldade, string> = { facil: 'F', medio: 'M', dificil: 'D' };
const VEL_PX_S = 90;
const VEL_REVELAR_PX_S = 110;
const PASSO_PIQUETE_PX = 9;

type Andando = { pts: Ponto[]; s: number; total: number; destino: string; origem: string };

export class CenaMapa extends Phaser.Scene {
  private ctx!: Contexto;
  private modo: Modo = 'treinamento';
  private aviso = '';
  private mapa!: Mapa;
  private reveladas: string[] = [];
  private noAtual = 'base';
  private romario!: Phaser.GameObjects.Sprite;
  private caminhos!: Phaser.GameObjects.Graphics;
  private readonly spritesNo = new Map<string, Phaser.GameObjects.Image>();
  private andando: Andando | null = null;
  private revelando = false;
  private menu: Menu | null = null;
  private camadaMenu: HTMLElement | null = null;
  private opcoesAbertas = false;
  private camada: HTMLElement | null = null;
  private painel: HTMLElement | null = null;
  private topo: HTMLElement | null = null;
  private toast: HTMLElement | null = null;
  private timerToast: number | undefined;
  private sair: (() => void)[] = [];

  constructor() {
    super('Mapa');
  }

  init(dados: { modo?: Modo; aviso?: string }): void {
    this.modo = dados.modo ?? 'treinamento';
    this.aviso = dados.aviso ?? '';
    this.andando = null;
    this.revelando = false;
    this.menu = null;
    this.camadaMenu = null;
    this.opcoesAbertas = false;
    this.spritesNo.clear();
    this.sair = [];
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    this.load.json('mapa', `${base}data/mapa.json`);
    for (const id of FASES_DISPONIVEIS) this.load.json(`fase:${id}`, `${base}data/fases/${id}.json`);
  }

  create(): void {
    this.ctx = this.registry.get(CHAVE_CONTEXTO) as Contexto;
    this.ctx.toque.mostrar(false);
    this.ctx.entrada.descartarApertos();
    this.mapa = carregarMapa(this.cache.json.get('mapa'));
    const { largura, altura } = this.mapa;
    const xRio = this.mapa.mundos[1]?.x0 ?? largura;
    registrar(this, 'mapa-fundo', () => fundoMapa(largura, altura, xRio));
    this.add.image(0, 0, 'mapa-fundo').setOrigin(0, 0);
    this.caminhos = this.add.graphics().setDepth(1);
    this.cameras.main.setBounds(0, 0, largura, altura);

    const save = this.save;
    this.reveladas = arestasReveladas(this.mapa, save.mapa);
    const alcancaveis = nosAlcancaveis(this.mapa, this.reveladas);
    this.noAtual = save.mapa.posicao && alcancaveis.has(save.mapa.posicao) ? save.mapa.posicao : 'base';
    const novas = this.reveladas.filter((a) => !save.mapa.arestasVistas.includes(a));
    const vistas = this.reveladas.filter((a) => !novas.includes(a));
    for (const a of vistas) this.desenharCaminho(a, 1);
    this.desenharNos(vistas);

    const no = this.no(this.noAtual);
    this.romario = this.add
      .sprite(no.x, no.y - 4, 'romario-mapa', '0')
      .setOrigin(0.5, 1)
      .setDepth(5);
    this.centralizar(true);

    this.criarInterface();
    this.ligarEntrada();
    if (this.aviso) this.avisar(this.aviso, 5000);
    if (novas.length) void this.revelar(novas);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.encerrar());
    if (this.ctx.e2e)
      (window as unknown as Record<string, unknown>).__STR__ = {
        cena: () => 'Mapa',
        modo: () => this.modo,
        save: () => this.save,
        mapa: () => ({
          noAtual: this.noAtual,
          andando: this.andando !== null,
          revelando: this.revelando,
          reveladas: [...this.reveladas],
          menuAberto: this.menu !== null,
        }),
        idioma: idiomaAtual,
      };
  }

  override update(_t: number, delta: number): void {
    const a = this.andando;
    if (a) {
      a.s = Math.min(a.total, a.s + (VEL_PX_S * delta) / 1000);
      const [x, y] = pontoEm(a.pts, a.s);
      this.romario.setPosition(Math.round(x), Math.round(y) - 4).setFlipX(a.pts.at(-1)![0] < a.pts[0]![0]);
      if (a.s >= a.total) this.chegar(a);
    }
    this.centralizar(false);
  }

  // ——— dados ———

  private get save(): Save {
    return this.ctx.saves.obter(this.modo);
  }

  private no(id: string): NoMapa {
    return this.mapa.nos.find((n) => n.id === id)!;
  }

  private def(faseId: string): FaseDef | undefined {
    return this.cache.json.get(`fase:${faseId}`) as FaseDef | undefined;
  }

  private nomeFase(faseId: string): string {
    return this.def(faseId)?.nome[idiomaAtual()] ?? faseId;
  }

  // ——— desenho ———

  /** Caminho de terra com borda; `fracao` < 1 desenha só o começo (revelação). */
  private desenharCaminho(aresta: string, fracao: number): void {
    const [de, para] = aresta.split('>') as [string, string];
    const pts = caminho(this.mapa, de, para);
    const total = comprimento(pts);
    const g = this.caminhos;
    for (const [cor, meia] of [
      [COR_CAMINHO.borda, 2],
      [COR_CAMINHO.terra, 1],
    ] as const) {
      g.fillStyle(cor, 1);
      for (let s = 0; s <= total * fracao; s += 1) {
        const [x, y] = pontoEm(pts, s);
        g.fillRect(Math.round(x) - meia, Math.round(y) - meia, meia * 2 + 1, meia * 2 + 1);
      }
    }
  }

  private desenharNos(arestas: readonly string[]): void {
    const visiveis = new Set(['base']);
    for (const a of arestas) for (const id of a.split('>')) visiveis.add(id);
    const save = this.save;
    for (const n of this.mapa.nos) {
      if (!visiveis.has(n.id) || this.spritesNo.has(n.id)) continue;
      const textura =
        n.tipo === 'base'
          ? 'no-base'
          : n.tipo === 'passagem'
            ? 'no-ponte'
            : !n.fase
              ? 'no-obras'
              : save.mapa.concluidas.includes(n.fase)
                ? 'no-concluido'
                : 'no-aberto';
      const img = this.add
        .image(n.x, n.y + 4, textura)
        .setOrigin(0.5, 1)
        .setDepth(2);
      this.spritesNo.set(n.id, img);
      if (n.tipo === 'fase' && n.fase && !save.mapa.concluidas.includes(n.fase))
        this.tweens.add({ targets: img, y: img.y - 2, duration: 500, yoyo: true, repeat: -1 });
    }
  }

  /** Revelação animada dos caminhos novos: a terra aparece e um piquete é cravado a cada poucos px (US2.1). */
  private async revelar(novas: readonly string[]): Promise<void> {
    this.revelando = true;
    for (const aresta of novas) {
      const [de, para] = aresta.split('>') as [string, string];
      const pts = caminho(this.mapa, de, para);
      const total = comprimento(pts);
      const duracao = (total / VEL_REVELAR_PX_S) * 1000;
      await new Promise<void>((fim) => {
        const prog = { s: 0 };
        let proximoPiquete = PASSO_PIQUETE_PX;
        this.tweens.add({
          targets: prog,
          s: total,
          duration: this.ctx.e2e ? 50 : duracao,
          onUpdate: () => {
            this.desenharCaminho(aresta, prog.s / total);
            while (proximoPiquete < prog.s) {
              const [x, y] = pontoEm(pts, proximoPiquete);
              const p = this.add
                .image(Math.round(x) + 3, Math.round(y) - 6, 'piquete-mapa')
                .setOrigin(0.5, 1)
                .setDepth(3);
              this.tweens.add({ targets: p, y: p.y + 4, duration: 120, ease: 'Bounce.easeOut' });
              proximoPiquete += PASSO_PIQUETE_PX;
            }
          },
          onComplete: () => fim(),
        });
      });
      this.desenharNos([aresta]);
    }
    this.ctx.saves.gravar(marcarArestasVistas(this.save, novas));
    this.revelando = false;
    this.atualizarPainel();
  }

  private centralizar(imediato: boolean): void {
    const cam = this.cameras.main;
    const alvo = Phaser.Math.Clamp(this.romario.x - cam.width / 2, 0, this.mapa.largura - cam.width);
    cam.scrollX = imediato ? alvo : cam.scrollX + (alvo - cam.scrollX) * 0.12;
    cam.scrollX = Math.round(cam.scrollX);
  }

  // ——— interface HTML ———

  private criarInterface(): void {
    this.camada = this.ctx.overlay.camada('tela-mapa-mundi');
    this.topo = el('div', 'mapa-topo');
    this.painel = el('div', 'mapa-painel');
    this.toast = el('div', 'hud-aviso');
    this.toast.setAttribute('role', 'status');
    this.camada.append(this.topo, this.painel, this.toast);
    this.atualizarPainel();
  }

  private mundoAtual(): number {
    const x = this.romario?.x ?? 0;
    return this.mapa.mundos.find((m) => x >= m.x0 && x < m.x1)?.id ?? 1;
  }

  private atualizarPainel(): void {
    if (!this.topo || !this.painel) return;
    const save = this.save;
    const status =
      this.modo === 'speedrun'
        ? ` · ${t('mapa.status', { vidas: save.vidas, piquetes: save.piquetes })}`
        : '';
    this.topo.textContent = `${t(`save.${this.modo}`)} · ${t(`mapa.mundo.${this.mundoAtual()}`)}${status}`;
    const n = this.no(this.noAtual);
    const linhas: [string, string][] = [];
    if (n.tipo === 'base') linhas.push(['mapa-no-nome', t('mapa.base.nome')], ['', t('mapa.base.desc')]);
    else if (n.tipo === 'passagem') linhas.push(['mapa-no-nome', t('mapa.passagem')]);
    else if (!n.fase) linhas.push(['mapa-no-nome', n.id], ['', t('mapa.emObras')]);
    else {
      linhas.push(['mapa-no-nome', `${n.id} · ${this.nomeFase(n.fase)}`], ['', t(`fase.${n.fase}.conteudo`)]);
      linhas.push(['mapa-no-recordes', this.recordes(n.fase)]);
    }
    linhas.push(['mapa-dica', t('mapa.dica')]);
    this.painel.replaceChildren(...linhas.map(([c, x]) => el('div', c, x)));
  }

  /** Estrelas (fases com nivelamento) e melhor tempo; no Speedrun, por dificuldade (US3.1). */
  private recordes(faseId: string): string {
    const porChave = this.save.recordes[faseId] ?? {};
    const comEstrelas = this.def(faseId)?.nivelamento !== false;
    const texto = (r: { tempoS: number | null; estrelas: number } | undefined) =>
      r
        ? [comEstrelas ? estrelasTexto(r.estrelas) : '', r.tempoS === null ? '' : formatarTempo(r.tempoS)]
            .filter(Boolean)
            .join(' ')
        : t('mapa.semRecorde');
    if (this.modo === 'treinamento') return texto(porChave.treinamento);
    return DIFICULDADES.map((d) => `${LETRA[d]} ${texto(porChave[d])}`).join(' · ');
  }

  private avisar(texto: string, ms = 3500): void {
    if (!this.toast) return;
    this.toast.textContent = texto;
    this.toast.classList.add('visivel');
    window.clearTimeout(this.timerToast);
    this.timerToast = window.setTimeout(() => this.toast?.classList.remove('visivel'), ms);
  }

  // ——— entrada ———

  private ligarEntrada(): void {
    const { entrada, teclado } = this.ctx;
    const DIRECOES: Record<string, [number, number]> = {
      esquerda: [-1, 0],
      direita: [1, 0],
      cima: [0, -1],
      baixo: [0, 1],
    };
    this.sair.push(
      entrada.aoApertar((acao, origem) => {
        if (this.ocupado) return;
        const d = DIRECOES[acao];
        if (d) {
          // Diagonal: soma a outra direção que estiver segurada.
          const dx = d[0] + (entrada.ativa('direita') ? 1 : 0) - (entrada.ativa('esquerda') ? 1 : 0);
          const dy = d[1] + (entrada.ativa('baixo') ? 1 : 0) - (entrada.ativa('cima') ? 1 : 0);
          this.andarNaDirecao(Math.sign(dx) || d[0], Math.sign(dy) || d[1]);
        } else if (acao === 'pular') this.confirmar();
        else if (acao === 'pausa' && origem !== 'teclado') this.scene.start('Titulo');
      }),
      teclado.aoTeclaBruta((e) => {
        if (this.ocupado) return;
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault();
          this.confirmar();
        } else if (e.code === 'Escape' || e.code === 'Backspace') {
          e.preventDefault();
          this.scene.start('Titulo');
        }
      }),
    );
    // Toque/clique: num nó vizinho, anda até ele; no nó atual, confirma.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.ocupado) return;
      const alvo = this.mapa.nos.find((n) => Math.hypot(n.x - p.worldX, n.y - p.worldY) < 10);
      if (!alvo) return;
      if (alvo.id === this.noAtual) return this.confirmar();
      const v = vizinhos(this.mapa, this.reveladas, this.noAtual).find((x) => x.destino === alvo.id);
      if (v) this.andarAte(v.destino);
    });
  }

  private andarNaDirecao(dx: number, dy: number): void {
    const v = vizinhoNaDirecao(this.mapa, this.reveladas, this.noAtual, dx, dy);
    if (v) this.andarAte(v.destino);
  }

  private andarAte(destino: string): void {
    const pts = caminho(this.mapa, this.noAtual, destino);
    this.andando = { pts, s: 0, total: comprimento(pts), destino, origem: this.noAtual };
    this.romario.play('romario-mapa-andar');
  }

  private chegar(a: Andando): void {
    this.andando = null;
    this.noAtual = a.destino;
    this.ctx.saves.gravar(moverNoMapa(this.save, a.destino));
    this.romario.stop().setFrame('0');
    // Passagem (ponte): segue em frente se houver um único caminho adiante.
    if (this.no(a.destino).tipo === 'passagem') {
      const adiante = vizinhos(this.mapa, this.reveladas, a.destino).filter((v) => v.destino !== a.origem);
      if (adiante.length === 1) return this.andarAte(adiante[0]!.destino);
    }
    this.atualizarPainel();
  }

  private confirmar(): void {
    const n = this.no(this.noAtual);
    if (n.tipo === 'base') return this.abrirBase();
    if (n.tipo !== 'fase') return;
    if (!n.fase) return this.avisar(t('mapa.emObras'));
    this.entrarNaFase(n.fase);
  }

  private entrarNaFase(faseId: string): void {
    if (this.modo === 'treinamento') this.scene.start('Fase', { faseId, modo: 'treinamento' });
    else this.abrirDificuldade(faseId);
  }

  // ——— menus ———

  private abrirMenu(itens: ItemMenu[], opcoes: ConstructorParameters<typeof Menu>[3]): void {
    this.fecharMenu();
    this.camadaMenu = this.ctx.overlay.camada('tela tela-pausa');
    this.menu = new Menu(this.ctx, this.camadaMenu, itens, opcoes);
  }

  private fecharMenu(): void {
    this.menu?.destruir();
    this.camadaMenu?.remove();
    this.menu = null;
    this.camadaMenu = null;
    this.ctx.entrada.descartarApertos();
  }

  /** Menu, opções ou revelação abertos: o mapa não responde. */
  private get ocupado(): boolean {
    return this.menu !== null || this.opcoesAbertas || this.andando !== null || this.revelando;
  }

  /** Submenu de dificuldade com a última escolha pré-selecionada (004 FR-001). */
  private abrirDificuldade(faseId: string, voltar: () => void = () => this.fecharMenu()): void {
    const p = this.ctx.modos!;
    const descricao = (d: Dificuldade) => {
      const { gracaS, velocidadeMS, inimigos } = p.dificuldades[d];
      const v = velocidadeMS.toLocaleString(idiomaAtual(), { minimumFractionDigits: 1 });
      const texto = t('dificuldade.desc', { nome: t(`dificuldade.${d}`), v, g: gracaS });
      return inimigos ? t('dificuldade.inimigos', { texto }) : texto;
    };
    this.abrirMenu(
      [
        ...DIFICULDADES.map((d) => ({
          rotulo: () => t(`dificuldade.${d}`),
          detalhe: () => descricao(d),
          acao: () => {
            this.ctx.saves.gravar(escolherDificuldade(this.save, d));
            this.scene.start('Fase', { faseId, modo: 'speedrun', dificuldade: d });
          },
        })),
        { rotulo: () => t('menu.voltar'), acao: voltar },
      ],
      {
        titulo: () => t('dificuldade.titulo', { fase: this.nomeFase(faseId) }),
        aoVoltar: voltar,
        classe: 'menu-mapa',
        inicial: DIFICULDADES.indexOf(this.save.ultimaDificuldade),
      },
    );
  }

  /** Base de campo (FR-006). */
  private abrirBase(): void {
    const painel = (conteudo: () => HTMLElement) => () =>
      this.abrirMenu([{ rotulo: () => t('menu.voltar'), acao: () => this.abrirBase() }], {
        cabecalho: conteudo,
        aoVoltar: () => this.abrirBase(),
        classe: 'menu-resultado',
      });
    this.abrirMenu(
      [
        {
          rotulo: () => t('menu.opcoes'),
          acao: () => {
            this.fecharMenu();
            this.opcoesAbertas = true;
            new TelaOpcoes(this.ctx, () => {
              this.opcoesAbertas = false;
              this.abrirBase();
            });
          },
        },
        { rotulo: () => t('menu.bestiario'), acao: painel(conteudoBestiario) },
        { rotulo: () => t('base.glossario'), acao: painel(conteudoGlossario) },
        { rotulo: () => t('base.tutorial'), acao: painel(conteudoTutorial) },
        { rotulo: () => t('base.exportar'), acao: () => this.exportar() },
        { rotulo: () => t('base.importar'), acao: () => this.importar() },
        { rotulo: () => t('base.fasesTeste'), acao: () => this.abrirFasesDeTeste() },
        { rotulo: () => t('menu.voltar'), acao: () => this.fecharMenu() },
      ],
      { titulo: () => t('mapa.base.nome'), aoVoltar: () => this.fecharMenu(), classe: 'menu-mapa' },
    );
  }

  /** Lista de todas as fases de teste, sem passar pelo mapa (para o professor — antiga lista da 004). */
  private abrirFasesDeTeste(): void {
    this.abrirMenu(
      [
        ...FASES_DISPONIVEIS.map((id) => ({
          rotulo: () => this.nomeFase(id),
          detalhe: () => this.recordes(id),
          acao: () =>
            this.modo === 'treinamento'
              ? this.scene.start('Fase', { faseId: id, modo: 'treinamento' })
              : this.abrirDificuldade(id, () => this.abrirFasesDeTeste()),
        })),
        { rotulo: () => t('menu.voltar'), acao: () => this.abrirBase() },
      ],
      {
        titulo: () => t('base.fasesTeste'),
        subtitulo: () => t('mapa.subtitulo'),
        aoVoltar: () => this.abrirBase(),
        classe: 'menu-mapa',
      },
    );
  }

  private exportar(): void {
    const hoje = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(
      new Blob([exportarSave(this.save, hoje)], { type: 'application/json;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `str-save-${this.modo}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    this.avisar(t('base.exportado'));
  }

  private importar(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.className = 'entrada-arquivo';
    document.body.appendChild(input);
    this.sair.push(() => input.remove());
    input.addEventListener('change', () => {
      const arquivo = input.files?.[0];
      input.remove();
      if (!arquivo) return;
      void arquivo.text().then((texto) => {
        const r = importarSave(texto, this.modo, this.ctx.modos!);
        if (!r.ok) {
          const tipo = r.tipo ? t(`save.${r.tipo}`) : '';
          this.avisar(t(`base.importar.${r.motivo}`, { tipo }), 5000);
          return;
        }
        this.abrirMenu(
          [
            {
              rotulo: () => t('base.sim'),
              acao: () => {
                this.ctx.saves.gravar(r.save);
                this.scene.restart({ modo: this.modo, aviso: t('base.importado') });
              },
            },
            { rotulo: () => t('base.nao'), acao: () => this.abrirBase() },
          ],
          { titulo: () => t('base.confirmar', { save: t(`save.${this.modo}`) }), classe: 'menu-mapa' },
        );
      });
    });
    input.click();
  }

  private encerrar(): void {
    this.fecharMenu();
    window.clearTimeout(this.timerToast);
    for (const f of this.sair) f();
    this.sair = [];
    this.camada?.remove();
    this.camada = null;
  }
}

function comprimento(pts: readonly Ponto[]): number {
  let s = 0;
  for (let i = 1; i < pts.length; i++)
    s += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  return s;
}

/** Ponto a `s` px do início da polilinha. */
function pontoEm(pts: readonly Ponto[], s: number): Ponto {
  let resto = s;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (resto <= d || i === pts.length - 1) {
      const u = d === 0 ? 1 : Math.min(1, resto / d);
      return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
    }
    resto -= d;
  }
  return pts[pts.length - 1]!;
}
