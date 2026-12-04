/**
 * Luizão e Teiúzito (spec 008 US5, FR-008–FR-010; spec 009 FR-012): equivalência de quadros e dimensões com
 * Romário e Lagartonho, distinção por silhueta (não só por cor) e regras de identidade visual.
 */
import { describe, expect, it } from 'vitest';
import { opaco, corEm, type Imagem } from '../../../src/game/arte/pixel.ts';
import {
  ALTURA_QUADRO,
  CONTORNO,
  ESTILO_LUIZAO,
  ESTILO_ROMARIO,
  folhaRomario,
  LARGURA_QUADRO,
  montarQuadro,
  NOMES_QUADROS,
  PALETA_LUIZAO,
  PALETA_ROMARIO,
} from '../../../src/game/arte/romario.ts';
import {
  ALTURA_LAGARTONHO,
  ESTILO_LAGARTONHO,
  ESTILO_TEIUZITO,
  folhaLagartonho,
  LARGURA_LAGARTONHO,
  QUADROS_LAGARTONHO,
} from '../../../src/game/arte/topografia.ts';

const EQUIPAMENTOS = [
  { perneira: false, luvas: false },
  { perneira: true, luvas: false },
  { perneira: false, luvas: true },
  { perneira: true, luvas: true },
] as const;

/** Linhas de cima e de baixo que têm algum pixel opaco (altura da silhueta, com contorno). */
function alturaOcupada(img: Imagem): number {
  let topo = -1;
  let base = -1;
  for (let y = 0; y < img.altura; y++) {
    for (let x = 0; x < img.largura; x++) {
      if (!opaco(img, x, y)) continue;
      if (topo < 0) topo = y;
      base = y;
    }
  }
  return base - topo + 1;
}

const pixelsDiferentes = (a: Imagem, b: Imagem, soSilhueta: boolean): number => {
  let n = 0;
  for (let y = 0; y < a.altura; y++)
    for (let x = 0; x < a.largura; x++)
      if (soSilhueta ? opaco(a, x, y) !== opaco(b, x, y) : corEm(a, x, y) !== corEm(b, x, y)) n++;
  return n;
};

