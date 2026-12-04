/**
 * Tela de abertura (spec 008 US7, FR-021–FR-023): ilustração, Continuar só com progresso, Novo jogo com "Tem
 * certeza?" acessível, saves zerados só ao confirmar, bestiário e preferências preservados, links diretos sem abertura.
 */
import { expect, test, type Page } from '@playwright/test';
import { cenaAtual, esperarCena } from './apoio.ts';

test.use({ locale: 'pt-BR' });

const ler = (page: Page, chave: string) => page.evaluate((c) => localStorage.getItem(c), chave);

const COM_PROGRESSO = {
  versao: 1,
  tipo: 'treinamento',
  vidas: 5,
  piquetes: 0,
  ultimaDificuldade: 'medio',
  mostrarMotivos: true,
  mapa: {
    posicao: '1-2',
    concluidas: ['1-1'],
    saidas: ['1-1:normal'],
    arestasVistas: ['base>1-1', '1-1>1-2'],
  },
  recordes: {},
};
const SPEEDRUN_SEM_PROGRESSO = {
  ...COM_PROGRESSO,
  tipo: 'speedrun',
  mostrarMotivos: false,
  mapa: { posicao: '1-1', concluidas: [], saidas: [], arestasVistas: [] },
};
const BESTIARIO = JSON.stringify({ versao: 1, encontradas: ['tatu'] });
// Sem idioma (segue o navegador), para servir aos testes em PT-BR e em EN.
const CONFIG = JSON.stringify({ versao: 1, volumes: { musica: 0.5, efeitos: 0.5 } });

/** Grava os saves uma única vez (o recarregar da página não os repõe). */
async function semear(page: Page, saves: object[]): Promise<void> {
  await page.addInitScript(
    ([lista, bestiario, config]) => {
      if (sessionStorage.getItem('semeado')) return;
      sessionStorage.setItem('semeado', '1');
      for (const s of lista as { tipo: string }[])
        localStorage.setItem(`str.save.${s.tipo}`, JSON.stringify(s));
      localStorage.setItem('str.bestiario', bestiario as string);
      localStorage.setItem('str.config', config as string);
    },
    [saves, BESTIARIO, CONFIG] as const,
  );
}

function coletarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  return erros;
}

test('sem progresso: só "Novo jogo", sem modal, e nada é gravado (US7.4)', async ({ page }) => {
  const erros = coletarErros(page);
  await page.goto('./?e2e=1');
  await esperarCena(page, 'Abertura');
  const arte = page.locator('.abertura-arte');
  await expect(arte).toBeVisible();
  await expect(arte).toHaveAttribute('alt', /Romário.*Lagartonho/);
  expect(await arte.evaluate((img: HTMLImageElement) => img.naturalWidth > 0)).toBe(true);
  await expect(page.locator('.abertura-titulo')).toHaveText('STR — Super Topógrafo Romário');
  await expect(page.locator('.menu-abertura .menu-item')).toHaveCount(1);
  await expect(page.locator('.menu-abertura .menu-item.ativo')).toHaveText('Novo jogo');
  await page.keyboard.press('Enter');
  await esperarCena(page, 'Titulo');
  await expect(page.locator('.tela-modal')).toHaveCount(0);
  expect(await ler(page, 'str.save.treinamento')).toBeNull();
  expect(await ler(page, 'str.save.speedrun')).toBeNull();
  expect(erros).toEqual([]);
});

test('com progresso: "Continuar" vem selecionado e leva ao título com os saves intactos (US7.2)', async ({
  page,
}) => {
  await semear(page, [COM_PROGRESSO, SPEEDRUN_SEM_PROGRESSO]);
  await page.goto('./?e2e=1');
  await esperarCena(page, 'Abertura');
  const ativo = page.locator('.menu-abertura .menu-item.ativo');
  await expect(ativo).toContainText('Continuar');
  await expect(ativo).toContainText('Treinamento: 1 fase(s) · Speedrun: 0 fase(s)');
  const antes = [await ler(page, 'str.save.treinamento'), await ler(page, 'str.save.speedrun')];
  await page.keyboard.press('Enter');
  await esperarCena(page, 'Titulo');
  await expect(page.locator('.menu-item').first()).toContainText('1 fase(s)');
  expect([await ler(page, 'str.save.treinamento'), await ler(page, 'str.save.speedrun')]).toEqual(antes);
});

