/**
 * Pintura do terreno a partir do perfil z(x) (spec 008, Mundo 1: cerrado): capa de grama com folhas e franja
 * irregular, latossolo vermelho com seixos e pontilhado de profundidade, paredes contornadas nos abismos.
 * Puro (sem DOM): recebe a cota de superfície (em px de tela, y para baixo) de cada coluna.
 */
import { criarImagem, misturar, pintar, pontilhado, ruido, type Cor, type Imagem } from './pixel.ts';

export const COR_TERRENO = {
  contornoGrama: 0x1f4d24,
  gramaLuz: 0xc4ec6a,
  gramaClara: 0x8fd04e,
  grama: 0x5aa83e,
  gramaEscura: 0x3a7f34,
  gramaFundo: 0x285e2c,
  soloLuz: 0xdc8a50,
  solo: 0xbd6a3a,
  soloEscuro: 0x9a5230,
  soloSombra: 0x7a3e26,
  soloProfundo: 0x3e1e16,
  seixo: 0xe8a466,
  seixoLuz: 0xf8cc96,
  seixoSombra: 0x8a4628,
  parede: 0x2a1410,
} as const;

const C = COR_TERRENO;
/** Franja da grama: festões arredondados de 16 px pendurados sob a capa (estilo de 16 bits). */
const PERIODO_FESTAO = 16;
const ESPESSURA_GRAMA = 7;
const MARGEM = 8;

export type TopoDe = (x: number) => number | null;

export interface RecorteTerreno {
  img: Imagem;
  /** Canto superior esquerdo do recorte em px de mundo. */
  x: number;
  y: number;
}

function espessuraGrama(x: number): number {
  const p = (((x % PERIODO_FESTAO) + PERIODO_FESTAO) % PERIODO_FESTAO) + 0.5;
  const u = (p - PERIODO_FESTAO / 2) / (PERIODO_FESTAO / 2);
  return ESPESSURA_GRAMA + Math.round(3 * Math.sqrt(Math.max(0, 1 - u * u)));
}

/** Pedra contornada (elipse) numa grade com sorteio determinístico; devolve a cor ou null. */
function pedra(x: number, y: number, cw: number, ch: number, semente: number, densidade: number): Cor | null {
  const cy = Math.floor(y / ch);
  const desloc = (cy & 1) * Math.floor(cw / 2);
  const cx = Math.floor((x + desloc) / cw);
  if (ruido(cx, cy, semente) >= densidade) return null;
  const rx = 1.5 + ruido(cx, cy, semente + 1) * (cw / 4 - 1);
  const ry = Math.max(1, rx * 0.6);
  const ox = cx * cw - desloc + cw / 2 + (ruido(cx, cy, semente + 2) - 0.5) * (cw / 3);
  const oy = cy * ch + ch / 2 + (ruido(cx, cy, semente + 3) - 0.5) * (ch / 3);
  const dx = (x + 0.5 - ox) / rx;
  const dy = (y + 0.5 - oy) / ry;
  const r = dx * dx + dy * dy;
  if (r > 1.45) {
    // Sombra projetada embaixo da pedra.
    const sy = (y - 0.5 - oy) / ry;
    return r < 2.6 && sy > 0.6 && Math.abs(dx) < 0.9 ? C.soloEscuro : null;
  }
  if (r > 1) return C.seixoSombra;
  if (dx < -0.1 && dy < -0.1 && r < 0.55) return C.seixoLuz;
  if (dy > 0.45) return misturar(C.seixo, C.seixoSombra, 0.45);
  return C.seixo;
}

/** Cor do solo (sem sombreamento de profundidade) no pixel de mundo (x, y). */
function corSolo(x: number, y: number): Cor {
  const grande = pedra(x, y, 28, 20, 31, 0.4);
  if (grande !== null) return grande;
  const pequena = pedra(x, y, 12, 9, 11, 0.32);
  if (pequena !== null) return pequena;
  // Estratos suaves: faixas levemente mais escuras a cada 22 px, onduladas.
  const faixa = (y + Math.round(2 * Math.sin(x / 23))) % 22;
  const r = ruido(x, y, 21);
  if (r < 0.05) return C.soloEscuro;
  if (r < 0.08) return C.soloLuz;
  if (faixa === 0 && r < 0.7) return misturar(C.solo, C.soloEscuro, 0.5);
  return C.solo;
}

