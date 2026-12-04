/**
 * Áudio (spec 008, FR-013, FR-015): nada soa antes do primeiro gesto; depois a faixa do título toca; os volumes das
 * Opções persistem; a fase escolhe a faixa do mundo; a aba oculta suspende o áudio.
 */
import { expect, test, type Page } from '@playwright/test';
import { abrirTitulo, esperarCena, passarAbertura } from './apoio.ts';

interface DiagnosticoAudio {
  ativo: boolean;
  estadoContexto: string;
  faixa: string | null;
  pendente: string | null;
  efeitosTocados: number;
  volumes: { musica: number; efeitos: number };
}
type Janela = { __STR_AUDIO__: () => DiagnosticoAudio };

test.use({ locale: 'pt-BR' });

const audio = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR_AUDIO__());

test('nada toca antes do gesto; o primeiro toque liga a faixa do título; a aba oculta suspende', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto('./?e2e=1');
  // A abertura (spec 008 US7) já pede a faixa do título, que espera o primeiro gesto.
  await esperarCena(page, 'Abertura');
  await expect(page.locator('.abertura-arte')).toBeVisible();
  expect(await audio(page)).toMatchObject({ ativo: false, faixa: null, pendente: 'titulo' });

  await page.keyboard.press('ArrowDown');
  await expect.poll(async () => (await audio(page)).faixa).toBe('titulo');
  const a = await audio(page);
  expect(a.ativo).toBe(true);
  await expect.poll(async () => (await audio(page)).estadoContexto).toBe('running');

  // Aba oculta: o contexto é suspenso e volta ao reaparecer.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await audio(page)).estadoContexto).toBe('suspended');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await audio(page)).estadoContexto).toBe('running');
  expect(erros).toEqual([]);
});

test('volumes nas Opções: passos de 10 %, persistem e valem para o serviço', async ({ page }) => {
  await abrirTitulo(page);
  await page.getByRole('menuitem', { name: 'Opções' }).click();
  await expect(page.getByRole('menuitem', { name: 'Música: 70 %' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Música: 70 %' }).click();
  await expect(page.getByRole('menuitem', { name: 'Música: 80 %' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Efeitos: 80 %' }).click();
  await expect(page.getByRole('menuitem', { name: 'Efeitos: 90 %' })).toBeVisible();
  expect((await audio(page)).volumes).toEqual({ musica: 0.8, efeitos: 0.9 });
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('str.config')!).volumes);
  expect(salvo).toEqual({ musica: 0.8, efeitos: 0.9 });

  await page.reload();
  await passarAbertura(page);
  await page.getByRole('menuitem', { name: 'Opções' }).click();
  await expect(page.getByRole('menuitem', { name: 'Música: 80 %' })).toBeVisible();
  // Passando de 100 % volta a 0 (mudo).
  for (let i = 0; i < 2; i++) await page.getByRole('menuitem', { name: /^Efeitos:/ }).click();
  await expect(page.getByRole('menuitem', { name: 'Efeitos: 0 %' })).toBeVisible();
});

for (const [fase, faixa] of [
  ['1-1', 'fase-mundo1'],
  ['2-1', 'fase-mundo2'],
] as const) {
  test(`fase ${fase} toca a faixa ${faixa}, com efeito ao instalar`, async ({ page }) => {
    await page.goto(`./?e2e=1&fase=${fase}`);
    await page.waitForFunction(() => {
      try {
        return (window as unknown as Janela).__STR_AUDIO__().pendente !== undefined;
      } catch {
        return false;
      }
    });
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await audio(page)).faixa).toBe(faixa);
    await expect.poll(async () => (await audio(page)).estadoContexto).toBe('running');
    // Instalar longe demais é recusado: soa o efeito "recusada".
    await page.keyboard.press('KeyC');
    await expect.poll(async () => (await audio(page)).efeitosTocados).toBeGreaterThan(0);
  });
}
