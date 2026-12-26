// Junta malha + rosto de cada herói num arquivo só, comprimido, em public/jogos. O jogo baixa só quem aparece.
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { createHash } from 'node:crypto';
const M = new URL('../mod/', import.meta.url), D = new URL('../../public/jogos/', import.meta.url), L = {}; mkdirSync(D, { recursive: true });
const velhos = new Set(readdirSync(D).filter((f) => f.startsWith('p-')));
for (const f of readdirSync(M).filter((f) => /^g_\w+\.json$/.test(f)).sort()) { const n = f.slice(2, -5), b = readFileSync(new URL(`g_${n}.bin`, M)), j = readFileSync(new URL(`g_${n}.jpg`, M)), t = Buffer.alloc(4); t.writeUInt32LE(j.length); const z = gzipSync(Buffer.concat([t, j, b]), { level: 9 }), a = `p-${n}-${createHash('sha1').update(z).digest('hex').slice(0, 10)}.gz`; if (!velhos.delete(a)) writeFileSync(new URL(a, D), z); L[n] = { a, ...JSON.parse(readFileSync(new URL(f, M))) }; console.log(a, z.length >> 10, 'KB'); }
for (const f of velhos) rmSync(new URL(f, D)); writeFileSync(new URL('../src/gente-lista.json', import.meta.url), JSON.stringify(L));
