/**
 * Converte um mapa do Tiled (JSON .tmj) para o formato de fase do STR (fase.schema.json).
 *
 * Convenções no Tiled (1 m = 16 px; y para baixo):
 * - Propriedades do mapa: id, mundo, nomePt, nomeEn, zReferencia (cota em y = 0; padrão 120), zQueda.
 * - Camada de objetos "perfil": polilinhas (cada uma vira um trecho; lacunas entre elas viram abismos).
 * - Camada "plataformas": retângulos com propriedade "tipo" = solida | atravessavel.
 * - Camada "marcadores": pontos "inicio" (posição de Romário) e RNs (nome = id; propriedade "tipo" =
 *   inicial | final | intermediaria | alternativa). A cota da RN é lida do perfil.
 *
 * Uso: npm run tiled-para-fase -- entrada.tmj saida.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Perfil } from '../src/domain/terreno/perfil.ts';

const PX_POR_M = 16;

interface Propriedade {
  name: string;
  value: unknown;
}
interface ObjetoTiled {
  name?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  point?: boolean;
  polyline?: { x: number; y: number }[];
  properties?: Propriedade[];
}
interface CamadaTiled {
  name: string;
  type: string;
  objects?: ObjetoTiled[];
}
export interface MapaTiled {
  properties?: Propriedade[];
  layers: CamadaTiled[];
}

const prop = (props: Propriedade[] | undefined, nome: string) => props?.find((p) => p.name === nome)?.value;
const arred = (v: number, casas = 4) => Math.round(v * 10 ** casas) / 10 ** casas;

export function converterTiled(mapa: MapaTiled) {
  const zRef = Number(prop(mapa.properties, 'zReferencia') ?? 120);
  const camada = (nome: string) =>
    mapa.layers.find((c) => c.type === 'objectgroup' && c.name === nome)?.objects ?? [];
  const xM = (px: number) => arred(px / PX_POR_M);
  const zM = (py: number) => arred(zRef - py / PX_POR_M);

  const trechos = camada('perfil')
    .filter((o) => o.polyline)
    .map((o) => ({ vertices: o.polyline!.map((p) => [xM(o.x + p.x), zM(o.y + p.y)] as [number, number]) }))
    .sort((a, b) => a.vertices[0]![0] - b.vertices[0]![0]);
  const perfil = new Perfil(trechos);

  const plataformas = camada('plataformas').map((o) => ({
    x: xM(o.x),
    zTopo: zM(o.y),
    largura: xM(o.width ?? 0),
    altura: xM(o.height ?? 0),
    tipo: prop(o.properties, 'tipo') === 'atravessavel' ? 'atravessavel' : 'solida',
  }));

  const marcadores = camada('marcadores');
  const inicio = marcadores.find((o) => o.name === 'inicio');
  const rns = marcadores
    .filter((o) => o.name !== 'inicio')
    .map((o) => {
      const x = xM(o.x);
      const cota = perfil.z(x);
      if (cota === null) throw new Error(`RN ${o.name ?? '?'} fora do terreno (x = ${x} m).`);
      return {
        id: o.name ?? 'RN',
        x,
        cota: arred(cota),
        tipo: String(prop(o.properties, 'tipo') ?? 'inicial'),
      };
    });

  const lacunas = perfil.lacunas();
  const zMin = Math.min(...trechos.flatMap((t) => t.vertices.map(([, z]) => z)));
  const entidades = camada('entidades').map((o) => {
    const x = xM(o.x);
    const zChao = perfil.z(x);
    const z = zM(o.y);
    const props = Object.fromEntries((o.properties ?? []).map((pr) => [pr.name, pr.value]));
    return {
      tipo: String(o.name ?? prop(o.properties, 'tipo') ?? 'piquete'),
      x,
      ...(zChao !== null && Math.abs(z - zChao) <= 0.001 ? {} : { z }),
      ...(Object.keys(props).length > 0 ? { props } : {}),
    };
  });
  return {
    versaoEsquema: 1,
    id: String(prop(mapa.properties, 'id') ?? 'teste-000'),
    mundo: Number(prop(mapa.properties, 'mundo') ?? 0),
    nome: {
      'pt-BR': String(prop(mapa.properties, 'nomePt') ?? 'Fase'),
      en: String(prop(mapa.properties, 'nomeEn') ?? 'Stage'),
    },
    perfil: { trechos },
    plataformas,
    rns,
    abismos: lacunas.map((l, i) => ({ id: `abismo-${i + 1}`, x0: l.x0, x1: l.x1 })),
    ...(entidades.length > 0 ? { entidades } : {}),
    inicio: { xRomario: inicio ? xM(inicio.x) : arred(perfil.xMin + 2) },
    limites: {
      xMin: perfil.xMin,
      xMax: perfil.xMax,
      zQueda: Number(prop(mapa.properties, 'zQueda') ?? arred(zMin - 6)),
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [entrada, saida] = process.argv.slice(2);
  if (!entrada) {
    console.error('Uso: npm run tiled-para-fase -- entrada.tmj [saida.json]');
    process.exit(1);
  }
  const fase = converterTiled(JSON.parse(readFileSync(entrada, 'utf8')) as MapaTiled);
  const texto = `${JSON.stringify(fase, null, 2)}\n`;
  if (saida) writeFileSync(saida, texto);
  else process.stdout.write(texto);
}
