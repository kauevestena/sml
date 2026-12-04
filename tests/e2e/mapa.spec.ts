/**
 * Mapa-múndi (spec 006): só a 1-1 aberta num save novo (US1, SC-001), andar e entrar na fase, revelação dos caminhos
 * uma única vez (US2), bônus pela saída alternativa, Mundo 2 em construção, exportar e importar o save (US3, SC-002).
 * O progresso é montado direto no localStorage: a conclusão de cada fase já é coberta pelas specs de fase.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

interface EstadoMapa {
  no: string;
  andando: boolean;
  revelando: boolean;
  reveladas: string[];
  menu: boolean;
  nos: Record<string, { quadro: string; visivel: boolean }>;
}

type Janela = {
  __STR__: {
    cena(): string;
    modo(): string;
    save(): { vidas: number; mapa: { posicao: string | null; arestasVistas: string[] } };
    mapa(): EstadoMapa;
    sessao(): { modo: string };
  };
};

interface SaveBruto {
  versao: 1;
  tipo: 'treinamento' | 'speedrun';
  vidas: number;
  piquetes: number;
  ultimaDificuldade: string;
  mostrarMotivos: boolean;
  mapa: { posicao: string | null; concluidas: string[]; saidas: string[]; arestasVistas: string[] };
  recordes: Record<string, unknown>;
}

const FASE: Record<string, string> = {
  '1-1': 'teste-001',
  '1-2': 'teste-002',
  '1-3': 'teste-003',
  '1-4': 'teste-004',
  '1-5': 'teste-005',
};

test.use({ locale: 'pt-BR', acceptDownloads: true });

/** Save com as saídas dadas ("1-2:final"), caminhos já vistos e a posição de Romário. */
function montarSave(
  tipo: SaveBruto['tipo'],
  posicao: string | null,
  saidas: string[],
  vistas: string[],
): SaveBruto {
  const fases = saidas.map((s) => FASE[s.split(':')[0]!]!);
  return {
    versao: 1,
    tipo,
    vidas: tipo === 'speedrun' ? 5 : 3,
    piquetes: 0,
    ultimaDificuldade: 'facil',
    mostrarMotivos: tipo === 'treinamento',
    mapa: {
      posicao,
      concluidas: [...new Set(fases)],
      saidas: saidas.map((s) => `${FASE[s.split(':')[0]!]}:${s.split(':')[1]}`),
      arestasVistas: vistas,
    },
    recordes: {},
  };
}

/** Grava os saves antes de o jogo abrir (só se ainda não houver save: recarregar preserva o progresso). */
async function prepararSaves(page: Page, saves: SaveBruto[]): Promise<void> {
  await page.addInitScript((lista: SaveBruto[]) => {
    for (const s of lista) {
      const chave = `str.save.${s.tipo}`;
      if (localStorage.getItem(chave) === null) localStorage.setItem(chave, JSON.stringify(s));
    }
  }, saves);
}

const mapa = (page: Page) => page.evaluate(() => (window as unknown as Janela).__STR__.mapa());
const cena = (page: Page, nome: string) =>
  page.waitForFunction((n) => (window as unknown as Janela).__STR__?.cena?.() === n, nome, {
    timeout: 15_000,
  });
const lerSave = (page: Page, tipo: string) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as SaveBruto | null, `str.save.${tipo}`);

/** Espera o mapa estar na tela: painel do nó visível, nenhum menu aberto e nenhuma revelação em curso. */
async function esperarMapa(page: Page, revelacao = true): Promise<void> {
  await cena(page, 'Mapa');
  await expect(page.locator('.painel-no')).toBeVisible();
  await expect(page.locator('.menu')).toHaveCount(0);
  if (revelacao) await esperarRevelacao(page);
}

