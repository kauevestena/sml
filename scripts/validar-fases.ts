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
import arquivoFisica from '../public/data/fisica.json' with { type: 'json' };
import esquemaBestiario from '../specs/005-inimigos-epi/contracts/bestiario.schema.json' with { type: 'json' };
import arquivoBestiario from '../public/data/bestiario.json' with { type: 'json' };
import { carregarBestiario } from '../src/domain/inimigos/parametros.ts';
import esquemaMapa from '../specs/006-mapa-mundi/contracts/mapa.schema.json' with { type: 'json' };
import arquivoMapa from '../public/data/mapa.json' with { type: 'json' };
import { carregarMapa } from '../src/domain/mapa/grafo.ts';
import esquemaMusica from '../specs/008-identidade-visual-audio/contracts/musica.schema.json' with { type: 'json' };
import esquemaEfeitos from '../specs/008-identidade-visual-audio/contracts/efeitos.schema.json' with { type: 'json' };
import { carregarEfeitos } from '../src/domain/audio/efeitos.ts';
import { carregarPartitura } from '../src/domain/audio/partitura.ts';
import esquemaVersus from '../specs/009-versus-tela-dividida/contracts/versus.schema.json' with { type: 'json' };
import arquivoVersus from '../public/data/versus.json' with { type: 'json' };
import { carregarVersus } from '../src/domain/versus/parametros.ts';
import { tempoReferenciaS } from '../src/domain/versus/referencia.ts';
import { existsSync } from 'node:fs';
import { carregarFase, type FaseCarregada } from '../src/domain/fase/carregarFase.ts';
import { Levantamento } from '../src/domain/nivelamento/levantamento.ts';
import { carregarRegras, resolverRegras, type Regras } from '../src/domain/nivelamento/regras.ts';
import { carregarParametrosModos, DIFICULDADES } from '../src/domain/modos/modos.ts';
import { margemMaxima } from '../src/domain/modos/referencia.ts';
import { secoesDaFase } from '../src/domain/nivelamento/secoes.ts';

const DIR = 'public/data/fases';
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validar = ajv.compile(esquema);
let falhas = 0;
let avisos = 0;
/** FR-008 / edge cases (spec 007): avisos não reprovam a fase, mas ficam visíveis no CI. */
const avisar = (caminho: string, msg: string) => {
  avisos++;
  console.warn(`⚠ ${caminho}: ${msg}`);
};
/** Caminhada sem decisão acima da qual há risco de tédio (spec 007 FR-008). */
const TEDIO_S = 15;
/** Faixa do tempo mínimo (jogador de referência, só correndo e medindo): o médio leva ~2–3× (SC-002: 3–8 min). */
const TEMPO_MIN_S = 25;
const TEMPO_MAX_S = 180;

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

const validarBestiario = ajv.compile(esquemaBestiario);
if (!validarBestiario(arquivoBestiario)) {
  console.error(`✘ public/data/bestiario.json: ${JSON.stringify(validarBestiario.errors)}`);
  process.exit(1);
}
carregarBestiario(arquivoBestiario);
console.log('✔ public/data/bestiario.json');

// Mapa-múndi (spec 006): esquema, grafo e arquivos das fases dos nós.
const validarMapa = ajv.compile(esquemaMapa);
if (!validarMapa(arquivoMapa)) {
  console.error(`✘ public/data/mapa.json: ${JSON.stringify(validarMapa.errors)}`);
  process.exit(1);
}
const mapa = carregarMapa(arquivoMapa);
const semArquivo = mapa.nos.filter((n) => n.fase && !existsSync(`public/data/fases/${n.fase}.json`));
if (semArquivo.length) {
  console.error(`✘ public/data/mapa.json: fases sem arquivo: ${semArquivo.map((n) => n.fase).join(', ')}`);
  process.exit(1);
}
const emObras = mapa.nos.filter((n) => n.tipo === 'fase' && !n.fase).length;
console.log(
  `✔ public/data/mapa.json — ${mapa.nos.length} nós, ${mapa.arestas.length} caminhos, ${emObras} fase(s) em construção`,
);
// Disputa em tela dividida (spec 009, FR-016): esquema e parâmetros; t_ref conferido por fase abaixo.
const validarVersus = ajv.compile(esquemaVersus);
if (!validarVersus(arquivoVersus)) {
  console.error(`✘ public/data/versus.json: ${JSON.stringify(validarVersus.errors)}`);
  process.exit(1);
}
carregarVersus(arquivoVersus);
console.log('✔ public/data/versus.json');

