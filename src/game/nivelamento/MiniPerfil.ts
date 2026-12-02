/**
 * Mini-perfil no topo da tela (spec 002 US5): perfil completo da fase, faixa válida inteira (ciano com hachura),
 * miras, nível, RN final e Romário. Canvas HTML de 160 × 24 px do jogo, ampliado sem suavização.
 */
import type { FaseCarregada } from '../../domain/fase/carregarFase.ts';
import type { Faixa } from '../../domain/nivelamento/faixaValida.ts';
import { t } from '../../i18n/i18n.ts';

const L = 128;
const A = 24;

export interface EstadoMiniPerfil {
  readonly xRomarioM: number;
  readonly faixa: Faixa | null;
  readonly miras: readonly number[];
  readonly xNivelM: number | null;
  /** Zona-alvo do prisma (spec 003), desenhada em âmbar. */
  readonly zona?: { readonly intervalos: readonly { readonly x0: number; readonly x1: number }[] } | null;
  /** Frente de colapso do Speedrun (spec 004): o que está atrás dela aparece escurecido. */
  readonly xFrenteM?: number | null;
}

export class MiniPerfil {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly fase: FaseCarregada;
  private readonly x0: number;
  private readonly x1: number;
  private readonly z0: number;
  private readonly z1: number;

  constructor(pai: HTMLElement, fase: FaseCarregada) {
    this.fase = fase;
    this.canvas = document.createElement('canvas');
    this.canvas.width = L;
    this.canvas.height = A;
    this.canvas.className = 'mini-perfil';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', t('hud.miniPerfil'));
    pai.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    const { perfil } = fase;
    const zs = perfil.trechos.flatMap((tr) => tr.vertices.map((v) => v[1]));
    this.x0 = perfil.xMin;
    this.x1 = perfil.xMax;
    this.z0 = Math.min(...zs) - 1;
    this.z1 = Math.max(...zs) + 4.5;
  }

  private px(x: number): number {
    return 2 + ((x - this.x0) / (this.x1 - this.x0)) * (L - 4);
  }

  private py(z: number): number {
    return A - 2 - ((z - this.z0) / (this.z1 - this.z0)) * (A - 4);
  }

  desenhar(e: EstadoMiniPerfil): void {
    const c = this.ctx;
    const { perfil, def } = this.fase;
    c.clearRect(0, 0, L, A);
    c.fillStyle = 'rgba(28, 20, 38, 0.72)';
    c.fillRect(0, 0, L, A);
    // Terreno.
    for (let i = 1; i < L - 1; i++) {
      const x = this.x0 + ((i - 2) / (L - 4)) * (this.x1 - this.x0);
      const z = perfil.z(x);
      if (z === null) continue;
      const y = Math.round(this.py(z));
      c.fillStyle = '#7cbf4e';
      c.fillRect(i, y, 1, 1);
      c.fillStyle = 'rgba(189, 106, 58, 0.55)';
      c.fillRect(i, y + 1, 1, A - 1 - y);
    }
    // Obstáculos (água, lama, rocha).
    c.fillStyle = '#3a8fd8';
    for (const o of def.obstaculos ?? []) {
      const z = perfil.z((o.x0 + o.x1) / 2) ?? this.z0;
      c.fillRect(
        Math.round(this.px(o.x0)),
        Math.round(this.py(z)),
        Math.max(1, Math.round(this.px(o.x1) - this.px(o.x0))),
        2,
      );
    }
    // Faixa válida inteira, com hachura (cor + padrão).
    for (const i of e.faixa?.intervalos ?? []) {
      for (let x = Math.floor(this.px(i.x0)); x <= Math.ceil(this.px(i.x1)); x++) {
        const xm = this.x0 + ((x - 2) / (L - 4)) * (this.x1 - this.x0);
        const z = perfil.z(Math.min(i.x1, Math.max(i.x0, xm)));
        if (z === null) continue;
        const y = Math.round(this.py(z));
        c.fillStyle = '#3ce0ff';
        c.fillRect(x, y - 3, 1, 3);
        if (x % 3 === 0) {
          c.fillStyle = '#c8f8ff';
          c.fillRect(x, y - 3 + (x % 2), 1, 1);
        }
      }
    }
    // Zona-alvo do prisma (âmbar).
    for (const i of e.zona?.intervalos ?? []) {
      for (let x = Math.floor(this.px(i.x0)); x <= Math.ceil(this.px(i.x1)); x++) {
        const xm = this.x0 + ((x - 2) / (L - 4)) * (this.x1 - this.x0);
        const z = perfil.z(Math.min(i.x1, Math.max(i.x0, xm)));
        if (z === null) continue;
        c.fillStyle = x % 3 === 0 ? '#fff0b8' : '#ffb020';
        c.fillRect(x, Math.round(this.py(z)) - 3, 1, 3);
      }
    }
    // RNs.
    if (e.xFrenteM !== undefined && e.xFrenteM !== null) {
      const xf = Math.round(Math.min(L, Math.max(0, this.px(e.xFrenteM))));
      c.fillStyle = 'rgba(28, 20, 38, 0.75)';
      c.fillRect(0, 0, xf, A);
      c.fillStyle = '#ff4d6d';
      c.fillRect(xf, 0, 1, A);
    }
    for (const rn of def.rns) {
      const x = Math.round(this.px(rn.x));
      const y = Math.round(this.py(rn.cota));
      c.fillStyle = '#e6e1d6';
      c.fillRect(x - 1, y - 2, 3, 2);
      if (rn.tipo === 'final') {
        c.fillStyle = '#ffffff';
        c.fillRect(x + 2, y - 9, 1, 8);
        c.fillStyle = '#ff7d1f';
        c.fillRect(x + 3, y - 9, 3, 2);
      }
    }
    // Miras e nível.
    for (const xm of e.miras) {
      const z = perfil.z(xm) ?? this.z0;
      c.fillStyle = '#ffffff';
      c.fillRect(Math.round(this.px(xm)), Math.round(this.py(z)) - 6, 1, 6);
    }
    if (e.xNivelM !== null) {
      const z = perfil.z(e.xNivelM) ?? this.z0;
      c.fillStyle = '#e2c25a';
      c.fillRect(Math.round(this.px(e.xNivelM)) - 1, Math.round(this.py(z)) - 3, 3, 2);
    }
    // Romário.
    const zr = perfil.z(e.xRomarioM);
    if (zr !== null) {
      c.fillStyle = '#ff7d1f';
      c.fillRect(Math.round(this.px(e.xRomarioM)) - 1, Math.round(this.py(zr)) - 4, 2, 3);
    }
  }

  destruir(): void {
    this.canvas.remove();
  }
}
