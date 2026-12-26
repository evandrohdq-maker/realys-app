// O aplicativo guarda só a entrada dos jogos: cada um precisa da página no site e da capa no app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const s = readFileSync(new URL('../../src/components/Jogos.js', import.meta.url), 'utf8');
const lista = [...s.matchAll(/\{ k: '(\w+)', nome: '[^']+',( d3: true,)?/g)].map((m) => [m[1], !!m[2]]);
test('Todo jogo do app tem página no site e capa', () => {
  assert.ok(lista.length >= 6);
  for (const [k, d3] of lista) {
    const f = new URL(`../../public/${d3 ? k : 'jogos'}.html`, import.meta.url);
    assert.ok(existsSync(f), `falta public/${d3 ? k : 'jogos'}.html`);
    assert.ok(readFileSync(f, 'utf8').includes('#app-'), `${k} não abre direto pelo app`);
    assert.ok(existsSync(new URL(`../../assets/jogos/${k}.jpg`, import.meta.url)), `falta a capa de ${k}`);
  }
});
test('Os jogos não voltam para dentro do aplicativo', () => assert.ok(!existsSync(new URL('../../src/jogos', import.meta.url))));
