// Site: tira o "dicionário de sentido" da Lotus (src/lm/vectors.js, ~6 MB) de dentro do app do navegador
// e grava como arquivo separado (dist/lm/vetores-<versão>.json). O site abre bem mais rápido e o
// arquivo é baixado depois, em segundo plano, e guardado no computador (tools/site/sw.js).
// No APK nada muda: os vetores continuam dentro do app (funciona sem internet).
// Uso: node tools/site/vetores-lotus.mjs dist
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const dist = process.argv[2] || 'dist';
const tmp = join(tmpdir(), 'realyz-vetores.mjs');
copyFileSync('src/lm/vectors.js', tmp);
const V = await import(pathToFileURL(tmp).href);
const { v } = JSON.parse(readFileSync('src/lm/vetoresVersao.json', 'utf8'));
mkdirSync(join(dist, 'lm'), { recursive: true });
const out = join(dist, 'lm', `vetores-${v}.json`);
writeFileSync(out, JSON.stringify({ DIM: V.DIM, ROWS: V.ROWS, SCALE: V.SCALE, WORDS: V.WORDS, WORD_ROWS: V.WORD_ROWS, VECTORS: V.VECTORS }));
console.log('vetores da Lotus:', out);
