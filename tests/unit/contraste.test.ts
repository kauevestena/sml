/**
 * Contraste dos textos do HUD e dos menus (spec 008, SC-003: ≥ 4,5:1, WCAG AA). O HUD é desenhado sobre o jogo com
 * contorno escuro (`--contorno`, cor da tinta); as janelas têm fundo azul-arroxeado; as etiquetas de leitura têm
 * fundo translúcido, avaliado no pior caso (sobre branco). Os literais conferidos também precisam existir no CSS.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/estilo.css', 'utf8');
const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const luz = ([r, g, b]: [number, number, number]) => {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const razao = (a: [number, number, number], b: [number, number, number]) => {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};
/** Cor `fg` com opacidade `a` sobre `bg`. */
const sobre = (fg: [number, number, number], a: number, bg: [number, number, number]) =>
  fg.map((c, i) => Math.round(c * a + bg[i]! * (1 - a))) as [number, number, number];

const TINTA = '#1c1426';
const JANELA_CLARA = sobre(hex('#342c66'), 0.95, hex('#ffffff'));
const JANELA_ESCURA = sobre(hex('#1e183c'), 0.95, hex('#ffffff'));
const BRANCO = hex('#ffffff');

describe('contraste do HUD e dos menus (SC-003)', () => {
  const sobreTinta: [string, string][] = [
    ['rótulo do HUD (--laranja-claro)', '#ffb04a'],
    ['valor do HUD', '#ffffff'],
    ['creme dos menus (--creme)', '#fff3d6'],
    ['aviso amarelo', '#ffd23a'],
    ['verde de sucesso', '#8fe06a'],
    ['vermelho de alerta', '#ff6b6b'],
  ];
  it.each(sobreTinta)('%s sobre o contorno da tinta ≥ 4,5:1', (_n, cor) => {
    expect(razao(hex(cor), hex(TINTA))).toBeGreaterThanOrEqual(4.5);
    // O CSS pode abreviar (#fff); confere a forma curta quando existir.
    const curto = /^#(.)\1(.)\2(.)\3$/.exec(cor);
    const forma = curto ? `#${curto[1]}${curto[2]}${curto[3]}` : cor;
    expect(css.toLowerCase()).toContain(forma);
  });

  const sobreJanela: [string, string][] = [
    ['texto de menu secundário', '#c9c3e8'],
    ['creme em janela', '#fff3d6'],
    ['laranja claro em janela', '#ffb04a'],
    ['branco em janela', '#ffffff'],
  ];
  it.each(sobreJanela)('%s sobre as janelas ≥ 4,5:1', (_n, cor) => {
    expect(razao(hex(cor), JANELA_CLARA)).toBeGreaterThanOrEqual(4.5);
    expect(razao(hex(cor), JANELA_ESCURA)).toBeGreaterThanOrEqual(4.5);
  });

  it('etiqueta de leitura (branco em rgba(28,20,38,.8)) mesmo sobre fundo branco', () => {
    const fundo = sobre(hex('#1c1426'), 0.8, BRANCO);
    expect(razao(BRANCO, fundo)).toBeGreaterThanOrEqual(4.5);
    expect(css).toContain('rgba(28, 20, 38, 0.8)');
  });

  it('etiqueta de motivo (#e8eaee em rgba(70,74,84,.85)) mesmo sobre fundo branco', () => {
    const fundo = sobre(hex('#464a54'), 0.85, BRANCO);
    expect(razao(hex('#e8eaee'), fundo)).toBeGreaterThanOrEqual(4.5);
    expect(css).toContain('rgba(70, 74, 84, 0.85)');
  });
});
