// Os jogos guardados no app do celular são os mesmos da página do site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
for (const [de, para] of [['jogos', 'pagina'], ['corrida', 'corrida'], ['guardiao', 'guardiao'], ['lendas', 'lendas']]) test(`Jogos do app iguais aos do site: ${de}`, () => {
  const f = new URL(`../../src/jogos/${para}.native.js`, import.meta.url);
  if (!existsSync(f)) return;
  const s = readFileSync(f, 'utf8');
  const html = JSON.parse(s.slice(s.indexOf('export default ') + 15, s.lastIndexOf(';')));
  assert.equal(html, readFileSync(new URL(`../../public/${de}.html`, import.meta.url), 'utf8'), 'rode: node src/jogos/atualizar.mjs');
});
