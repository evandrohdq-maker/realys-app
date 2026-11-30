// Cobranças mensais: Date+ e planos Realyz/Pro renovam sozinhos pela carteira; sem saldo, não renovam.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
const S = {};
async function api(method, path, { who, body } = {}) {
  const h = {};
  if (who) h.Authorization = `Bearer ${S[who].token}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch (e) {
    data = t;
  }
  return { status: res.status, data };
}
const signup = async (who, doc, username) => {
  const r = await api('POST', '/auth/signup', { body: { kind: 'pessoa', name: who, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: TERMO_ADESAO_VERSAO } });
  assert.ok(r.status < 300, JSON.stringify(r.data));
  S[who] = { token: r.data.accessToken, id: r.data.user.id };
};
const saldo = (id) => app.db.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(id).balance;

before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-cob-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'x', testDeposits: true }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await signup('Ana', '52998224725', 'ana_cob');
  await signup('Beto', '11144477735', 'beto_cob');
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

test('Date+: não renova sozinho; avisa no vencimento e o cliente renova com saldo ou Pix', async () => {
  await api('POST', '/wallet/deposit', { who: 'Ana', body: { amount: 40, method: 'pix' } });
  assert.equal((await api('POST', '/date/assinatura', { who: 'Ana', body: { planId: 'mensal' } })).status, 200);
  const antes = saldo(S.Ana.id);
  app.db.prepare('UPDATE date_subs SET until = ? WHERE user_id = ?').run(Date.now() - 1000, S.Ana.id);
  app.cobrancas.varrer();
  assert.equal(saldo(S.Ana.id), antes); // não cobrou sozinho
  assert.equal((await api('GET', '/date/assinatura', { who: 'Ana' })).data.sub, null);
  assert.equal(app.db.prepare('SELECT renew FROM date_subs WHERE user_id = ?').get(S.Ana.id).renew, 0); // aviso já dado
  // Renova com Pix (fase de testes: o Pix cai na hora) e a assinatura ativa.
  const pix = await api('POST', '/date/assinatura', { who: 'Ana', body: { planId: 'mensal', pay: 'pix' } });
  assert.equal(pix.status, 200);
  assert.equal(pix.data.status, 'confirmado');
  assert.ok(pix.data.sub && pix.data.sub.until > Date.now() + 29 * 86400000);
  assert.equal(saldo(S.Ana.id), antes); // o Pix entrou e saiu: o saldo fica igual
});

test('Plano Realyz: renova sozinho pela carteira; sem saldo bloqueia o plano; renova com Pix', async () => {
  await api('POST', '/wallet/deposit', { who: 'Beto', body: { amount: 120, method: 'pix' } });
  app.cobrancas.contratarPlano(S.Beto.id, 'realyz', 'mensal');
  assert.equal(saldo(S.Beto.id), 12000 - 4990);
  app.db.prepare('UPDATE planos_conta SET ate = ? WHERE owner_id = ?').run(Date.now() - 1000, S.Beto.id);
  app.cobrancas.varrer();
  assert.equal(saldo(S.Beto.id), 12000 - 2 * 4990); // renovou sozinho
  assert.equal(app.db.prepare('SELECT status FROM planos_conta WHERE owner_id = ?').get(S.Beto.id).status, 'ativo');
  // Sem saldo suficiente no próximo vencimento: o plano fica bloqueado (volta ao Grátis).
  app.db.prepare('UPDATE planos_conta SET ate = ? WHERE owner_id = ?').run(Date.now() - 1000, S.Beto.id);
  app.cobrancas.varrer();
  assert.equal(saldo(S.Beto.id), 12000 - 2 * 4990);
  assert.equal(app.db.prepare('SELECT status FROM planos_conta WHERE owner_id = ?').get(S.Beto.id).status, 'cancelado');
  // A conta continua entrando normalmente e renova com Pix.
  app.db.prepare("UPDATE users SET kind = 'empresa' WHERE id = ?").run(S.Beto.id);
  assert.equal((await api('GET', '/planos/meu', { who: 'Beto' })).status, 200);
  const r = await api('POST', '/planos/contratar', { who: 'Beto', body: { plano: 'realyz', ciclo: 'mensal', pay: 'pix' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const l = app.db.prepare('SELECT * FROM planos_conta WHERE owner_id = ?').get(S.Beto.id);
  assert.equal(l.status, 'ativo');
  assert.ok(l.ate > Date.now() + 29 * 86400000);
});
