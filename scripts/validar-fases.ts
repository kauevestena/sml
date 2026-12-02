/**
 * Valida todas as fases em public/data/fases contra o esquema (Ajv) e as regras de consistência do domínio.
 * Uso: npm run validar-fases
 */
import { readdirSync, readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import esquema from '../specs/001-fundacao-plataforma/contracts/fase.schema.json' with { type: 'json' };
import esquemaRegras from '../specs/002-nivelamento-geometrico/contracts/regras.schema.json' with { type: 'json' };
import arquivoRegras from '../public/data/regras.json' with { type: 'json' };
import esquemaModos from '../specs/004-modos-dificuldade/contracts/modos.schema.json' with { type: 'json' };
import arquivoModos from '../public/data/modos.json' with { type: 'json' };
import esquemaInimigos from '../specs/005-inimigos-epi/contracts/inimigos.schema.json' with { type: 'json' };
import arquivoInimigos from '../public/data/inimigos.json' with { type: 'json' };
import arquivoFisica from '../public/data/fisica.json' with { type: 'json' };
import { carregarFase, type FaseCarregada } from '../src/domain/fase/carregarFase.ts';
import { carregarParametrosInimigos } from '../src/domain/inimigos/parametros.ts';
import { Levantamento } from '../src/domain/nivelamento/levantamento.ts';
import { carregarRegras, resolverRegras, type Regras } from '../src/domain/nivelamento/regras.ts';
import { carregarParametrosModos, DIFICULDADES } from '../src/domain/modos/modos.ts';
import { margemMaxima } from '../src/domain/modos/referencia.ts';
import { secoesDaFase } from '../src/domain/nivelamento/secoes.ts';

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

const validarModos = ajv.compile(esquemaModos);
if (!validarModos(arquivoModos)) {
  console.error(`✘ public/data/modos.json: ${JSON.stringify(validarModos.errors)}`);
  process.exit(1);
}
const modos = carregarParametrosModos(arquivoModos);
console.log('✔ public/data/modos.json');

const validarInimigos = ajv.compile(esquemaInimigos);
if (!validarInimigos(arquivoInimigos)) {
  console.error(`✘ public/data/inimigos.json: ${JSON.stringify(validarInimigos.errors)}`);
  process.exit(1);
}
carregarParametrosInimigos(arquivoInimigos);
console.log('✔ public/data/inimigos.json');
/** Correr (px/quadro a 60 Hz, 16 px/m) em m/s: velocidade do jogador de referência. */
const V_CORRER_MS = (arquivoFisica.correrVelMax * 60) / 16;

/**
 * SC-002 (spec 004): margem da corrida de referência sobre a frente de colapso em cada dificuldade; o Difícil
 * precisa de pelo menos `margemReferencia`.
 */
function conferirSpeedrun(fase: FaseCarregada, regras: Regras): string {
  const partes = DIFICULDADES.map((d) => {
    const { gracaS, velocidadeMS } = modos.dificuldades[d];
    const r = margemMaxima({ fase, regras, colapso: { gracaS, velocidadeMS }, vCorrerMS: V_CORRER_MS });
    if (d === 'dificil' && r.margem < modos.margemReferencia)
      throw new Error(
        `SC-002: margem no Difícil = ${(r.margem * 100).toFixed(0)} % < ${modos.margemReferencia * 100} %`,
      );
    return `${d} ${(r.margem * 100).toFixed(0)} %`;
  });
  return `margem de referência: ${partes.join(', ')}`;
}

/**
 * Fases com nivelamento precisam poder ser concluídas: seção a seção (RNs intermediárias — spec 004), fincando
 * sempre no fim da faixa válida (ou na RN da seção) e atravessando abismos pelo trigonométrico (spec 003) até o fim
 * da zona-alvo, chega-se à RN final sem ficar sem saída.
 */
function conferirConclusao(fase: FaseCarregada, regras: Regras): string {
  const { def } = fase;
  let lances = 0;
  let trig = 0;
  const secoes = secoesDaFase(def.rns);
  for (const secao of secoes) {
    const lev = new Levantamento({
      terreno: {
        perfil: fase.perfil,
        obstaculos: def.obstaculos ?? [],
        obstrucoes: def.obstrucoesVisada ?? [],
      },
      regras,
      rnInicial: secao.rnInicial,
      rnFinal: secao.rnFinal,
      abismos: def.abismos ?? [],
      semente: 1,
      vCorrerPxQ: 2.25,
      secao: secao.indice,
    });
    const fim = secao.rnFinal;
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
    lances += lev.lances.length;
  }
  const porSecao = secoes.length > 1 ? ` em ${secoes.length} seções` : '';
  return `nivelável em ${lances} lance(s)${trig ? ` (${trig} trigonométrico(s))` : ''}${porSecao} pelo caminho guloso`;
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
    const nivelamento =
      def.nivelamento !== false
        ? ` — ${conferirConclusao(carregada, regras)}; ${conferirSpeedrun(carregada, regras)}`
        : '';
    console.log(
      `✔ ${caminho} — ${perfil.trechos.length} trecho(s), ${perfil.lacunas().length} lacuna(s)${nivelamento}`,
    );
  } catch (erro) {
    falhas++;
    console.error(`✘ ${caminho}: ${(erro as Error).message}`);
  }
}

if (falhas > 0) process.exit(1);
