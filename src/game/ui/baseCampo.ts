/**
 * Conteúdo da base de campo (spec 006, FR-006): glossário dos termos do jogo (docs/glossario.md) e tutorial curto.
 */
import { t } from '../../i18n/i18n.ts';
import { el } from './overlay.ts';

export const TERMOS_GLOSSARIO = [
  'rn',
  'pm',
  're',
  'vante',
  'nivel',
  'mira',
  'visadasIguais',
  'faixa',
  'desnivel',
  'ec',
  'tolerancia',
  'trigonometrico',
  'zenital',
  'caderneta',
  'epi',
  'fase',
] as const;

export const PASSOS_TUTORIAL = 7;

export function conteudoGlossario(): HTMLElement {
  const raiz = el('div', 'resultado glossario');
  raiz.appendChild(el('h1', 'menu-titulo', t('base.glossario')));
  const dl = el('dl', 'glossario-lista');
  for (const termo of TERMOS_GLOSSARIO)
    dl.append(el('dt', '', t(`glossario.${termo}.termo`)), el('dd', '', t(`glossario.${termo}.def`)));
  raiz.appendChild(dl);
  return raiz;
}

export function conteudoTutorial(): HTMLElement {
  const raiz = el('div', 'resultado tutorial');
  raiz.appendChild(el('h1', 'menu-titulo', t('base.tutorial')));
  const ol = el('ol', 'tutorial-passos');
  for (let i = 1; i <= PASSOS_TUTORIAL; i++) ol.appendChild(el('li', '', t(`tutorial.${i}`)));
  raiz.appendChild(ol);
  return raiz;
}
