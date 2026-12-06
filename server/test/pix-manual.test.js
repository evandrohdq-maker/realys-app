// Produção sem a API Pix do banco: o depósito fica pendente com a chave do Realyz (Pix manual),
// o administrador confirma e o saldo entra. Sem chave nenhuma, o depósito de teste não existe.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-pixm-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', testDeposits: false, pixChaveManual: '12.345.678/0001-90', verificacaoAcoes: false }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
async function call(method, path, token, body) {
  const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${data.error}`);
  return data;
}

test('Pix manual: chave no app, administrador confirma, saldo entra', async () => {
  const cli = await call('POST', '/auth/signup', null, { kind: 'pessoa', name: 'Cliente Um', doc: '52998224725', username: 'cliente1', email: 'c1@t.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });
  const d = await call('POST', '/wallet/deposit', cli.accessToken, { amount: 50, method: 'pix' });
  assert.equal(d.status, 'pendente');
  assert.equal(d.manual.chave, '12.345.678/0001-90');
  assert.equal(d.manual.valor, 50);
  assert.equal(d.manual.referencia.length, 8);
  assert.equal((await call('GET', '/wallet', cli.accessToken)).balance, 0); // nada entra sozinho

  const adm = await call('POST', '/auth/login', null, { login: 'chefe', password: 'Admin12345' });
  await call('POST', `/admin/deposits/${d.id}/confirmar`, adm.accessToken, {});
  assert.equal((await call('GET', '/wallet', cli.accessToken)).balance, 50);
});

test('vitrine de demonstração: começa desligada, conta as empresas reais e o administrador liga e desliga', async () => {
  let v = await (await fetch(base + '/vitrine/demonstracao')).json();
  assert.equal(v.ligada, false);
  assert.equal(v.reais.loja, 0);
  const loja = await call('POST', '/auth/signup', null, { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '11144477735', name: 'Loja Real', doc: '11.222.333/0001-81', username: 'lojareal', email: 'lr@t.com', password: 'senha1234', aceiteTermos: TERMO_ADESAO_VERSAO, segment: 'Vários' });
  await call('POST', '/products', loja.accessToken, { name: 'Caneca', price: 20, stock: 5, category: 'Vários' });
  v = await (await fetch(base + '/vitrine/demonstracao')).json();
  assert.equal(v.reais.loja, 1);
  const adm = await call('POST', '/auth/login', null, { login: 'chefe', password: 'Admin12345' });
  assert.equal((await call('POST', '/admin/vitrine', adm.accessToken, { ligada: true })).ligada, true);
  assert.equal((await (await fetch(base + '/vitrine/demonstracao')).json()).ligada, true);
  assert.equal((await call('POST', '/admin/vitrine', adm.accessToken, { ligada: false })).ligada, false);
  assert.equal((await (await fetch(base + '/vitrine/demonstracao')).json()).ligada, false);
});
