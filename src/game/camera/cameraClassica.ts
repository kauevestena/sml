/**
 * Câmera estilo platformer clássico (FR-008): zona morta horizontal, "olhar à frente" na direção do
 * movimento com interpolação, e acompanhamento vertical ao aterrissar (ou quando o personagem sai das margens).
 * Lógica pura (sem Phaser) para ser testável; a cena só aplica scrollX/scrollY.
 */
export interface ConfigCamera {
  readonly larguraTela: number;
  readonly alturaTela: number;
  readonly larguraMundo: number;
  readonly alturaMundo: number;
  readonly zonaMorta?: number;
  readonly olharFrente?: number;
  readonly suavizacao?: number;
}

export interface AlvoCamera {
  /** Posição do pé do personagem (px). */
  readonly x: number;
  readonly y: number;
  readonly direcao: 1 | -1;
  readonly movendo: boolean;
  readonly noChao: boolean;
  /** Deslocamento extra do foco (px), suavizado — ex.: enquadrar o nível durante a leitura (spec 002). */
  readonly deslocamento?: number;
}

export class CameraClassica {
  scrollX = 0;
  scrollY = 0;
  private olhar = 0;
  private desloc = 0;
  private readonly zonaMorta: number;
  private readonly olharFrente: number;
  private readonly suavizacao: number;
  private readonly cfg: ConfigCamera;

  constructor(cfg: ConfigCamera) {
    this.cfg = cfg;
    this.zonaMorta = cfg.zonaMorta ?? 32;
    this.olharFrente = cfg.olharFrente ?? 64;
    this.suavizacao = cfg.suavizacao ?? 0.1;
  }

  /** Centraliza imediatamente no alvo (início de fase, respawn). */
  centralizar(alvo: AlvoCamera): void {
    this.olhar = alvo.direcao * this.olharFrente;
    this.scrollX = alvo.x + this.olhar - this.cfg.larguraTela / 2;
    this.scrollY = alvo.y - this.cfg.alturaTela * 0.65;
    this.limitar();
  }

  atualizar(alvo: AlvoCamera): void {
    const { larguraTela, alturaTela } = this.cfg;
    if (alvo.movendo) this.olhar += (alvo.direcao * this.olharFrente - this.olhar) * this.suavizacao;

    this.desloc += ((alvo.deslocamento ?? 0) - this.desloc) * this.suavizacao;
    const foco = alvo.x + this.olhar + this.desloc;
    const centro = this.scrollX + larguraTela / 2;
    const meiaZona = this.zonaMorta / 2;
    if (foco > centro + meiaZona) this.scrollX = foco - larguraTela / 2 - meiaZona;
    else if (foco < centro - meiaZona) this.scrollX = foco - larguraTela / 2 + meiaZona;

    // Vertical: acompanha suavemente ao estar no chão; no ar só se sair das margens.
    const alvoY = alvo.y - alturaTela * 0.65;
    if (alvo.noChao) this.scrollY += (alvoY - this.scrollY) * 0.15;
    const topo = alvo.y - 48 - 28;
    const base = alvo.y + 32;
    if (topo < this.scrollY) this.scrollY = topo;
    if (base > this.scrollY + alturaTela) this.scrollY = base - alturaTela;
    this.limitar();
  }

  private limitar(): void {
    const { larguraTela, alturaTela, larguraMundo, alturaMundo } = this.cfg;
    this.scrollX = Math.min(Math.max(this.scrollX, 0), Math.max(0, larguraMundo - larguraTela));
    this.scrollY = Math.min(Math.max(this.scrollY, 0), Math.max(0, alturaMundo - alturaTela));
  }
}