// Trilha e efeitos (spec 008, FR-011): esquema e carregadores do domínio.
const DIR_MUSICA = 'public/data/musica';
const validarMusica = ajv.compile(esquemaMusica);
const validarEfeitos = ajv.compile(esquemaEfeitos);
let faixas = 0;
for (const arquivo of readdirSync(DIR_MUSICA).filter((a) => a.endsWith('.json'))) {
  const bruto: unknown = JSON.parse(readFileSync(`${DIR_MUSICA}/${arquivo}`, 'utf8'));
  const ehEfeitos = arquivo === 'efeitos.json';
  const validador = ehEfeitos ? validarEfeitos : validarMusica;
  if (!validador(bruto)) {
    console.error(`✘ ${DIR_MUSICA}/${arquivo}: ${JSON.stringify(validador.errors)}`);
    process.exit(1);
  }
  try {
    if (ehEfeitos) carregarEfeitos(bruto);
    else carregarPartitura(bruto);
  } catch (erro) {
    console.error(`✘ ${DIR_MUSICA}/${arquivo}: ${(erro as Error).message}`);
    process.exit(1);
  }
  if (!ehEfeitos) faixas++;
}
console.log(`✔ ${DIR_MUSICA} — ${faixas} faixa(s) e os efeitos`);
/** Correr (px/quadro a 60 Hz, 16 px/m) em m/s: velocidade do jogador de referência. */
const V_CORRER_MS = (arquivoFisica.correrVelMax * 60) / 16;

/**
 * SC-002 (spec 004): margem da corrida de referência sobre a frente de colapso em cada dificuldade; o Difícil
 * precisa de pelo menos `margemReferencia`.
 */
function conferirSpeedrun(fase: FaseCarregada, regras: Regras, aviso: (m: string) => void): string {
  let tempoMinS = 0;
  const partes = DIFICULDADES.map((d) => {
    const { gracaS, velocidadeMS } = modos.dificuldades[d];
    const r = margemMaxima({ fase, regras, colapso: { gracaS, velocidadeMS }, vCorrerMS: V_CORRER_MS });
    if (d === 'dificil' && r.margem < modos.margemReferencia)
      throw new Error(
        `SC-002: margem no Difícil = ${(r.margem * 100).toFixed(0)} % < ${modos.margemReferencia * 100} %`,
      );
    if (d === 'facil') tempoMinS = r.tempoS;
    return `${d} ${(r.margem * 100).toFixed(0)} %`;
  });
  if (tempoMinS < TEMPO_MIN_S || tempoMinS > TEMPO_MAX_S)
    aviso(
      `tempo mínimo estimado ${tempoMinS.toFixed(0)} s fora de ${TEMPO_MIN_S}–${TEMPO_MAX_S} s (jogador médio leva mais; FR-008)`,
    );
  return `tempo mínimo ≈ ${tempoMinS.toFixed(0)} s; margem de referência: ${partes.join(', ')}`;
}

/**
 * Fases com nivelamento precisam poder ser concluídas: seção a seção (RNs intermediárias — spec 004), fincando
 * sempre no fim da faixa válida (ou na RN da seção) e atravessando abismos pelo trigonométrico (spec 003) até o fim
 * da zona-alvo, chega-se à RN final sem ficar sem saída.
 */
function conferirConclusao(fase: FaseCarregada, regras: Regras, aviso: (m: string) => void): string {
  const { def } = fase;
  let lances = 0;
  let trig = 0;
  let impares = 0;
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
    if (!lev.paridadeOk) impares++;
    for (const l of lev.lances) {
      if (l.tipo !== 'geometrico') continue;
      const caminhada = (l.re.distanciaM + l.vante.distanciaM) / V_CORRER_MS;
      if (caminhada > TEDIO_S)
        aviso(`lance de ${caminhada.toFixed(0)} s de caminhada sem decisão (risco de tédio, FR-008)`);
    }
  }
  const porSecao = secoes.length > 1 ? ` em ${secoes.length} seções` : '';
  // Paridade (spec 002): o caminho guloso é o mínimo; se for ímpar, o jogador completa com um lance a mais.
  const paridade = impares ? ` (mínimo ímpar em ${impares} seção(ões): precisa de 1 lance extra)` : '';
  return `nivelável em ${lances} lance(s)${paridade}${trig ? ` (${trig} trigonométrico(s))` : ''}${porSecao} pelo caminho guloso`;
}

/** t_ref da disputa (spec 009 FR-006): definido e finito nas três dificuldades. */
function conferirTRef(fase: FaseCarregada, regras: Regras): string {
  const partes = DIFICULDADES.map(
    (d) => `${d} ${tempoReferenciaS(fase, regras, d, modos, V_CORRER_MS).toFixed(0)} s`,
  );
  return `t_ref: ${partes.join(', ')}`;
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
        ? ` — ${conferirConclusao(carregada, regras, (m) => avisar(caminho, m))}; ${conferirSpeedrun(carregada, regras, (m) => avisar(caminho, m))}; ${conferirTRef(carregada, regras)}`
        : '';
    console.log(
      `✔ ${caminho} — ${perfil.trechos.length} trecho(s), ${perfil.lacunas().length} lacuna(s)${nivelamento}`,
    );
  } catch (erro) {
    falhas++;
    console.error(`✘ ${caminho}: ${(erro as Error).message}`);
  }
}

if (avisos > 0) console.warn(`${avisos} aviso(s) — não reprovam a fase.`);
if (falhas > 0) process.exit(1);
