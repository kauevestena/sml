/**
 * Desenha a fase: terreno pintado em recortes de 256 px, plataformas (concreto aparente e andaime), marcos de RN,
 * baliza com bandeira na RN final e decoração do cerrado sorteada com semente (spec 008, Mundo 1).
 */
import type Phaser from 'phaser';
import type { FaseCarregada } from '../../domain/fase/carregarFase.ts';
import { SUB } from '../../domain/fisica/parametros.ts';
import { criarRng } from '../../domain/rng.ts';
import { pintarObstaculo } from '../arte/faixa.ts';
import { pintarAndaime, pintarBlocoConcreto } from '../arte/objetos.ts';
import { pintarRecorte, type TopoDe } from '../arte/terreno.ts';
import { ARVORES, registrar } from '../arte/texturas.ts';

const LARGURA_RECORTE = 256;
/** Profundidades: fundo < decoração atrás < terreno < plataformas < marcos < Romário (10) < poeira. */
export const PROFUNDIDADE = {
  decoracao: -5,
  terreno: 0,
  plataforma: 2,
  marco: 3,
  jogador: 10,
  poeira: 11,
} as const;

const posicoesRecorte = new Map<string, { x: number; y: number }>();

/** Objetos do cenário, para o desmoronamento do Speedrun (spec 004): recortes de terreno e objetos soltos. */
export interface ObjetosCenario {
  /** Imagens com origem (0, 0) que são recortadas pela frente de colapso. */
  readonly recortes: Phaser.GameObjects.Image[];
  /** Objetos que caem quando a frente passa por `x` (px). */
  readonly soltos: {
    readonly obj: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
    readonly x: number;
  }[];
}

const px = (sub: number) => sub / SUB;

/** Superfície por coluna de px; fora dos limites da fase o chão continua (sem parede na borda da tela). */
export function topoDaFase(fase: FaseCarregada): TopoDe {
  const xMin = Math.ceil(fase.mundo.xMin / SUB);
  const xMax = Math.floor(fase.mundo.xMax / SUB) - 1;
  return (x) => {
    const xc = Math.min(xMax, Math.max(xMin, x));
    const y = fase.mundo.chaoY(Math.round((xc + 0.5) * SUB));
    return y === null ? null : y / SUB;
  };
}

