// Orçamento de download (constituição, Princípio V): ≤ 3 MB gzip, excluindo músicas.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMITE_BYTES = 3 * 1024 * 1024;
const IGNORAR = new Set(['.mp3', '.ogg', '.m4a', '.wav']);

function arquivos(dir) {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
  });
}

let total = 0;
const linhas = [];
for (const arquivo of arquivos('dist')) {
  if (IGNORAR.has(extname(arquivo))) continue;
  const tamanho = gzipSync(readFileSync(arquivo), { level: 9 }).length;
  total += tamanho;
  linhas.push([arquivo, tamanho]);
}
linhas.sort((a, b) => b[1] - a[1]);
for (const [arquivo, tamanho] of linhas.slice(0, 8)) {
  console.log(`${(tamanho / 1024).toFixed(1).padStart(9)} KB  ${arquivo}`);
}
console.log(
  `Total gzip: ${(total / 1024 / 1024).toFixed(2)} MB (limite ${(LIMITE_BYTES / 1024 / 1024).toFixed(0)} MB)`,
);
if (total > LIMITE_BYTES) {
  console.error('Orçamento de tamanho excedido.');
  process.exit(1);
}
