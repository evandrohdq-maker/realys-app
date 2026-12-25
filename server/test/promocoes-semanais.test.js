// Promoções da semana: a loja programa por dia da semana e o preço entra e sai da vitrine sozinho.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { agora, makePromocoes } from '../src/promocoesSemanais.js';

let app, base, dir, token, db, hoje, ontem;
const ids = {};
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realys-promo-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'segredo-de-teste', adminUsername: 'chefe', adminPassword: 'Admin12345' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const res = await fetch(base + '/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Mercado Sol', doc: '11.222.333/0001-81', username: 'mercadosol', email: 'contato@mercadosol.com', password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-12-adesao-v32', segment: 'Mercado' }),
  });
  token = (await res.json()).accessToken;
  db = app.db;
  hoje = agora().dia;
  ontem = (hoje + 6) % 7;
  ids.banana = (await api('POST', '/products', { body: { name: 'Banana kg', price: 6, stock: 50, secao: 'hortifruti' } })).data.id;
  ids.tomate = (await api('POST', '/products', { body: { name: 'Tomate kg', price: 10, stock: 50, secao: 'hortifruti' } })).data.id;
  ids.arroz = (await api('POST', '/products', { body: { name: 'Arroz 5kg', price: 30, stock: 50, secao: 'mercearia' } })).data.id;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});

