/**
 * Ciclo de passada de Romário/Luizão (spec 001, FR-004; spec 008, FR-002; Princípio VI): a pose de andar avança
 * pela **distância percorrida**, não por um relógio fixo. Os pés acompanham a velocidade (não "patinam" ao
 * arrancar nem ao frear), como nos plataformas clássicos. Só apresentação: não altera a física.
 */
import type { EstadoAnimacao } from '../../domain/fisica/controlador.ts';

export const CICLO_ANDAR = ['andar1', 'andar2', 'andar1', 'andar3'] as const;
export const CICLO_DISPARADA = ['disparada1', 'disparada2', 'disparada3'] as const;
/** px percorridos por pose: na velocidade máxima de andar (1,25 px/quadro) dá 8 quadros por pose. */
export const PX_POR_POSE_ANDAR = 10;
/** Na disparada (3 px/quadro), 3 quadros por pose. */
export const PX_POR_POSE_DISPARADA = 9;

export class Passada {
  private distancia = PX_POR_POSE_ANDAR;

  /** Avança um quadro de física com o estado e a velocidade horizontal (px/quadro, qualquer sinal). */
  avancar(estado: EstadoAnimacao, vxPx: number): void {
    // Parado, a próxima arrancada começa já com o passo (resposta imediata ao comando).
    if (estado === 'parado') this.distancia = PX_POR_POSE_ANDAR;
    else if (estado === 'andando' || estado === 'correndo' || estado === 'disparada')
      this.distancia += Math.abs(vxPx);
  }

  /** Pose do ciclo de andar/correr. */
  get quadroAndar(): (typeof CICLO_ANDAR)[number] {
    return CICLO_ANDAR[Math.floor(this.distancia / PX_POR_POSE_ANDAR) % CICLO_ANDAR.length]!;
  }

  /** Pose do ciclo da disparada. */
  get quadroDisparada(): (typeof CICLO_DISPARADA)[number] {
    return CICLO_DISPARADA[Math.floor(this.distancia / PX_POR_POSE_DISPARADA) % CICLO_DISPARADA.length]!;
  }
}