function semente(texto: string): number {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function desenharCenario(
  cena: Phaser.Scene,
  fase: FaseCarregada,
  larguraPx: number,
  alturaPx: number,
): ObjetosCenario {
  const { mundo, def } = fase;
  const topoDe = topoDaFase(fase);
  const id = def.id;
  const objetos: ObjetosCenario = { recortes: [], soltos: [] };

  for (let i = 0; i * LARGURA_RECORTE < larguraPx; i++) {
    const chave = `terreno:${id}:${i}`;
    if (!cena.textures.exists(chave)) {
      const recorte = pintarRecorte(topoDe, i * LARGURA_RECORTE, LARGURA_RECORTE, alturaPx + 16);
      if (!recorte) continue;
      registrar(cena, chave, recorte.img);
      posicoesRecorte.set(chave, { x: recorte.x, y: recorte.y });
    }
    const pos = posicoesRecorte.get(chave);
    if (pos)
      objetos.recortes.push(
        cena.add.image(pos.x, pos.y, chave).setOrigin(0, 0).setDepth(PROFUNDIDADE.terreno),
      );
  }

  mundo.plataformas.forEach((p, i) => {
    const x = Math.round(px(p.x0));
    const y = Math.round(px(p.yTopo));
    const w = Math.round(px(p.x1 - p.x0));
    const h = Math.max(1, Math.round(px(p.yBase - p.yTopo)));
    const chave = `plataforma:${id}:${i}`;
    if (p.atravessavel) {
      const apoio = (xa: number) => {
        const chao = topoDe(xa);
        return chao === null || chao <= y ? null : Math.round(chao - y) + 2;
      };
      registrar(cena, chave, () => pintarAndaime(w, h, [apoio(x + 4), apoio(x + w - 4)]));
    } else {
      registrar(cena, chave, () => pintarBlocoConcreto(w, h));
    }
    objetos.soltos.push({
      obj: cena.add.image(x, y, chave).setOrigin(0, 0).setDepth(PROFUNDIDADE.plataforma),
      x: x + w / 2,
    });
  });

  // Obstáculos ao nivelamento: água, lama, rocha solta (spec 002 US4).
  (def.obstaculos ?? []).forEach((o, i) => {
    const chave = `obstaculo:${id}:${i}`;
    const x0 = px(mundo.xDeMetros(o.x0));
    const x1 = px(mundo.xDeMetros(o.x1));
    const recorte = pintarObstaculo(o.tipo, topoDe, x0, x1);
    if (!recorte) return;
    registrar(cena, chave, recorte.img);
    objetos.recortes.push(
      cena.add
        .image(recorte.x, recorte.y, chave)
        .setOrigin(0, 0)
        .setDepth(PROFUNDIDADE.terreno + 1),
    );
  });

  for (const rn of def.rns) {
    const x = Math.round(px(mundo.xDeMetros(rn.x)));
    const y = Math.round(px(mundo.yDeZ(rn.cota)));
    objetos.soltos.push({
      obj: cena.add
        .image(x, y + 2, 'marco-rn')
        .setOrigin(0.5, 1)
        .setDepth(PROFUNDIDADE.marco),
      x,
    });
    if (rn.tipo === 'final') {
      cena.add
        .sprite(x + 9, y + 2, 'baliza', '0')
        .setOrigin(0, 1)
        .setDepth(PROFUNDIDADE.marco)
        .play('baliza-tremular');
    }
  }

  desenharDecoracao(cena, fase, topoDe, larguraPx, objetos);
  return objetos;
}

const SORTEIO: readonly [string, number, number][] = [
  // [textura, peso, meia largura em px]
  ['deco-tufo', 30, 4],
  ['deco-flor', 14, 3],
  ['deco-florRoxa', 10, 3],
  ['deco-canela', 8, 4],
  ['deco-pedra', 10, 4],
  ['deco-arbusto', 12, 10],
  ['deco-cupinzeiro', 5, 8],
  ['arvore', 9, 24],
];

function desenharDecoracao(
  cena: Phaser.Scene,
  fase: FaseCarregada,
  topoDe: TopoDe,
  larguraPx: number,
  objetos: ObjetosCenario,
): void {
  const { mundo, def } = fase;
  const rng = criarRng(semente(def.id));
  const pesoTotal = SORTEIO.reduce((s, [, p]) => s + p, 0);
  const livres: [number, number][] = [];
  const reservar = (a: number, b: number) => livres.push([a, b]);
  for (const p of mundo.plataformas) reservar(px(p.x0) - 6, px(p.x1) + 6);
  for (const rn of def.rns) {
    const x = px(mundo.xDeMetros(rn.x));
    reservar(x - 14, x + (rn.tipo === 'final' ? 34 : 14));
  }
  for (const o of def.obstaculos ?? [])
    reservar(px(mundo.xDeMetros(o.x0)) - 6, px(mundo.xDeMetros(o.x1)) + 6);
  const xInicio = px(mundo.xDeMetros(def.inicio.xRomario));
  reservar(xInicio - 12, xInicio + 12);
  const ocupado = (a: number, b: number) => livres.some(([c, d]) => a < d && b > c);

  for (let x = 12; x < larguraPx - 12; x += rng.inteiro(10, 36)) {
    let sorteio = rng.uniforme(0, pesoTotal);
    const item = SORTEIO.find(([, peso]) => (sorteio -= peso) < 0) ?? SORTEIO[0]!;
    const [nome, , meia] = item;
    if (ocupado(x - meia, x + meia)) continue;
    // Apoia no ponto mais baixo da base; descarta se algum ponto da base estiver sobre abismo.
    let base = -Infinity;
    let sobreAbismo = false;
    for (let xi = x - meia - 2; xi <= x + meia + 2; xi += 2) {
      const t = topoDe(xi);
      if (t === null) sobreAbismo = true;
      else base = Math.max(base, t);
    }
    if (sobreAbismo || !Number.isFinite(base)) continue;
    const chave = nome === 'arvore' ? `arvore-${rng.inteiro(0, ARVORES - 1)}` : nome;
    const afundar = nome === 'arvore' || nome === 'deco-cupinzeiro' || nome === 'deco-arbusto' ? 3 : 2;
    objetos.soltos.push({
      obj: cena.add
        .image(x, Math.round(base) + afundar, chave)
        .setOrigin(0.5, 1)
        .setFlipX(rng.proximo() < 0.5)
        .setDepth(PROFUNDIDADE.decoracao),
      x,
    });
  }
}
