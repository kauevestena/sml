/**
 * Desempenho da disputa (spec 009, SC-005): com duas pistas ativas, o custo do domínio por quadro (física, criaturas,
 * contatos e itens lançados) deve caber com folga em 1/60 s, deixando o orçamento para o Phaser desenhar as duas metades.
 * Fica fora do `npm test` (a cobertura distorce o tempo); roda com `npm run perf`. A medição em navegador (60 fps
 * estáveis com as duas pistas) está registrada em `docs/decisoes.md`.
 */
import { describe, expect, it } from 'vitest';
import bestiarioJson from '../../public/data/bestiario.json' with { type: 'json' };
import faseJson from '../../public/data/fases/1-5.json' with { type: 'json' };
import fisicaJson from '../../public/data/fisica.json' with { type: 'json' };
import { carregarFase } from '../../src/domain/fase/carregarFase.ts';
import { criarEstado, passo, reposicionar } from '../../src/domain/fisica/controlador.ts';
import { paraPontoFixo, validarParametrosFisica } from '../../src/domain/fisica/parametros.ts';
import { atualizarCriaturas, criarCriaturas, type Criatura } from '../../src/domain/inimigos/criaturas.ts';
import { criarEPI } from '../../src/domain/inimigos/epi.ts';
import { interagir } from '../../src/domain/inimigos/interacoes.ts';
import { carregarBestiario } from '../../src/domain/inimigos/parametros.ts';
import { caixasDeDisputa } from '../../src/domain/versus/caixas.ts';
import { criaturaDoItem } from '../../src/domain/versus/lancamento.ts';

const p = paraPontoFixo(validarParametrosFisica(fisicaJson));
const fase = carregarFase(faseJson);
const bestiario = carregarBestiario(bestiarioJson);
const { mundo, perfil, def } = fase;

interface Pista {
  j: ReturnType<typeof criarEstado>;
  criaturas: Criatura[];
  epi: ReturnType<typeof criarEPI>;
  zAnterior: number;
  itens: number;
}

const novaPista = (): Pista => ({
  j: criarEstado(mundo, def.inicio.xRomario),
  criaturas: criarCriaturas(def.entidades ?? [], perfil),
  epi: criarEPI(),
  zAnterior: 0,
  itens: 0,
});

/** Um quadro (1/60 s) de uma pista: física, criaturas, contatos; devolve o x (m) do jogador. */
function quadro(pista: Pista, n: number): number {
  const { j } = pista;
  pista.zAnterior = mundo.zDeY(j.y);
  const eventos = passo(
    j,
    { mover: 1, baixo: false, pular: n % 90 < 20, pularPressionado: n % 90 === 0, correr: true },
    p,
    mundo,
  );
  if (eventos.includes('caiuNaLacuna')) reposicionar(j, mundo, def.inicio.xRomario);
  const x = mundo.metrosDeX(j.x);
  const z = mundo.zDeY(j.y);
  atualizarCriaturas(
    pista.criaturas,
    {
      perfil,
      xMin: def.limites.xMin,
      xMax: def.limites.xMax,
      romario: { x, z, dir: j.direcao, disparada: j.estado === 'disparada' },
      repelente: false,
      xMiraEmEspera: Math.max(def.limites.xMin, x - 6),
    },
    bestiario,
    1 / 60,
  );
  interagir(
    pista.criaturas,
    {
      x,
      z,
      zAnterior: pista.zAnterior,
      caindo: j.vy > 0 && !j.noChao,
      noChao: j.noChao,
      disparada: j.estado === 'disparada',
      dir: j.direcao,
    },
    pista.epi,
    true,
    perfil,
    bestiario,
  );
  return x;
}

describe('desempenho da disputa (SC-005)', () => {
  it('duas pistas com criaturas e itens lançados custam bem menos que 1/60 s por quadro', () => {
    const a = novaPista();
    const b = novaPista();
    const caixas = caixasDeDisputa(perfil, def.inicio.xRomario, def.limites.xMax, 45);
    expect(caixas.length).toBeGreaterThan(0);
    const quadros = 60 * 120; // dois minutos de partida
    // Aquecimento (JIT).
    for (let n = 0; n < 600; n++) {
      quadro(a, n);
      quadro(b, n);
    }
    const t0 = performance.now();
    let lancados = 0;
    for (let n = 0; n < quadros; n++) {
      const xa = quadro(a, n);
      const xb = quadro(b, n);
      // A cada 15 s (recarga) cada jogador lança um item na pista do outro.
      if (n % 900 === 0) {
        const para = [
          [a, xb],
          [b, xa],
        ] as const;
        for (const [pista, x] of para) {
          const c = criaturaDoItem(
            'tatu-bola',
            { xRival: x, dirRival: 1, xMiraEmEspera: x - 6, xMin: def.limites.xMin, xMax: def.limites.xMax },
            perfil,
            10,
            `item-${++pista.itens}`,
          );
          if (c) {
            pista.criaturas.push(c);
            lancados++;
          }
        }
      }
    }
    const msPorQuadro = (performance.now() - t0) / quadros;
    console.info(
      `SC-005: ${msPorQuadro.toFixed(3)} ms por quadro de domínio com duas pistas (${lancados} itens lançados)`,
    );
    expect(lancados).toBeGreaterThan(0);
    // Orçamento: no máximo ~1/16 dos 16,7 ms de um quadro a 60 fps; o resto fica para o Phaser.
    expect(msPorQuadro).toBeLessThan(1);
  });
});
