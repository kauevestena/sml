/**
 * Desenha o perfil do terreno (preenchido até abaixo da cota de queda), as plataformas e os marcos de RN.
 * Paleta provisória de cerrado (spec 008).
 */
import Phaser from 'phaser';
import type { FaseCarregada } from '../../domain/fase/carregarFase.ts';
import { SUB } from '../../domain/fisica/parametros.ts';

const COR = {
  terra: 0xa86f3d,
  terraEscura: 0x7d4f2a,
  estrato: 0x93602f,
  grama: 0x7a9a2e,
  gramaClara: 0xa5c24a,
  solida: 0x8a7a6a,
  solidaBorda: 0x4e4339,
  prancha: 0xc8a165,
  pranchaBorda: 0x7a5a2a,
  morroLonge: 0xbcd9a0,
  morroPerto: 0x9cc27a,
};

const px = (sub: number) => sub / SUB;
const vetores = (pontos: readonly { x: number; y: number }[]) =>
  pontos.map((p) => new Phaser.Math.Vector2(p.x, p.y));

export function desenharCenario(
  cena: Phaser.Scene,
  fase: FaseCarregada,
  larguraPx: number,
  alturaPx: number,
): void {
  // Morros ao fundo (parallax).
  for (const [fator, cor, amplitude, base] of [
    [0.25, COR.morroLonge, 40, 0.55],
    [0.5, COR.morroPerto, 28, 0.68],
  ] as const) {
    const g = cena.add.graphics().setScrollFactor(fator, 0.1).setDepth(-10);
    g.fillStyle(cor, 1);
    const larguraFundo = larguraPx * fator + 800;
    const yBase = 216 * base;
    const pontos: { x: number; y: number }[] = [{ x: 0, y: 400 }];
    for (let x = 0; x <= larguraFundo; x += 32) {
      pontos.push({ x, y: yBase - amplitude * (0.5 + 0.5 * Math.sin(x / 97) * Math.cos(x / 41)) });
    }
    pontos.push({ x: larguraFundo, y: 400 });
    g.fillPoints(vetores(pontos), true);
  }

  const { mundo, perfil } = fase;
  const fundo = alturaPx + 64;
  const g = cena.add.graphics().setDepth(0);
  for (const trecho of perfil.trechos) {
    const topo = trecho.vertices.map(([x, z]) => ({ x: px(mundo.xDeMetros(x)), y: px(mundo.yDeZ(z)) }));
    const primeiro = topo[0]!;
    const ultimo = topo[topo.length - 1]!;
    g.fillStyle(COR.terra, 1);
    g.fillPoints(vetores([...topo, { x: ultimo.x, y: fundo }, { x: primeiro.x, y: fundo }]), true);
    // Estratos (linhas paralelas ao terreno).
    for (const deslocamento of [14, 30, 52]) {
      g.lineStyle(2, COR.estrato, 1);
      g.strokePoints(vetores(topo.map((p) => ({ x: p.x, y: p.y + deslocamento }))), false);
    }
    // Paredes laterais mais escuras nas bordas dos abismos.
    g.fillStyle(COR.terraEscura, 1);
    g.fillRect(primeiro.x, primeiro.y, 3, fundo - primeiro.y);
    g.fillRect(ultimo.x - 3, ultimo.y, 3, fundo - ultimo.y);
    // Grama.
    g.lineStyle(4, COR.grama, 1);
    g.strokePoints(vetores(topo), false);
    g.lineStyle(1, COR.gramaClara, 1);
    g.strokePoints(vetores(topo.map((p) => ({ x: p.x, y: p.y - 1.5 }))), false);
  }

  for (const p of mundo.plataformas) {
    const x = px(p.x0);
    const y = px(p.yTopo);
    const w = px(p.x1 - p.x0);
    const h = px(p.yBase - p.yTopo);
    if (p.atravessavel) {
      g.fillStyle(COR.prancha, 1).fillRect(x, y, w, Math.max(3, h));
      g.lineStyle(1, COR.pranchaBorda, 1).strokeRect(x + 0.5, y + 0.5, w - 1, Math.max(3, h) - 1);
    } else {
      g.fillStyle(COR.solida, 1).fillRect(x, y, w, h);
      g.lineStyle(1, COR.solidaBorda, 1).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }

  for (const rn of fase.def.rns) {
    const x = px(mundo.xDeMetros(rn.x));
    const y = px(mundo.yDeZ(rn.cota));
    cena.add.image(x, y, 'marco-rn').setOrigin(0.5, 1).setDepth(1);
    if (rn.tipo === 'final') {
      const bandeira = cena.add.graphics().setDepth(1);
      bandeira.fillStyle(0x4e4339, 1).fillRect(x + 8, y - 40, 2, 40);
      bandeira.fillStyle(0xff7a1a, 1).fillTriangle(x + 10, y - 40, x + 24, y - 35, x + 10, y - 30);
    }
  }
}
