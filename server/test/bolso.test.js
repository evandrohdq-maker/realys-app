// Bolso Cheio: cada conta só vê o seu, a anotação mais nova vale e o banco não guarda o texto aberto.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

let app, base, dir;
const T = {};
const sync = async (who, body) => {
  const res = await fetch(base + '/bolso/sync', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(who ? { Authorization: `Bearer ${T[who]}` } : {}) }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => null) };
};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-bolso-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', biometricKeys: `1:${'ab'.repeat(32)}` }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  for (const [k, doc] of [['ana', '52998224725'], ['bia', '11144477735']]) {
    const p = await fetch(base + '/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'pessoa', name: 'Pessoa Teste', doc, username: `${k}bolso`, email: `${k}@bolso.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-12-adesao-v32' }) });
    T[k] = (await p.json()).accessToken;
    assert.ok(T[k]);
  }
});
after(() => {
  app.server.close();
  rmSync(dir, { recursive: true, force: true });
});

test('guarda, devolve só o que mudou e não mistura contas', async () => {
  const a = await sync('ana', { desde: 0, itens: [{ id: 'g_1', em: 1000, dados: { t: 'g', v: 5000, n: 'Mercado segredo' } }, { id: 'g_2', em: 1000, dados: { t: 'g', v: 100 } }] });
  assert.equal(a.status, 200, JSON.stringify(a.data));
  assert.equal(a.data.itens.length, 2);
  assert.equal((await sync('bia', { desde: 0, itens: [] })).data.itens.length, 0);
  assert.equal((await sync('ana', { desde: a.data.ate, itens: [] })).data.itens.length, 0);
  // mais nova vale; mais velha não passa por cima
  const b = await sync('ana', { desde: a.data.ate, itens: [{ id: 'g_1', em: 2000, dados: { t: 'g', v: 7000 } }, { id: 'g_2', em: 500, dados: { t: 'g', v: 1 } }] });
  assert.deepEqual(b.data.itens.map((x) => [x.id, x.dados.v]), [['g_1', 7000]]);
  const c = await sync('ana', { desde: b.data.ate, itens: [{ id: 'g_1', em: 3000, apagado: true }] });
  assert.equal(c.data.itens[0].apagado, true);
  // a mesma id em outra conta não encosta na da Ana
  await sync('bia', { desde: 0, itens: [{ id: 'g_2', em: 9000, dados: { t: 'g', v: 999 } }] });
  assert.equal((await sync('ana', { desde: 0, itens: [] })).data.itens.find((x) => x.id === 'g_2').dados.v, 100);
});
test('o banco não guarda o texto aberto', () => {
  const l = app.db.prepare("SELECT dados FROM bolso_itens").all();
  assert.ok(l.length && l.every((x) => x.dados.startsWith('v1.')));
});
test('recusa sem conta e pedido inválido', async () => {
  assert.equal((await sync(null, { itens: [] })).status, 401);
  assert.equal((await sync('ana', { itens: [{ id: '../x', em: 1, dados: {} }] })).status, 400);
  assert.equal((await sync('ana', { itens: [{ id: 'abc', em: 1, dados: { n: 'x'.repeat(3000) } }] })).status, 400);
});
