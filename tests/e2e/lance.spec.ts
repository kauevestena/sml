/**
 * Nivelamento geométrico de ponta a ponta (spec 002, T022): recusa com motivo, lances, caderneta parcial na pausa,
 * fechamento na RN final e caderneta em CSV.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

interface Diagnostico {
  estado: string;
  lances: number;
  aljava: number | null;
  xRe: number;
  rnFinal: number;
  faixa: [number, number][];
  resultado: { situacao: string; ecMm: number; tMm: number; estrelas: number } | null;
}

type Janela = {
  __STR__: {
    jogador(): { x: number; vx: number; noChao: boolean };
    levantamento(): Diagnostico | null;
    resultadoAberto(): boolean;
  };
};

const lev = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.levantamento()!);
const x = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.jogador().x);

/** Corre até perto de `alvo` (m), anda o resto e espera parar. */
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

async function proximoLance(page: Page): Promise<void> {
  const L = await lev(page);
  const ultimo = L.faixa[L.faixa.length - 1]!;
  const alvo = ultimo[1] >= L.rnFinal - 1e-6 ? L.rnFinal : Math.max(ultimo[0] + 0.5, ultimo[1] - 1.5);
  await irPara(page, alvo);
  await page.keyboard.press('KeyC');
  await expect.poll(async () => (await lev(page)).lances, { timeout: 5_000 }).toBe(L.lances + 1);
  await page.waitForFunction(
    () => ['livre', 'fim'].includes((window as unknown as Janela).__STR__.levantamento()!.estado),
    null,
    { timeout: 15_000 },
  );
}

test.use({ locale: 'pt-BR', acceptDownloads: true });

test('nivelamento: recusa com motivo, lances, caderneta na pausa, fechamento e CSV (US1–US3, US5)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('./?e2e=1&fase=teste-002&semente=42');
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__?.levantamento?.()?.estado === 'livre',
  );
  const inicio = await lev(page);
  expect(inicio).toMatchObject({ lances: 0, aljava: 2 });
  expect(inicio.faixa.length).toBeGreaterThan(0);

  // US3: fora da faixa (lance menor que o mínimo) a mira não é fincada e aparece o motivo.
  await page.keyboard.press('KeyC');
  await expect(page.locator('.hud-aviso')).toContainText('mínimo');
  expect((await lev(page)).lances).toBe(0);

  // US1: um lance completo — a vante vira ré e a mira antiga volta à aljava.
  await proximoLance(page);
  const depois = await lev(page);
  expect(depois).toMatchObject({ lances: 1, aljava: 1, estado: 'livre' });
  await expect(page.locator('.hud-levantamento')).toContainText('1 lance(s) (ímpar)');

  // US5: caderneta parcial na pausa.
  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'Caderneta' }).click();
  await expect(page.locator('.caderneta-tabela tbody tr')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  // US2: segue até a RN final e fecha a seção.
  for (let i = 0; i < 12 && (await lev(page)).estado !== 'fim'; i++) await proximoLance(page);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.resultadoAberto(), null, {
    timeout: 10_000,
  });
  const final = await lev(page);
  expect(final.resultado).not.toBeNull();
  expect(['aprovado', 'foraTolerancia']).toContain(final.resultado!.situacao);
  await expect(page.locator('.resultado-situacao')).toBeVisible();
  await expect(page.locator('.caderneta-tabela tbody tr')).toHaveCount(final.lances);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: /CSV/ }).click(),
  ]);
  const csv = readFileSync((await download.path())!, 'utf8')
    .replace(/^\uFEFF/, '')
    .split('\r\n');
  expect(csv[0]).toMatch(/^Ponto;Dist\. ré \(m\);/);
  expect(csv).toHaveLength(final.lances + 1);
  expect(csv[1]).toMatch(/^RN-A → PM1;\d+,\d{3};/);
  expect(csv.at(-1)).toMatch(/→ RN-B;/);

  // Spec 004 (US5, SC-004): a conclusão grava tempo e estrelas só no save do Treinamento.
  await expect(page.locator('.resultado-tempo')).toContainText('novo recorde');
  const saves = await page.evaluate(() => ({
    tr: localStorage.getItem('str.save.treinamento'),
    sr: localStorage.getItem('str.save.speedrun'),
  }));
  expect(saves.sr).toBeNull();
  const tr = JSON.parse(saves.tr!) as {
    mapa: { concluidas: string[]; saidas: string[] };
    recordes: Record<string, Record<string, { tempoS: number; estrelas: number }>>;
  };
  expect(tr.mapa.concluidas).toEqual(['teste-002']);
  // Spec 006 (FR-003): a conclusão grava a saída usada (aqui, a final), que revela os caminhos do mapa.
  expect(tr.mapa.saidas).toEqual(['teste-002:final']);
  expect(tr.recordes['teste-002']!.treinamento!.tempoS).toBeGreaterThan(10);
  expect(erros).toEqual([]);
});
