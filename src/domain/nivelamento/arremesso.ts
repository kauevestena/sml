/**
 * Arremesso do bastão com prisma (spec 003 FR-004): trajetória parabólica em metros, pouso a prumo onde a
 * parábola encontra o terreno; cai no abismo se passar por uma lacuna e descer demais, ou bate na parede se atingir
 * a face de um paredão. A mesma função desenha o arco previsto, então previsão e voo coincidem.
 */
import type { Perfil } from '../terreno/perfil.ts';

export interface ParametrosArremesso {
  readonly anguloMinGraus: number;
  readonly anguloMaxGraus: number;
  readonly anguloInicialGraus: number;
  readonly velMinMs: number;
  readonly velMaxMs: number;
  /** Período do vaivém da força enquanto o botão é segurado. */
  readonly periodoForcaS: number;
  readonly gravidade: number;
  /** Altura da mão de Romário acima do pé. */
  readonly alturaMaoM: number;
}

/** Parâmetros de jogo do arremesso (sensação; não normativos). */
export const ARREMESSO_PADRAO: ParametrosArremesso = {
  anguloMinGraus: 15,
  anguloMaxGraus: 75,
  anguloInicialGraus: 45,
  velMinMs: 6,
  velMaxMs: 20,
  periodoForcaS: 1.4,
  gravidade: 9.81,
  alturaMaoM: 1.4,
};

export interface Trajetoria {
  /** Pontos [x, z] a 60 Hz, a partir da mão. */
  readonly pontos: readonly (readonly [number, number])[];
  /** Ponto onde o bastão cravou, ou null. */
  readonly pouso: { readonly x: number; readonly z: number } | null;
  readonly motivo?: 'abismo' | 'parede';
}

/** Força em vaivém: mínima ao começar, máxima na metade do período. */
export function velocidadeDoTempo(tSegurandoS: number, p: ParametrosArremesso): number {
  const fase = (tSegurandoS / p.periodoForcaS) % 1;
  const tri = fase < 0.5 ? fase * 2 : 2 - fase * 2;
  return p.velMinMs + (p.velMaxMs - p.velMinMs) * tri;
}

export function trajetoria(
  perfil: Perfil,
  x0: number,
  zPe: number,
  anguloGraus: number,
  velocidadeMs: number,
  direcao: 1 | -1,
  p: ParametrosArremesso,
  dt = 1 / 60,
): Trajetoria {
  const a = (anguloGraus * Math.PI) / 180;
  const vx = direcao * velocidadeMs * Math.cos(a);
  const vz = velocidadeMs * Math.sin(a);
  const z0 = zPe + p.alturaMaoM;
  const em = (t: number): [number, number] => [x0 + vx * t, z0 + vz * t - (p.gravidade * t * t) / 2];
  // Diferença entre o bastão e o terreno; +∞ sobre lacuna (nada embaixo).
  const folga = (t: number) => {
    const [x, z] = em(t);
    const zt = perfil.z(x);
    return zt === null ? Infinity : z - zt;
  };
  const zs = perfil.trechos.flatMap((tr) => tr.vertices.map((v) => v[1]));
  const zMin = Math.min(...zs) - 10;
  const pontos: [number, number][] = [em(0)];
  for (let i = 1; i < 60 * 8; i++) {
    const t = i * dt;
    const [x, z] = em(t);
    if (z < zMin || x < perfil.xMin - 5 || x > perfil.xMax + 5)
      return { pontos, pouso: null, motivo: 'abismo' };
    if (folga(t) <= 0) {
      // Refina o instante do contato por bissecção.
      let ta = t - dt;
      let tb = t;
      for (let k = 0; k < 30; k++) {
        const m = (ta + tb) / 2;
        if (folga(m) <= 0) tb = m;
        else ta = m;
      }
      const [xc] = em(tb);
      const profundidade = -folga(tb);
      pontos.push(em(tb));
      // Contato contínuo com a superfície = pouso; salto brusco (face do paredão) = bateu na parede.
      if (profundidade > 0.05) return { pontos, pouso: null, motivo: 'parede' };
      return { pontos, pouso: { x: xc, z: perfil.z(xc)! } };
    }
    pontos.push([x, z]);
  }
  return { pontos, pouso: null, motivo: 'abismo' };
}
