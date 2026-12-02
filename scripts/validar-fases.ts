/**
 * Valida todas as fases em public/data/fases contra o esquema (Ajv) e as regras de consistência do domínio.
 * Uso: npm run validar-fases
 */
import { readdirSync, readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import esquema from '../specs/001-fundacao-plataforma/contracts/fase.schema.json' with { type: 'json' };
import esquemaRegras from '../specs/002-nivelamento-geometrico/contracts/regras.schema.json' with { type: 'json' };
import arquivoRegras from '../public/data/regras.json' with { type: 'json' };
import { carregarFase, type FaseCarregada } from '../src/domain/fase/carregarFase.ts';
import { Levantamento } from '../src/domain/nivelamento/levantamento.ts';
import { carregarRegras, resolverRegras, type Regras } from '../src/domain/nivelamento/regras.ts';

const DIR = 'public/data/fases';
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validar = ajv.compile(esquema);
let falhas = 0;

const validarRegras = ajv.compile(esquemaRegras);
if (!validarRegras(arquivoRegras)) {
  console.error(`✘ public/data/regras.json: ${JSON.stringify(validarRegras.errors)}`);
  process.exit(1);
}
const regrasBase = carregarRegras(arquivoRegras);
console.log('✔ public/data/regras.json');

/**
 * Fases com nivelamento precisam poder ser concluídas: a partir da RN inicial, fincando sempre no fim da faixa
 * válida (ou na RN final) e atravessando abismos pelo trigonométrico (spec 003) até o fim da zona-alvo, chega-se à
 * RN final sem ficar sem saída.
 */
function conferirConclusao(fase: FaseCarregada, regras: Regras): string {
  const { def } = fase;
  const ini = def.rns.find((r) => r.tipo === 'inicial')!;
  const fim = def.rns.find((r) => r.tipo === 'final')!;
  const lev = new Levantamento({
    terreno: {
      perfil: fase.perfil,
      obstaculos: def.obstaculos ?? [],
      obstrucoes: def.obstrucoesVisada ?? [],
    },
    regras,
    rnInicial: ini,
    rnFinal: fim,
    abismos: def.abismos ?? [],
    semente: 1,
    vCorrerPxQ: 2.25,
  });
  let trig = 0;
  while (!lev.resultado) {
    if (lev.lances.length > 100) throw new Error('nivelamento não termina');
    const { intervalos } = lev.faixa;
    if (intervalos.length === 0) {
      // Abismo à frente: troca para o prisma sobre o último PM e crava no fim da zona-alvo.
      if (!lev.trocarEquipamento(lev.re.x).ok)
        throw new Error(`nivelamento sem saída a partir de x = ${lev.re.x} m`);
      const zona = lev.zonaAlvo?.intervalos ?? [];
      if (zona.length === 0) throw new Error(`zona-alvo vazia a partir de x = ${lev.re.x} m`);
      const ultimaZona = zona[zona.length - 1]!;
      const m = lev.medirTrigonometrico(ultimaZona.x1 >= fim.x - 1e-6 ? fim.x : ultimaZona.x1);
      if (!m.ok) throw new Error(`medição trigonométrica recusada: ${m.regra}`);
      trig++;
      continue;
    }
    const ultimo = intervalos[intervalos.length - 1]!;
    const r = lev.instalar(ultimo.x1 >= fim.x - 1e-6 ? fim.x : ultimo.x1, 0, true);
    if (!r.ok) throw new Error(`instalação recusada em x = ${ultimo.x1} m: ${r.regra}`);
  }
  return `nivelável em ${lev.lances.length} lance(s)${trig ? ` (${trig} trigonométrico(s))` : ''} pelo caminho guloso`;
}

for (const arquivo of readdirSync(DIR).filter((a) => a.endsWith('.json'))) {
  const caminho = `${DIR}/${arquivo}`;
  try {
    const fase: unknown = JSON.parse(readFileSync(caminho, 'utf8'));
    if (!validar(fase)) {
      throw new Error(
        (validar.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message ?? ''}`).join('; '),
      );
    }
    const carregada = carregarFase(fase);
    const { perfil, def } = carregada;
    const regras = resolverRegras(regrasBase, def.regras);
    const nivelamento = def.nivelamento !== false ? ` — ${conferirConclusao(carregada, regras)}` : '';
    console.log(
      `✔ ${caminho} — ${perfil.trechos.length} trecho(s), ${perfil.lacunas().length} lacuna(s)${nivelamento}`,
    );
  } catch (erro) {
    falhas++;
    console.error(`✘ ${caminho}: ${(erro as Error).message}`);
  }
}

if (falhas > 0) process.exit(1);
