// Saque dos presentes das lives: 75% para o criador; pagamento automático no dia 15 do que fechou no
// mês anterior (a partir de R$ 50, abaixo acumula); antecipado a partir de R$ 1.000 perdendo 15%;
// Pix para a chave cadastrada ou, sem chave, para o CNPJ.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';
import { liquido, mesDe } from '../src/saqueLive.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-saque-live-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', testDeposits: true, verificacaoAcoes: false }));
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
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${data.error}`), { status: res.status });
  return data;
}
const pessoa = (name, doc, username) => call('POST', '/auth/signup', null, { kind: 'pessoa', name, doc, username, email: `${username}@t.com`, password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });
// Créditos de live (90% do que os fãs pagaram), com a data de entrada escolhida.
const creditar = (uid, cents, at) => {
  app.wallet.move(uid, 'live', cents, 'Ao vivo', 'presente de teste', 'teste');
  app.db.prepare("UPDATE ledger SET created_at = ? WHERE id = (SELECT id FROM ledger WHERE user_id = ? AND bucket = 'live' ORDER BY rowid DESC LIMIT 1)").run(at, uid);
};
const DIA = 86400000;

test('contas: 75% do que os fãs pagaram; antecipado perde 15%', () => {
  assert.equal(liquido(90000), 75000); // fãs pagaram R$ 1.000 → créditos R$ 900 → criador R$ 750
  assert.equal(liquido(90000, { antecipado: true }), 63750);
  assert.equal(mesDe(Date.UTC(2026, 11, 1, 2)), '2026-11'); // 23h de 30/11 em Brasília ainda é novembro
});

test('pagamento mensal no dia 15, mínimo R$ 50, CNPJ como chave padrão e antecipado', async () => {
  const ana = await pessoa('Ana Streamer', '52998224725', 'ana');
  const bia = await pessoa('Bia Pequena', '11144477735', 'bia');
  app.db.prepare("INSERT INTO perfis_trabalho (id, owner_id, tipo, cnpj, nome, status, created_at) VALUES ('pt1', ?, 'criador', '11222333000181', 'Ana MEI', 'ativo', ?)").run(ana.user.id, Date.now());
  app.db.prepare("INSERT INTO perfis_trabalho (id, owner_id, tipo, cnpj, nome, status, created_at) VALUES ('pt2', ?, 'criador', '45997418000153', 'Bia MEI', 'ativo', ?)").run(bia.user.id, Date.now());

  // Dia 20/11: Ana recebeu R$ 900 em créditos, Bia R$ 45 (R$ 37,50 líquido: abaixo do mínimo).
  const nov20 = Date.UTC(2026, 10, 20, 15);
  creditar(ana.user.id, 90000, nov20);
  creditar(bia.user.id, 4500, nov20);
  // Dia 05/12: Ana recebeu mais R$ 90 (é de dezembro, fica para janeiro).
  creditar(ana.user.id, 9000, Date.UTC(2026, 11, 5, 15));

  // Dia 10/12: ainda não é dia de pagar.
  assert.equal(app.saqueLive.fecharMes(Date.UTC(2026, 11, 10, 15)).length, 0);
  // Dia 15/12: paga novembro da Ana (R$ 750) no CNPJ dela; Bia acumula.
  const pagos = app.saqueLive.fecharMes(Date.UTC(2026, 11, 15, 15));
  assert.equal(pagos.length, 1);
  assert.equal(pagos[0].userId, ana.user.id);
  assert.equal(pagos[0].net, 75000);
  const wd = app.db.prepare("SELECT * FROM withdrawals WHERE user_id = ? AND kind = 'live_mensal'").get(ana.user.id);
  assert.equal(wd.pix_key, '11222333000181');
  assert.equal(wd.mes, '2026-11');
  // Rodar de novo no mesmo mês não paga duas vezes.
  assert.equal(app.saqueLive.fecharMes(Date.UTC(2026, 11, 16, 15)).length, 0);
  assert.equal(app.wallet.get(ana.user.id).live_credits, 9000);

  // Chave cadastrada substitui o CNPJ.
  const s1 = await call('PUT', '/wallet/saque-live/chave', ana.accessToken, { chave: 'ana@pix.com' });
  assert.equal(s1.chave, 'ana@pix.com');
  assert.equal(s1.chaveOrigem, 'cadastrada');
  const s0 = await call('PUT', '/wallet/saque-live/chave', ana.accessToken, { chave: '' });
  assert.equal(s0.chaveOrigem, 'cnpj');

  // Antecipado: só a partir de R$ 1.000 pagos pelos fãs.
  await assert.rejects(call('POST', '/wallet/saque-live/antecipar', ana.accessToken), /R\$ 1\.000/);
  creditar(ana.user.id, 90000, Date.now());
  const s = await call('GET', '/wallet/saque-live', ana.accessToken);
  assert.equal(s.podeAntecipar, true);
  assert.equal(s.antecipadoAgora, 701.25); // (90 + 900) / 0,9 × 63,75%
  const ant = await call('POST', '/wallet/saque-live/antecipar', ana.accessToken);
  assert.equal(ant.valor, 701.25);
  assert.equal(ant.creditos, 0);

  // Converter créditos de live vira crédito de presente (para comprar), não saldo sacável.
  creditar(bia.user.id, 1000, Date.now());
  await call('POST', '/wallet/convert-live', bia.accessToken, { amount: 10 });
  const w = await call('GET', '/wallet', bia.accessToken);
  assert.equal(w.balance, 0);
  assert.equal(w.giftCredits, 10);
});