/**
 * Cor do pixel (x, y) de mundo, ou null (transparente). `topo` é a superfície da coluna; `dl`/`dr` são as
 * distâncias (em colunas, até MARGEM) às bordas de abismo à esquerda/direita.
 */
export function corTerreno(x: number, y: number, topo: number, dl: number, dr: number): Cor | null {
  const d = y - topo;
  const borda = Math.min(dl, dr);
  // Acima da superfície: contorno escuro e folhas de grama aleatórias.
  if (d < 0) {
    if (borda === 0) return null;
    const folha = ruido(x, 0, 3);
    const alturaFolha = folha < 0.12 ? 2 : folha < 0.35 ? 1 : 0;
    if (-d <= alturaFolha) return -d === alturaFolha ? C.contornoGrama : C.gramaClara;
    if (-d === alturaFolha + 1 && borda > 1) return C.contornoGrama;
    return null;
  }
  // Paredes dos abismos: contorno na última coluna, sombra arredondando as próximas.
  if (borda === 0) return C.parede;
  if (borda === 1 && d === 0) return C.contornoGrama; // canto arredondado

  const g = espessuraGrama(x);
  let cor: Cor;
  if (d === 0) cor = C.gramaLuz;
  else if (d <= 2) cor = d === 2 && ruido(x, 2, 4) < 0.3 ? C.grama : C.gramaClara;
  else if (d < g - 2) cor = ruido(x, 5, 4) < 0.22 && d < 5 ? C.gramaClara : C.grama;
  else if (d === g - 2) cor = C.gramaEscura;
  else if (d === g - 1) cor = C.gramaFundo;
  else if (d === g) cor = C.soloSombra;
  else if (d === g + 1) cor = C.soloEscuro;
  else {
    cor = corSolo(x, y);
    // Escurecimento em faixas pontilhadas com a profundidade.
    const f = Math.min(0.6, Math.max(0, (d - 40) / 110));
    const nivel = Math.floor(f * 5);
    const resto = f * 5 - nivel;
    const t = (nivel + (pontilhado(x, y, resto) ? 1 : 0)) / 5;
    if (t > 0) cor = misturar(cor, C.soloProfundo, t);
  }
  if (borda <= 3) cor = misturar(cor, C.parede, borda === 1 ? 0.45 : borda === 2 ? 0.25 : 0.1);
  return cor;
}

/**
 * Pinta o recorte de terreno das colunas [x0, x0 + largura) até `yFundo` (px de mundo). Devolve null se não houver
 * chão nessas colunas.
 */
export function pintarRecorte(
  topoDe: TopoDe,
  x0: number,
  largura: number,
  yFundo: number,
): RecorteTerreno | null {
  const topos: (number | null)[] = [];
  for (let x = x0 - MARGEM; x < x0 + largura + MARGEM; x++) topos.push(topoDe(x));
  const topoEm = (x: number) => topos[x - x0 + MARGEM] ?? null;
  let yMin = Infinity;
  for (let x = x0; x < x0 + largura; x++) {
    const t = topoEm(x);
    if (t !== null) yMin = Math.min(yMin, t);
  }
  if (!Number.isFinite(yMin)) return null;
  const y0 = Math.floor(yMin) - 3;
  const img = criarImagem(largura, Math.max(1, Math.ceil(yFundo) - y0));
  for (let i = 0; i < largura; i++) {
    const x = x0 + i;
    const topo = topoEm(x);
    if (topo === null) continue;
    let dl = 0;
    while (dl < MARGEM && topoEm(x - dl - 1) !== null) dl++;
    let dr = 0;
    while (dr < MARGEM && topoEm(x + dr + 1) !== null) dr++;
    const yTopo = Math.round(topo);
    for (let y = Math.max(y0, yTopo - 3); y < y0 + img.altura; y++) {
      const cor = corTerreno(x, y, yTopo, dl, dr);
      if (cor !== null) pintar(img, i, y - y0, cor);
    }
  }
  return { img, x: x0, y: y0 };
}
