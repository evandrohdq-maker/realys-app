// Painel de crescimento: conta quem usa o app (dia e hora), monta o gráfico do mês e sugere o preço
// da publicidade pelo tamanho do público, pelos cliques e pelo crescimento, com trava de 25%.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { makeCrescimento } from '../src/crescimento.js';
import { TERMO_ADESAO_VERSAO } from '../src/termos.js';

let app, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-cresc-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345', testDeposits: true }));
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
const DIA = 86400000;
const dia = (t) => new Date(t - 3 * 3600000).toISOString().slice(0, 10);

test('quem usa o app conta no painel; só o administrador vê; o preço sugerido segue o modelo', async () => {
  const ana = await call('POST', '/auth/signup', null, { kind: 'pessoa', name: 'Ana Souza', doc: '24681357928', username: 'anacresc', email: 'anacresc@t.com', password: 'senha1234', nascimento: '10/05/1990', aceiteTermos: TERMO_ADESAO_VERSAO });
  await call('GET', '/me', ana.accessToken);
  const reg = app.db.prepare('SELECT * FROM atividade WHERE user_id = ?').get(ana.user.id);
  assert.ok(reg && reg.horas > 0);

  await assert.rejects(call('GET', '/admin/crescimento', ana.accessToken), (e) => e.status === 403);
  const adm = await call('POST', '/auth/login', null, { login: 'chefe', password: 'Admin12345' });
  const p = await call('GET', '/admin/crescimento', adm.accessToken);
  assert.ok(p.agora.ativosHoje >= 1);
  assert.ok(p.meses.at(-1).ativos >= 1);
  assert.equal(p.publicidade.faixa.nome, 'Piloto');
  assert.equal(p.publicidade.sugerido.cpm, 8);
  assert.equal(p.publicidade.sugerido.cpc, 0.4);
  assert.equal(p.publicidade.sugerido.cpmFiltrado, 10);
  assert.equal(p.publicidade.horarios.horas.length, 24);

  // Modelo isolado: 3.000 ativos (faixa Cidade, R$ 9), público dobrou (+10%) e 2,5% de cliques (+15%).
  const t = Date.now();
  const ins = app.db.prepare('INSERT OR IGNORE INTO atividade (dia, user_id, horas) VALUES (?,?,?)');
  app.db.exec('BEGIN');
  for (let i = 0; i < 3000; i++) ins.run(dia(t - (i % 20) * DIA), 'u' + i, i % 3 ? 1 << 20 : 1 << 3); // muito mais gente às 20h
  for (let i = 0; i < 1500; i++) ins.run(dia(t - 40 * DIA), 'v' + i, 1 << 20);
  const ev = app.db.prepare("INSERT INTO turbinar_eventos (boost_id, user_id, tipo, created_at) VALUES ('b1', ?, ?, ?)");
  for (let i = 0; i < 2000; i++) ev.run('x' + i, 'view', t - DIA);
  for (let i = 0; i < 50; i++) ev.run('x' + i, 'clique', t - DIA);
  app.db.exec('COMMIT');
  const c = makeCrescimento(app.db);
  const s = c.sugerir(t);
  assert.equal(s.faixa.nome, 'Cidade');
  assert.deepEqual(s.ajustes.map((x) => x.pct).sort(), [10, 15]);
  assert.equal(s.alvo, 11.25); // R$ 9 + 25%
  assert.equal(s.sugerido.cpm, 10); // trava: no máximo 25% acima dos R$ 8 de hoje
  assert.equal(s.sugerido.cpmFiltrado, 12.5); // filtrado: 25% a mais
  assert.equal(s.travado, true);
  assert.equal(s.sugerido.cpc, 0.5);
  const h20 = s.horarios.horas[20];
  const h10 = s.horarios.horas[10];
  assert.ok(s.horarios.suficiente);
  assert.equal(h20.fator, 1.6); // horário cheio vale até 1,6×
  assert.equal(h10.fator, 0.6); // horário vazio vale 0,6×
  assert.equal(h20.cpm, 16);

  // Aplicar: o Turbinar passa a cobrar o preço sugerido.
  const r = await call('POST', '/admin/crescimento/aplicar-preco', adm.accessToken);
  assert.equal(r.agora.cpm, 10);
  const tv = app.db.prepare("SELECT valor FROM parametros WHERE chave = 'turbinar'").get();
  assert.equal(JSON.parse(tv.valor).cpm, 1000);
  assert.equal(JSON.parse(tv.valor).cpmFiltrado, 1250);
  // Na próxima vez, sobe de novo até o alvo (R$ 11,25 → R$ 11,30 arredondado).
  assert.equal(c.sugerir(t).sugerido.cpm, 11.3);

  // Teto: o administrador baixa para R$ 10,50 e o sugerido para no teto (filtrado: teto + R$ 2).
  const cf = await call('PUT', '/admin/crescimento/config', adm.accessToken, { teto: 10.5 });
  assert.equal(cf.config.teto, 10.5);
  assert.equal(c.sugerir(t).sugerido.cpm, 10.5);
  assert.equal(c.sugerir(t).sugerido.cpmFiltrado, 12.5);
  await assert.rejects(call('PUT', '/admin/crescimento/config', adm.accessToken, { teto: 2 }), (e) => e.status === 400);

  // Automático: aplica sozinho uma vez no mês e guarda no histórico; no mesmo mês não repete.
  const auto1 = c.automatico(t);
  assert.equal(auto1.agora.cpm, 10.5);
  assert.equal(c.automatico(t), null);
  const h = c.painel(t).config.historico;
  assert.equal(h[0].auto, true);
  assert.equal(h[1].auto, false);
  // Desligado: não mexe.
  await call('PUT', '/admin/crescimento/config', adm.accessToken, { auto: false, teto: 16 });
  assert.equal(c.automatico(t + 40 * DIA), null);
});
