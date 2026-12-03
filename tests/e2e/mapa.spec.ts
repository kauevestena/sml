/**
 * Mapa-múndi (spec 006): save novo só abre a 1-1; andar e entrar; revelação animada dos caminhos depois de
 * concluir; saída alternativa abre o bônus; exportar → importar o save restaura tudo sem mexer no outro (SC-002).
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

interface EstadoMapa {
  noAtual: string;
  andando: boolean;
  revelando: boolean;
  reveladas: string[];
  menuAberto: boolean;
}
type Janela = { __STR__?: { cena?: () => string; mapa: () => EstadoMapa; jogador?: () => { x: number } } };

const mapa = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__!.mapa());
const cena = (page: Page, nome: string) =>
  page.waitForFunction((n) => (window as unknown as Janela).__STR__?.cena?.() === n, nome, {
    timeout: 15_000,
  });
const parado = (page: Page) =>
  page.waitForFunction(
    () => {
      const m = (window as unknown as Janela).__STR__?.mapa?.();
      return m && !m.andando && !m.revelando;
    },
    null,
    { timeout: 30_000 },
  );

async function abrirMapa(page: Page, modo: 'treinamento' | 'speedrun' = 'treinamento'): Promise<void> {
  await page.goto('./?e2e=1');
  await expect(page.locator('.menu-item.ativo')).toBeVisible();
  if (modo === 'speedrun') await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await cena(page, 'Mapa');
  await parado(page);
}

/** Grava um save de Treinamento com progresso artificial (como faria o jogo). */
async function comProgresso(page: Page, saidas: string[], posicao: string, vistas: string[]): Promise<void> {
  await page.goto('./?e2e=1');
  await page.evaluate(
    ([saidas, posicao, vistas]) => {
      const concluidas = [...new Set((saidas as string[]).map((s) => s.split(':')[0]))];
      localStorage.setItem(
        'str.save.treinamento',
        JSON.stringify({
          versao: 1,
          tipo: 'treinamento',
          vidas: 5,
          piquetes: 0,
          ultimaDificuldade: 'facil',
          mostrarMotivos: true,
          mapa: { posicao, concluidas, saidas, arestasVistas: vistas },
          recordes: {},
        }),
      );
    },
    [saidas, posicao, vistas] as const,
  );
}

test.use({ locale: 'pt-BR', acceptDownloads: true });

test('save novo: só a 1-1 está aberta; anda pelo caminho e entra na fase (US1, SC-001)', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirMapa(page);
  expect(await mapa(page)).toMatchObject({ noAtual: 'base', reveladas: ['base>1-1'] });
  await expect(page.locator('.mapa-no-nome')).toHaveText('Base de campo');
  // Sem caminho para cima: não anda.
  await page.keyboard.press('ArrowUp');
  expect((await mapa(page)).andando).toBe(false);
  await page.keyboard.press('ArrowRight');
  await parado(page);
  expect((await mapa(page)).noAtual).toBe('1-1');
  await expect(page.locator('.mapa-no-nome')).toContainText('Fase técnica de teste');
  // Sem caminho revelado adiante: continua na 1-1.
  await page.keyboard.press('ArrowRight');
  expect((await mapa(page)).noAtual).toBe('1-1');
  await page.keyboard.press('Enter');
  await cena(page, 'Fase');
  expect(erros).toEqual([]);
});

test('concluir revela o caminho com animação uma vez só; bifurcação na 1-2 (US2, FR-002)', async ({
  page,
}) => {
  await comProgresso(page, ['teste-001:final', 'teste-002:final'], '1-1', ['base>1-1']);
  await abrirMapa(page);
  const m = await mapa(page);
  expect(m.reveladas).toEqual(['base>1-1', '1-1>1-2', '1-2>1-3', '1-2>1-4']);
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('str.save.treinamento')!));
  expect(salvo.mapa.arestasVistas).toEqual(expect.arrayContaining(['1-1>1-2', '1-2>1-3', '1-2>1-4']));
  // Recarregar não repete a revelação.
  await abrirMapa(page);
  expect((await mapa(page)).revelando).toBe(false);
  // Anda até a 1-2 e escolhe o ramo de baixo (1-4).
  await page.keyboard.press('ArrowRight');
  await parado(page);
  expect((await mapa(page)).noAtual).toBe('1-2');
  await page.keyboard.press('ArrowDown');
  await parado(page);
  expect((await mapa(page)).noAtual).toBe('1-4');
  await expect(page.locator('.mapa-no-nome')).toContainText('travessia longa');
});

test('a saída alternativa da 1-4 abre o bônus 1-B; a base de campo abre o glossário (FR-003, FR-006)', async ({
  page,
}) => {
  await comProgresso(page, ['teste-001:final', 'teste-002:final', 'teste-004:alternativa'], 'base', []);
  await abrirMapa(page);
  const r = (await mapa(page)).reveladas;
  expect(r).toContain('1-4>1-B');
  expect(r).not.toContain('1-4>1-5');
  await page.keyboard.press('Enter');
  await expect(page.locator('.menu-titulo')).toHaveText('Base de campo');
  await page.getByRole('menuitem', { name: 'Glossário' }).click();
  await expect(page.locator('.glossario')).toContainText('Visadas iguais');
});

test('exportar e importar o save restaura tudo sem mexer no outro (FR-005, SC-002)', async ({ page }) => {
  await comProgresso(page, ['teste-001:final'], 'base', ['base>1-1', '1-1>1-2']);
  await page.evaluate(() =>
    localStorage.setItem(
      'str.save.speedrun',
      JSON.stringify({
        versao: 1,
        tipo: 'speedrun',
        vidas: 3,
        piquetes: 42,
        ultimaDificuldade: 'dificil',
        mostrarMotivos: false,
        mapa: { posicao: null, concluidas: [], saidas: [], arestasVistas: [] },
        recordes: {},
      }),
    ),
  );
  await abrirMapa(page);
  const antes = await page.evaluate(() => localStorage.getItem('str.save.treinamento'));
  const speedrun = await page.evaluate(() => localStorage.getItem('str.save.speedrun'));
  await page.keyboard.press('Enter');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: /Exportar save/ }).click(),
  ]);
  const caminho = (await download.path())!;
  expect(download.suggestedFilename()).toBe('str-save-treinamento.json');
  expect(JSON.parse(readFileSync(caminho, 'utf8')).save).toEqual(JSON.parse(antes!));

  // Apaga o save e importa o arquivo de volta.
  await page.evaluate(() => localStorage.removeItem('str.save.treinamento'));
  await abrirMapa(page);
  expect((await mapa(page)).reveladas).toEqual(['base>1-1']);
  await page.keyboard.press('Enter');
  const [escolha] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: /Importar save/ }).click(),
  ]);
  await escolha.setFiles(caminho);
  await page.getByRole('menuitem', { name: /Sim, substituir/ }).click();
  await cena(page, 'Mapa');
  await parado(page);
  expect(await page.evaluate(() => localStorage.getItem('str.save.treinamento'))).toBe(antes);
  expect(await page.evaluate(() => localStorage.getItem('str.save.speedrun'))).toBe(speedrun);
  expect((await mapa(page)).reveladas).toContain('1-1>1-2');
});
