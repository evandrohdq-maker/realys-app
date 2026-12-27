// Botão da propaganda, "Fale conosco" só com vendedor, comissão da venda e conversa sem contato de fora.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { antiDesvio, desvioAosPedacos } from '../src/moderacaoTexto.js';

let app, base, dir;
const S = {};
const api = async (method, path, who, body) => {
  const res = await fetch(base + path, { method, headers: { ...(who ? { Authorization: `Bearer ${S[who].t}` } : {}), 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => null) };
};
const conta = async (who, extra) => {
  const r = await api('POST', '/auth/signup', null, { password: 'senha1234', nascimento: '1990-05-10', aceiteTermos: '2026-12-adesao-v32', email: `${who}@bt.com`, username: `${who}bt`, ...extra });
  assert.ok(r.status < 300, JSON.stringify(r.data));
  S[who] = { t: r.data.accessToken, id: r.data.user.id };
};
let prod, empresa;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), 'realyz-botao-'));
  app = createApp(loadConfig({ dataDir: dir, jwtSecret: 'x' }));
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  await conta('ana', { kind: 'pessoa', name: 'Ana', doc: '529.982.247-25' });
  await conta('vera', { kind: 'pessoa', name: 'Vera Vendedora', doc: '111.444.777-35' });
  await conta('loja', { kind: 'empresa', titularNome: 'Titular Teste', titularCpf: '52998224725', name: 'Loja Boa', doc: '11.222.333/0001-81', segment: 'Loja' });
  prod = (await api('POST', '/products', 'loja', { name: 'Tênis Leve', description: 'Do 34 ao 43. Código 7891234567895', category: 'Calçados', price: 200, stock: 9 })).data;
  empresa = (await api('GET', '/companies/me', 'loja')).data;
});
after(async () => {
  await app.close();
  rmSync(dir, { recursive: true, force: true });
});
const contrata = (setor, status = 'ativo') => {
  app.db.prepare('DELETE FROM company_staff').run();
  app.db.prepare("INSERT INTO company_staff (id, company_id, user_id, setor, perms, fechar, status, invited_at) VALUES ('st1',?,?,?,?,'direto',?,1)").run(empresa.id, S.vera.id, setor, JSON.stringify({ atender: true }), status);
};
const post = (cta, text = 'Oferta da semana') => api('POST', '/posts', 'loja', { kind: 'post', text, cta });

