/**
 * Camada de interface em HTML sobre o canvas: texto nítido em qualquer escala, acessível e traduzível.
 * O tamanho de 1 pixel do jogo na tela fica na variável CSS --u.
 */
export class Overlay {
  readonly raiz: HTMLElement;

  constructor(raiz: HTMLElement) {
    this.raiz = raiz;
  }

  ajustar(canvas: HTMLCanvasElement, zoom: number): void {
    const r = canvas.getBoundingClientRect();
    Object.assign(this.raiz.style, {
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
    });
    this.raiz.style.setProperty('--u', `${zoom}px`);
  }

  camada(classe: string): HTMLElement {
    const el = document.createElement('div');
    el.className = `camada ${classe}`;
    this.raiz.appendChild(el);
    return el;
  }
}

/** Cria um elemento com classe e texto. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe = '',
  texto = '',
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto) e.textContent = texto;
  return e;
}