/** Abre o save do título: 0 = Treinamento, 1 = Speedrun (só teclado, o mouse parado não interfere). */
async function abrirSave(page: Page, indice: 0 | 1, revelacao = true): Promise<void> {
  await page.goto('./?e2e=1');
  await page.locator('.menu-item').first().waitFor();
  for (let i = 0; i < indice; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await esperarMapa(page, revelacao);
}

async function esperarRevelacao(page: Page): Promise<void> {
  await page.waitForFunction(() => !(window as unknown as Janela).__STR__.mapa().revelando, null, {
    timeout: 15_000,
  });
}

/** Aperta várias setas no mesmo instante (um só quadro do jogo), como o direcional diagonal de um gamepad. */
const apertar = (page: Page, codigos: string[]) =>
  page.evaluate((cs) => {
    for (const code of cs) window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  }, codigos);
const soltar = (page: Page, codigos: string[]) =>
  page.evaluate((cs) => {
    for (const code of cs) window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  }, codigos);

/** Anda na diagonal até o nó. */
async function irNaDiagonal(page: Page, teclas: string[], no: string): Promise<void> {
  await apertar(page, teclas);
  try {
    await page.waitForFunction((n) => (window as unknown as Janela).__STR__.mapa().no === n, no, {
      timeout: 10_000,
    });
  } finally {
    await soltar(page, teclas);
  }
  await page.waitForFunction(() => !(window as unknown as Janela).__STR__.mapa().andando);
}

/** Segura a seta até Romário parar no nó. */
async function irAoNo(page: Page, tecla: string, no: string): Promise<void> {
  await page.keyboard.down(tecla);
  try {
    await page.waitForFunction((n) => (window as unknown as Janela).__STR__.mapa().no === n, no, {
      timeout: 10_000,
    });
  } finally {
    await page.keyboard.up(tecla);
  }
  await page.waitForFunction(() => !(window as unknown as Janela).__STR__.mapa().andando);
}

test('save novo: só a 1-1 aberta e Romário na base; direção sem caminho não anda (US1, SC-001)', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirSave(page, 0);
  const m = await mapa(page);
  expect(m).toMatchObject({ no: 'base', andando: false, reveladas: ['base>1-1'] });
  expect(m.nos['base']!.quadro).toBe('base');
  expect(m.nos['1-1']!.quadro).toBe('aberto');
  for (const id of ['1-2', '1-3', '1-4', '1-5', '2-1', '2-5'])
    expect(m.nos[id]!.quadro, id).toBe('bloqueado');
  // O bônus é secreto até a saída alternativa abrir o caminho.
  expect(m.nos['1-B']!.visivel).toBe(false);
  await expect(page.locator('.painel-titulo')).toHaveText('Base de campo');
  // Sem caminho para cima ou para a esquerda: nada acontece.
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(400);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.up('ArrowLeft');
  expect(await mapa(page)).toMatchObject({ no: 'base', andando: false });
  expect(erros).toEqual([]);
});

test('andar da base à 1-1, guardar a posição e entrar na fase (US1)', async ({ page }) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrirSave(page, 0);
  await irAoNo(page, 'ArrowRight', '1-1');
  await expect(page.locator('.painel-titulo')).toContainText('1-1');
  await expect(page.locator('.painel-texto')).not.toBeEmpty();
  expect((await lerSave(page, 'treinamento'))!.mapa.posicao).toBe('1-1');
  // Mais para a direita não há caminho revelado.
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(400);
  await page.keyboard.up('ArrowRight');
  expect(await mapa(page)).toMatchObject({ no: '1-1', andando: false });
  // Voltar à base com a seta oposta e retornar; depois entrar (Treinamento vai direto à fase).
  await irAoNo(page, 'ArrowLeft', 'base');
  await irAoNo(page, 'ArrowRight', '1-1');
  await page.keyboard.press('Enter');
  await cena(page, 'Fase');
  expect(await page.evaluate(() => (window as unknown as Janela).__STR__.sessao().modo)).toBe('treinamento');
  expect(erros).toEqual([]);
});

