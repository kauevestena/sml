/**
 * Tela de resultado da seção (spec 002 US2; FR-011, FR-012, FR-015, FR-017): situação, estrelas, Ec, k, t, σ,
 * paridade, perfil levantado, caderneta, exportação CSV (PT/EN) e impressão.
 */
import type { FaseCarregada } from '../../domain/fase/carregarFase.ts';
import {
  colunasCaderneta,
  FORMATO_EN,
  FORMATO_PT,
  linhasCaderneta,
  paraCsv,
} from '../../domain/nivelamento/caderneta.ts';
import type { ResultadoFechamento } from '../../domain/nivelamento/fechamento.ts';
import type { Levantamento } from '../../domain/nivelamento/levantamento.ts';
import { paridadeOk, residuoIndiceMm } from '../../domain/nivelamento/secao.ts';
import { idiomaAtual, t } from '../../i18n/i18n.ts';
import type { Contexto } from '../contexto.ts';
import { tabelaCaderneta } from '../ui/caderneta.ts';
import { Menu } from '../ui/menu.ts';
import { el } from '../ui/overlay.ts';
import { fmt } from './ControleLevantamento.ts';

export interface AcoesResultado {
  jogarDeNovo(): void;
  refazer(): void;
  sair(): void;
}

export interface DadosResultado {
  readonly fase: FaseCarregada;
  readonly lev: Levantamento;
  readonly resultado: ResultadoFechamento;
  readonly semente: number;
}

const SVG = 'http://www.w3.org/2000/svg';

function svgEl(tag: string, atributos: Record<string, string | number>): SVGElement {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, String(v));
  return e;
}

/** Perfil verdadeiro do terreno (cinza) × pontos levantados com as cotas calculadas (laranja). */
function perfilLevantado(d: DadosResultado): SVGElement {
  const { perfil } = d.fase;
  const { rnInicial, rnFinal } = d.lev.cfg;
  const pontos: [number, number][] = [[rnInicial.x, rnInicial.cota]];
  let cota = rnInicial.cota;
  for (const l of d.lev.lances) {
    cota += l.desnivelM;
    pontos.push([l.pontoVante.x, cota]);
  }
  const xa = rnInicial.x - 4;
  const xb = rnFinal.x + 4;
  const zs: number[] = pontos.map((p) => p[1]);
  for (let x = xa; x <= xb; x += 1) zs.push(perfil.z(x) ?? zs[0]!);
  const za = Math.min(...zs) - 0.5;
  const zb = Math.max(...zs) + 0.5;
  const W = 320;
  const H = 70;
  const sx = (x: number) => ((x - xa) / (xb - xa)) * W;
  const sy = (z: number) => H - ((z - za) / (zb - za)) * H;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'perfil-svg', role: 'img' });
  svg.setAttribute('aria-label', t('resultado.perfil'));
  let caminho = '';
  for (let x = xa; x <= xb; x += 0.5) {
    const z = perfil.z(x);
    if (z !== null) caminho += `${caminho ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(z).toFixed(1)}`;
  }
  svg.appendChild(svgEl('path', { d: `${caminho}L${W},${H}L0,${H}Z`, class: 'perfil-terreno' }));
  svg.appendChild(
    svgEl('polyline', {
      points: pontos.map(([x, z]) => `${sx(x).toFixed(1)},${sy(z).toFixed(1)}`).join(' '),
      class: 'perfil-levantado',
    }),
  );
  for (const [x, z] of pontos)
    svg.appendChild(svgEl('circle', { cx: sx(x), cy: sy(z), r: 2.5, class: 'perfil-ponto' }));
  return svg;
}

export class TelaResultado {
  private readonly camada: HTMLElement;
  private readonly menu: Menu;
  private readonly d: DadosResultado;

  constructor(ctx: Contexto, d: DadosResultado, acoes: AcoesResultado) {
    this.d = d;
    this.camada = ctx.overlay.camada('tela tela-resultado');
    const rejeitado = d.resultado.situacao === 'rejeitado';
    this.menu = new Menu(
      ctx,
      this.camada,
      [
        { rotulo: () => t('resultado.csv'), acao: () => this.baixarCsv() },
        { rotulo: () => t('resultado.imprimir'), acao: () => window.print() },
        rejeitado
          ? { rotulo: () => t('resultado.refazer'), acao: () => acoes.refazer() }
          : { rotulo: () => t('resultado.jogarDeNovo'), acao: () => acoes.jogarDeNovo() },
        { rotulo: () => t('resultado.sair'), acao: () => acoes.sair() },
      ],
      { cabecalho: () => this.conteudo(), classe: 'menu-resultado' },
    );
  }