test('"Novo jogo" pergunta antes; Esc e "Cancelar" não mudam nada; confirmar zera os dois saves (US7.3, FR-023)', async ({
  page,
}) => {
  const erros = coletarErros(page);
  await semear(page, [COM_PROGRESSO, SPEEDRUN_SEM_PROGRESSO]);
  await page.goto('./?e2e=1');
  await esperarCena(page, 'Abertura');
  const antes = [await ler(page, 'str.save.treinamento'), await ler(page, 'str.save.speedrun')];

  // Esc cancela e devolve a seleção a "Novo jogo".
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const modal = page.getByRole('dialog', { name: 'Começar um novo jogo?' });
  await expect(modal).toBeVisible();
  await expect(modal).toHaveAttribute('aria-modal', 'true');
  await expect(modal.locator('.menu-item.ativo')).toHaveText('Cancelar');
  await page.keyboard.press('Escape');
  await expect(page.locator('.tela-modal')).toHaveCount(0);
  await expect(page.locator('.menu-abertura .menu-item.ativo')).toContainText('Novo jogo');
  expect(await cenaAtual(page)).toBe('Abertura');

  // Enter na opção padrão ("Cancelar") também não muda nada.
  await page.keyboard.press('Enter');
  await expect(modal).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.tela-modal')).toHaveCount(0);
  expect([await ler(page, 'str.save.treinamento'), await ler(page, 'str.save.speedrun')]).toEqual(antes);

  // Confirmar (clique, como no toque) zera os dois saves e leva ao título.
  await page.keyboard.press('Enter');
  await modal.getByRole('menuitem', { name: 'Sim, começar do zero' }).click();
  await esperarCena(page, 'Titulo');
  await expect(page.locator('.menu-item').first()).toContainText('novo');
  await expect(page.locator('.menu-item').nth(1)).toContainText('novo');
  for (const tipo of ['treinamento', 'speedrun']) {
    const save = JSON.parse((await ler(page, `str.save.${tipo}`))!);
    expect(save).toMatchObject({
      tipo,
      vidas: 5,
      piquetes: 0,
      ultimaDificuldade: 'facil',
      mapa: { posicao: null, concluidas: [], saidas: [], arestasVistas: [] },
      recordes: {},
    });
  }
  // Bestiário e preferências ficam (FR-022).
  expect(await ler(page, 'str.bestiario')).toBe(BESTIARIO);
  expect(await ler(page, 'str.config')).toBe(CONFIG);

  // Ao recarregar não há mais progresso: só "Novo jogo".
  await page.reload();
  await esperarCena(page, 'Abertura');
  await expect(page.locator('.menu-abertura .menu-item')).toHaveCount(1);
  expect(erros).toEqual([]);
});

test('links diretos pulam a abertura (US7.5)', async ({ page }) => {
  await page.goto('./?e2e=1&fase=teste-001');
  await esperarCena(page, 'Fase');
  await expect(page.locator('.tela-abertura')).toHaveCount(0);
});

test.describe('em inglês', () => {
  test.use({ locale: 'en-US' });

  test('abertura e modal traduzidos', async ({ page }) => {
    await semear(page, [COM_PROGRESSO]);
    await page.goto('./?e2e=1');
    await esperarCena(page, 'Abertura');
    await expect(page.locator('.menu-abertura .menu-item.ativo')).toContainText('Continue');
    await expect(page.locator('.abertura-arte')).toHaveAttribute('alt', /cheers/);
    await page.getByRole('menuitem', { name: /New game/ }).click();
    const modal = page.getByRole('dialog', { name: 'Start a new game?' });
    await expect(modal).toBeVisible();
    await modal.getByRole('menuitem', { name: 'Cancel' }).click();
    await expect(page.locator('.tela-modal')).toHaveCount(0);
  });
});