describe('Luizão (spec 008 FR-008)', () => {
  it('tem os mesmos quadros e dimensões de Romário, com e sem EPIs complementares', () => {
    for (const eq of EQUIPAMENTOS) {
      const folha = folhaRomario(eq, ESTILO_LUIZAO);
      const base = folhaRomario(eq, ESTILO_ROMARIO);
      expect([folha.largura, folha.altura]).toEqual([base.largura, base.altura]);
      expect(folha.largura).toBe(LARGURA_QUADRO * NOMES_QUADROS.length);
    }
    for (const nome of NOMES_QUADROS) {
      const q = montarQuadro(nome, undefined, ESTILO_LUIZAO);
      expect([q.largura, q.altura], nome).toEqual([LARGURA_QUADRO, ALTURA_QUADRO]);
    }
  });

  it('no chão, a sola fica na linha 28 e o contorno na 29, como em Romário (mesma física)', () => {
    for (const nome of NOMES_QUADROS.filter((n) => !['pular', 'cair'].includes(n))) {
      const q = montarQuadro(nome, undefined, ESTILO_LUIZAO);
      const linha = (y: number) => Array.from({ length: q.largura }, (_, x) => corEm(q, x, y));
      expect(
        linha(30).every((c) => c === null),
        nome,
      ).toBe(true);
      expect(
        linha(28).some((c) => c !== null && c !== CONTORNO),
        nome,
      ).toBe(true);
      expect(
        linha(29).some((c) => c === CONTORNO),
        nome,
      ).toBe(true);
    }
  });

  it('é um pouco mais alto que Romário (≈ 30 px contra ≈ 28 px, com a crista do capacete)', () => {
    const romario = alturaOcupada(montarQuadro('parado', undefined, ESTILO_ROMARIO));
    const luizao = alturaOcupada(montarQuadro('parado', undefined, ESTILO_LUIZAO));
    expect(luizao).toBe(romario + 1);
    expect(luizao).toBeGreaterThanOrEqual(29);
    expect(luizao).toBeLessThanOrEqual(31);
  });

  it('distingue-se de Romário pela silhueta e pelo emblema, não só pela cor (Princípio VII)', () => {
    for (const nome of ['parado', 'andar2', 'comemorar']) {
      const r = montarQuadro(nome, undefined, ESTILO_ROMARIO);
      const l = montarQuadro(nome, undefined, ESTILO_LUIZAO);
      expect(pixelsDiferentes(r, l, true), `silhueta de ${nome}`).toBeGreaterThanOrEqual(6);
      expect(pixelsDiferentes(r, l, false), `cores de ${nome}`).toBeGreaterThan(100);
    }
  });

  it('usa o amarelo-limão fluorescente (quase verde), botina preta e capacete branco; sem laranja', () => {
    const canal = (cor: number) => [(cor >> 16) & 255, (cor >> 8) & 255, cor & 255] as const;
    const [r, g, b] = canal(PALETA_LUIZAO.O!);
    expect(g).toBeGreaterThan(220);
    expect(r).toBeGreaterThan(160);
    expect(r).toBeLessThan(g); // mais verde que amarelo puro
    expect(b).toBeLessThan(60);
    const [br, bg, bb] = canal(PALETA_LUIZAO.B!);
    expect(Math.max(br, bg, bb)).toBeLessThan(0x40);
    expect(PALETA_LUIZAO.W).toBe(PALETA_ROMARIO.W);
    const cores = new Set<number>();
    const q = folhaRomario(undefined, ESTILO_LUIZAO);
    for (let y = 0; y < q.altura; y++) for (let x = 0; x < q.largura; x++) cores.add(corEm(q, x, y) ?? -1);
    expect(cores.has(PALETA_ROMARIO.O!)).toBe(false); // laranja de Romário
    expect(cores.has(PALETA_ROMARIO.S!)).toBe(false); // emblema "S"
    expect(cores.has(PALETA_ROMARIO.M!)).toBe(false); // bigode
  });

  it('o emblema do capacete é um círculo com bolha, não uma letra', () => {
    const q = montarQuadro('parado', undefined, ESTILO_LUIZAO);
    const aro = PALETA_LUIZAO.S!;
    const bolha = PALETA_LUIZAO.Z!;
    let aros = 0;
    let bolhas = 0;
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < q.largura; x++) {
        const c = corEm(q, x, y);
        if (c === aro) aros++;
        if (c === bolha) bolhas++;
      }
    expect(aros).toBeGreaterThanOrEqual(10);
    expect(bolhas).toBeGreaterThanOrEqual(1);
  });
});

describe('Teiúzito (spec 008 FR-009)', () => {
  it('tem os mesmos quadros e dimensões de Lagartonho', () => {
    const a = folhaLagartonho(ESTILO_LAGARTONHO);
    const b = folhaLagartonho(ESTILO_TEIUZITO);
    expect([b.largura, b.altura]).toEqual([a.largura, a.altura]);
    expect(b.largura).toBe(LARGURA_LAGARTONHO * QUADROS_LAGARTONHO.length);
    expect(b.altura).toBe(ALTURA_LAGARTONHO);
  });

  it('em cada quadro difere de Lagartonho pela silhueta (teodolito nas costas), não só pela cor', () => {
    const a = folhaLagartonho(ESTILO_LAGARTONHO);
    const b = folhaLagartonho(ESTILO_TEIUZITO);
    QUADROS_LAGARTONHO.forEach((nome, i) => {
      let silhueta = 0;
      for (let y = 0; y < ALTURA_LAGARTONHO; y++)
        for (let x = 0; x < LARGURA_LAGARTONHO; x++)
          if (opaco(a, i * LARGURA_LAGARTONHO + x, y) !== opaco(b, i * LARGURA_LAGARTONHO + x, y)) silhueta++;
      expect(silhueta, nome).toBeGreaterThanOrEqual(8);
    });
  });

  it('só Teiúzito carrega o teodolito; Lagartonho não', () => {
    expect(ESTILO_TEIUZITO.teodolito).toBe(true);
    expect(ESTILO_LAGARTONHO.teodolito).toBe(false);
  });
});