test('toque: tocar num vizinho aberto anda até ele; tocar no nó atual confirma (US1, FR-002)', async ({
  page,
}) => {
  await abrirSave(page, 0);
  const caixa = (await page.locator('#jogo canvas').boundingBox())!;
  const escala = caixa.width / 384;
  // Nó 1-1 em (84, 150) no mapa; a câmera ainda está em x = 0.
  await page.mouse.click(caixa.x + 84 * escala, caixa.y + 150 * escala);
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.mapa().no === '1-1');
  await page.waitForFunction(() => !(window as unknown as Janela).__STR__.mapa().andando);
  await page.mouse.click(caixa.x + 84 * escala, caixa.y + 150 * escala);
  await cena(page, 'Fase');
});

test('concluir uma fase revela o caminho com animação, uma única vez (US2, FR-003)', async ({ page }) => {
  await prepararSaves(page, [montarSave('treinamento', '1-1', ['1-1:final'], ['base>1-1'])]);
  await abrirSave(page, 0, false);
  // Antes da animação a 1-2 ainda está fechada; o aviso mostra que um caminho se abriu.
  expect((await mapa(page)).nos['1-2']!.quadro).toBe('bloqueado');
  await page.waitForFunction(() => (window as unknown as Janela).__STR__.mapa().revelando);
  await expect(page.locator('.painel-aviso')).toContainText('novo caminho');
  await esperarRevelacao(page);
  const m = await mapa(page);
  expect(m.reveladas).toContain('1-1>1-2');
  expect(m.nos['1-2']!.quadro).toBe('aberto');
  expect(await lerSave(page, 'treinamento')).toMatchObject({
    mapa: { arestasVistas: expect.arrayContaining(['base>1-1', '1-1>1-2']) },
  });
  // Recarregar não repete a animação.
  await abrirSave(page, 0);
  expect(await mapa(page)).toMatchObject({ revelando: false });
  await page.waitForTimeout(800);
  expect(await mapa(page)).toMatchObject({ revelando: false });
  await expect(page.locator('.painel-aviso')).toHaveCount(0);
  expect((await mapa(page)).nos['1-2']!.quadro).toBe('aberto');
});

test('bifurcação: a direção escolhe o ramo; a saída alternativa da 1-4 abre o bônus 1-B (US2)', async ({
  page,
}) => {
  const base = ['1-1:final', '1-2:final', '1-4:alternativa'];
  const vistas = ['base>1-1', '1-1>1-2', '1-2>1-3', '1-2>1-4', '1-4>1-B'];
  await prepararSaves(page, [montarSave('treinamento', '1-2', base, vistas)]);
  await abrirSave(page, 0);
  const m = await mapa(page);
  expect(m.nos['1-B']).toMatchObject({ visivel: true, quadro: 'aberto' });
  expect(m.nos['1-5']!.quadro).toBe('bloqueado'); // a saída final da 1-4 não foi usada
  // Na 1-2: cima-direita leva à 1-3; baixo-direita, à 1-4.
  await irNaDiagonal(page, ['ArrowUp', 'ArrowRight'], '1-3');
  await irAoNo(page, 'ArrowLeft', '1-2');
  await irNaDiagonal(page, ['ArrowDown', 'ArrowRight'], '1-4');
  // Da 1-4 desce para o bônus, que é a fase de teste-006.
  await irAoNo(page, 'ArrowDown', '1-B');
  await expect(page.locator('.painel-titulo')).toContainText('1-B');
  await page.keyboard.press('Enter');
  await cena(page, 'Fase');
});

