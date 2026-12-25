// Os livros guardados no app (abrem sem esperar o servidor) são os mesmos da Livraria do servidor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { LIVRARIA } from '../src/cursos.js';
test('Livraria do app igual à do servidor', () => {
  const f = new URL('../../src/livrariaDados.js', import.meta.url);
  if (!existsSync(f)) return;
  const s = readFileSync(f, 'utf8');
  const l = new Function('return ' + s.slice(s.indexOf('['), s.lastIndexOf(']') + 1))();
  assert.deepEqual(l.map((x) => [x.id, x.titulo, x.autor, x.ano, x.cor, Math.round(x.preco * 100)]), LIVRARIA.map(([id, t, a, ano, , cor, p]) => [id, t, a, ano, cor, p]));
});