  private conteudo(): HTMLElement {
    const { d } = this;
    const r = d.resultado;
    const lances = d.lev.lances;
    const raiz = el('div', 'resultado');
    raiz.appendChild(
      el('h1', 'menu-titulo', t('resultado.titulo', { fase: d.fase.def.nome[idiomaAtual()] })),
    );
    const situacao = el('p', `resultado-situacao situacao-${r.situacao}`, t(`resultado.${r.situacao}`));
    const estrelas = el('span', 'resultado-estrelas', '★'.repeat(r.estrelas) + '☆'.repeat(3 - r.estrelas));
    estrelas.setAttribute('aria-label', t('resultado.estrelas', { n: r.estrelas }));
    situacao.appendChild(estrelas);
    raiz.appendChild(situacao);
    if (r.situacao === 'rejeitado')
      raiz.appendChild(el('p', 'resultado-nota', t('nivel.rejeitado', { rn: d.lev.cfg.rnInicial.id })));

    const resumo = el('dl', 'resultado-resumo');
    const item = (rotulo: string, valor: string) => resumo.append(el('dt', '', rotulo), el('dd', '', valor));
    item(t('resultado.cotaCalculada'), `${fmt(r.cotaCalculadaM, 3)} m`);
    item(t('resultado.cotaConhecida', { rn: d.lev.cfg.rnFinal.id }), `${fmt(r.cotaConhecidaM, 3)} m`);
    item(t('resultado.ec'), `${fmt(r.ecMm, 1, true)} mm`);
    item(t('resultado.k'), `${fmt(r.kKm, 4)} km`);
    item(t('resultado.t', { n: r.nMm }), `${fmt(r.tMm, 1)} mm`);
    item(t('resultado.sigma'), `±${fmt(r.sigmaPropagadoMm, 1)} mm`);
    const par = paridadeOk(lances);
    item(t('resultado.lances'), `${lances.length} (${t(par ? 'hud.par' : 'hud.impar')})`);
    raiz.appendChild(resumo);

    raiz.appendChild(
      el(
        'p',
        par ? 'resultado-nota' : 'resultado-nota alerta',
        par
          ? t('resultado.paridadeOk')
          : t('resultado.paridade', { mm: fmt(residuoIndiceMm(lances), 1, true) }),
      ),
    );
    if (r.situacao === 'foraTolerancia')
      raiz.appendChild(el('p', 'resultado-nota alerta', t('resultado.foraDica')));
    // Lances trigonométricos: a correção de curvatura e refração é calculada e mostrada (spec 003 FR-006, US3).
    for (const l of lances) {
      if (l.tipo !== 'trigonometrico') continue;
      raiz.appendChild(
        el(
          'p',
          'resultado-nota',
          t('resultado.notaCurvatura', {
            ponto: l.pontoVante.nome,
            mm: fmt(l.correcaoCrMm, 2),
            dh: fmt(l.dhM, 1),
          }),
        ),
      );
    }

    const figura = el('figure', 'resultado-perfil');
    figura.append(perfilLevantado(d), el('figcaption', '', t('resultado.perfil')));
    raiz.appendChild(figura);
    raiz.appendChild(tabelaCaderneta(linhasCaderneta(d.lev.cfg.rnInicial.cota, lances)));
    raiz.appendChild(
      el('p', 'menu-dica', t('resultado.semente', { semente: d.semente, tentativa: d.lev.tentativa })),
    );
    return raiz;
  }

  /** CSV com BOM (acentos no Excel); separador e decimal conforme o idioma (SC-006). */
  private baixarCsv(): void {
    const { d } = this;
    const pt = idiomaAtual() === 'pt-BR';
    const linhas = linhasCaderneta(d.lev.cfg.rnInicial.cota, d.lev.lances);
    const csv = paraCsv(linhas, colunasCaderneta(linhas), pt ? FORMATO_PT : FORMATO_EN, {
      cabecalho: (c) => t(`caderneta.col.${c}`),
      alerta: (a) => t(`alerta.${a}`),
      tipo: (tipo) => t(`tipo.${tipo}`),
    });
    const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `caderneta-${d.fase.def.id}-${d.semente}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  fechar(): void {
    this.menu.destruir();
    this.camada.remove();
  }
}
