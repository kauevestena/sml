/**
 * Converte um mapa do Tiled (JSON .tmj) para o formato de fase do STR (fase.schema.json).
 *
 * Convenções no Tiled (1 m = 16 px; y para baixo):
 * - Propriedades do mapa: id, mundo, nomePt, nomeEn, zReferencia (cota em y = 0; padrão 120), zQueda.
 * - Propriedades opcionais do mapa: visadaMaxM (≤ 80, vira regras.visadaMaxM) e nivelamento (false = só plataforma).
 * - Camada de objetos "perfil": polilinhas (cada uma vira um trecho; lacunas entre elas viram abismos).
 * - Camada "plataformas": retângulos com propriedade "tipo" = solida | atravessavel.
 * - Camada "marcadores": pontos "inicio" (posição de Romário) e RNs (nome = id; propriedade "tipo" =
 *   inicial | final | intermediaria | alternativa). A cota da RN é lida do perfil.
 * - Camada "obstaculos" (spec 007): retângulos com propriedade "tipo" = agua | rocha | lama (onde não se monta
 *   nível nem se finca mira); só o intervalo em x importa.
 * - Camada "obstrucoes": retângulos com "tipo" = rocha | construcao; o topo do retângulo é a cota que bloqueia a visada.
 * - Camada "entidades": pontos cujo nome é o tipo (piquete, caixa, tatu, queroquero, formigueiro, pernilongos,
 *   marimbondos, saci, boitata, mula). Propriedades: "conteudo" (caixa), "ate" (formigueiro, x final em metros) e
 *   "z" (cota, opcional).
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

  const tipoDe = (o: ObjetoTiled, validos: readonly string[], camadaNome: string): string => {
    const tipo = String(prop(o.properties, 'tipo') ?? '');
    if (!validos.includes(tipo))
      throw new Error(`Camada "${camadaNome}": tipo "${tipo}" inválido (use ${validos.join(', ')}).`);
    return tipo;
  };
  const obstaculos = camada('obstaculos').map((o) => ({
    tipo: tipoDe(o, ['agua', 'rocha', 'lama'], 'obstaculos'),
    x0: xM(o.x),
    x1: xM(o.x + (o.width ?? 0)),
  }));
  const obstrucoesVisada = camada('obstrucoes').map((o) => ({
    tipo: tipoDe(o, ['rocha', 'construcao'], 'obstrucoes'),
    x0: xM(o.x),
    x1: xM(o.x + (o.width ?? 0)),
    zTopo: zM(o.y),
  }));
  const entidades = camada('entidades').map((o) => {
    const props: Record<string, unknown> = {};
    for (const nome of ['conteudo', 'ate']) {
      const v = prop(o.properties, nome);
      if (v !== undefined) props[nome] = v;
    }
    const z = prop(o.properties, 'z');
    return {
      tipo: String(o.name ?? ''),
      x: xM(o.x),
      ...(typeof z === 'number' ? { z } : {}),
      ...(Object.keys(props).length ? { props } : {}),
    };
  });
  const visadaMax = prop(mapa.properties, 'visadaMaxM');
  const nivelamento = prop(mapa.properties, 'nivelamento');

  const lacunas = perfil.lacunas();
  const zMin = Math.min(...trechos.flatMap((t) => t.vertices.map(([, z]) => z)));
  return {
    versaoEsquema: 1,
    id: String(prop(mapa.properties, 'id') ?? 'teste-000'),
    mundo: Number(prop(mapa.properties, 'mundo') ?? 0),
    nome: {
      'pt-BR': String(prop(mapa.properties, 'nomePt') ?? 'Fase'),
      en: String(prop(mapa.properties, 'nomeEn') ?? 'Stage'),
    },
    ...(nivelamento === false ? { nivelamento: false } : {}),
    ...(typeof visadaMax === 'number' ? { regras: { visadaMaxM: visadaMax } } : {}),
    perfil: { trechos },
    plataformas,
    rns,
    ...(obstaculos.length ? { obstaculos } : {}),
    ...(obstrucoesVisada.length ? { obstrucoesVisada } : {}),
    abismos: lacunas.map((l, i) => ({ id: `abismo-${i + 1}`, x0: l.x0, x1: l.x1 })),
    ...(entidades.length ? { entidades } : {}),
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
