/**
 * Movimento do auxiliar (Lagartonho/Teiúzito) atrás do topógrafo (spec 008, FR-003; spec 003, FR-009): velocidade
 * com aceleração e frenagem limitadas e zona morta para arrancar, em vez de saltar direto para uma fração da
 * distância. Evita o "liga-desliga" quadro a quadro quando o topógrafo anda devagar e o tranco ao arrancar/parar.
 * Só apresentação.
 */
export interface ConfigSeguidor {
  /** Velocidade máxima (px/quadro de 60 Hz); acima da disparada para alcançar o topógrafo. */
  readonly velMax: number;
  /** Aceleração/frenagem máxima (px/quadro²). */
  readonly aceleracao: number;
  /** Ganho da aproximação final (1/quadro): perto do alvo a velocidade cai em proporção à distância. */
  readonly ganho: number;
  /** Distância (px) que o alvo precisa abrir para o auxiliar arrancar de novo depois de parar. */
  readonly arrancarPx: number;
  /** Distância (px) em que ele para (já quase sem velocidade). */
  readonly pararPx: number;
}

export const SEGUIDOR_PADRAO: ConfigSeguidor = {
  velMax: 3.75,
  aceleracao: 0.22,
  ganho: 0.12,
  arrancarPx: 6,
  pararPx: 0.5,
};

export interface EstadoSeguidor {
  x: number;
  /** px/quadro. */
  v: number;
  andando: boolean;
}

/** Avança `dtQuadros` quadros de 60 Hz (fração permitida) em direção a `alvo`. Muta `s`. */
export function seguirAlvo(
  s: EstadoSeguidor,
  alvo: number,
  dtQuadros: number,
  cfg: ConfigSeguidor = SEGUIDOR_PADRAO,
): void {
  const dt = Math.min(Math.max(dtQuadros, 0), 4);
  const dx = alvo - s.x;
  const dist = Math.abs(dx);
  if (!s.andando && dist > cfg.arrancarPx) s.andando = true;

  let desejada = 0;
  if (s.andando) {
    // Freia a tempo de parar no alvo: v ≤ √(2·a·d), e perto dele v ≈ ganho·d.
    const freio = Math.sqrt(2 * cfg.aceleracao * 0.8 * dist);
    desejada = Math.sign(dx) * Math.min(cfg.velMax, freio, dist * cfg.ganho);
  }
  const passoV = cfg.aceleracao * dt;
  s.v = s.v < desejada ? Math.min(s.v + passoV, desejada) : Math.max(s.v - passoV, desejada);

  let novo = s.x + s.v * dt;
  // Não passa do alvo quando chega devagar.
  if (s.andando && Math.sign(alvo - novo) !== Math.sign(dx) && Math.abs(s.v) < 1) novo = alvo;
  s.x = novo;

  if (s.andando && Math.abs(alvo - s.x) <= cfg.pararPx && Math.abs(s.v) < 0.15) {
    // Encosta o subpixel restante (invisível) e para.
    s.x = alvo;
    s.andando = false;
    s.v = 0;
  }
}