async function api(method, path, { body, auth = true } = {}) {
  const h = {};
  if (auth) h.Authorization = `Bearer ${token}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const produto = async (id) => (await api('GET', '/products?companyId=' + (await api('GET', '/products', { auth: false })).data.find((p) => p.id === id).companyId, { auth: false })).data.find((p) => p.id === id);

test('programa a promoção de hoje (% na seção) e a vitrine já mostra o preço da promoção', async () => {
  const r = await api('POST', '/companies/me/promocoes', { body: { dia: hoje, nome: 'Dia do Sol', descricao: 'Hortifrúti com 20%', alvo: 'secao:hortifruti', descontoPct: 20 } });
  assert.equal(r.status, 201);
  assert.equal(r.data[0].nome, 'Dia do Sol');
  const banana = await produto(ids.banana);
  assert.equal(banana.price, 4.8);
  assert.equal(banana.precoNormal, 6);
  assert.equal(banana.promo.nome, 'Dia do Sol');
  const arroz = await produto(ids.arroz);
  assert.equal(arroz.price, 30);
  assert.equal(arroz.promo, null);
});

test('preço especial por produto vale o menor preço; outro dia não muda nada hoje', async () => {
  await api('POST', '/companies/me/promocoes', { body: { dia: hoje, nome: 'Tomate barato', itens: [{ productId: ids.tomate, preco: 5.5 }] } });
  await api('POST', '/companies/me/promocoes', { body: { dia: ontem, nome: 'Arroz de ontem', itens: [{ productId: ids.arroz, preco: 20 }] } });
  assert.equal((await produto(ids.tomate)).price, 5.5);
  assert.equal((await produto(ids.arroz)).price, 30);
});

test('regras: preço maior que o normal, produto de outra loja e promoção vazia são recusados', async () => {
  assert.equal((await api('POST', '/companies/me/promocoes', { body: { dia: 1, nome: 'Errada', itens: [{ productId: ids.arroz, preco: 40 }] } })).status, 400);
  assert.equal((await api('POST', '/companies/me/promocoes', { body: { dia: 1, nome: 'Errada', itens: [{ productId: 'p_nao_existe', preco: 1 }] } })).status, 404);
  assert.equal((await api('POST', '/companies/me/promocoes', { body: { dia: 1, nome: 'Vazia' } })).status, 400);
  assert.equal((await api('POST', '/companies/me/promocoes', { body: { dia: 9, nome: 'Dia errado', descontoPct: 10, alvo: 'loja' } })).status, 400);
});

test('a mesma promoção em vários dias, a lista da semana e o horário', async () => {
  const r = await api('POST', '/companies/me/promocoes', { body: { dias: [1, 3, 5], nome: 'Happy hour', inicio: '18:00', fim: '21:00', descontoPct: 10, alvo: 'loja' } });
  assert.equal(r.data.length, 3);
  const semana = await api('GET', '/companies/me/promocoes');
  assert.ok(semana.data.promocoes.filter((p) => p.nome === 'Happy hour').length === 3);
  // Horário: fora da janela não vale.
  const promo = makePromocoes(db);
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(ids.arroz);
  const movida = db.prepare("SELECT id FROM promocoes_semanais WHERE nome = 'Happy hour' AND dia = 1").get();
  db.prepare('UPDATE promocoes_semanais SET dia = ? WHERE id = ?').run(hoje, movida.id);
  promo.limpar();
  const t = Date.parse(`${agora().data}T15:00:00-03:00`);
  assert.equal(promo.precoAgora(row, t).cents, row.price);
  const t2 = Date.parse(`${agora().data}T19:30:00-03:00`);
  assert.equal(promo.precoAgora(row, t2).cents, Math.round(row.price * 0.9));
  // Tira o happy hour de hoje: senão, rodando o teste das 18h às 21h numa segunda, quarta ou sexta, ele muda os preços
  // dos próximos testes (e o servidor deixava de se atualizar nesse horário).
  db.prepare("UPDATE promocoes_semanais SET dia = ? WHERE nome = 'Happy hour'").run(ontem);
  promo.limpar();
});

test('pausar a promoção tira o preço da vitrine', async () => {
  const semana = (await api('GET', '/companies/me/promocoes')).data.promocoes;
  const sol = semana.find((p) => p.nome === 'Dia do Sol');
  await api('PATCH', `/companies/me/promocoes/${sol.id}`, { body: { ativa: false } });
  assert.equal((await produto(ids.banana)).price, 6);
  await api('PATCH', `/companies/me/promocoes/${sol.id}`, { body: { ativa: true } });
  assert.equal((await produto(ids.banana)).price, 4.8);
});

test('promoções de hoje para o cliente e a programação pública da loja', async () => {
  const h = await api('GET', '/promocoes/hoje?tipo=shop', { auth: false });
  assert.equal(h.status, 200);
  const sol = h.data.promocoes.find((p) => p.nome === 'Dia do Sol');
  assert.ok(sol);
  assert.equal(sol.loja, 'Mercado Sol');
  assert.ok(sol.produtos.some((p) => p.id === ids.banana && p.precoPromo === 4.8));
  assert.equal((await api('GET', '/promocoes/hoje?tipo=food', { auth: false })).data.promocoes.length, 0);
  const pub = await api('GET', `/companies/${sol.companyId}/promocoes`, { auth: false });
  assert.ok(pub.data.promocoes.some((p) => p.nome === 'Arroz de ontem'));
});

test('excluir a promoção', async () => {
  const semana = (await api('GET', '/companies/me/promocoes')).data.promocoes;
  const tomate = semana.find((p) => p.nome === 'Tomate barato');
  assert.equal((await api('DELETE', `/companies/me/promocoes/${tomate.id}`)).status, 200);
  assert.equal((await produto(ids.tomate)).price, 8);
});

test('no dia, quem segue a loja recebe um aviso só (a partir das 8h)', async () => {
  const c = db.prepare('SELECT id, owner_id FROM companies LIMIT 1').get();
  db.prepare('INSERT OR IGNORE INTO follows (follower_id, target_id, created_at) VALUES (?,?,?)').run('realys', c.owner_id, Date.now());
  db.prepare('UPDATE promocoes_semanais SET aviso_em = NULL').run();
  const enviados = [];
  const promo = makePromocoes(db, { hub: { send: (u, tipo, d) => enviados.push({ u, tipo, d }) } });
  const cedo = Date.parse(`${agora().data}T06:30:00-03:00`);
  assert.equal(promo.avisar(cedo), 0);
  const manha = Date.parse(`${agora().data}T09:00:00-03:00`);
  assert.equal(promo.avisar(manha), 1);
  assert.equal(enviados[0].tipo, 'promo-dia');
  assert.ok(enviados[0].d.nomes.includes('Dia do Sol'));
  assert.equal(promo.avisar(manha + 60000 * 5), 0); // não repete no mesmo dia
});
