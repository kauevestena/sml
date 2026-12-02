/**
 * Tela HTML de EPIs (NR-6) e Bestiário cultural/ecológico (spec 005, FR-005, FR-006, FR-009).
 * Acessível a partir do Título, do Mapa e da Pausa; reage a quente à troca de idioma.
 */
import {
  EPIS_BASICOS,
  EPIS_COMPLEMENTARES,
  TIPOS_CRIATURA,
  type TipoCriatura,
  type TipoEpi,
} from '../../domain/inimigos/catalogo.ts';
import { t } from '../../i18n/i18n.ts';
import { iconeEpi, retratoCriatura } from '../arte/inimigos.ts';
import { paraCanvas } from '../arte/texturas.ts';
import type { Contexto } from '../contexto.ts';
import { Menu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';

const cacheIcones = new Map<string, string>();

function urlIconeEpi(tipo: TipoEpi): string {
  const k = `epi:${tipo}`;
  let u = cacheIcones.get(k);
  if (!u) {
    u = paraCanvas(iconeEpi(tipo)).toDataURL();
    cacheIcones.set(k, u);
  }
  return u;
}

function urlCriatura(tipo: TipoCriatura): string {
  const k = `criatura:${tipo}`;
  let u = cacheIcones.get(k);
  if (!u) {
    u = paraCanvas(retratoCriatura(tipo)).toDataURL();
    cacheIcones.set(k, u);
  }
  return u;
}

export class TelaBestiario {
  private readonly camada: HTMLElement;
  private readonly menu: Menu;

  constructor(ctx: Contexto, descobertas: ReadonlySet<TipoCriatura>, aoVoltar: () => void) {
    this.camada = ctx.overlay.camada('tela tela-pausa tela-bestiario');
    const fechar = () => {
      this.fechar();
      aoVoltar();
    };
    this.menu = new Menu(ctx, this.camada, [{ rotulo: () => t('menu.voltar'), acao: fechar }], {
      cabecalho: () => this.conteudo(descobertas),
      aoVoltar: fechar,
      classe: 'menu-resultado menu-bestiario',
    });
  }

  fechar(): void {
    this.menu.destruir();
    this.camada.remove();
  }

  private cartaoEpi(tipo: TipoEpi): HTMLElement {
    const item = el('article', 'ficha-card');
    const img = el('img', 'ficha-icone') as HTMLImageElement;
    img.src = urlIconeEpi(tipo);
    img.alt = '';
    const corpo = el('div', 'ficha-corpo');
    corpo.append(
      el('h3', 'ficha-titulo', t(`epi.${tipo}.nome`)),
      el('p', 'ficha-texto', t(`epi.${tipo}.desc`)),
    );
    item.append(img, corpo);
    return item;
  }

  private cartaoCriatura(tipo: TipoCriatura, descoberta: boolean): HTMLElement {
    const item = el('article', descoberta ? 'ficha-card' : 'ficha-card bloqueada');
    const img = el(
      'img',
      descoberta ? 'ficha-icone ficha-retrato' : 'ficha-icone ficha-retrato silhueta',
    ) as HTMLImageElement;
    img.src = urlCriatura(tipo);
    img.alt = '';
    const corpo = el('div', 'ficha-corpo');
    if (!descoberta) {
      corpo.append(el('h3', 'ficha-titulo', '???'), el('p', 'ficha-texto', t('bestiario.desconhecida')));
    } else {
      corpo.append(
        el('h3', 'ficha-titulo', t(`criatura.${tipo}.nome`)),
        el('p', 'ficha-meta', `${t('bestiario.bioma')}: ${t(`criatura.${tipo}.bioma`)}`),
        el('p', 'ficha-texto', t(`criatura.${tipo}.curiosidade`)),
        el('p', 'ficha-conservacao', `${t('bestiario.conservacao')}: ${t(`criatura.${tipo}.conservacao`)}`),
      );
    }
    item.append(img, corpo);
    return item;
  }

  private conteudo(descobertas: ReadonlySet<TipoCriatura>): HTMLElement {
    const raiz = el('div', 'bestiario');
    raiz.appendChild(el('h1', 'menu-titulo', t('bestiario.titulo')));

    raiz.appendChild(el('h2', 'bestiario-secao', t('bestiario.secaoEpisBasicos')));
    const gradeBasicos = el('div', 'bestiario-grade');
    for (const epi of EPIS_BASICOS) gradeBasicos.appendChild(this.cartaoEpi(epi));
    raiz.appendChild(gradeBasicos);

    raiz.appendChild(el('h2', 'bestiario-secao', t('bestiario.secaoEpisComp')));
    const gradeComp = el('div', 'bestiario-grade');
    for (const epi of EPIS_COMPLEMENTARES) gradeComp.appendChild(this.cartaoEpi(epi));
    raiz.appendChild(gradeComp);

    raiz.appendChild(
      el(
        'h2',
        'bestiario-secao',
        t('bestiario.secaoCriaturas', {
          descobertas: descobertas.size,
          total: TIPOS_CRIATURA.length,
        }),
      ),
    );
    const gradeCriaturas = el('div', 'bestiario-grade');
    for (const c of TIPOS_CRIATURA) gradeCriaturas.appendChild(this.cartaoCriatura(c, descobertas.has(c)));
    raiz.appendChild(gradeCriaturas);

    return raiz;
  }
}