test('"Fale conosco" só com vendedor cadastrado e ativo', async () => {
  const fale = { tipo: 'atendente', produtoId: prod.id };
  assert.equal((await post(fale)).status, 400);
  contrata('Vendas', 'convidado'); // ainda não aceitou
  assert.equal((await post(fale)).status, 400);
  contrata('Financeiro');
  assert.equal((await post(fale)).status, 400);
  contrata('Vendas');
  const p = await post(fale);
  assert.equal(p.status, 201, JSON.stringify(p.data));
  assert.equal(p.data.cta.rotulo, 'Fale conosco');
  assert.equal(p.data.cta.contatoId, S.loja.id);
  // "Saiba mais" leva o Fale conosco junto
  assert.equal((await post({ tipo: 'saiba', produtoId: prod.id })).data.cta.faleConosco, true);
  // Tirou o vendedor: o botão some sozinho das propagandas que já estavam no ar
  app.db.prepare("UPDATE company_staff SET status = 'removido'").run();
  const u = (await api('GET', `/users/${S.loja.id}`, 'loja')).data.posts.find((x) => x.id === p.data.id);
  assert.equal(u.cta.tipo, 'saiba');
  assert.equal(u.cta.faleConosco, false);
});
test('a conversa do "Fale conosco" vai para o vendedor, mesmo com o app dele fechado', async () => {
  contrata('Vendedora');
  const avisos = [];
  const antes = app.hub.send;
  app.hub.send = (id, type, data) => (avisos.push([id, type, data && data.text]), antes(id, type, data));
  const m = await api('POST', '/messages', 'ana', { toId: S.loja.id, text: 'Tem no 38?', origem: 'Anúncio' });
  assert.equal(m.status, 201, JSON.stringify(m.data));
  app.hub.send = antes;
  assert.equal(app.db.prepare('SELECT staff_user_id FROM staff_atribuicoes WHERE client_id = ?').get(S.ana.id).staff_user_id, S.vera.id);
});
test('preço é o do cadastro e botão só leva para produto da própria loja', async () => {
  const p = await post({ tipo: 'comprar', produtoId: prod.id, preco: 1, nome: 'Mentira' });
  assert.equal(p.data.cta.preco, 200);
  assert.equal(p.data.cta.nome, 'Tênis Leve');
  assert.equal(p.data.cta.produtoId, 'srv_' + prod.id);
  assert.equal((await post({ tipo: 'comprar', produtoId: 'de-outra-loja' })).data.cta.tipo, 'loja');
  // pessoa comum não põe botão de venda
  assert.equal((await api('POST', '/posts', 'ana', { kind: 'post', text: 'oi', cta: { tipo: 'comprar', produtoId: prod.id } })).data.cta, null);
});
test('venda que veio da propaganda cobra a comissão e aparece no resultado', async () => {
  const p = (await post({ tipo: 'comprar', produtoId: prod.id })).data;
  assert.equal((await api('POST', '/anuncios/toque', 'ana', { tipo: 'post', alvo: p.id, acao: 'comprar' })).data.ok, true);
  app.db.prepare('UPDATE wallets SET balance = 100000 WHERE user_id = ?').run(S.ana.id);
  const o = await api('POST', '/orders', 'ana', { items: [{ productId: prod.id, qty: 1 }], address: 'Rua A, 10' });
  assert.ok(o.status < 300, JSON.stringify(o.data));
  const l = app.db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 1').get();
  assert.equal(l.anuncio, `post:${p.id}`);
  assert.equal(l.fee, 2000); // 10% de R$ 200
  const r = (await api('GET', '/companies/me/anuncios', 'loja')).data;
  const a = r.anuncios.find((x) => x.id === p.id);
  assert.deepEqual([a.toques, a.pedidos, a.vendas], [1, 1, 200]);
});
test('a loja manda a ficha do produto na conversa, mas não telefone nem link', async () => {
  const f = await api('POST', '/messages', 'loja', { toId: S.ana.id, produtoId: prod.id });
  assert.equal(f.status, 201, JSON.stringify(f.data));
  assert.equal(f.data.cartao.nome, 'Tênis Leve');
  for (const t of ['Olha em www.minhaloja.com.br', 'cinco quatro nove nove nove nove nove um dois três quatro', 'me chama (54) 9 9999-1234', 'minhaloja ponto com ponto br', 'joao arroba gmail ponto com'])
    assert.equal((await api('POST', '/messages', 'loja', { toId: S.ana.id, text: t })).status, 422, t);
  assert.equal((await api('POST', '/messages', 'ana', { toId: S.loja.id, text: 'me liga 54999991234' })).status, 422);
  // aos pedaços
  assert.equal((await api('POST', '/messages', 'loja', { toId: S.ana.id, text: '54' })).status, 201);
  assert.equal((await api('POST', '/messages', 'loja', { toId: S.ana.id, text: '99999' })).status, 201);
  assert.equal((await api('POST', '/messages', 'loja', { toId: S.ana.id, text: '1234' })).status, 422);
  // e a propaganda segue a mesma regra
  assert.equal((await post(null, 'Chama no whats 54999991234')).status, 422);
  assert.equal((await post(null, 'Compre em www.loja.com.br')).status, 422);
});
test('conversa normal de venda passa', () => {
  for (const t of ['Tem do 38 39 40 41 42 43 44', 'R$ 1.299,90 em 10x de R$ 129,99', 'CEP 99010-000, chega dia 27/12/2026 às 14:30', 'Serve no Gol 2015 2016 2017 2018', 'Medidas 120 x 80 x 45 cm', 'Perfeito.Me avisa', 'Meu celular quebrou a tela, vocês consertam?', 'Veja em https://realyz.com.br/loja'])
    assert.equal(antiDesvio(t).ok, true, t);
  assert.equal(desvioAosPedacos(['38', '40'], '42').ok, true);
});
test('a regra do aplicativo é igual à do servidor', () => {
  const corte = (f) => { const s = readFileSync(new URL(f, import.meta.url), 'utf8'); return s.slice(s.indexOf('// ---------- Anti-desvio')); };
  assert.equal(corte('../src/moderacaoTexto.js'), corte('../../src/moderation.js'));
});
