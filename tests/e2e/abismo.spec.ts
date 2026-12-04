/**
 * Nivelamento trigonométrico de ponta a ponta (spec 003, T020): a fita zebrada bloqueia, troca para o bastão com
 * prisma, arremesso fora da zona (volta), arremesso na zona, medição, travessia e fechamento com a linha
 * trigonométrica na caderneta.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

interface Diagnostico {
  estado: string;
  lances: number;
  xRe: number;
  rnFinal: number;
  modo: string;
  estacaoPronta: boolean;
  faixa: [number, number][];
  zona: [number, number][];
  fitasAtivas: string[];
  xLagarto: number;
  previsao: number | null;
}

type Janela = {
  __STR__: {
    jogador(): { x: number; vx: number };
    levantamento(): Diagnostico;
    resultadoAberto(): boolean;
  };
};

const lev = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.levantamento());
const x = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.jogador().x);
const esperarEstado = (page: Page, estados: string[], timeout = 15_000) =>
  page.waitForFunction(
    (e) => e.includes((window as unknown as Janela).__STR__.levantamento().estado),
    estados,
    { timeout, polling: 'raf' },
  );

async function irPara(page: Page, alvo: number): Promise<void> {
  const direita = alvo > (await x(page));
  const tecla = direita ? 'ArrowRight' : 'ArrowLeft';
  const chegou = (margem: number) =>
    page.waitForFunction(
      ([a, d, m]) => {
        const j = (window as unknown as Janela).__STR__.jogador();
        return d ? j.x >= a - m : j.x <= a + m;
      },
      [alvo, direita, margem] as const,
      { polling: 'raf', timeout: 60_000 },
    );
  await page.keyboard.down(tecla);
  if (Math.abs(alvo - (await x(page))) > 10) {
    await page.keyboard.down('KeyX');
    await chegou(8);
    await page.keyboard.up('KeyX');
  }
  await chegou(0.75);
  await page.keyboard.up(tecla);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.jogador().vx === 0, null, {
    polling: 'raf',
  });
}

async function lance(page: Page, alvo: number): Promise<void> {
  const antes = (await lev(page)).lances;
  await irPara(page, alvo);
  await page.keyboard.press('KeyC');
  await expect.poll(async () => (await lev(page)).lances, { timeout: 5_000 }).toBe(antes + 1);
  await esperarEstado(page, ['livre', 'fim']);
}

test.use({ locale: 'pt-BR', acceptDownloads: true });

test('abismo: fita, troca para o prisma, arremesso, medição, travessia e caderneta (US1–US3)', async ({
  page,
}) => {
  test.setTimeout(150_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('./?e2e=1&fase=teste-003&semente=42');
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__?.levantamento?.()?.estado === 'livre',
  );
  expect((await lev(page)).fitasAtivas).toEqual(['abismo-1']);

  // Nivela até perto do abismo.
  for (let i = 0; i < 6; i++) {
    const L = await lev(page);
    const u = L.faixa.at(-1);
    if (!u) break;
    const alvo = Math.min(u[1] - 1, 106.8);
    if (alvo - L.xRe < 4) break;
    await lance(page, alvo);
  }

  // FR-002: a fita zebrada não deixa passar.
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(1200);
  await page.keyboard.up('ArrowRight');
  expect(await x(page)).toBeLessThan(107.5);
  await expect(page.locator('.hud-aviso')).toContainText('Fita zebrada');

  // FR-003: troca para o bastão com prisma; Lagartonho leva a estação ao último PM.
  await page.keyboard.press('KeyC');
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.levantamento().estacaoPronta, null, {
    timeout: 8_000,
  });
  const prisma = await lev(page);
  expect(prisma.modo).toBe('prisma');
  expect(prisma.zona[0]![0]).toBeCloseTo(113, 3);

  // US2: arremesso fraco não chega do outro lado — o bastão volta com o motivo.
  await page.keyboard.down('KeyC');
  await esperarEstado(page, ['mirando']);
  await page.keyboard.up('KeyC');
  await esperarEstado(page, ['prisma'], 8_000);
  await expect(page.locator('.hud-aviso')).toContainText('abismo');
  expect((await lev(page)).lances).toBe(prisma.lances);

  // US1: mira até a trajetória prevista cair na zona-alvo e solta.
  await page.keyboard.down('KeyC');
  await esperarEstado(page, ['mirando']);
  await page.waitForFunction(
    () => {
      const p = (window as unknown as Janela).__STR__.levantamento().previsao;
      return p !== null && p > 118 && p < 135;
    },
    null,
    { polling: 'raf', timeout: 8_000 },
  );
  await page.keyboard.up('KeyC');
  await esperarEstado(page, ['medindo'], 8_000);
  await esperarEstado(page, ['livre'], 8_000);
  const medido = await lev(page);
  expect(medido.lances).toBe(prisma.lances + 1);
  expect(medido.fitasAtivas).toEqual([]);
  expect(medido.xRe).toBeGreaterThan(113);
  await expect(page.locator('.hud-aviso')).toContainText('Δh = hi − hs + Di·cos Z');

  // FR-009: atravessa (pulando ou reaparecendo sobre o novo PM) e Lagartonho salta depois.
  await irPara(page, 96);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyX');
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.jogador().x >= 107.2, null, {
    polling: 'raf',
  });
  await page.keyboard.down('KeyZ');
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyZ');
  await page.keyboard.up('KeyX');
  await page.keyboard.up('ArrowRight');
  await expect.poll(async () => await x(page), { timeout: 10_000 }).toBeGreaterThan(113);
  await expect.poll(async () => (await lev(page)).xLagarto, { timeout: 10_000 }).toBeGreaterThan(113);

  // Segue até a RN final.
  for (let i = 0; i < 8 && (await lev(page)).estado !== 'fim'; i++) {
    const L = await lev(page);
    const u = L.faixa.at(-1)!;
    await lance(page, u[1] >= L.rnFinal - 1e-6 ? L.rnFinal : Math.max(u[0] + 0.5, u[1] - 1.5));
  }
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.resultadoAberto(), null, {
    timeout: 10_000,
  });

  // US3: linha trigonométrica na caderneta, nota da curvatura e CSV.
  await expect(page.locator('.caderneta-tabela tr.trig')).toHaveCount(1);
  await expect(page.locator('.resultado')).toContainText('curvatura e refração');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: /CSV/ }).click(),
  ]);
  const csv = readFileSync((await download.path())!, 'utf8').split('\r\n');
  expect(csv[0]).toContain('Di (m)');
  expect(csv.some((l) => l.includes('trigonométrico') && /\d+°\d{2}′\d{2}″/.test(l))).toBe(true);
  expect(erros).toEqual([]);
});