test('a ponte não para; o Mundo 2 está em construção (US1, FR-001)', async ({ page }) => {
  const saidas = ['1-1:final', '1-2:final', '1-3:final', '1-5:final'];
  const vistas = ['base>1-1', '1-1>1-2', '1-2>1-3', '1-2>1-4', '1-3>1-5', '1-5>ponte', 'ponte>2-1'];
  await prepararSaves(page, [montarSave('treinamento', '1-5', saidas, vistas)]);
  await abrirSave(page, 0);
  expect((await mapa(page)).nos['2-1']!.quadro).toBe('construcao');
  // Da 1-5, a ponte é passagem: Romário atravessa e só para na 2-1.
  await irAoNo(page, 'ArrowRight', '2-1');
  expect((await lerSave(page, 'treinamento'))!.mapa.posicao).toBe('2-1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.painel-aviso')).toContainText('Em construção');
  expect(await page.evaluate(() => (window as unknown as Janela).__STR__.cena())).toBe('Mapa');
});

test('base de campo: glossário e tutorial (US3, FR-005)', async ({ page }) => {
  await abrirSave(page, 0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu-titulo')).toHaveText('Base de campo');
  await page.getByRole('menuitem', { name: 'Glossário' }).click();
  await expect(page.locator('.ficha')).toHaveCount(13);
  await expect(page.locator('.ficha', { hasText: 'referência de nível' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('menuitem', { name: 'Tutorial' }).click();
  await expect(page.locator('.ficha')).toHaveCount(6);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('.painel-no')).toBeVisible();
  expect(await mapa(page)).toMatchObject({ menu: false });
});

test('exportar e importar o save restaura 100% sem mexer no outro (US3, SC-002)', async ({ page }, info) => {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  const speedrun = montarSave('speedrun', '1-2', ['1-1:final', '1-2:final'], ['base>1-1', '1-1>1-2']);
  const treino = montarSave('treinamento', '1-1', ['1-1:final'], ['base>1-1']);
  await prepararSaves(page, [speedrun, treino]);
  await abrirSave(page, 1);
  const antes = await lerSave(page, 'speedrun');
  const treinoAntes = await lerSave(page, 'treinamento');
  expect(antes).toMatchObject({ mapa: { posicao: '1-2' } });

  // Exporta o save do Speedrun.
  await page.keyboard.press('Escape');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: 'Exportar save' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('str-save-speedrun.json');
  const arquivo = info.outputPath('save.json');
  await download.saveAs(arquivo);
  const exportado = JSON.parse(readFileSync(arquivo, 'utf8')) as { app: string; save: SaveBruto };
  expect(exportado.app).toBe('str-super-topografo-romario');
  expect(exportado.save.tipo).toBe('speedrun');

  // Reinicia só este save (com confirmação: "Cancelar" vem selecionado).
  await page.getByRole('menuitem', { name: 'Reiniciar este save' }).click();
  await expect(page.locator('.menu-item.ativo')).toHaveText('Cancelar');
  await page.getByRole('menuitem', { name: 'Sim, apagar' }).click();
  await esperarMapa(page);
  expect(await lerSave(page, 'speedrun')).toMatchObject({ mapa: { saidas: [], posicao: null } });
  expect(await lerSave(page, 'treinamento')).toEqual(treinoAntes);

  // Importa de volta: o save volta idêntico e o outro continua como estava.
  await page.keyboard.press('Escape');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Importar save' }).click();
  await (await chooser).setFiles(arquivo);
  await page.getByRole('menuitem', { name: 'Sim, substituir' }).click();
  await esperarMapa(page);
  expect(await lerSave(page, 'speedrun')).toEqual(antes);
  expect(await lerSave(page, 'treinamento')).toEqual(treinoAntes);
  expect(await mapa(page)).toMatchObject({ no: '1-2' });

  // Um arquivo do outro save é recusado com mensagem, sem alterar nada.
  await page.keyboard.press('Escape');
  const chooser2 = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Importar save' }).click();
  await (
    await chooser2
  ).setFiles({
    name: 'outro.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...exportado, save: { ...exportado.save, tipo: 'treinamento' } })),
  });
  await expect(page.locator('.menu-rodape')).toContainText('save');
  expect(await lerSave(page, 'speedrun')).toEqual(antes);
  expect(erros).toEqual([]);
});
