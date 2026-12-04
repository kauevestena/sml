/**
 * Bestiário e EPIs (spec 005): criaturas só no Speedrun Difícil; caixa de equipamento com a perneira, que absorve
 * um golpe das saúvas; o Saci perturba a mira de ré e a caderneta marca "PM perturbado". O colapso é desligado
 * (`semColapso`, só no modo e2e) para testar sem pressa.
 */
import { expect, test, type Page } from '@playwright/test';
import { abrirTitulo } from './apoio.ts';

interface Sessao {
  vidas: number | null;
  derrotado: boolean;
  epi: { perneira: boolean; invulneravelS: number };
  caixasAbertas: string[];
  criaturas: { id: string; tipo: string; estado: string; x: number }[];
}

type Janela = {
  __STR__: {
    sessao(): Sessao;
    levantamento(): { estado: string; lancesFase: number };
    jogador(): { x: number; vx: number };
  };
};

const sessao = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.sessao());
const x = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.jogador().x);
const pronto = (page: Page) =>
  page.waitForFunction(
    () => (window as unknown as Janela).__STR__?.levantamento?.()?.estado === 'livre',
    null,
    {
      timeout: 15_000,
    },
  );

async function irPara(page: Page, alvo: number): Promise<void> {
  const direita = alvo > (await x(page));
  const tecla = direita ? 'ArrowRight' : 'ArrowLeft';
  await page.keyboard.down(tecla);
  await page.waitForFunction(
    ([a, d]) => {
      const j = (window as unknown as Janela).__STR__.jogador();
      return d ? j.x >= a - 0.6 : j.x <= a + 0.6;
    },
    [alvo, direita] as const,
    { polling: 'raf', timeout: 30_000 },
  );
  await page.keyboard.up(tecla);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.jogador().vx === 0, null, {
    polling: 'raf',
  });
}

async function instalar(page: Page): Promise<void> {
  const antes = (await page.evaluate(() => (window as unknown as Janela).__STR__.levantamento())).lancesFase;
  await page.keyboard.press('KeyC');
  await page.waitForFunction(
    (n) => (window as unknown as Janela).__STR__.levantamento().lancesFase === n + 1,
    antes,
    { timeout: 5_000 },
  );
  await page.waitForFunction(
    () => (window as unknown as Janela).__STR__.levantamento().estado === 'livre',
    null,
    { timeout: 15_000 },
  );
}

const FASE = './?e2e=1&fase=teste-005&modo=speedrun&semColapso&semente=7';

test.use({ locale: 'pt-BR' });

test('criaturas só no Difícil (FR-005 da 004; FR-006)', async ({ page }) => {
  await page.goto(`${FASE}&dificuldade=medio`);
  await pronto(page);
  expect((await sessao(page)).criaturas).toEqual([]);
  await page.goto(`${FASE}&dificuldade=dificil`);
  await pronto(page);
  const tipos = new Set((await sessao(page)).criaturas.map((c) => c.tipo));
  expect([...tipos].sort()).toEqual([
    'boitata',
    'formigueiro',
    'marimbondos',
    'mula',
    'pernilongos',
    'queroquero',
    'saci',
    'tatu',
  ]);
});

test('caixa dá a perneira; ela absorve o golpe das saúvas, e o segundo golpe custa uma vida (US4.2)', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.goto(`${FASE}&dificuldade=dificil`);
  await pronto(page);
  await irPara(page, 14.3);
  // Perto da caixa fechada aparece a etiqueta de ação; depois de aberta ela some.
  await expect(page.locator('.etiqueta-caixa')).toBeVisible();
  await expect(page.locator('.etiqueta-caixa')).toContainText('abrir');
  await page.keyboard.press('KeyX');
  await expect.poll(async () => (await sessao(page)).epi.perneira).toBe(true);
  expect((await sessao(page)).caixasAbertas).toEqual(['caixa-0']);
  await expect(page.locator('.etiqueta-caixa')).toBeHidden();
  await expect(page.locator('.hud-status')).toContainText('perneira');
  await expect(page.locator('.hud-aviso')).toContainText('picadas de cobra');

  // Anda sobre a trilha de saúvas (44–48 m).
  await irPara(page, 44.5);
  await expect.poll(async () => (await sessao(page)).epi.perneira).toBe(false);
  const s = await sessao(page);
  expect(s.vidas).toBe(5);
  expect(s.epi.invulneravelS).toBeGreaterThan(0);
  await expect(page.locator('.hud-aviso')).toContainText('perneira absorveu');
  // Parado sobre a trilha: acaba a invulnerabilidade e vem a derrota.
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.sessao().derrotado, null, {
    timeout: 5_000,
  });
  await expect(page.locator('.hud-aviso')).toContainText('sem proteção');
  expect((await sessao(page)).vidas).toBe(4);
  expect(erros).toEqual([]);
});

test('o Saci perturba a mira de ré e a caderneta marca "PM perturbado" (US3, FR-004)', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(`${FASE}&dificuldade=dificil`);
  await pronto(page);
  await irPara(page, 25);
  await instalar(page);
  // Passa da origem do Saci (36 m): o redemoinho surge e vai até a mira de ré em 25 m.
  await irPara(page, 39);
  await expect(page.locator('.hud-aviso')).toContainText('PM perturbado', { timeout: 15_000 });
  await expect
    .poll(async () => (await sessao(page)).criaturas.find((c) => c.tipo === 'saci')!.estado)
    .toMatch(/dissipada|fora/);
  // O lance seguinte carrega o erro.
  await irPara(page, 41.5);
  await instalar(page);
  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'Caderneta' }).click();
  await expect(page.locator('.caderneta-tabela tbody tr').nth(1)).toContainText('PM perturbado');
  await page.keyboard.press('Escape');
  // A tela de EPIs e bestiário mostra a ficha do Saci, já encontrado.
  await page.getByRole('menuitem', { name: 'EPIs e bestiário' }).click();
  await expect(page.locator('.bestiario')).toContainText('Saci (folclore brasileiro)');
  await expect(page.locator('.bestiario')).toContainText('Capacete com jugular');
  // Os quatro EPIs básicos têm ficha com ícone; o contador mostra as criaturas descobertas.
  for (const nome of [
    'Capacete com jugular',
    'Camisa de manga longa',
    'Calça com faixas refletivas',
    'Botina',
  ])
    await expect(page.locator('.bestiario .ficha-titulo', { hasText: nome })).toBeVisible();
  await expect(page.locator('.bestiario .ficha-icone')).toHaveCount(7);
  await expect(page.locator('.bestiario .bestiario-secao').last()).toContainText(/\d+ de 8 descobertas/);
  await expect(page.locator('.bestiario .ficha-retrato.silhueta').first()).toBeVisible();
});

test('o Bestiário também abre pelo título, sem fase em andamento', async ({ page }) => {
  await abrirTitulo(page);
  await page.getByRole('menuitem', { name: 'EPIs e bestiário' }).click();
  await expect(page.locator('.bestiario')).toContainText('Perneira');
  await expect(page.locator('.bestiario .ficha-retrato')).toHaveCount(8);
});
