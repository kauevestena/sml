/**
 * Valida todas as fases em public/data/fases contra o esquema (Ajv) e as regras de consistência do domínio.
 * Uso: npm run validar-fases
 */
import { readdirSync, readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import esquema from '../specs/001-fundacao-plataforma/contracts/fase.schema.json' with { type: 'json' };
import { carregarFase } from '../src/domain/fase/carregarFase.ts';

const DIR = 'public/data/fases';
const validar = new Ajv2020({ allErrors: true, strict: false }).compile(esquema);
let falhas = 0;

for (const arquivo of readdirSync(DIR).filter((a) => a.endsWith('.json'))) {
  const caminho = `${DIR}/${arquivo}`;
  try {
    const fase: unknown = JSON.parse(readFileSync(caminho, 'utf8'));
    if (!validar(fase)) {
      throw new Error(
        (validar.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message ?? ''}`).join('; '),
      );
    }
    const { perfil } = carregarFase(fase);
    console.log(`✔ ${caminho} — ${perfil.trechos.length} trecho(s), ${perfil.lacunas().length} lacuna(s)`);
  } catch (erro) {
    falhas++;
    console.error(`✘ ${caminho}: ${(erro as Error).message}`);
  }
}

if (falhas > 0) process.exit(1);
