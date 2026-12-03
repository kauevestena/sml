/**
 * Tela "EPIs e bestiário" (spec 005, FR-005, FR-006, FR-009): fichas dos EPIs básicos e complementares, com o
 * ícone e a função de segurança de cada um, e fichas das criaturas já encontradas (retrato, bioma, curiosidade,
 * conservação). Criaturas ainda não encontradas aparecem como silhueta.
 */
import { TIPOS_CRIATURA } from '../../domain/inimigos/parametros.ts';
import { CHAVE_BESTIARIO, lerBestiario } from '../../domain/progresso/bestiario.ts';
import { t } from '../../i18n/i18n.ts';
import { EPIS_BASICOS, EPIS_COMPLEMENTARES, iconeEpi, retratoCriatura } from '../arte/epis.ts';
import type { Imagem } from '../arte/pixel.ts';
import { paraCanvas } from '../arte/texturas.ts';
import { el } from './overlay.ts';

function encontradas(): readonly string[] {
  try {
    return lerBestiario(window.localStorage.getItem(CHAVE_BESTIARIO)).encontradas;
  } catch {
    return [];
  }
}

/** Imagem de pixel art ampliada pelo CSS (sem suavização); texto alternativo vazio, pois o título já a descreve. */
function figura(img: Imagem, classe: string): HTMLImageElement {
  const imagem = document.createElement('img');
  imagem.className = classe;
  imagem.alt = '';
  imagem.src = paraCanvas(img).toDataURL();
  imagem.style.width = `calc(var(--u) * ${img.largura} * 1.6)`;
  return imagem;
}

/** Moldura de largura fixa, para os títulos das fichas ficarem alinhados. */
function moldura(img: HTMLImageElement): HTMLElement {
  const m = el('span', 'ficha-moldura');
  m.appendChild(img);
  return m;
}

function fichaEpi(tipo: (typeof EPIS_BASICOS)[number] | (typeof EPIS_COMPLEMENTARES)[number]): HTMLElement {
  const f = el('div', 'ficha');
  const cab = el('div', 'ficha-cab');
  cab.append(moldura(figura(iconeEpi(tipo), 'ficha-icone')), el('h3', 'ficha-titulo', t(`epi.${tipo}.nome`)));
  f.append(cab, el('p', 'ficha-texto', t(`epi.${tipo}.funcao`)));
  return f;
}

function fichaCriatura(tipo: (typeof TIPOS_CRIATURA)[number], descoberta: boolean): HTMLElement {
  const f = el('div', descoberta ? 'ficha' : 'ficha ficha-oculta');
  const cab = el('div', 'ficha-cab');
  const retrato = figura(retratoCriatura(tipo), descoberta ? 'ficha-retrato' : 'ficha-retrato silhueta');
  if (!descoberta) {
    cab.append(moldura(retrato), el('h3', 'ficha-titulo', '???'));
    f.append(cab, el('p', 'ficha-texto', t('bestiario.desconhecida')));
    return f;
  }
  cab.append(moldura(retrato), el('h3', 'ficha-titulo', t(`bestiario.${tipo}.nome`)));
  const dl = el('dl', 'ficha-dados');
  for (const campo of ['bioma', 'curiosidade', 'conservacao'] as const)
    dl.append(el('dt', '', t(`bestiario.${campo}`)), el('dd', '', t(`bestiario.${tipo}.${campo}`)));
  f.append(cab, dl);
  return f;
}

export function conteudoBestiario(): HTMLElement {
  const raiz = el('div', 'resultado bestiario');
  raiz.appendChild(el('h1', 'menu-titulo', t('bestiario.titulo')));
  const epis = (titulo: string, lista: readonly (typeof EPIS_BASICOS)[number][] | readonly string[]) => {
    raiz.appendChild(el('h2', 'bestiario-secao', titulo));
    const grade = el('div', 'fichas');
    for (const e of lista) grade.appendChild(fichaEpi(e as (typeof EPIS_BASICOS)[number]));
    raiz.appendChild(grade);
  };
  epis(t('bestiario.basicos'), EPIS_BASICOS);
  epis(t('bestiario.complementares'), EPIS_COMPLEMENTARES);

  const vistas = encontradas();
  const total = TIPOS_CRIATURA.length;
  const descobertas = TIPOS_CRIATURA.filter((tipo) => vistas.includes(tipo)).length;
  raiz.appendChild(
    el(
      'h2',
      'bestiario-secao',
      `${t('bestiario.criaturas')} — ${t('bestiario.descobertas', { n: descobertas, total })}`,
    ),
  );
  const grade = el('div', 'fichas');
  for (const tipo of TIPOS_CRIATURA) grade.appendChild(fichaCriatura(tipo, vistas.includes(tipo)));
  raiz.appendChild(grade);
  return raiz;
}
