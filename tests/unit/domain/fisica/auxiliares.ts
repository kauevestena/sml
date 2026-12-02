import fisicaJson from '../../../../public/data/fisica.json' with { type: 'json' };
import { paraPontoFixo, SUB, validarParametrosFisica } from '../../../../src/domain/fisica/parametros.ts';
import type { PlataformaDef } from '../../../../src/domain/terreno/mundo.ts';
import { criarMundo, type Mundo } from '../../../../src/domain/terreno/mundo.ts';
import { Perfil, type Trecho } from '../../../../src/domain/terreno/perfil.ts';
import {
  ENTRADA_NEUTRA,
  passo,
  type Entrada,
  type EstadoJogador,
  type EventoFisica,
} from '../../../../src/domain/fisica/controlador.ts';

export const P = paraPontoFixo(validarParametrosFisica(fisicaJson));

export const px = (sub: number) => sub / SUB;
export const metrosParaPx = (m: number) => m * 16;

export function mundoDe(trechos: Trecho[], plataformas: PlataformaDef[] = [], zQueda = 80): Mundo {
  const perfil = new Perfil(trechos);
  return criarMundo({
    perfil,
    plataformas,
    limites: { xMin: perfil.xMin, xMax: perfil.xMax, zQueda },
    zRef: 130,
  });
}

/** Terreno plano de 0 a `comprimento` metros na cota 100. */
export function mundoPlano(comprimento = 200, plataformas: PlataformaDef[] = []): Mundo {
  return mundoDe(
    [
      {
        vertices: [
          [0, 100],
          [comprimento, 100],
        ],
      },
    ],
    plataformas,
  );
}

export function entrada(parcial: Partial<Entrada> = {}): Entrada {
  return { ...ENTRADA_NEUTRA, ...parcial };
}

/** Executa `quadros` passos com a mesma entrada; devolve todos os eventos (com o quadro em que ocorreram). */
export function rodar(
  estado: EstadoJogador,
  mundo: Mundo,
  ent: Entrada,
  quadros: number,
  aoQuadro?: (q: number) => void,
): { quadro: number; evento: EventoFisica }[] {
  const eventos: { quadro: number; evento: EventoFisica }[] = [];
  for (let q = 0; q < quadros; q++) {
    for (const evento of passo(estado, ent, P, mundo)) eventos.push({ quadro: q, evento });
    aoQuadro?.(q);
  }
  return eventos;
}

/** Aperta "pular" num quadro e segura por `segurar` quadros (0 = toque). Devolve a altura máxima subida em px. */
export function alturaDoPulo(
  estado: EstadoJogador,
  mundo: Mundo,
  segurar: number,
  base: Partial<Entrada> = {},
) {
  const y0 = estado.y;
  let menorY = y0;
  passo(estado, entrada({ ...base, pular: true, pularPressionado: true }), P, mundo);
  menorY = Math.min(menorY, estado.y);
  for (let q = 0; q < 200 && !estado.noChao; q++) {
    passo(estado, entrada({ ...base, pular: q < segurar }), P, mundo);
    menorY = Math.min(menorY, estado.y);
  }
  return px(y0 - menorY);
}
