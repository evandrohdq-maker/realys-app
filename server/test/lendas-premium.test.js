// Realyz Lendas: Free, Premium, Cristais e itens de treino.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';

let app, base, dir, T, id;
const api = async (m, p, b) => {
  const r = await fetch(base + p, { method: m, headers: { Authorization: `Bearer ${T}`, 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) });
  return { s: r.status, d: await r.json() };
};
const cx = () => app.db.prepare("SELECT balance FROM wallets WHERE user_id = ?").get(id).balance;
let cfg;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-lp-'));
  cfg = loadConfig({ dataDir: dir, jwtSecret: 'x' });
  app = createApp(cfg);
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const r = await (await fetch(base + '/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'pessoa', name: 'Ana', doc: '529.982.247-25', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-12-adesao-v32', email: 'a@lp.com', username: 'analp' }) })).json();
  T = r.accessToken;
  id = r.user.id;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('fase de testes: todos com Premium, nada é cobrado e um item de treino por dia', async () => {
  const e = (await api('GET', '/jogos/lendas/premium')).d;
  assert.deepEqual([e.teste, e.premium, e.cristais], [true, true, 0]);
  assert.equal((await api('POST', '/jogos/lendas/cristais', { pacote: 'p1', chave: 'abcdefgh1' })).s, 403);
  assert.equal((await api('POST', '/jogos/lendas/loja', { item: 'premium30', chave: 'abcdefgh2' })).s, 403);
  assert.equal((await api('POST', '/jogos/lendas/loja', { item: 'varinha' })).d.itens.varinha, 500);
  assert.equal((await api('POST', '/jogos/lendas/loja', { item: 'espada' })).s, 429);
  const t = await api('POST', '/jogos/lendas/treino', { item: 'varinha' });
  assert.deepEqual(t.d, { usou: 10, resta: 490 });
  assert.equal((await api('POST', '/jogos/lendas/treino', { item: 'varinha' })).s, 429); // rápido demais
});
test('venda aberta: cobra uma vez só, item de teste some, sem Cristais não compra', async () => {
  cfg.lendasVenda = true;
  const e = (await api('GET', '/jogos/lendas/premium')).d;
  assert.deepEqual([e.teste, e.premium, e.itens], [false, false, {}]);
  assert.equal((await api('POST', '/jogos/lendas/cristais', { pacote: 'p2', chave: 'compra-001' })).s, 402); // carteira vazia
  app.db.prepare('UPDATE wallets SET balance = 5000 WHERE user_id = ?').run(id);
  const c = await api('POST', '/jogos/lendas/cristais', { pacote: 'p2', chave: 'compra-001' });
  assert.equal(c.d.cristais, 220);
  await api('POST', '/jogos/lendas/cristais', { pacote: 'p2', chave: 'compra-001' });
  assert.equal(cx(), 5000 - 1990);
  assert.equal((await api('POST', '/jogos/lendas/cristais', { pacote: '__proto__', chave: 'compra-002' })).s, 400);
  const p = await api('POST', '/jogos/lendas/loja', { item: 'premium30', chave: 'compra-003' });
  assert.deepEqual([p.d.premium, p.d.cristais], [true, 20]);
  assert.equal((await api('POST', '/jogos/lendas/loja', { item: 'varinha', chave: 'compra-004' })).s, 402);
  assert.equal((await api('POST', '/jogos/lendas/loja', { item: 'varinha', chave: 'compra-003' })).d.itens.varinha, undefined); // chave repetida não dá nada
  assert.equal((await api('POST', '/jogos/lendas/treino', { item: 'varinha' })).s >= 400, true);
});
test('Anel da Maré: comprado uma vez, fica para sempre e não vira item de treino', async () => {
  app.db.prepare('UPDATE lendas_conta SET cristais = 320 WHERE user_id = ?').run(id);
  const a = await api('POST', '/jogos/lendas/loja', { item: 'anelmare', chave: 'anel-00001' });
  assert.deepEqual([a.s, a.d.itens.anelmare, a.d.cristais], [200, 1, 170]);
  assert.equal((await api('POST', '/jogos/lendas/loja', { item: 'anelmare', chave: 'anel-00001' })).d.cristais, 170); // toque duplo não cobra
  assert.equal((await api('POST', '/jogos/lendas/loja', { item: 'anelmare', chave: 'anel-00002' })).s, 409); // já é dele
  assert.equal((await api('GET', '/jogos/lendas/premium')).d.cristais, 170);
  assert.equal((await api('POST', '/jogos/lendas/treino', { item: 'anelmare' })).s, 400);
});
